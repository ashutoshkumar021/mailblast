/* ════════════════════════════════════════════════════
   MailBlast — app.js
   Handles: file uploads, contact preview, email sending
   via Server-Sent Events (SSE), and report download.
════════════════════════════════════════════════════ */

// ─── DOM refs ──────────────────────────────────────
const gmailUser        = () => document.getElementById('gmailUser').value.trim();
const gmailAppPassword = () => document.getElementById('gmailAppPassword').value.trim();
const senderName       = () => document.getElementById('senderName').value.trim();
const phone            = () => document.getElementById('phone').value.trim();
const linkedin         = () => document.getElementById('linkedin').value.trim();
const delayMs          = () => document.getElementById('delayMs').value.trim();

const contactFileInput = document.getElementById('contactFile');
const resumeFileInput  = document.getElementById('resumeFile');

const previewBtn       = document.getElementById('previewBtn');
const sendBtn          = document.getElementById('sendBtn');
const restartBtn       = document.getElementById('restartBtn');
const downloadReportBtn= document.getElementById('downloadReportBtn');

const cardPreview      = document.getElementById('card-preview');
const cardProgress     = document.getElementById('card-progress');

const contactTableBody = document.getElementById('contactTableBody');
const contactCount     = document.getElementById('contactCount');

const progressBar      = document.getElementById('progressBar');
const progressSubtitle = document.getElementById('progressSubtitle');
const sentCount        = document.getElementById('sentCount');
const failedCount      = document.getElementById('failedCount');
const totalCount       = document.getElementById('totalCount');
const logBox           = document.getElementById('logBox');
const doneActions      = document.getElementById('doneActions');

const toast            = document.getElementById('toast');
const togglePw         = document.getElementById('togglePw');

// ─── State ─────────────────────────────────────────
let parsedContacts   = [];
let sendingResults   = [];

// ─── Password toggle ────────────────────────────────
togglePw.addEventListener('click', () => {
  const input = document.getElementById('gmailAppPassword');
  input.type  = input.type === 'password' ? 'text' : 'password';
  togglePw.textContent = input.type === 'password' ? '👁' : '🙈';
});

// ─── File input handlers ────────────────────────────
contactFileInput.addEventListener('change', () => {
  const file = contactFileInput.files[0];
  const zone = document.getElementById('contactZone');
  const chosen = document.getElementById('contactFileChosen');
  if (file) {
    chosen.textContent = `📎 ${file.name}`;
    zone.classList.add('has-file');
    previewBtn.disabled = false;
    // reset any old preview
    cardPreview.classList.add('hidden');
    parsedContacts = [];
  } else {
    chosen.textContent = '';
    zone.classList.remove('has-file');
    previewBtn.disabled = true;
  }
});

resumeFileInput.addEventListener('change', () => {
  const file = resumeFileInput.files[0];
  const zone = document.getElementById('resumeZone');
  const chosen = document.getElementById('resumeFileChosen');
  if (file) {
    chosen.textContent = `📎 ${file.name}`;
    zone.classList.add('has-file');
  } else {
    chosen.textContent = '';
    zone.classList.remove('has-file');
  }
});

// ─── Drag & Drop ────────────────────────────────────
['contactZone', 'resumeZone'].forEach((zoneId) => {
  const zone = document.getElementById(zoneId);
  const input = zoneId === 'contactZone' ? contactFileInput : resumeFileInput;

  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.style.borderColor = 'var(--purple-light)';
    zone.style.background  = 'rgba(124,58,237,0.08)';
  });
  zone.addEventListener('dragleave', () => {
    zone.style.borderColor = '';
    zone.style.background  = '';
  });
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.style.borderColor = '';
    zone.style.background  = '';
    const files = e.dataTransfer.files;
    if (files.length) {
      const dt = new DataTransfer();
      dt.items.add(files[0]);
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
    }
  });
});

// ─── Preview Contacts ────────────────────────────────
previewBtn.addEventListener('click', async () => {
  if (!contactFileInput.files[0]) { showToast('Please select a contact file first', 'error'); return; }

  previewBtn.disabled = true;
  previewBtn.innerHTML = '<span class="spinner"></span> Parsing...';

  try {
    const formData = new FormData();
    formData.append('contactFile', contactFileInput.files[0]);

    const res  = await fetch('/api/parse', { method: 'POST', body: formData });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Parse failed');

    parsedContacts = data.contacts;
    renderContactTable(parsedContacts);
    cardPreview.classList.remove('hidden');
    cardPreview.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(`✅ Found ${parsedContacts.length} contacts!`, 'success');

  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    previewBtn.disabled = false;
    previewBtn.innerHTML = '<span class="btn-icon">🔍</span> Preview Contacts';
  }
});

function renderContactTable(contacts) {
  contactCount.textContent = contacts.length;
  contactTableBody.innerHTML = contacts.map((c, i) => `
    <tr id="row-${i}">
      <td>${i + 1}</td>
      <td>${esc(c.name)}</td>
      <td><a href="mailto:${esc(c.email)}" style="color:var(--purple-light)">${esc(c.email)}</a></td>
      <td>${esc(c.title)}</td>
      <td>${esc(c.company)}</td>
      <td><span class="badge badge-pending" id="status-${i}">⏳ Pending</span></td>
    </tr>
  `).join('');
}

function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ─── Send Emails ─────────────────────────────────────
sendBtn.addEventListener('click', () => {
  if (!gmailUser())        { showToast('Gmail address is required', 'error'); return; }
  if (!gmailAppPassword()) { showToast('App Password is required', 'error'); return; }
  if (!contactFileInput.files[0]) { showToast('Please select a contact file', 'error'); return; }

  startSending();
});

async function startSending() {
  // Show progress card
  cardProgress.classList.remove('hidden');
  cardProgress.scrollIntoView({ behavior: 'smooth', block: 'start' });
  doneActions.classList.add('hidden');
  logBox.innerHTML = '';
  sendBtn.disabled = true;

  let sent = 0, failed = 0, total = 0;
  sendingResults = [];

  const formData = new FormData();
  formData.append('contactFile', contactFileInput.files[0]);
  if (resumeFileInput.files[0]) formData.append('resumeFile', resumeFileInput.files[0]);
  formData.append('gmailUser',        gmailUser());
  formData.append('gmailAppPassword', gmailAppPassword());
  formData.append('senderName',       senderName());
  formData.append('phone',            phone());
  formData.append('linkedin',         linkedin());
  formData.append('delayMs',          delayMs());

  try {
    const res = await fetch('/api/send', { method: 'POST', body: formData });

    if (!res.ok && !res.body) {
      throw new Error(`HTTP ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop(); // last may be incomplete

      for (const chunk of lines) {
        const dataLine = chunk.split('\n').find(l => l.startsWith('data:'));
        if (!dataLine) continue;

        let event;
        try { event = JSON.parse(dataLine.slice(5).trim()); }
        catch { continue; }

        handleSendEvent(event, { sent: (v) => sent = v, failed: (v) => failed = v, total: (v) => total = v });
      }
    }

  } catch (err) {
    addLog(`❌ Error: ${err.message}`, 'log-failed');
    showToast(err.message, 'error');
  }
}

function handleSendEvent(event, counters) {
  switch (event.type) {
    case 'info':
      counters.total(event.total || 0);
      totalCount.textContent = event.total || 0;
      progressSubtitle.textContent = event.message;
      addLog(`ℹ️  ${event.message}`, 'log-info');
      break;

    case 'progress': {
      const idx = event.index - 1;
      const statusEl = document.getElementById(`status-${idx}`);
      if (event.status === 'sent') {
        counters.sent(parseInt(sentCount.textContent) + 1);
        sentCount.textContent = parseInt(sentCount.textContent) + 1;
        if (statusEl) statusEl.outerHTML = `<span class="badge badge-sent" id="status-${idx}">✅ Sent</span>`;
        addLog(`✅ [${event.index}/${event.total}] ${event.name} &lt;${event.email}&gt;`, 'log-sent');
      } else {
        counters.failed(parseInt(failedCount.textContent) + 1);
        failedCount.textContent = parseInt(failedCount.textContent) + 1;
        if (statusEl) statusEl.outerHTML = `<span class="badge badge-failed" id="status-${idx}">❌ Failed</span>`;
        addLog(`❌ [${event.index}/${event.total}] ${event.name} — ${event.error || 'Unknown error'}`, 'log-failed');
      }

      // Update progress bar
      const pct = Math.round((event.index / event.total) * 100);
      progressBar.style.width = pct + '%';
      progressSubtitle.textContent = `${event.index} / ${event.total} processed`;
      sendingResults.push(event);
      break;
    }

    case 'complete':
      sendingResults = event.results || sendingResults;
      progressBar.style.width = '100%';
      progressSubtitle.textContent = `✅ Done! Sent: ${event.sent}, Failed: ${event.failed}`;
      addLog(`🎉 Complete! Sent: ${event.sent} | Failed: ${event.failed} | Total: ${event.total}`, 'log-info');
      doneActions.classList.remove('hidden');
      showToast(`🎉 Done! ${event.sent} emails sent successfully.`, 'success');
      sendBtn.disabled = false;
      break;

    case 'error':
      addLog(`❌ ${event.message}`, 'log-failed');
      progressSubtitle.textContent = '⚠️ Error occurred';
      showToast(event.message, 'error');
      sendBtn.disabled = false;
      doneActions.classList.remove('hidden');
      break;
  }
}

function addLog(msg, cls) {
  const div = document.createElement('div');
  div.className = `log-entry ${cls}`;
  div.innerHTML = `<span style="color:var(--text-muted);margin-right:8px">${new Date().toLocaleTimeString()}</span>${msg}`;
  logBox.appendChild(div);
  logBox.scrollTop = logBox.scrollHeight;
}

// ─── Restart ─────────────────────────────────────────
restartBtn.addEventListener('click', () => {
  // Reset everything
  contactFileInput.value = '';
  resumeFileInput.value  = '';
  document.getElementById('contactFileChosen').textContent = '';
  document.getElementById('resumeFileChosen').textContent  = '';
  document.getElementById('contactZone').classList.remove('has-file');
  document.getElementById('resumeZone').classList.remove('has-file');
  previewBtn.disabled = true;
  cardPreview.classList.add('hidden');
  cardProgress.classList.add('hidden');
  logBox.innerHTML = '';
  progressBar.style.width = '0%';
  sentCount.textContent   = '0';
  failedCount.textContent = '0';
  totalCount.textContent  = '0';
  parsedContacts  = [];
  sendingResults  = [];
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ─── Download Report ──────────────────────────────────
downloadReportBtn.addEventListener('click', () => {
  if (!sendingResults.length) { showToast('No results to download', 'error'); return; }

  const header = 'No,Name,Email,Title,Company,Status,Error\n';
  const rows = sendingResults.map(r =>
    `${r.index},"${(r.name||'').replace(/"/g,'""')}","${r.email}","","","${r.status}","${(r.error||'').replace(/"/g,'""')}"`
  ).join('\n');

  const blob = new Blob([header + rows], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `mailblast_report_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📥 Report downloaded!', 'success');
});

// ─── Email Template Preview ───────────────────────────
function updateEmailPreview() {
  const name  = senderName() || 'Ashutosh Kumar';
  const ph    = phone()      || '8797994427';
  const gm    = gmailUser()  || 'ashutoshkumar8701@gmail.com';
  const li    = linkedin()   || 'https://www.linkedin.com/in/ashutosh-kumar21/';

  document.getElementById('emailBodyPreview').textContent =
`Dear [Recipient Name],

I hope you are doing well.

My name is ${name}, and I am reaching out to explore suitable opportunities within your organization that match my skills and experience.

I have around 2+ years of experience as a Software Engineer, primarily working with Node.js, Express.js, Angular, React, TypeScript, MySQL, MongoDB, and REST APIs. I have experience building and maintaining scalable web applications, developing backend services, integrating third-party APIs, and working in Agile environments.

I would be grateful if you could consider my profile for any relevant openings. If my background aligns with any current or upcoming opportunities, I would sincerely appreciate your referral.

Please find my resume attached for your review. I would be happy to provide any additional information if required.

Thank you for your time and consideration. I look forward to hearing from you.

Warm regards,

${name}
${ph}
${gm}
${li}`;
}

// Update preview live as user types
['senderName','phone','gmailUser','linkedin'].forEach(id => {
  document.getElementById(id).addEventListener('input', updateEmailPreview);
});
updateEmailPreview();

// ─── Toast ────────────────────────────────────────────
function showToast(msg, type = 'info') {
  toast.textContent = msg;
  toast.className   = `toast ${type}`;
  setTimeout(() => { toast.className = 'toast hidden'; }, 4000);
}
