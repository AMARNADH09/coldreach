const express = require('express');
const prisma = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { createCampaignEmails, queueCampaignEmails } = require('../services/emailSender');

const router = express.Router();
router.use(authMiddleware);

// List campaigns
router.get('/', async (req, res) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      where: { userId: req.user.id },
      include: { template: { select: { id: true, name: true, role: true } }, _count: { select: { emails: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(campaigns);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single campaign
router.get('/:id', async (req, res) => {
  try {
    const campaign = await prisma.campaign.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { template: true, emails: { include: { contact: true }, orderBy: { createdAt: 'desc' } } },
    });
    if (!campaign) return res.status(404).json({ error: 'Not found' });
    res.json(campaign);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create campaign
router.post('/', async (req, res) => {
  try {
    const { name, description, targetRole, templateId, followUpEnabled, followUpDays, maxFollowUps, emailsPerHour, delayMinSeconds, delayMaxSeconds } = req.body;
    const campaign = await prisma.campaign.create({
      data: {
        name, description, targetRole, templateId,
        followUpEnabled: followUpEnabled ?? true,
        followUpDays: followUpDays || 3,
        maxFollowUps: maxFollowUps || 3,
        emailsPerHour: emailsPerHour || 50,
        delayMinSeconds: delayMinSeconds || 30,
        delayMaxSeconds: delayMaxSeconds || 90,
        userId: req.user.id,
      },
      include: { template: true },
    });
    res.status(201).json(campaign);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update campaign
router.put('/:id', async (req, res) => {
  try {
    const campaign = await prisma.campaign.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: req.body });
    if (campaign.count === 0) return res.status(404).json({ error: 'Not found' });
    const updated = await prisma.campaign.findUnique({ where: { id: req.params.id }, include: { template: true } });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete campaign
router.delete('/:id', async (req, res) => {
  try {
    await prisma.campaign.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add contacts to campaign & create emails
router.post('/:id/contacts', async (req, res) => {
  try {
    const { contactIds, customVars } = req.body;
    if (!contactIds || !contactIds.length) return res.status(400).json({ error: 'Contact IDs required' });
    const emails = await createCampaignEmails(req.params.id, contactIds, customVars);
    res.status(201).json({ created: emails.length, emails });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start campaign (queue emails)
router.post('/:id/start', async (req, res) => {
  try {
    const result = await queueCampaignEmails(req.params.id);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Pause campaign
router.post('/:id/pause', async (req, res) => {
  try {
    await prisma.campaign.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: { status: 'PAUSED' } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
