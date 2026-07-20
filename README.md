# ✉️ MailBlast — Automated Job Referral Email Sender

A beautiful, dark-themed web app that reads your Excel/CSV contact list and sends personalised job referral emails automatically — one by one, with real-time progress tracking.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Start the server
```bash
node server.js
# or for auto-reload during dev:
npx nodemon server.js
```

### 3. Open in browser
```
http://localhost:3000
```

---

## 📋 How to Use

1. **Enter your Gmail address** and **App Password** (not your normal Gmail password — see below).
2. **Fill your sender profile** — name, phone, LinkedIn.
3. **Upload your contact Excel/CSV** file with columns: `Name`, `Email`, `Title`, `Company`.
4. *(Optional)* Upload your **PDF resume** to attach to each email.
5. Click **Preview Contacts** to see all parsed contacts.
6. Click **Send All Emails** — watch real-time progress in the log!
7. Download a **CSV report** of sent/failed emails when done.

---

## 📊 Excel / CSV Format

Your file must have these columns (case-insensitive):

| SNo | Name | Email | Title | Company |
|-----|------|-------|-------|---------|
| 1 | Akanksha Puri | akanksha.puri@sourcefuse.com | Associate Director HR | SourceFuse Technologies |

---

## 🔑 Getting a Gmail App Password

Regular Gmail passwords won't work. You need an **App Password**:

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. Security → 2-Step Verification → App Passwords
3. Select **Mail** + **Windows Computer** → Generate
4. Copy the 16-character password and paste it into the app

> **Note**: You must have 2-Step Verification enabled on your Gmail account.

---

## ⚙️ Configuration

| Field | Default | Description |
|-------|---------|-------------|
| Delay between emails | 2000ms | Wait between each send (reduces spam flagging) |
| Sender Name | Ashutosh Kumar | Your name in the email signature |
| Phone | 8797994427 | Your contact number |
| LinkedIn | linkedin.com/in/ashutosh-kumar21 | Your LinkedIn profile |

---

## 📁 Project Structure

```
mailTrigger/
├── server.js          # Express backend
├── package.json
├── .env.example       # Copy to .env for config
├── public/
│   ├── index.html     # Main UI
│   ├── style.css      # Dark glassmorphism theme
│   └── app.js         # Frontend logic
└── uploads/           # Temp folder (auto-created, auto-cleaned)
```

---

## ✉️ Email Template (Sent to Each Contact)

**Subject:** Request for Suitable Job Opportunity and Referral

> Dear [First Name],
> 
> I hope you are doing well.
> 
> My name is Ashutosh Kumar, and I am reaching out to explore suitable opportunities...
> *(personalised with their first name)*

---

## ⚠️ Important Notes

- **Never share** your App Password with anyone
- Set a **delay of at least 2000ms** between emails to avoid Gmail rate limits
- Gmail allows roughly **500 emails/day** on a standard account
- The app uses **Server-Sent Events (SSE)** for real-time progress — keep the browser tab open while sending
