const express = require('express');
const prisma = require('../config/database');
const authMiddleware = require('../middleware/auth');
const TrackingService = require('../services/trackingService');

const router = express.Router();

// List emails (with filters)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { campaignId, status, company, role, page = 1, limit = 50 } = req.query;
    const where = { campaign: { userId: req.user.id } };
    if (campaignId) where.campaignId = campaignId;
    if (status) where.status = status;
    if (company) where.contact = { company: { contains: company } };
    if (role) where.contact = { ...where.contact, role: { contains: role } };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [emails, total] = await Promise.all([
      prisma.email.findMany({ where, include: { contact: true, campaign: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, skip, take: parseInt(limit) }),
      prisma.email.count({ where }),
    ]);

    res.json({ emails, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Email detail with events
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const email = await prisma.email.findFirst({
      where: { id: req.params.id, campaign: { userId: req.user.id } },
      include: { contact: true, campaign: true, events: { orderBy: { timestamp: 'desc' } } },
    });
    if (!email) return res.status(404).json({ error: 'Not found' });
    res.json(email);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Tracking pixel endpoint (no auth required)
router.get('/track/open/:trackingId', async (req, res) => {
  await TrackingService.recordOpen(req.params.trackingId);
  const pixel = TrackingService.getTrackingPixel();
  res.set({ 'Content-Type': 'image/gif', 'Cache-Control': 'no-cache, no-store', 'Content-Length': pixel.length });
  res.end(pixel);
});

module.exports = router;
