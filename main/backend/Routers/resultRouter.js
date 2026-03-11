// routes/resultsRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../Controllers/authController');
const { getAllResults } = require('../Controllers/resultController');

router.get('/dashboard', authController.protect, getAllResults);

module.exports = router;