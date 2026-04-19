const express = require('express');
const authMiddleware = require('../middleware/auth');
const TrackingService = require('../services/trackingService');
const ReplyDetector = require('../services/replyDetector');
const FollowUpEngine = require('../services/followUpEngine');

const router = express.Router();
router.use(authMiddleware);

// Overall analytics
router.get('/', async (req, res) => {
  try {
    const analytics = await TrackingService.getOverallAnalytics(req.user.id);
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Campaign-specific analytics
router.get('/campaign/:id', async (req, res) => {
  try {
    const analytics = await TrackingService.getCampaignAnalytics(req.params.id);
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Manually trigger reply check
router.post('/check-replies', async (req, res) => {
  try {
    const detector = new ReplyDetector();
    const count = await detector.checkReplies();
    detector.disconnect();
    res.json({ success: true, repliesFound: count, message: `Found ${count} replies` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Manually trigger follow-up check
router.post('/check-followups', async (req, res) => {
  try {
    const count = await FollowUpEngine.processFollowUps();
    res.json({ success: true, followUpsScheduled: count, message: `Scheduled ${count} follow-ups` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
