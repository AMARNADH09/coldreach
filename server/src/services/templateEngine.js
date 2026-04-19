const logger = require('../utils/logger');

/**
 * Template Engine — Replaces placeholders with actual values
 */
class TemplateEngine {
  /**
   * Default placeholder values
   */
  static getDefaultPlaceholders() {
    return {
      my_name: process.env.SMTP_FROM_NAME || 'Amarnadh Srikakolapu',
      my_email: process.env.SMTP_FROM_EMAIL || 'srikakolapuamarnadh@gmail.com',
      my_linkedin: 'https://linkedin.com/in/yourprofile',
      my_portfolio: 'https://yourportfolio.com',
      my_skills: 'JavaScript, Python, React, Node.js',
    };
  }

  /**
   * Replace all placeholders in a template string
   * @param {string} template - Template string with {placeholder} format
   * @param {object} variables - Key-value pairs for replacement
   * @returns {string} Rendered string
   */
  static render(template, variables = {}) {
    if (!template) return '';

    const allVars = {
      ...TemplateEngine.getDefaultPlaceholders(),
      ...variables,
    };

    let result = template;

    // Replace all {key} placeholders
    for (const [key, value] of Object.entries(allVars)) {
      const regex = new RegExp(`\\{${key}\\}`, 'gi');
      result = result.replace(regex, value || '');
    }

    // Warn about unreplaced placeholders
    const unreplaced = result.match(/\{[a-zA-Z_]+\}/g);
    if (unreplaced) {
      logger.warn('Unreplaced placeholders found:', { placeholders: unreplaced });
    }

    return result;
  }

  /**
   * Render a complete email (subject + body) with contact-specific data
   * @param {object} template - Template object from database
   * @param {object} contact - Contact object
   * @param {object} customVars - Additional custom variables
   * @param {number} followUpNumber - 0 for initial, 1-3 for follow-ups
   * @returns {{ subject: string, bodyHtml: string, bodyText: string }}
   */
  static renderEmail(template, contact, customVars = {}, followUpNumber = 0) {
    const variables = {
      name: contact.name || 'there',
      email: contact.email,
      company: contact.company || 'your company',
      role: contact.role || 'the open position',
      ...customVars,
    };

    let subject, bodyHtml, bodyText;

    if (followUpNumber === 0) {
      subject = TemplateEngine.render(template.subject, variables);
      bodyHtml = TemplateEngine.render(template.bodyHtml, variables);
      bodyText = TemplateEngine.render(template.bodyText, variables);
    } else {
      const fuSubjectKey = `followUp${followUpNumber}Subject`;
      const fuBodyKey = `followUp${followUpNumber}Body`;

      subject = template[fuSubjectKey]
        ? TemplateEngine.render(template[fuSubjectKey], variables)
        : `Re: ${TemplateEngine.render(template.subject, variables)}`;

      const fuBody = template[fuBodyKey];
      if (fuBody) {
        bodyText = TemplateEngine.render(fuBody, variables);
        bodyHtml = `<div style="font-family: Arial, sans-serif; line-height: 1.6;">${bodyText.replace(/\n/g, '<br/>')}</div>`;
      } else {
        bodyText = `Hi ${variables.name},\n\nJust following up on my previous email. I'm still very interested in the opportunity at ${variables.company}.\n\nWould you have a few minutes to connect?\n\nBest regards,\n${variables.my_name || 'Your Name'}`;
        bodyHtml = `<div style="font-family: Arial, sans-serif; line-height: 1.6;">${bodyText.replace(/\n/g, '<br/>')}</div>`;
      }
    }

    return { subject, bodyHtml, bodyText };
  }

  /**
   * Add slight variations to text for anti-spam (simple version)
   */
  static addVariation(text) {
    const greetings = ['Hi', 'Hello', 'Hey', 'Dear'];
    const closings = ['Best regards', 'Best', 'Regards', 'Thank you', 'Thanks'];
    const timeRefs = ['this week', 'sometime soon', 'in the coming days', 'at your convenience'];

    let varied = text;

    // Randomize greeting
    const greeting = greetings[Math.floor(Math.random() * greetings.length)];
    varied = varied.replace(/^(Hi|Hello|Hey|Dear)/i, greeting);

    // Randomize closing
    const closing = closings[Math.floor(Math.random() * closings.length)];
    varied = varied.replace(/(Best regards|Best|Regards|Thank you|Thanks)(?=,|\n)/i, closing);

    // Randomize time reference
    const timeRef = timeRefs[Math.floor(Math.random() * timeRefs.length)];
    varied = varied.replace(/(this week|sometime soon|in the coming days|at your convenience)/i, timeRef);

    return varied;
  }

  /**
   * Extract all placeholders from a template string
   */
  static extractPlaceholders(template) {
    if (!template) return [];
    const matches = template.match(/\{([a-zA-Z_]+)\}/g) || [];
    return [...new Set(matches.map((m) => m.replace(/[{}]/g, '')))];
  }
}

module.exports = TemplateEngine;
