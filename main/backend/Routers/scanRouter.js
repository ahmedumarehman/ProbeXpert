const express = require('express');
const targetController = require('../Controllers/targetController');
const scanController = require('../Controllers/scanController');
const authController = require('../Controllers/authController');

const router = express.Router();

// Public route for getting products by name (available to anyone)

// Route for adding products, restricted to admin only
router.post(
    '/initiateScan',
    authController.protect,
    targetController.addNewTarget,
    scanController.addScan,
    (req, res) => {
        // At this point, req.target, req.result, and req.scan should be defined.
        return res.status(200).json({
            message: 'Scan started successfully',
            scan: req.scan,
            target: req.target,
            result: req.result
        });
    }
);

router.get('/getScan/:scanId/applicationSecurity', authController.protect, scanController.getScanApplicationSecurity);
router.get('/getScan/:scanId/endpointSecurity', authController.protect, scanController.getScanEndpointSecurity);
router.get('/getScan/:scanId/ipReputation', authController.protect, scanController.getScanIPReputation);
router.get('/getScan/:scanId/dnsHealth', authController.protect, scanController.getScanDNSHealth);
router.get('/getScan/:scanId/networkSecurity', authController.protect, scanController.getScanNetworkSecurity);
router.get('/getScan/:scanId', authController.protect, scanController.getScan);
router.get('/getScans', authController.protect, scanController.getScans);

router.post('/postResults', scanController.postResults);
router.delete('/cancelScan/:scanId', authController.protect, scanController.stopScan);
router.delete('/deleteScan/:scanId', authController.protect, scanController.deleteScan);
// router.get('/myScans', authController.protect, requestsController.myRequests);

// router.delete('/deleteRequest/:id', authController.protect, requestsController.deleteRequest);

module.exports = router;
