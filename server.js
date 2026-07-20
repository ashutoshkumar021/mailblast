require('dotenv').config();
const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

const os = require('os');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Uploads directory (use OS temp dir for serverless deployments)
const uploadsDir = path.join(os.tmpdir(), 'mailblast-uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/pdf',
  ];
  if (allowed.includes(file.mimetype) || file.originalname.match(/\.(xlsx|xls|csv|pdf)$/i)) {
    cb(null, true);
  } else {
    cb(new Error('Only Excel (.xlsx, .xls), CSV, and PDF files are supported'), false);
  }
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

// ─── Helper: Parse Excel / CSV ────────────────────────────────────────────────
function parseContactFile(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const raw = xlsx.utils.sheet_to_json(sheet, { defval: '' });

  // Normalise column names (case-insensitive, trim whitespace)
  const contacts = raw
    .map((row) => {
      const normalised = {};
      Object.keys(row).forEach((k) => {
        normalised[k.trim().toLowerCase()] = String(row[k]).trim();
      });

      // Try to map common column name variants
      const name =
        normalised['name'] ||
        normalised['full name'] ||
        normalised['contact name'] ||
        '';
      const email =
        normalised['email'] ||
        normalised['email address'] ||
        normalised['mail'] ||
        '';
      const title =
        normalised['title'] ||
        normalised['designation'] ||
        normalised['role'] ||
        normalised['position'] ||
        '';
      const company =
        normalised['company'] ||
        normalised['company name'] ||
        normalised['organisation'] ||
        normalised['organization'] ||
        '';

      return { name, email, title, company };
    })
    .filter((c) => c.email && c.email.includes('@'));

  return contacts;
}

// ─── Helper: Build email body ─────────────────────────────────────────────────
function buildEmailBody(contact, senderConfig) {
  const firstName = contact.name.split(' ')[0];
  return `Dear ${firstName},

I hope you are doing well.

My name is ${senderConfig.senderName}, and I am reaching out to explore suitable opportunities within your organization that match my skills and experience.

I have around 2+ years of experience as a Software Engineer, primarily working with Node.js, Express.js, Angular, React, TypeScript, MySQL, MongoDB, and REST APIs. I have experience building and maintaining scalable web applications, developing backend services, integrating third-party APIs, and working in Agile environments.

I would be grateful if you could consider my profile for any relevant openings. If my background aligns with any current or upcoming opportunities, I would sincerely appreciate your referral.

Please find my resume attached for your review. I would be happy to provide any additional information if required.

Thank you for your time and consideration. I look forward to hearing from you.

Warm regards,

${senderConfig.senderName}
${senderConfig.phone}
${senderConfig.email}
${senderConfig.linkedin}`;
}

// ─── Helper: Build HTML email body ────────────────────────────────────────────
function buildEmailHTML(contact, senderConfig) {
  const firstName = contact.name.split(' ')[0];
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #2d2d2d; line-height: 1.7; max-width: 620px; margin: 0 auto; padding: 20px; }
    .header { border-bottom: 3px solid #6c63ff; padding-bottom: 12px; margin-bottom: 20px; }
    .footer { border-top: 2px solid #e5e5e5; margin-top: 24px; padding-top: 14px; color: #555; }
    .footer a { color: #6c63ff; text-decoration: none; }
    p { margin: 0 0 14px; }
  </style>
</head>
<body>
  <div class="header"></div>
  <p>Dear ${firstName},</p>
  <p>I hope you are doing well.</p>
  <p>My name is <strong>${senderConfig.senderName}</strong>, and I am reaching out to explore suitable opportunities within your organization that match my skills and experience.</p>
  <p>I have around <strong>2+ years of experience as a Software Engineer</strong>, primarily working with <strong>Node.js, Express.js, Angular, React, TypeScript, MySQL, MongoDB, and REST APIs</strong>. I have experience building and maintaining scalable web applications, developing backend services, integrating third-party APIs, and working in Agile environments.</p>
  <p>I would be grateful if you could consider my profile for any relevant openings. If my background aligns with any current or upcoming opportunities, I would sincerely appreciate your referral.</p>
  <p>Please find my resume attached for your review. I would be happy to provide any additional information if required.</p>
  <p>Thank you for your time and consideration. I look forward to hearing from you.</p>
  <div class="footer">
    <p><strong>${senderConfig.senderName}</strong><br>
    📞 ${senderConfig.phone}<br>
    ✉️ <a href="mailto:${senderConfig.email}">${senderConfig.email}</a><br>
    🔗 <a href="${senderConfig.linkedin}">${senderConfig.linkedin}</a></p>
  </div>
</body>
</html>`;
}

// ─── Route: Parse / Preview contacts ──────────────────────────────────────────
app.post('/api/parse', upload.single('contactFile'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const contacts = parseContactFile(req.file.path);
    fs.unlinkSync(req.file.path); // clean up immediately after parse

    if (contacts.length === 0) {
      return res.status(400).json({
        error:
          'No valid contacts found. Make sure your file has columns: Name, Email, Title, Company',
      });
    }

    res.json({ contacts, total: contacts.length });
  } catch (err) {
    console.error('Parse error:', err);
    res.status(500).json({ error: err.message || 'Failed to parse file' });
  }
});

// ─── Route: Send emails ────────────────────────────────────────────────────────
app.post('/api/send', upload.fields([{ name: 'contactFile', maxCount: 1 }, { name: 'resumeFile', maxCount: 1 }]), async (req, res) => {
  // Set headers for SSE (Server-Sent Events) for real-time progress
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  let contactFilePath = null;
  let resumeFilePath = null;

  try {
    if (!req.files || !req.files['contactFile']) {
      sendEvent({ type: 'error', message: 'No contact file uploaded' });
      return res.end();
    }

    contactFilePath = req.files['contactFile'][0].path;
    resumeFilePath = req.files['resumeFile'] ? req.files['resumeFile'][0].path : null;

    const { gmailUser, gmailAppPassword, senderName, phone, linkedin, delayMs } = req.body;

    if (!gmailUser || !gmailAppPassword) {
      sendEvent({ type: 'error', message: 'Gmail credentials are required' });
      return res.end();
    }

    // Parse contacts
    const contacts = parseContactFile(contactFilePath);
    if (contacts.length === 0) {
      sendEvent({ type: 'error', message: 'No valid contacts found in file' });
      return res.end();
    }

    sendEvent({ type: 'info', message: `Found ${contacts.length} contacts. Starting email send...`, total: contacts.length });

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    const senderConfig = {
      senderName: senderName || 'Ashutosh Kumar',
      phone: phone || '8797994427',
      email: gmailUser,
      linkedin: linkedin || 'https://www.linkedin.com/in/ashutosh-kumar21/',
    };

    const delay = parseInt(delayMs) || 2000;
    const results = [];

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];

      try {
        const mailOptions = {
          from: `"${senderConfig.senderName}" <${gmailUser}>`,
          to: contact.email,
          subject: 'Request for Suitable Job Opportunity and Referral',
          text: buildEmailBody(contact, senderConfig),
          html: buildEmailHTML(contact, senderConfig),
        };

        // Attach resume if provided
        if (resumeFilePath) {
          mailOptions.attachments = [
            {
              filename: 'Ashutosh_Kumar_Resume.pdf',
              path: resumeFilePath,
            },
          ];
        }

        await transporter.sendMail(mailOptions);

        const result = { index: i + 1, name: contact.name, email: contact.email, status: 'sent' };
        results.push(result);
        sendEvent({ type: 'progress', ...result, total: contacts.length });

      } catch (mailErr) {
        const result = {
          index: i + 1,
          name: contact.name,
          email: contact.email,
          status: 'failed',
          error: mailErr.message,
        };
        results.push(result);
        sendEvent({ type: 'progress', ...result, total: contacts.length });
      }

      // Delay between emails to avoid spam flags (skip delay after last)
      if (i < contacts.length - 1) {
        await new Promise((r) => setTimeout(r, delay));
      }
    }

    const sent = results.filter((r) => r.status === 'sent').length;
    const failed = results.filter((r) => r.status === 'failed').length;
    sendEvent({ type: 'complete', sent, failed, total: contacts.length, results });

  } catch (err) {
    console.error('Send error:', err);
    sendEvent({ type: 'error', message: err.message || 'Unexpected error occurred' });
  } finally {
    // Clean up uploaded files
    if (contactFilePath && fs.existsSync(contactFilePath)) fs.unlinkSync(contactFilePath);
    if (resumeFilePath && fs.existsSync(resumeFilePath)) fs.unlinkSync(resumeFilePath);
    res.end();
  }
});

// ─── Catch-all: serve index.html ──────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Mail Trigger server running at http://localhost:${PORT}`);
});
