const Dentist = require('../models/Dentist');

async function listActiveDentists(_req, res, next) {
  try {
    const dentists = await Dentist.find({ isActive: true })
      .select('name specialization experience image bio workingDays workingHours isActive')
      .sort({ createdAt: 1, name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: dentists.length,
      dentists,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listActiveDentists };
