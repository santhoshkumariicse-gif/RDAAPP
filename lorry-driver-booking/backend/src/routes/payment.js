const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createCheckoutSession, handleWebhook } = require('../controllers/paymentController');
const { auditPayment } = require('../middleware/audit');

router.post('/create-checkout-session', protect, auditPayment, createCheckoutSession);
router.post('/webhook', express.json(), handleWebhook);

module.exports = router;
