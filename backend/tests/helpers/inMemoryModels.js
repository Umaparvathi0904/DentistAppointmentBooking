const mongoose = require('mongoose');

/**
 * In-memory Mongoose-compatible model harness for isolated automated tests.
 * Faithfully simulates the MongoDB partial unique index:
 *   { dentistId: 1, appointmentDate: 1, startTime: 1 } where status === 'BOOKED'
 * throwing a MongoDB duplicate key error (code 11000) under concurrent writes.
 */
function createQueryChain(getDocs) {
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
        }
        return docs;
      });
    },
    then(resolve, reject) {
      return chain.lean().then(resolve, reject);
    },
  };
  return chain;
}

function createInMemoryStore(initialDentists = []) {
  const dentists = initialDentists.map((d) => ({
    _id: d._id || new mongoose.Types.ObjectId(),
    workingHours: {
      morning: { start: '10:00', end: '13:00' },
      evening: { start: '16:00', end: '19:00' },
    },
    isActive: true,
    ...d,
  }));

  const appointments = [];

  const DentistModel = {
    findOne(filter = {}) {
      return createQueryChain(() => {
        const match = dentists.find((d) => {
          if (filter._id && String(d._id) !== String(filter._id)) return false;
          if (typeof filter.isActive === 'boolean' && d.isActive !== filter.isActive) return false;
          return true;
        });
        return match ? [match] : [];
      });
    },
    findById(id) {
      return createQueryChain(() => {
        const match = dentists.find((d) => String(d._id) === String(id));
        return match ? [match] : [];
      });
    },
  };

  // Override findOne / findById lean behavior to return single object instead of array
  DentistModel.findOne = (filter = {}) => ({
    lean: async () => {
      const match = dentists.find((d) => {
        if (filter._id && String(d._id) !== String(filter._id)) return false;
        if (typeof filter.isActive === 'boolean' && d.isActive !== filter.isActive) return false;
        return true;
      });
      return match ? { ...match } : null;
    },
  });

  DentistModel.findById = (id) => ({
    lean: async () => {
      const match = dentists.find((d) => String(d._id) === String(id));
      return match ? { ...match } : null;
    },
  });

  const AppointmentModel = {
    find(filter = {}) {
      return createQueryChain(() =>
        appointments.filter((a) => {
          if (filter.dentistId && String(a.dentistId) !== String(filter.dentistId)) return false;
          if (filter.appointmentDate && a.appointmentDate !== filter.appointmentDate) return false;
          if (filter.status && a.status !== filter.status) return false;
          return true;
        })
      );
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
      // Simulate async DB network round-trip before atomic unique-index write lock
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
        const err = new Error('E11000 duplicate key error collection: appointments index: unique_active_appointment_slot');
        err.code = 11000;
        throw err;
      }

      const saved = {
        _id: new mongoose.Types.ObjectId(),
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

  return { dentists, appointments, DentistModel, AppointmentModel };
}

module.exports = { createInMemoryStore };
