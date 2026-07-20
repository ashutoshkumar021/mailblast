# 🚀 How to Run — MailBlast

A step-by-step guide to get MailBlast running on your machine from scratch.

---

## ✅ Prerequisites

Make sure these are installed on your system before starting:

| Tool | Version | Check Command | Download |
|------|---------|---------------|----------|
| **Node.js** | v16 or higher | `node -v` | [nodejs.org](https://nodejs.org) |
| **npm** | v7 or higher | `npm -v` | Comes with Node.js |
| **Gmail Account** | Any | — | [gmail.com](https://gmail.com) |

---

## 📦 Step 1 — Open the Project Folder

Open a terminal (PowerShell or CMD) inside the project folder:

```bash
cd "c:\Users\Ashu\Presonal Project\mailTrigger"
```

---

## 📥 Step 2 — Install Dependencies

Run this **once** — only needed the first time:

```bash
npm install
```

Expected output:
```
added 129 packages, and audited 130 packages in 14s
```

---

## 🔑 Step 3 — Set Up Gmail App Password

> ⚠️ You **cannot** use your normal Gmail password. You need a special **App Password**.

### Steps to generate one:

1. Go to → [myaccount.google.com/security](https://myaccount.google.com/security)
2. Under **"How you sign in to Google"**, enable **2-Step Verification** (if not already on)
3. Search for **"App passwords"** in the search bar at the top
4. Choose **App** → `Mail`, **Device** → `Windows Computer`
5. Click **Generate**
6. Copy the 16-character password shown (e.g. `abcd efgh ijkl mnop`)

You will paste this directly into the app — **no config file needed**.

---

## ▶️ Step 4 — Start the Server

```bash
node server.js
```

You should see this in the terminal:
```
✅ Mail Trigger server running at http://localhost:3000
```

### (Optional) Auto-restart on file changes:
```bash
npx nodemon server.js
```

---

## 🌐 Step 5 — Open in Browser

Open any browser and go to:

```
http://localhost:3000
```

---

## 🖥️ Step 6 — Using the App

### Step 1 Card — Gmail Configuration:
| Field | What to Enter |
|-------|--------------|
| Gmail Address | `yourname@gmail.com` |
| App Password | The 16-char password from Step 3 |
| Your Full Name | `Ashutosh Kumar` (pre-filled) |
| Phone | `8797994427` (pre-filled) |
| LinkedIn URL | Your LinkedIn link (pre-filled) |
| Delay Between Emails | `2000` ms (recommended minimum) |

### Step 2 Card — Upload Files:
- **Contact List** → Upload your `.xlsx`, `.xls`, or `.csv` file
- **Resume** *(optional)* → Upload your PDF — it will be attached to every email

### Step 3 — Preview & Send:
1. Click **🔍 Preview Contacts** — parses the file and shows all contacts in a table
2. Review the list, then click **🚀 Send All Emails**
3. Watch real-time progress in the log panel
4. When done, click **📥 Download Report** to save a CSV of sent/failed emails

---

## 📊 Excel / CSV Column Format

Your file must have these columns (order doesn't matter, names are case-insensitive):

| SNo | Name | Email | Title | Company |
|-----|------|-------|-------|---------|
| 1 | Akanksha Puri | akanksha.puri@sourcefuse.com | Associate Director HR | SourceFuse Technologies |
| 2 | Akhil Jogiparthi | akhil@ibhubs.co | Vice President - Talent | IB Hubs |

> `Name` and `Email` are **required**. `Title` and `Company` are optional but useful.

---

## 🛑 How to Stop the Server

In the terminal where the server is running, press:

```
Ctrl + C
```

---

## ❓ Common Issues & Fixes

| Problem | Fix |
|---------|-----|
| `node: command not found` | Install Node.js from [nodejs.org](https://nodejs.org) |
| `npm install` fails | Delete `node_modules/` folder and run `npm install` again |
| **Authentication failed** | You used your regular Gmail password — use the App Password instead |
| **No contacts found** | Make sure your Excel has `Name` and `Email` columns |
| Port 3000 already in use | You already have the server running in another background task/terminal, kill it or use a different port |
| Gmail blocks sending | Increase delay to `3000`–`5000` ms; check Gmail's daily send limit |
| File upload fails | Only `.xlsx`, `.xls`, `.csv` allowed for contacts; `.pdf` for resume |

---

## 📁 Project File Structure

```
mailTrigger/
│
├── 📄 server.js           ← Express backend (email sending, file parsing)
├── 📄 package.json        ← Project dependencies
├── 📄 .env.example        ← Environment variable template
├── 📄 .gitignore          ← Git ignore rules
├── 📄 README.md           ← Project overview
├── 📄 HOW_TO_RUN.md       ← This file
│
└── 📁 public/             ← Frontend (auto-served by Express)
    ├── 📄 index.html      ← Main UI page
    ├── 📄 style.css       ← Dark glassmorphism theme
    └── 📄 app.js          ← Frontend logic and real-time progress
```
