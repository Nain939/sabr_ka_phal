/* Sabr ka Phal: tabs, Today screen and guide. Load after backup.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  body { padding-bottom: 110px; }
  .toast { bottom: 96px; z-index: 30; }
  #tabs { position: fixed; z-index: 20; left: 0; right: 0; bottom: 0; display: flex; gap: 6px;
    justify-content: center; padding: 10px 8px calc(10px + env(safe-area-inset-bottom, 0px));
    background: var(--card); border-top: 2.5px solid var(--ink); }
  #tabs button { flex: 1; max-width: 160px; padding: 8px 4px; background: var(--card); color: var(--ink); }
  #tabs button.on { background: var(--gold); color: #3a2300; }
  #today li { list-style: none; margin: 8px 0; }
  #today ul { padding: 0; }
  #bigFocus { width: 100%; font-size: 1.2rem; padding: 14px; }
  body[data-tab="today"] :is(#orchard, #basket, #cal, #report, #pad, #backup),
  body[data-tab="goals"] :is(.stage, #fortune, #today, #cal, #report, #pad, #backup),
  body[data-tab="calendar"] :is(#join, .stage, #fortune, #today, #orchard, #basket, #pad, #backup),
  body[data-tab="notes"] :is(#join, .stage, #fortune, #today, #orchard, #basket, #cal, #report)
    { display: none !important; }
  #guide { max-width: 340px; border: 2.5px solid var(--ink); border-radius: 22px;
    background: var(--card); color: var(--ink); text-align: center; padding: 22px; }
  #guide::backdrop { background: rgba(0,0,0,.5); }
</style>`);

document.querySelector(".stage").insertAdjacentHTML("afterend", '<section class="sec" id="today"></section>');

document.body.insertAdjacentHTML("beforeend", `
  <nav id="tabs">
    <button data-tab="today">🌞 Today</button>
    <button data-tab="goals">🌳 Goals</button>
    <button data-tab="calendar">📅 Calendar</button>
    <button data-tab="notes">📒 Notes</button>
  </nav>
  <dialog id="guide"></dialog>`);

/* ---------- Today ---------- */

// Unfinished goals, nearest deadline first
const urgent = () => ((mine() || {}).goals || [])
  .filter(g => g.bites < g.total)
  .sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"))
  .slice(0, 3);

let pickedFirst = false;

function pickUrgent() {
  const g = urgent()[0];
  if (!g) return;

  pickedFirst = true;
  sel = { u: uid, g: g.id };
  render();
}

function drawToday() {
  if (!pickedFirst) pickUrgent();

  const goals = urgent().map(g => `<li><button class="ghost" data-goal="${esc(g.id)}">
    ${sel && sel.g === g.id ? "✓ " : ""}${(T[g.type] || T.day).e} ${esc(g.title)},
    ${Number(g.total - g.bites)} bites left${g.due ? ", due " + esc(g.due) : ""}</button></li>`).join("");

  const tasks = pad.todos.map((t, i) => ({ t, i })).filter(x => !x.t.done).slice(0, 3)
    .map(x => `<li><label><input type="checkbox" data-task="${x.i}" style="width:auto">
      ${esc(x.t.text)}</label></li>`).join("");

  const plant = mine() ? `
    <h2>Plant a new fruit</h2>
    <div class="form">
      <input id="tTitle" maxlength="40" placeholder="New goal, e.g. Learn Python">
      <select id="tType">
        <option value="hour">🍇 1 hour</option>
        <option value="day" selected>🍊 Daily</option>
        <option value="week">🍍 Weekly</option>
        <option value="year">🍉 Yearly</option>
      </select>
      <input id="tBites" value="10" inputmode="numeric" aria-label="Bites">
      <button id="tPlant">Plant 🌱</button>
    </div>` : "<p>Join with your name above, then plant a fruit.</p>";

  const focus = $("focus");
  const label = focus ? focus.textContent.trim() : "Start focus";

  const html = `
    <button id="bigFocus" class="bite"></button>
    <h2>Choose a goal for today</h2>
    <ul>${goals || "<li>No goals waiting. Plant one below 🌱</li>"}</ul>
    ${plant}
    ${tasks ? "<h2>Tasks</h2><ul>" + tasks + "</ul>" : ""}`;

  if ($("today").dataset.html !== html) {
    const typed = ["tTitle","tType","tBites"].map(id => [id, $(id)?.value]);
    $("today").innerHTML = $("today").dataset.html = html;
    typed.forEach(([id, v]) => {
      if (v !== undefined && $(id)) $(id).value = v;
    });
  }

  // Updated on its own so the list is not rebuilt every second
  $("bigFocus").textContent = "⏱️ " + label;
  $("bigFocus").disabled = !focus || focus.disabled;
}

function plantToday() {
  const title = $("tTitle").value.trim();
  if (!title) return toast("Name your goal first");

  const wanted = parseInt($("tBites").value) || 10;
  const g = {
    id: "g" + Date.now(),
    title,
    type: $("tType").value,
    total: Math.max(1, Math.min(100, wanted)),
    bites: 0,
    log: []
  };

  $("tTitle").value = "";
  mine().goals = [g, ...(mine().goals || [])];
  sel = { u: uid, g: g.id };
  pickedFirst = true;
  saveMe();
  toast("🌱 Planted " + title + (wanted > 100 ? " (limit is 100 bites)" : ""));
}

$("today").addEventListener("click", e => {
  const t = e.target;

  if (t.id === "bigFocus") $("focus").click();
  if (t.id === "tPlant") plantToday();

  if (t.dataset.goal) {
    sel = { u: uid, g: t.dataset.goal };
    render();
    scrollTo({ top: 0, behavior: "smooth" });
  }

  drawToday();
});

$("today").addEventListener("change", e => {
  if (!e.target.dataset.task) return;

  pad.todos[e.target.dataset.task].done = true;
  savePad();
  drawToday();
});

/* ---------- Tabs ---------- */

function openTab(name, keepFruit) {
  document.body.dataset.tab = name;

  document.querySelectorAll("#tabs button").forEach(b => {
    b.classList.toggle("on", b.dataset.tab === name);
  });

  if (name === "today" && !keepFruit) pickUrgent();
  resize();
  scrollTo(0, 0);
}

$("tabs").addEventListener("click", e => {
  if (e.target.dataset.tab) openTab(e.target.dataset.tab);
});

// Tapping a goal card opens that fruit on the Today tab
document.addEventListener("click", e => {
  if (e.target.closest(".g") && document.body.dataset.tab === "goals") {
    openTab("today", true);
    drawToday();
  }
});

/* ---------- First-time guide ---------- */

const STEPS = [
  ["🌱", "Plant a goal", "Open Goals, name your goal and choose how many bites it needs."],
  ["🍴", "Take a bite", "Finished some work? Take a bite, or run the focus timer to earn one."],
  ["⏰", "Beat the deadline", "Finish on time. A late fruit slowly spoils, but you can still save it."]
];
let step = 0;

function showStep() {
  const [icon, title, text] = STEPS[step];

  $("guide").innerHTML = `<h1>${icon}</h1><h2>${title}</h2><p>${text}</p>
    <p class="tag">Step ${step + 1} of 3</p>
    <button id="next">${step < 2 ? "Next" : "Let’s start"}</button>`;
}

function openGuide() {
  step = 0;
  showStep();
  $("guide").showModal();
}

$("guide").addEventListener("click", e => {
  if (e.target.id !== "next") return;

  if (++step < STEPS.length) showStep();
  else $("guide").close();
});

$("guide").addEventListener("close", () => keep("sabr_guide", true));

$("sync").insertAdjacentHTML("afterend", '<button id="help" aria-label="How it works">?</button>');
$("help").addEventListener("click", openGuide);

openTab("today");
drawToday();
setInterval(drawToday, 1000);

if (!load("sabr_guide", false)) openGuide();