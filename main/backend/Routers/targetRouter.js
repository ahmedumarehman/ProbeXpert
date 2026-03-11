// routes/transactions.js
const express = require('express');
const router = express.Router();
const targetController = require('../Controllers/targetController');
const authController = require('../Controllers/authController');

router.get('/', authController.protect, targetController.getTargets);
router.post('/', authController.protect, targetController.addTarget);
router.delete('/:targetId', authController.protect, targetController.removeTarget);

module.exports = router;
