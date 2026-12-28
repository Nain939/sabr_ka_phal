/* Sabr ka Phal: deadline calendar and alarm. Load after cute.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  #cal { background: var(--card); border-radius: 16px; padding: 14px; max-width: 420px; }
  #cal .days { display: grid; grid-template-columns: repeat(7,1fr); gap: 4px; text-align: center; margin: 8px 0; }
  #cal .days button { padding: 6px 0; border-radius: 10px; background: var(--bg); color: var(--ink); }
  #cal .days button.due { background: var(--warm); color: #fff; }
  #cal .days button.now { outline: 2px solid var(--btn); }
  #cal .top { display: flex; justify-content: space-between; align-items: center; }
  #cal input { width: auto; }
  #cal #pn { width: 100%; margin-bottom: 8px; }
  #cal .days button { position: relative; }
  #cal .days button.pencil::after { content: ""; position: absolute; inset: -2px 2px;
    border: 2px solid var(--ink); border-radius: 48% 52% 45% 55% / 55% 45% 58% 42%;
    transform: rotate(-8deg); opacity: .7; }
  #cal .days button.studied::before { content: "✓"; position: absolute; top: -4px; right: 2px; font-size: .7rem; }
</style>`);

$("orchard").insertAdjacentHTML("beforebegin", '<section class="sec" id="cal"></section>');

let monthShift = 0;
let picked = "";
let alarmTime = load("sabr_alarm", "18:00");
let audio = null;
const notes = load("sabr_notes", {});

const iso = d => d.getFullYear() + "-" +
  String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");

const pending = () => ((mine() || {}).goals || []).filter(g => g.due && g.bites < g.total);

function drawCalendar() {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + monthShift, 1);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  let cells = ["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => `<small>${d}</small>`).join("") +
    "<span></span>".repeat(first.getDay());

  const studied = new Set(((mine() || {}).goals || [])
    .flatMap(g => (g.log || []).map(l => iso(new Date(l.t)))));

  for (let n = 1; n <= count; n++) {
    const day = iso(new Date(first.getFullYear(), first.getMonth(), n));
    const cls = (pending().some(g => g.due === day) ? "due " : "") + (day === iso(now) ? "now" : "") +
      (notes[day] ? " pencil" : "") + (studied.has(day) ? " studied" : "");
    cells += `<button class="${cls}" data-day="${day}">${n}</button>`;
  }

  // Tapped day, or else the next five deadlines
  const list = pending()
    .filter(g => picked ? g.due === picked : g.due >= iso(now))
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5);

  const html = `
    <div class="top">
      <button class="ghost" data-move="-1" aria-label="Previous month">‹</button>
      <h2>${first.toLocaleDateString([], { month: "long", year: "numeric" })}</h2>
      <button class="ghost" data-move="1" aria-label="Next month">›</button>
    </div>
    <div class="days">${cells}</div>
    ${picked ? `<input id="pn" maxlength="60" data-note="${picked}" value="${esc(notes[picked] || "")}"
      placeholder="✏️ Note for ${picked}">` : ""}
    ${list.map(g => `<p>${esc(g.title)}, ${g.due}
      <button class="ghost" data-ics="${esc(g.id)}">Add to phone calendar</button></p>`).join("")
      || '<p class="empty">No deadlines here.</p>'}
    <label>Alarm time <input type="time" id="at" value="${alarmTime}"></label>`;

  // Do not rebuild while the time is being typed
  if ($("cal").dataset.html !== html && !["at", "pn"].includes((document.activeElement || {}).id)) {
    $("cal").innerHTML = $("cal").dataset.html = html;
  }
}

/* File that phone and computer calendars can open */
function downloadEvent(g) {
  const stamp = g.due.replace(/-/g, "") + "T" + alarmTime.replace(":", "") + "00";
  const title = g.title.replace(/[\\;,]/g, "\\$&");

  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sabr ka Phal//EN",
    "BEGIN:VEVENT", "UID:" + g.id + "@sabrkaphal",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
    "DTSTART:" + stamp, "DURATION:PT30M", "SUMMARY:Due: " + title,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + title, "TRIGGER:-P1D", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + title, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  a.download = "deadline.ics";
  a.click();
}

$("cal").addEventListener("click", e => {
  const t = e.target;
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();

  if (t.dataset.move) { monthShift += Number(t.dataset.move); picked = ""; }
  if (t.dataset.day) picked = picked === t.dataset.day ? "" : t.dataset.day;
  if (t.dataset.ics) downloadEvent(pending().find(g => g.id === t.dataset.ics));

  if (window.Notification && Notification.permission === "default") {
    Notification.requestPermission();
  }
  drawCalendar();
});

$("cal").addEventListener("change", e => {
  if (e.target.id === "pn") {
    const day = e.target.dataset.note;
    const text = e.target.value.trim();
    if (text) notes[day] = text;
    else delete notes[day];
    keep("sabr_notes", notes);
    e.target.blur();
    drawCalendar();
  }

  if (e.target.id === "at" && e.target.value) keep("sabr_alarm", alarmTime = e.target.value);
});

/* Alarm while the page is open: for deadlines today or tomorrow */
function checkAlarm() {
  const now = new Date();
  const today = iso(now);

  if (now.toTimeString().slice(0, 5) < alarmTime || load("sabr_rang", "") === today) return;

  const tomorrow = iso(new Date(now.getTime() + 864e5));
  const soon = pending().filter(g => g.due === today || g.due === tomorrow);
  if (!soon.length) return;

  keep("sabr_rang", today);
  const message = "⏰ Due soon: " + soon.map(g => g.title).join(", ");
  toast(message);

  try {
    if (window.Notification && Notification.permission === "granted") new Notification(message);
  } catch (e) {}

  if (audio) {
    [0, .4, .8].forEach(delay => {
      const beep = audio.createOscillator();
      beep.connect(audio.destination);
      beep.start(audio.currentTime + delay);
      beep.stop(audio.currentTime + delay + .2);
    });
  }
}

drawCalendar();
setInterval(() => { drawCalendar(); checkAlarm(); }, 1000);

/* Every hour while a fruit is spoiling. Quiet from 10 pm to 7 am. */
function checkSpoilAlarm() {
  const hour = new Date().getHours();
  if (hour >= 22 || hour < 7) return;

  const late = pending().filter(g => daysLate(g));
  if (!late.length || Date.now() - load("sabr_spoil_rang", 0) < 36e5) return;

  keep("sabr_spoil_rang", Date.now());
  const message = "🍂 Your fruit is spoiling, eat it fast: " + late.map(g => g.title).join(", ");
  toast(message);

  try {
    if (window.Notification && Notification.permission === "granted") {
      new Notification(message, { tag: "sabr-spoil" });
    }
  } catch (e) {}

  if (audio) {
    const beep = audio.createOscillator();
    beep.connect(audio.destination);
    beep.start();
    beep.stop(audio.currentTime + .3);
  }
}

setInterval(checkSpoilAlarm, 5000);