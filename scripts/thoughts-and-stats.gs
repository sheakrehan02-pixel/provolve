/**
 * One small web app for two sites, signed in as the Provolve channel's owner.
 *
 *   GET  (nothing)        total views and hours watched, for the personal website
 *   GET  ?show=thoughts   thoughts from visitors that have been approved
 *   GET  ?review=…&key=…  the page the email links to: put it up, or bin it
 *   POST                  a new thought. It's emailed to INBOX and stays hidden until approved
 *
 * Deploy as a web app: execute as me, access for anyone.
 */
const INBOX = 'YOUR_INBOX';   // the real address is only in the copy that runs
const CHANNEL = 'UCgEMCry-ZTXbXOvm6e3KnwA';
const STARTED = '2025-12-30';
const PER_DAY = 40;      // the most emails one day can send
const KEEP = 300;        // the most thoughts stored at once

function doGet(e) {
  const q = (e && e.parameter) || {};
  if (q.review) return reviewPage_(q.review, q.key);
  if (q.show === 'thoughts') return json_({ thoughts: approved_() });
  return json_(stats_());
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return json_({ ok: false }); }
  if (!d || typeof d !== 'object') return json_({ ok: false });
  if (d.website) return json_({ ok: true });            // a box people can't see; only bots fill it in

  const text = clean_(d.text, 1200), name = clean_(d.name, 30).replace(/\s+/g, ' ');
  const on = String(d.on || ''), title = clean_(d.title, 140).replace(/\s+/g, ' ');
  if (text.length < 2 || !/^[\w-]{1,40}$/.test(on)) return json_({ ok: false });

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return json_({ ok: false });
  try {
    const store = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd');
    const [day, sent] = (store.getProperty('count') || '').split(' ');
    const n = day === today ? Number(sent) : 0;
    const held = store.getKeys().filter(k => k.startsWith('t_')).length;
    if (n >= PER_DAY || held >= KEEP || MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, full: true });

    const id = Utilities.getUuid().slice(0, 8), key = Utilities.getUuid();
    store.setProperty('t_' + id, JSON.stringify({ on, title, name, text, key, at: Date.now(), up: false }));
    store.setProperty('count', today + ' ' + (n + 1));
    const link = ScriptApp.getService().getUrl() + '?review=' + id + '&key=' + key;
    MailApp.sendEmail({
      to: INBOX,
      name: 'Rehan’s Thoughts',
      subject: 'New thought on “' + (title || 'your post') + '”',
      body: (name || 'Someone') + ' wrote:\n\n' + text + '\n\n———\nIt’s hidden until you say yes. Read it again and choose here:\n' + link + '\n\nKeep this email. The same link takes it down later.',
    });
    return json_({ ok: true });
  } finally { lock.releaseLock(); }
}

/* ── thoughts ── */
function approved_() {
  const all = PropertiesService.getScriptProperties().getProperties();
  return Object.keys(all).filter(k => k.startsWith('t_')).map(k => JSON.parse(all[k])).filter(t => t.up)
    .sort((a, b) => a.at - b.at).map(t => ({ on: t.on, name: t.name, text: t.text, at: t.at }));
}

function find_(id, key) {
  if (!/^[\w-]{1,20}$/.test(String(id))) return null;
  const raw = PropertiesService.getScriptProperties().getProperty('t_' + id);
  const t = raw && JSON.parse(raw);
  return t && key && t.key === key ? t : null;
}

// The review page's buttons call this. Without the key from the email it does nothing.
function decide(id, key, choice) {
  const t = find_(id, key);
  if (!t) return 'This one is already gone.';
  const store = PropertiesService.getScriptProperties();
  if (choice === 'delete') { store.deleteProperty('t_' + id); return 'Deleted.'; }
  t.up = choice === 'up';
  store.setProperty('t_' + id, JSON.stringify(t));
  return t.up ? 'It’s up on your site.' : 'It’s hidden again.';
}

function reviewPage_(id, key) {
  const t = find_(id, key), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const head = '<base target="_top"><style>body{max-width:560px;margin:40px auto;padding:0 20px;font:18px/1.55 Georgia,serif;color:#16140f}p{white-space:pre-wrap;overflow-wrap:anywhere}small{color:#6f6a5f}button{font:inherit;padding:10px 18px;margin:0 8px 8px 0;border:2px solid #16140f;border-radius:6px;background:#fff;cursor:pointer}#up{background:#249a45;border-color:#249a45;color:#fff}</style>';
  const body = !t ? '<p>This thought is gone, or the link is incomplete.</p>'
    : '<small>On “' + esc(t.title) + '”</small><p>' + esc(t.text) + '</p><p><small>' + esc(t.name || 'No name') + '</small></p><div id="b">'
      + (t.up ? '<button id="down">Hide it</button>' : '<button id="up">Put it on my site</button>') + '<button id="delete">Delete it</button></div><p id="say" role="status"></p>'
      + '<script>document.querySelectorAll("button").forEach(function(b){b.onclick=function(){document.getElementById("b").hidden=true;var s=document.getElementById("say");s.textContent="One second…";google.script.run.withSuccessHandler(function(m){s.textContent=m}).withFailureHandler(function(){s.textContent="That didn’t work. Reload and try again."}).decide('
      + JSON.stringify(String(id)) + ',' + JSON.stringify(t.key) + ',b.id)}})</script>';
  return HtmlService.createHtmlOutput(head + body).setTitle('A thought for you').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ── YouTube ── */
function stats_() {
  const cache = CacheService.getScriptCache(), saved = cache.get('stats');
  if (saved) return JSON.parse(saved);
  const report = YouTubeAnalytics.Reports.query({
    ids: 'channel==' + CHANNEL,
    startDate: STARTED,
    endDate: Utilities.formatDate(new Date(), 'America/Los_Angeles', 'yyyy-MM-dd'),
    metrics: 'views,estimatedMinutesWatched',
  });
  const [views, minutes] = (report.rows && report.rows[0]) || [0, 0];
  const shown = YouTube.Channels.list('statistics', { id: CHANNEL });
  const out = { views: Math.max(views, Number(shown.items[0].statistics.viewCount)), hours: Math.round(minutes / 6) / 10 };
  cache.put('stats', JSON.stringify(out), 1800);
  return out;
}

function clean_(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Run this once from the editor to give permission. It logs the two totals.
function setup() { console.log(stats_(), MailApp.getRemainingDailyQuota()); }
