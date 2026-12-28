/* Sabr ka Phal: weekly report card. Load after notes.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  #report canvas { width: 100%; max-width: 360px; height: auto; display: block;
    border-radius: 18px; margin-bottom: 10px; }
</style>`);

$("cal").insertAdjacentHTML("beforebegin", `
  <section class="sec" id="report">
    <h2>My week 🌟</h2>
    <canvas width="720" height="900" role="img"></canvas>
    <button id="share">Share my week</button>
  </section>`);

const card = $("report").querySelector("canvas");

/* Own history, because each goal's log keeps only 30 entries */
const history = load("sabr_history", {});
let lastCard = "";

function collect() {
  ((mine() || {}).goals || []).forEach(g => (g.log || []).forEach(l => {
    const key = g.id + "_" + l.t;
    if (history[key]) return;

    const focus = /^(\d+) min focus session$/.exec(l.n);
    history[key] = { t: l.t, min: focus ? Number(focus[1]) : 0 };
    keep("sabr_history", history);
  }));
}

function weekStats() {
  const days = [];

  for (let back = 6; back >= 0; back--) {
    const d = new Date();
    d.setDate(d.getDate() - back);
    days.push({ date: d, key: d.toDateString(), bites: 0, min: 0 });
  }

  Object.values(history).forEach(h => {
    const day = days.find(d => d.key === new Date(h.t).toDateString());
    if (day) { day.bites++; day.min += h.min; }
  });

  return days;
}

function drawReport() {
  const days = weekStats();
  const name = (mine() || {}).name || "Me";
  const stamp = name + JSON.stringify(days.map(d => [d.key, d.bites, d.min]));
  if (stamp === lastCard) return;
  lastCard = stamp;

  const bites = days.reduce((n, d) => n + d.bites, 0);
  const minutes = days.reduce((n, d) => n + d.min, 0);
  const best = days.reduce((a, b) => (b.bites > a.bites ? b : a));
  const active = days.filter(d => d.bites).length;
  const c = card.getContext("2d");

  const write = (text, y, size, x = 360) => {
    c.font = "800 " + size + "px 'Baloo 2', system-ui, sans-serif";
    c.fillText(text, x, y, 660);
  };

  c.fillStyle = "#fff1a8";
  c.fillRect(0, 0, 720, 900);
  c.fillStyle = "#23305c";
  c.textAlign = "center";

  write("🥭 Sabr ka Phal", 90, 54);
  write(name + "’s week", 150, 36);
  write("🍴 " + bites + (bites === 1 ? " bite" : " bites"), 260, 64);
  write("⏱️ " + minutes + " focus minutes", 340, 44);
  write("📅 " + active + " of 7 days", 410, 44);
  write(bites ? "Best day: " + best.date.toLocaleDateString([], { weekday: "long" })
    : "A fresh week is waiting 🌱", 480, 40);

  const top = Math.max(1, best.bites);

  days.forEach((d, i) => {
    const x = 84 + i * 92;
    const h = 8 + 220 * d.bites / top;
    c.fillStyle = d.bites && d.bites === best.bites ? "#d9481c" : "#2b8a5e";
    c.fillRect(x - 28, 780 - h, 56, h);
    c.fillStyle = "#23305c";
    write(d.date.toLocaleDateString([], { weekday: "narrow" }), 830, 32, x);
  });

  card.setAttribute("aria-label",
    `${bites} bites and ${minutes} focus minutes in the last 7 days`);
}

$("share").addEventListener("click", () => {
  card.toBlob(async blob => {
    const file = new File([blob], "my-week.png", { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "My week" });
      } catch (e) {}       // closed the share menu
      return;
    }

    // No share menu here: save the picture instead
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    toast("Saved as a picture. Send it to your friends!");
  });
});

setInterval(() => { collect(); drawReport(); }, 1000);
document.fonts.ready.then(() => { lastCard = ""; drawReport(); });