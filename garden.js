/* Sabr ka Phal: basket garden on the Goals tab. Load after tabs.js */

document.head.insertAdjacentHTML("beforeend", `<style>
  body:not([data-tab="goals"]) #garden { display: none; }
  #garden { margin-bottom: 26px; padding-top: 16px; border-radius: 16px; text-align: center;
    background: linear-gradient(#d9efff 0 60%, #cfe8b8 60%); color: #2b2a22; }
  #garden .fruits { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end;
    gap: 6px; padding: 0 8px; margin-bottom: -18px; position: relative; }
  body #garden button { width: 112px; padding: 0; background: none; border: 0; box-shadow: none;
    color: inherit; display: flex; flex-direction: column; align-items: center; }
  #garden .cloud { position: relative; background: #fff; border-radius: 40% / 50%; padding: 8px 10px;
    margin-bottom: 14px; font-size: .75rem; line-height: 1.25; width: 100%; overflow-wrap: anywhere; }
  #garden .cloud::after { content: ""; position: absolute; left: 50%; bottom: -10px; width: 9px;
    height: 9px; border-radius: 50%; background: #fff; }
  #garden svg.fruit { width: 72px; height: 72px; }
  #garden svg.basket { display: block; width: 100%; height: 90px; position: relative;
    pointer-events: none; }
</style>`);

$("orchard").insertAdjacentHTML("beforebegin", '<section id="garden" aria-label="My fruit basket"></section>');

/* Small drawings of the four fruits */
const PICS = {
  hour: '<g fill="#7b3894"><circle cx="24" cy="28" r="11"/><circle cx="46" cy="28" r="11"/>' +
    '<circle cx="35" cy="34" r="11"/><circle cx="28" cy="46" r="11"/><circle cx="43" cy="46" r="11"/>' +
    '<circle cx="35" cy="59" r="11"/></g><path d="M35 20v-12" stroke="#5a3a1e" stroke-width="4"/>',
  day: '<circle cx="36" cy="42" r="27" fill="#f48a1f"/><path d="M36 16v-8" stroke="#5a3a1e" stroke-width="4"/>' +
    '<ellipse cx="47" cy="13" rx="11" ry="5" fill="#4d8b31"/>',
  week: '<path d="M36 26L22 6l12 8 2-13 3 13 11-8-13 20z" fill="#3f7a2e"/>' +
    '<ellipse cx="36" cy="47" rx="21" ry="24" fill="#e8a923"/>' +
    '<path d="M20 34l32 30M26 27l30 28M52 34L20 64M46 27L16 55" stroke="#8a5d10" stroke-width="1.5"/>',
  year: '<ellipse cx="36" cy="42" rx="31" ry="26" fill="#2c7a3f"/>' +
    '<path d="M22 19q-12 23 0 46M36 16q-9 26 0 52M50 19q12 23 0 46" fill="none" stroke="#15482a" stroke-width="5"/>'
};

const BASKET = '<svg class="basket" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">' +
  '<path d="M14 12h272l-24 72H38z" fill="#b97a3d"/>' +
  '<path d="M22 32h256M28 50h244M34 68h232M60 14l8 68M100 14l5 68M150 14v68M200 14l-5 68M240 14l-8 68"' +
  ' stroke="#8a5526" stroke-width="3" fill="none"/>' +
  '<rect x="6" y="6" width="288" height="14" rx="7" fill="#d29a58"/></svg>';

function drawGarden() {
  const goals = (mine() || {}).goals || [];

  const fruits = goals.map(g => `
    <button data-garden="${esc(g.id)}">
      <span class="cloud">${esc(g.title)}<br><b>${g.bites >= g.total ? "Done ✓" : pct(g) + "%"}</b></span>
      <svg class="fruit" viewBox="0 0 72 72" aria-hidden="true">${PICS[g.type] || PICS.day}</svg>
    </button>`).join("");

  const html = `<div class="fruits">${fruits || "<p>Add a goal to put a fruit in your basket.</p>"}</div>${BASKET}`;

  if ($("garden").dataset.html !== html) {
    $("garden").innerHTML = $("garden").dataset.html = html;
  }
}

$("garden").addEventListener("click", e => {
  const b = e.target.closest("[data-garden]");
  if (!b) return;

  sel = { u: uid, g: b.dataset.garden };
  render();
  openTab("today", true);
  drawToday();
});

drawGarden();
setInterval(drawGarden, 500);