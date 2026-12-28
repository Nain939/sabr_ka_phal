/* Sabr ka Phal: companion features. Load after spoil.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  #cv { position: relative; overflow: hidden; }
  #face { position: absolute; left: 50%; width: 110px; transform: translate(-50%,-50%);
    pointer-events: none; filter: drop-shadow(0 0 3px #fff); }
  #bug { position: absolute; right: 18%; bottom: 14%; font-size: 2rem; }
  .fly { position: absolute; width: 5px; height: 5px; border-radius: 50%;
    background: #ffe66d; box-shadow: 0 0 8px 3px #ffe66d; }
  .drop { position: absolute; left: 50%; top: 50%; pointer-events: none; }
  #cv canvas.squish { animation: squish .5s; }
  #cv canvas.wobble { animation: wobble .6s; }
  @keyframes squish { 35% { transform: scale(1.12,.84); } 65% { transform: scale(.94,1.06); } }
  @keyframes wobble { 25% { transform: rotate(7deg); } 60% { transform: rotate(-5deg); } }
  @media (prefers-reduced-motion: reduce) { #cv canvas { animation: none !important; } .drop { display: none; } }
</style>`);

cv.insertAdjacentHTML("beforeend",
  '<svg id="face" viewBox="0 0 100 60"></svg><span id="bug" title="I missed you" hidden>🐛</span>' +
  [[12,20],[80,15],[25,75],[88,60],[60,8]].map(([x,y]) =>
    `<i class="fly" style="left:${x}%;top:${y}%" hidden></i>`).join(""));

document.querySelector(".stage").insertAdjacentHTML("afterend", '<p class="proverb" id="fortune" hidden></p>');
$("orchard").insertAdjacentHTML("afterend", '<section class="sec" id="basket"></section>');

const load = (key, empty) => {
  try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; }
};
const keep = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
};

/* ---------- Face ---------- */

const line = d => `<path d="${d}" fill="none" stroke="#2b1a12" stroke-width="4" stroke-linecap="round"/>`;
const eyes = '<circle cx="28" cy="22" r="6" fill="#2b1a12"/><circle cx="72" cy="22" r="6" fill="#2b1a12"/>';
const cheeks = r => `<g fill="#ff6f91" opacity=".65"><circle cx="14" cy="38" r="${r}"/><circle cx="86" cy="38" r="${r}"/></g>`;

const FACES = {
  sleepy: line("M20 22q8 7 16 0 M64 22q8 7 16 0 M44 42h12"),
  calm: eyes + line("M40 38q10 9 20 0") + cheeks(6),
  happy: line("M20 26q8-10 16 0 M64 26q8-10 16 0 M36 36q14 20 28 0") + cheeks(8),
  focus: eyes + line("M45 42h10 M18 10l18 4 M82 10l-18 4") + cheeks(12),
  worried: eyes + line("M18 12l16-6 M82 12l-16-6 M40 46q10-9 20 0")
};

/* ---------- Fortune, seeds, reactions ---------- */

const LINES = PROV.concat([
  "Why did the orange stop? It ran out of juice.",
  "A watermelon never rushes. Look how big it gets.",
  "You showed up. That is the hard part.",
  "What do you call a sad grape? Nothing, it just lets out a little wine."
]);
const RARE = ["🥭 Golden mango", "✨ Starry grape", "🍓 Moon strawberry", "🍒 Twin cherries"];
let happyUntil = 0;
const seen = {};

function react() {
  happyUntil = Date.now() + 2500;
  const c = ren.domElement;
  c.classList.remove("squish", "wobble");
  void c.offsetWidth;
  c.classList.add("squish");

  for (let i = 0; i < 6; i++) {
    const d = document.createElement("span");
    d.className = "drop";
    d.textContent = "💧";
    cv.appendChild(d);
    d.animate(
      [{ transform: "translate(0,0)" },
       { transform: `translate(${(i - 2.5) * 40}px, ${60 + Math.random() * 50}px)`, opacity: 0 }],
      700);
    setTimeout(() => d.remove(), 680);
  }

  const today = new Date().toDateString();
  if (load("sabr_fortune", {}).day !== today) {
    keep("sabr_fortune", { day: today, text: LINES[Math.floor(Math.random() * LINES.length)] });
  }
}

function fillBasket(goals) {
  const basket = load("sabr_basket", []);
  goals.filter(g => g.bites >= g.total && !basket.some(b => b.id === g.id)).forEach(g => {
    const rare = Math.random() < 1 / 3 ? RARE[Math.floor(Math.random() * RARE.length)] : "";
    basket.push({ id: g.id, title: g.title, icon: (T[g.type] || T.day).e, rare, t: Date.now() });
    keep("sabr_basket", basket);
    if (rare) toast("You got a bonus reward: " + rare);
  });

  const html = "<h2>Finished goals ✅</h2>" + (basket.map(b =>
    `<p>${b.icon} ${esc(b.title)}, ${new Date(b.t).toLocaleDateString()}${b.rare ? ". Bonus reward: " + b.rare : ""}</p>`
  ).join("") || '<p class="empty">Goals you finish will show up here.</p>');

  if ($("basket").dataset.html !== html) {
    $("basket").innerHTML = $("basket").dataset.html = html;
  }
}

/* Tap the fruit to make it wobble */
let downX = 0;
cv.addEventListener("pointerdown", e => { downX = e.clientX; });
cv.addEventListener("pointerup", e => {
  if (Math.abs(e.clientX - downX) > 5) return;
  ren.domElement.classList.remove("squish", "wobble");
  void cv.offsetWidth;
  ren.domElement.classList.add("wobble");
});

/* ---------- Keep everything up to date ---------- */

setInterval(() => {
  const goals = (mine() || {}).goals || [];

  goals.forEach(g => {
    if (g.id in seen && g.bites > seen[g.id]) react();
    seen[g.id] = g.bites;
  });
  if (mine()) fillBasket(goals);

  const s = selected();
  const g = s && s.g;
  const face = $("face");
  face.style.display = g && g.bites < g.total ? "" : "none";

  if (g) {
    const mood = Date.now() < happyUntil ? "happy"
      : daysLate(g) ? "worried"
      : timer && timer.g === g.id ? "focus"
      : g.bites ? "calm" : "sleepy";

    if (face.dataset.mood !== mood) face.innerHTML = FACES[face.dataset.mood = mood];
    face.style.top = 50 + 22 * g.bites / g.total + "%";
  }

  // Caterpillar: no bite for 3 days
  const last = g && ((g.log && g.log[0] && g.log[0].t) || Number(g.id.slice(1)));
  $("bug").hidden = !(g && s.u === uid && g.bites < g.total && Date.now() - last > 3 * 864e5);

  const fortune = load("sabr_fortune", {});
  $("fortune").hidden = fortune.day !== new Date().toDateString();
  $("fortune").textContent = "Today’s fortune: " + fortune.text;

  // Garden follows the real time of day
  const hour = new Date().getHours();
  const night = hour >= 19 || hour < 6;
  const sky = night ? "#1d2547,#3b4a6b" : hour < 11 ? "#ffe3c2,#cfe8c4"
    : hour < 17 ? "#bfe3ff,#cfe8b0" : "#ffb88c,#c9a7d8";

  cv.style.background = `linear-gradient(${sky})`;
  document.querySelectorAll(".fly").forEach(f => { f.hidden = !night; });
}, 300);