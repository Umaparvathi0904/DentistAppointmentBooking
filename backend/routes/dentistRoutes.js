const express = require('express');
const { listActiveDentists } = require('../controllers/dentistController');

const router = express.Router();

router.get('/', listActiveDentists);

module.exports = router;
