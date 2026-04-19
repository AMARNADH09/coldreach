const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default user
  const hashedPassword = await bcrypt.hash('admin123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'admin@coldemail.com' },
    update: {},
    create: {
      email: 'admin@coldemail.com',
      password: hashedPassword,
      name: 'Admin User',
    },
  });

  console.log('✅ Created user:', user.email);

  // Create default templates
  const templates = [
    {
      name: 'Software Engineer Application',
      role: 'Software Engineer',
      subject: 'Experienced Software Engineer — Interested in {role} at {company}',
      bodyHtml: `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
<p>Hi {name},</p>
<p>I hope this message finds you well. My name is <strong>{my_name}</strong>, and I'm reaching out because I'm very interested in the <strong>{role}</strong> position at <strong>{company}</strong>.</p>
<p>With expertise in <strong>{my_skills}</strong>, I've built production systems that serve millions of users. My recent work includes:</p>
<ul>
<li>Designing and implementing scalable microservices architectures</li>
<li>Building real-time data processing pipelines</li>
<li>Leading engineering teams in agile environments</li>
</ul>
<p>I'd love the opportunity to discuss how my experience aligns with what you're building at {company}. Would you be open to a brief conversation this week?</p>
<p>Best regards,<br/>{my_name}<br/>{my_email}<br/>{my_linkedin}</p>
</div>`,
      bodyText: `Hi {name},

I hope this message finds you well. My name is {my_name}, and I'm reaching out because I'm very interested in the {role} position at {company}.

With expertise in {my_skills}, I've built production systems that serve millions of users.

I'd love the opportunity to discuss how my experience aligns with what you're building at {company}. Would you be open to a brief conversation this week?

Best regards,
{my_name}
{my_email}
{my_linkedin}`,
      followUp1Subject: 'Re: Experienced Software Engineer — Interested in {role} at {company}',
      followUp1Body: `Hi {name},

I wanted to follow up on my previous email regarding the {role} position at {company}. I remain very interested in the opportunity and would welcome the chance to discuss my qualifications.

I've attached my portfolio link for your reference: {my_portfolio}

Would you have 15 minutes for a quick call?

Best regards,
{my_name}`,
      followUp2Subject: 'Re: Experienced Software Engineer — Interested in {role} at {company}',
      followUp2Body: `Hi {name},

I understand you must be busy, so I'll keep this brief. I'm still very interested in contributing to {company}'s engineering team.

If the timing isn't right, I completely understand. If there's someone else I should reach out to, I'd appreciate being pointed in the right direction.

Thank you for your time,
{my_name}`,
      isDefault: true,
    },
    {
      name: 'ML Engineer Application',
      role: 'ML Engineer',
      subject: 'ML Engineer with Production Experience — {role} at {company}',
      bodyHtml: `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
<p>Hi {name},</p>
<p>I'm <strong>{my_name}</strong>, an ML Engineer passionate about building AI systems that solve real-world problems. I'm excited about the <strong>{role}</strong> opportunity at <strong>{company}</strong>.</p>
<p>My expertise spans <strong>{my_skills}</strong>, and I've deployed ML models at scale that have driven measurable business impact:</p>
<ul>
<li>Built end-to-end ML pipelines from data ingestion to production serving</li>
<li>Implemented recommendation systems improving user engagement by 40%</li>
<li>Experience with MLOps, model monitoring, and A/B testing frameworks</li>
</ul>
<p>I'd love to learn more about the ML challenges at {company} and share how I might contribute. Are you available for a brief chat?</p>
<p>Best,<br/>{my_name}<br/>{my_email}</p>
</div>`,
      bodyText: `Hi {name},

I'm {my_name}, an ML Engineer passionate about building AI systems that solve real-world problems. I'm excited about the {role} opportunity at {company}.

My expertise spans {my_skills}, and I've deployed ML models at scale that have driven measurable business impact.

I'd love to learn more about the ML challenges at {company} and share how I might contribute. Are you available for a brief chat?

Best,
{my_name}
{my_email}`,
      followUp1Subject: 'Re: ML Engineer with Production Experience — {role} at {company}',
      followUp1Body: `Hi {name},

Following up on my previous message about the {role} role at {company}. I recently published a technical blog post on scalable ML architectures that might be relevant to your team's work.

Happy to share my recent project demos. Would you have time for a quick call?

Best,
{my_name}`,
      isDefault: true,
    },
    {
      name: 'Internship Application',
      role: 'Intern',
      subject: 'Enthusiastic CS Student — {role} Internship at {company}',
      bodyHtml: `<div style="font-family: Arial, sans-serif; line-height: 1.6;">
<p>Hi {name},</p>
<p>I'm <strong>{my_name}</strong>, a Computer Science student eager to contribute to <strong>{company}</strong> as a <strong>{role}</strong> intern.</p>
<p>I've been actively building projects with <strong>{my_skills}</strong> and have:</p>
<ul>
<li>Contributed to open-source projects with 500+ GitHub stars</li>
<li>Won hackathons building full-stack applications</li>
<li>Completed relevant coursework in algorithms, systems design, and ML</li>
</ul>
<p>I'm a fast learner who thrives in challenging environments. I'd love to bring my energy and technical skills to your team. Could we schedule a brief conversation?</p>
<p>Thank you,<br/>{my_name}<br/>{my_email}</p>
</div>`,
      bodyText: `Hi {name},

I'm {my_name}, a Computer Science student eager to contribute to {company} as a {role} intern.

I've been actively building projects with {my_skills} and am a fast learner who thrives in challenging environments.

I'd love to bring my energy and technical skills to your team. Could we schedule a brief conversation?

Thank you,
{my_name}
{my_email}`,
      followUp1Subject: 'Re: Enthusiastic CS Student — {role} Internship at {company}',
      followUp1Body: `Hi {name},

Just following up on my internship inquiry. I recently completed a new project that demonstrates my skills in {my_skills} — would love to share it with you.

Is there a better time or way to connect?

Thank you,
{my_name}`,
      isDefault: true,
    },
  ];

  for (const t of templates) {
    await prisma.template.upsert({
      where: { id: t.name.replace(/\s+/g, '-').toLowerCase() },
      update: {},
      create: {
        ...t,
        userId: user.id,
      },
    });
  }

  console.log(`✅ Created ${templates.length} default templates`);

  // Create sample contacts
  const contacts = [
    { email: 'hr@techcorp.com', name: 'Sarah Johnson', company: 'TechCorp', role: 'HR Manager' },
    { email: 'recruiter@startupx.io', name: 'Mike Chen', company: 'StartupX', role: 'Technical Recruiter' },
    { email: 'founder@aicompany.com', name: 'Dr. Lisa Park', company: 'AI Company', role: 'CEO & Founder' },
    { email: 'hiring@bigtech.com', name: 'James Wilson', company: 'BigTech Inc', role: 'Engineering Lead' },
    { email: 'talent@unicorn.co', name: 'Priya Sharma', company: 'Unicorn Co', role: 'Talent Acquisition' },
  ];

  for (const c of contacts) {
    await prisma.contact.upsert({
      where: { email_userId: { email: c.email, userId: user.id } },
      update: {},
      create: {
        ...c,
        userId: user.id,
      },
    });
  }

  console.log(`✅ Created ${contacts.length} sample contacts`);
  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
