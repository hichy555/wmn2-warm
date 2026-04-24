# MailScan — Email Intelligence Dashboard

A production-ready Next.js 14 Email Analytics Dashboard with Gmail IMAP support, SPF/DKIM/DMARC parsing, and a clean SaaS UI.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy env template
cp .env.example .env.local

# 3. Run dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔐 Gmail App Password Setup

1. Enable 2-Step Verification on your Google Account
2. Go to: **Google Account → Security → 2-Step Verification → App passwords**
3. Create an App Password for "Mail" + your device
4. Use the generated 16-character password in the dashboard

> ⚠️ Never use your real Gmail password. App Passwords are revocable and scoped.

---

## 📁 Project Structure

```
mailscan/
├── app/
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Dashboard shell (state, routing)
│   ├── globals.css          # Global styles + CSS variables
│   └── api/
│       └── emails/
│           └── route.ts     # POST /api/emails — IMAP proxy
├── components/
│   ├── Sidebar.tsx          # Navigation sidebar
│   ├── Topbar.tsx           # Top bar with export actions
│   ├── ExtractionForm.tsx   # IMAP credentials + fetch config
│   ├── StatsRow.tsx         # Summary stat cards
│   ├── Table.tsx            # Results table with sort/filter/expand
│   └── Toast.tsx            # Notification toast
├── lib/
│   ├── imap.ts              # IMAP connection, email parsing, SPF/DKIM/DMARC
│   └── sanitize.ts          # Input validation
└── .env.example
```

---

## 🛡️ Security

- Credentials proxied server-side via API routes — never exposed to browser
- TLS enforced on all IMAP connections (`rejectUnauthorized: true`)
- All inputs validated and sanitized before use
- No credentials stored in memory beyond request lifecycle
- Cache-Control: no-store on API responses

---

## 📊 Features

| Feature | Details |
|---------|---------|
| IMAP Extraction | Gmail via App Password, configurable host/port/range |
| Security Analysis | SPF, DKIM, DMARC parsed from `Authentication-Results` headers |
| IP Extraction | First public IP from `Received` header chain |
| Category Detection | Primary / Updates / Social / Spam classifier |
| Column Toggle | Show/hide any of 12 columns |
| Search | Full-text search across all fields |
| Filters | Category + SPF status dropdowns |
| Sort | Click any column header |
| Export | CSV download + clipboard copy |
| Row Expand | Click row to see Return-Path, Message-ID, raw headers |

---

## 🔧 Extending

### Add more IMAP providers

Edit `lib/imap.ts` — the `createImapConnection` function accepts any IMAP host/port. Tested providers:
- Gmail: `imap.gmail.com:993`
- Outlook: `outlook.office365.com:993`
- Yahoo: `imap.mail.yahoo.com:993`
- iCloud: `imap.mail.me.com:993`

### Add DNS lookup

Install `dns` (built-in Node) or `node-dns-lookup` and create `/app/api/dns/route.ts` that resolves MX, SPF TXT, and DMARC TXT records for a given domain.

### Production deployment

```bash
npm run build
npm start
```

For Vercel: push to GitHub and connect repo. The `serverComponentsExternalPackages` config in `next.config.js` handles the `imap` native module.

---

## License

MIT
