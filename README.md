# ⚡ ColdReach — Cold Email Automation System

A full-stack cold email automation system for job applications. Send personalized emails to recruiters, HR managers, and founders with automatic follow-ups, open tracking, and reply detection.

## 🚀 Features

- **📧 Personalized Emails**: Template engine with `{name}`, `{company}`, `{role}` placeholders
- **📄 CSV Upload**: Bulk import contacts from CSV files
- **🎯 Role-Based Templates**: Pre-built templates for SWE, ML Engineer, Intern roles
- **📊 Real-Time Dashboard**: Track sent/opened/replied metrics
- **🔄 Auto Follow-ups**: Configurable follow-up automation (stop on reply)
- **👁️ Open Tracking**: 1px tracking pixel for email opens
- **💬 Reply Detection**: IMAP-based reply matching
- **⏰ Rate Limiting**: Anti-spam scheduling with random delays
- **📈 Analytics**: Open rate, reply rate, follow-up success metrics

## 📁 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) |
| Backend | Node.js + Express |
| Database | PostgreSQL + Prisma ORM |
| Job Queue | Bull (Redis-backed) |
| Email | Nodemailer (SMTP/Gmail) |
| Auth | JWT + bcrypt |

## 🛠️ Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### 1. Clone & Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment

```bash
# Copy and edit server env
cp server/.env.example server/.env
# Edit server/.env with your SMTP credentials, database URL, etc.
```

### 3. Setup Database

```bash
cd server
npx prisma db push    # Create tables
npm run db:seed       # Seed default templates & sample data
```

### 4. Run Development

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- Default login: `admin@coldemail.com` / `admin123`

### 5. Docker (Optional)

```bash
docker-compose up -d
```

## 📧 Gmail Setup

1. Enable 2FA on your Google account
2. Generate an App Password: Google Account → Security → App Passwords
3. Set `SMTP_USER` and `SMTP_PASS` in `.env`
4. For reply detection, enable IMAP in Gmail settings

## 📋 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/campaigns | List campaigns |
| POST | /api/campaigns | Create campaign |
| POST | /api/campaigns/:id/start | Start campaign |
| GET | /api/contacts | List contacts |
| POST | /api/contacts/upload-csv | Upload CSV |
| GET | /api/templates | List templates |
| GET | /api/emails | List emails (with filters) |
| GET | /api/analytics | Overall analytics |

## 🛡️ Anti-Spam Best Practices

- Random delays between emails (30-90s configurable)
- Maximum 50 emails/hour (configurable)
- Slight text variations per email
- Both HTML and plain text versions
- Proper From headers and Message-IDs
