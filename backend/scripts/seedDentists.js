require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Dentist = require('../models/Dentist');

const SEED_DENTISTS = [
  {
    name: 'Dr. Ananya Deshmukh',
    specialization: 'Prosthodontics & Aesthetic Dentistry',
    experience: 11,
    image: '',
    bio: 'Focuses on conservative restorative care, ceramic veneers, and full-mouth rehabilitation with calm, unhurried consultations.',
    workingDays: ['MONDAY', 'TUESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
    workingHours: {
      morning: { start: '10:00', end: '13:00' },
      evening: { start: '16:00', end: '19:00' },
    },
    isActive: true,
  },
  {
    name: 'Dr. Kabir Malhotra',
    specialization: 'Endodontics & Implantology',
    experience: 9,
    image: '',
    bio: 'Specializes in microscopic root canal therapy, dental implants, and gentle pain-managed surgical procedures.',
    workingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'FRIDAY', 'SATURDAY'],
    workingHours: {
      morning: { start: '10:00', end: '13:00' },
      evening: { start: '16:00', end: '19:00' },
    },
    isActive: true,
  },
];

async function seedDentists() {
  try {
    await connectDB();

    for (const dentist of SEED_DENTISTS) {
      await Dentist.updateOne(
        { name: dentist.name },
        { $setOnInsert: dentist },
        { upsert: true }
      );
    }

    const activeDentists = await Dentist.find({ isActive: true }).select('name workingDays');
    console.log(`Seed complete. Active dentists (${activeDentists.length}):`);
    for (const d of activeDentists) {
      console.log(` - ${d.name} [${d._id}] (${d.workingDays.join(', ')})`);
    }
  } catch (err) {
    console.error('Failed to seed dentists:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

seedDentists();
