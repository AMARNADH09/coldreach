const { parse } = require('csv-parse/sync');
const logger = require('./logger');

/**
 * Parse CSV content into contact objects
 * Expected columns: email, name, company, role, linkedin, notes
 */
function parseCSV(content) {
  try {
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    const contacts = records.map((record, index) => {
      // Normalize column names (case-insensitive)
      const normalized = {};
      for (const [key, value] of Object.entries(record)) {
        normalized[key.toLowerCase().trim()] = value;
      }

      const email = normalized.email || normalized['email address'] || normalized['e-mail'];
      if (!email || !isValidEmail(email)) {
        logger.warn(`Row ${index + 1}: Invalid or missing email`, { row: record });
        return null;
      }

      return {
        email: email.toLowerCase().trim(),
        name: normalized.name || normalized['full name'] || normalized['first name'] || null,
        company: normalized.company || normalized.organization || normalized.org || null,
        role: normalized.role || normalized.title || normalized.position || normalized['job title'] || null,
        linkedin: normalized.linkedin || normalized['linkedin url'] || null,
        notes: normalized.notes || normalized.note || null,
      };
    });

    const valid = contacts.filter(Boolean);
    logger.info(`Parsed CSV: ${valid.length} valid contacts out of ${records.length} rows`);
    return valid;
  } catch (error) {
    logger.error('CSV parsing error:', { error: error.message });
    throw new Error(`Failed to parse CSV: ${error.message}`);
  }
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = { parseCSV, isValidEmail };
