const express = require('express');
const router = express.Router();
const { sendDailyEmails } = require('../utils/cron');

// @desc    Trigger daily emails (For Cron Jobs)
// @route   GET /api/cron/daily-summary
// @access  Public (Should be protected with a secret in production)
router.get('/daily-summary', async (req, res) => {
    // In production, you should check for a secret authorization header
    // if (req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    //    return res.status(401).json({ message: 'Unauthorized' });
    // }

    try {
        await sendDailyEmails();
        res.json({ message: 'Daily emails triggered successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Failed to send daily emails', error: error.message });
    }
});

module.exports = router;
