const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

/**
 * Create email transporter based on configuration
 */
function createTransporter() {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    rateDelta: 1000,
    rateLimit: 5,
  });

  return transporter;
}

/**
 * Verify email configuration
 */
async function verifyTransporter(transporter) {
  try {
    await transporter.verify();
    logger.info('✅ Email transporter verified successfully');
    return true;
  } catch (error) {
    logger.error('❌ Email transporter verification failed:', { error: error.message });
    return false;
  }
}

module.exports = {
  createTransporter,
  verifyTransporter,
};
