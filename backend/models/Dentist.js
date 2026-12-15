const mongoose = require('mongoose');

const VALID_WORKING_DAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

const timeStringValidator = {
  validator: (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
  message: 'Time must be in HH:mm 24-hour format.',
};

const sessionSchema = new mongoose.Schema(
  {
    start: {
      type: String,
      required: true,
      validate: timeStringValidator,
    },
    end: {
      type: String,
      required: true,
      validate: timeStringValidator,
    },
  },
  { _id: false }
);

const dentistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Dentist name is required.'],
      trim: true,
      maxlength: 120,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required.'],
      trim: true,
      maxlength: 150,
    },
    experience: {
      type: Number,
      required: [true, 'Years of experience is required.'],
      min: [0, 'Experience cannot be negative.'],
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400,
    },
    workingDays: {
      type: [String],
      required: true,
      enum: {
        values: VALID_WORKING_DAYS,
        message: 'Invalid working day value.',
      },
      validate: {
        validator: (days) => Array.isArray(days) && days.length > 0,
        message: 'At least one working day is required.',
      },
    },
    workingHours: {
      morning: {
        type: sessionSchema,
        default: () => ({ start: '10:00', end: '13:00' }),
      },
      evening: {
        type: sessionSchema,
        default: () => ({ start: '16:00', end: '19:00' }),
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

dentistSchema.index({ isActive: 1, name: 1 });

const Dentist = mongoose.model('Dentist', dentistSchema);

module.exports = Dentist;
module.exports.VALID_WORKING_DAYS = VALID_WORKING_DAYS;
