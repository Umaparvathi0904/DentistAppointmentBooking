const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * In-memory Mongoose-compatible model harness for isolated automated tests.
 * Faithfully simulates:
 * - Appointment partial unique index { dentistId, appointmentDate, startTime } where status === 'BOOKED'
 * - User unique email index + bcrypt password hashing + refreshTokens storage
 * - Dentist queries including $in filters
 */
function createQueryChain(getDocs, { single = false } = {}) {
  let sortSpec = null;
  const chain = {
    select() {
      return chain;
    },
    sort(spec) {
      sortSpec = spec;
      return chain;
    },
    lean() {
      return Promise.resolve().then(() => {
        const docs = getDocs().map((d) => ({ ...d }));
        if (sortSpec && sortSpec.startTime) {
          docs.sort((a, b) =>
            sortSpec.startTime === 1
              ? a.startTime.localeCompare(b.startTime)
              : b.startTime.localeCompare(a.startTime)
          );
        } else if (sortSpec && sortSpec.appointmentDate) {
          docs.sort((a, b) =>
            sortSpec.appointmentDate === -1
              ? `${b.appointmentDate} ${b.startTime}`.localeCompare(
                  `${a.appointmentDate} ${a.startTime}`
                )
              : `${a.appointmentDate} ${a.startTime}`.localeCompare(
                  `${b.appointmentDate} ${b.startTime}`
                )
          );
        }
        return single ? docs[0] || null : docs;
      });
    },
    then(resolve, reject) {
      return chain.lean().then(resolve, reject);
    },
  };
  return chain;
}

function createInMemoryStore(initialDentists = [], initialUsers = []) {
  const dentists = initialDentists.map((d) => ({
    _id: d._id || new mongoose.Types.ObjectId(),
    workingHours: {
      morning: { start: '10:00', end: '13:00' },
      evening: { start: '16:00', end: '19:00' },
    },
    isActive: true,
    ...d,
  }));

  const users = initialUsers.map((u) => ({
    _id: u._id || new mongoose.Types.ObjectId(),
    role: 'PATIENT',
    isActive: true,
    refreshTokens: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...u,
  }));

  const appointments = [];

  function wrapUserDoc(rawUser) {
    return {
      ...rawUser,
      async comparePassword(candidate) {
        return bcrypt.compare(candidate, rawUser.password);
      },
      async save() {
        rawUser.refreshTokens = this.refreshTokens;
        rawUser.name = this.name;
        rawUser.phone = this.phone;
        rawUser.updatedAt = new Date();
        return wrapUserDoc(rawUser);
      },
    };
  }

  const UserModel = {
    findOne(filter = {}) {
      const findMatch = () =>
        users.find((u) => {
          if (filter.email && u.email !== filter.email) return false;
          if (
            filter['refreshTokens.tokenHash'] &&
            !(u.refreshTokens || []).some(
              (t) => t.tokenHash === filter['refreshTokens.tokenHash']
            )
          ) {
            return false;
          }
          return true;
        });

      const query = {
        select() {
          return query;
        },
        lean: async () => {
          const match = findMatch();
          return match ? { ...match } : null;
        },
        then(resolve, reject) {
          return Promise.resolve()
            .then(() => {
              const match = findMatch();
              return match ? wrapUserDoc(match) : null;
            })
            .then(resolve, reject);
        },
      };
      return query;
    },

    findById(id) {
      return {
        lean: async () => {
          const match = users.find((u) => String(u._id) === String(id));
          return match ? { ...match } : null;
        },
      };
    },

    async findByIdAndUpdate(id, update) {
      const idx = users.findIndex((u) => String(u._id) === String(id));
      if (idx === -1) return { lean: async () => null };
      if (update.$set) {
        users[idx] = {
          ...users[idx],
          ...update.$set,
          updatedAt: new Date(),
        };
      }
      const updatedCopy = { ...users[idx] };
      return { lean: async () => updatedCopy };
    },

    async create(doc) {
      const normalizedEmail = String(doc.email || '').trim().toLowerCase();
      if (users.some((u) => u.email === normalizedEmail)) {
        const err = new Error('E11000 duplicate key error collection: users index: unique_user_email');
        err.code = 11000;
        throw err;
      }

      const passwordHash = await bcrypt.hash(doc.password, 4); // fast rounds for test suite
      const saved = {
        _id: new mongoose.Types.ObjectId(),
        name: doc.name,
        email: normalizedEmail,
        phone: doc.phone,
        password: passwordHash,
        role: doc.role || 'PATIENT',
        isActive: doc.isActive !== undefined ? doc.isActive : true,
        refreshTokens: doc.refreshTokens || [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      users.push(saved);
      return wrapUserDoc(saved);
    },

    async updateOne(filter = {}, update = {}) {
      const tokenHash = filter['refreshTokens.tokenHash'];
      for (const u of users) {
        if (tokenHash && (u.refreshTokens || []).some((t) => t.tokenHash === tokenHash)) {
          if (update.$pull?.refreshTokens?.tokenHash) {
            u.refreshTokens = u.refreshTokens.filter(
              (t) => t.tokenHash !== update.$pull.refreshTokens.tokenHash
            );
          }
        }
      }
      return { acknowledged: true };
    },
  };

  // Fix findByIdAndUpdate to support `.lean()` chaining cleanly
  UserModel.findByIdAndUpdate = (id, update) => ({
    lean: async () => {
      const idx = users.findIndex((u) => String(u._id) === String(id));
      if (idx === -1) return null;
      if (update.$set) {
        users[idx] = {
          ...users[idx],
          ...update.$set,
          updatedAt: new Date(),
        };
      }
      return { ...users[idx] };
    },
  });

  const DentistModel = {
    find(filter = {}) {
      return createQueryChain(() =>
        dentists.filter((d) => {
          if (filter._id?.$in) {
            const set = new Set(filter._id.$in.map(String));
            if (!set.has(String(d._id))) return false;
          }
          if (typeof filter.isActive === 'boolean' && d.isActive !== filter.isActive) return false;
          return true;
        })
      );
    },
    findOne(filter = {}) {
      return {
        lean: async () => {
          const match = dentists.find((d) => {
            if (filter._id && String(d._id) !== String(filter._id)) return false;
            if (typeof filter.isActive === 'boolean' && d.isActive !== filter.isActive) return false;
            return true;
          });
          return match ? { ...match } : null;
        },
      };
    },
    findById(id) {
      return {
        lean: async () => {
          const match = dentists.find((d) => String(d._id) === String(id));
          return match ? { ...match } : null;
        },
      };
    },
  };

  const AppointmentModel = {
    find(filter = {}) {
      return createQueryChain(() =>
        appointments.filter((a) => {
          if (filter.dentistId && String(a.dentistId) !== String(filter.dentistId)) return false;
          if (filter.userId && String(a.userId) !== String(filter.userId)) return false;
          if (filter.appointmentDate && a.appointmentDate !== filter.appointmentDate) return false;
          if (filter.status && a.status !== filter.status) return false;
          return true;
        })
      );
    },

    findOne(filter = {}) {
      return {
        lean: async () => {
          const match = appointments.find((a) => {
            if (filter._id && String(a._id) !== String(filter._id)) return false;
            if (filter.userId && String(a.userId) !== String(filter.userId)) return false;
            if (filter.status && a.status !== filter.status) return false;
            return true;
          });
          return match ? { ...match } : null;
        },
      };
    },

    findById(id) {
      return {
        lean: async () => {
          const match = appointments.find((a) => String(a._id) === String(id));
          return match ? { ...match } : null;
        },
      };
    },

    async create(doc) {
      await new Promise((r) => setTimeout(r, 5));

      const conflict = appointments.find(
        (a) =>
          a.status === 'BOOKED' &&
          doc.status === 'BOOKED' &&
          String(a.dentistId) === String(doc.dentistId) &&
          a.appointmentDate === doc.appointmentDate &&
          a.startTime === doc.startTime
      );

      if (conflict) {
        const err = new Error(
          'E11000 duplicate key error collection: appointments index: unique_active_appointment_slot'
        );
        err.code = 11000;
        throw err;
      }

      const saved = {
        _id: new mongoose.Types.ObjectId(),
        userId: null,
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      appointments.push(saved);
      return { ...saved };
    },

    async findOneAndUpdate(filter, update) {
      await new Promise((r) => setTimeout(r, 2));
      const idx = appointments.findIndex((a) => {
        if (filter._id && String(a._id) !== String(filter._id)) return false;
        if (filter.userId && String(a.userId) !== String(filter.userId)) return false;
        if (filter.status && a.status !== filter.status) return false;
        return true;
      });

      if (idx === -1) {
        return null;
      }

      if (update.$set) {
        appointments[idx] = {
          ...appointments[idx],
          ...update.$set,
          updatedAt: new Date(),
        };
      }

      return { ...appointments[idx] };
    },
  };

  return { dentists, users, appointments, DentistModel, AppointmentModel, UserModel };
}

module.exports = { createInMemoryStore };
