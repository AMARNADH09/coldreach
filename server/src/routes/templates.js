const express = require('express');
const prisma = require('../config/database');
const authMiddleware = require('../middleware/auth');
const TemplateEngine = require('../services/templateEngine');

const router = express.Router();
router.use(authMiddleware);

// List templates
router.get('/', async (req, res) => {
  try {
    const { role } = req.query;
    const where = { userId: req.user.id };
    if (role) where.role = { contains: role };

    const templates = await prisma.template.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get template
router.get('/:id', async (req, res) => {
  try {
    const template = await prisma.template.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!template) return res.status(404).json({ error: 'Not found' });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create template
router.post('/', async (req, res) => {
  try {
    const { name, subject, bodyHtml, bodyText, role, followUp1Subject, followUp1Body, followUp2Subject, followUp2Body, followUp3Subject, followUp3Body } = req.body;
    if (!name || !subject || !bodyHtml || !role) return res.status(400).json({ error: 'Name, subject, body, and role required' });

    const template = await prisma.template.create({
      data: { name, subject, bodyHtml, bodyText: bodyText || bodyHtml.replace(/<[^>]*>/g, ''), role, followUp1Subject, followUp1Body, followUp2Subject, followUp2Body, followUp3Subject, followUp3Body, userId: req.user.id },
    });
    res.status(201).json(template);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update template
router.put('/:id', async (req, res) => {
  try {
    const result = await prisma.template.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: req.body });
    if (result.count === 0) return res.status(404).json({ error: 'Not found' });
    res.json(await prisma.template.findUnique({ where: { id: req.params.id } }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete template
router.delete('/:id', async (req, res) => {
  try {
    await prisma.template.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Preview template with sample data
router.post('/:id/preview', async (req, res) => {
  try {
    const template = await prisma.template.findFirst({ where: { id: req.params.id, userId: req.user.id } });
    if (!template) return res.status(404).json({ error: 'Not found' });

    const sampleContact = { name: 'John Doe', email: 'john@example.com', company: 'TechCorp', role: 'Software Engineer' };
    const rendered = TemplateEngine.renderEmail(template, sampleContact, req.body.customVars || {});
    res.json({ rendered, placeholders: TemplateEngine.extractPlaceholders(template.bodyHtml + ' ' + template.subject) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
