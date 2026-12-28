/* Sabr ka Phal add-on. Load after scrip.js */

let focusMin = 25;       // remembered in this browser
try { focusMin = Number(localStorage.getItem("sabr_focus")) || 25; } catch (e) {}
let timer = null;        // { g: goalId, end: time }
let resetArmed = null;   // goal id waiting for a second tap
let pickedDue = "";

const myGoal = id => ((mine() || {}).goals || []).find(g => g.id === id);

const clock = () => {
  const s = Math.max(0, Math.ceil((timer.end - Date.now()) / 1000));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

function plan(g) {
  if (!g.due || g.bites >= g.total) return "";

  const today = new Date().setHours(0, 0, 0, 0);
  const days = Math.round((new Date(g.due + "T00:00") - today) / 864e5);
  const left = g.total - g.bites;

  if (days < 0) return "Deadline passed. Bites left: " + left;
  if (days === 0) return "Due today. Bites left: " + left;

  return "Days left: " + days + ". Bites needed per day: " +
    Math.ceil(left / days);
}

/* ---------- RENDER: keep typing, add new controls ---------- */

const baseRender = render;

render = function () {
  const kept = ["nm", "note", "fm", "gt", "gy", "gn", "gd"]
    .map($)
    .filter(Boolean)
    .map(el => ({
      id: el.id,
      value: el.value,
      focus: el === document.activeElement,
      start: el.selectionStart,
      end: el.selectionEnd
    }));

  baseRender();

  // Deadline box in the new goal form
  if ($("plant")) {
    $("plant").insertAdjacentHTML("beforebegin",
      '<input id="gd" type="date" aria-label="Deadline (optional)" title="Deadline (optional)">');
  }

  // Deadline plan and focus button for the selected fruit
  const s = selected();

  if (s) {
    const bar = $("info").querySelector(".bar");
    const text = plan(s.g);

    if (text) bar.insertAdjacentHTML("afterend", '<p class="tag">' + text + "</p>");

    if (s.u === uid) {
      const running = timer && timer.g === s.g.id;
      const off = s.g.bites >= s.g.total || (timer && !running);

      $("reset").insertAdjacentHTML("beforebegin",
        '<input id="fm" type="number" min="1" max="180" value="' + focusMin +
        '" aria-label="Focus minutes" title="Focus minutes" style="width:80px"' +
        (timer ? " disabled" : "") + ">" +
        '<button id="focus"' + (off ? " disabled" : "") + ">" +
        (running ? "Stop timer " + clock() : "Start focus (minutes)") +
        "</button>");

      if (resetArmed === s.g.id) $("reset").textContent = "Tap again to reset";
    }
  }

  kept.forEach(k => {
    const el = $(k.id);
    if (!el) return;

    el.value = k.value;

    if (k.focus) {
      el.focus({ preventScroll: true });
      if (k.start != null) el.setSelectionRange(k.start, k.end);
    }
  });
};

/* ---------- Runs BEFORE your click handler ---------- */

addEventListener("click", e => {
  const id = e.target.id;

  if (id === "plant") pickedDue = $("gd").value;

  if (id === "reset") {
    const s = selected();

    if (resetArmed !== s.g.id) {
      resetArmed = s.g.id;
      e.stopPropagation();   // first tap: do not reset yet
      render();
      return;
    }
  }

  resetArmed = null;
}, true);

/* ---------- Runs AFTER your click handler ---------- */

document.addEventListener("click", e => {
  const id = e.target.id;

  if (e.target.closest(".g") || id === "bite") {
    if ($("note")) $("note").value = "";
  }

  if (id === "plant" && $("gt").value.trim() && mine()) {
    mine().goals[0].due = pickedDue;
    $("gt").value = "";
    $("gd").value = "";
    saveMe();
  }

  if (id === "focus") {
    if (timer) {
      timer = null;
    } else {
      focusMin = Math.max(1, Math.min(180, parseInt($("fm").value) || 25));
      $("fm").value = focusMin;
      try { localStorage.setItem("sabr_focus", focusMin); } catch (err) {}
      timer = { g: selected().g.id, min: focusMin, end: Date.now() + focusMin * 60000 };
    }
    render();
  }
});

/* ---------- TIMER ---------- */

setInterval(() => {
  if (!timer) return;

  const g = myGoal(timer.g);

  // Goal deleted or already finished
  if (!g || g.bites >= g.total) {
    timer = null;
    render();
    return;
  }

  if (Date.now() < timer.end) {
    const s = selected();
    if (s && s.g.id === timer.g && $("focus")) {
      $("focus").textContent = "Stop timer " + clock();
    }
    return;
  }

  const minutes = timer.min;
  timer = null;
  g.bites++;
  g.log = [{ n: minutes + " min focus session", t: Date.now() }, ...(g.log || [])].slice(0, 30);
  saveMe();
  toast("Focus session done. You earned a bite! 🍴");
}, 1000);

/* ---------- Small styles ---------- */

document.head.insertAdjacentHTML("beforeend", `<style>
  button:disabled { opacity: .5; cursor: default; }
  @media (min-width: 701px) {
    .form { grid-template-columns: 2fr 1fr 70px 1.2fr auto; }
  }
</style>`);

render();