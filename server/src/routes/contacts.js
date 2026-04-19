const express = require('express');
const multer = require('multer');
const prisma = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { parseCSV } = require('../utils/csvParser');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
router.use(authMiddleware);

// List contacts
router.get('/', async (req, res) => {
  try {
    const { company, role, search, page = 1, limit = 50 } = req.query;
    const where = { userId: req.user.id };
    if (company) where.company = { contains: company };
    if (role) where.role = { contains: role };
    if (search) where.OR = [
      { email: { contains: search } },
      { name: { contains: search } },
      { company: { contains: search } },
    ];

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: parseInt(limit) }),
      prisma.contact.count({ where }),
    ]);

    res.json({ contacts, total, page: parseInt(page), totalPages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create contact
router.post('/', async (req, res) => {
  try {
    const { email, name, company, role, linkedin, notes } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required' });
    const contact = await prisma.contact.create({ data: { email: email.toLowerCase(), name, company, role, linkedin, notes, userId: req.user.id } });
    res.status(201).json(contact);
  } catch (error) {
    if (error.code === 'P2002') return res.status(400).json({ error: 'Contact already exists' });
    res.status(500).json({ error: error.message });
  }
});

// Upload CSV
router.post('/upload-csv', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const csvContent = req.file.buffer.toString('utf-8');
    const parsed = parseCSV(csvContent);

    let created = 0, skipped = 0;
    for (const contact of parsed) {
      try {
        await prisma.contact.create({ data: { ...contact, userId: req.user.id } });
        created++;
      } catch (e) {
        if (e.code === 'P2002') skipped++;
        else throw e;
      }
    }

    res.json({ total: parsed.length, created, skipped, message: `${created} contacts imported, ${skipped} duplicates skipped` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update contact
router.put('/:id', async (req, res) => {
  try {
    const contact = await prisma.contact.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: req.body });
    if (contact.count === 0) return res.status(404).json({ error: 'Not found' });
    res.json(await prisma.contact.findUnique({ where: { id: req.params.id } }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete contact
router.delete('/:id', async (req, res) => {
  try {
    await prisma.contact.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
