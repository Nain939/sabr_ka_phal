/* Sabr ka Phal: welcome screen. Load after tabs.js */

(function () {
  try {
    if (sessionStorage.getItem("sabr_intro")) return;   // once per visit
    sessionStorage.setItem("sabr_intro", "1");
  } catch (e) {}

  // Show the first-time guide after the welcome, not on top of it
  const guideWasOpen = $("guide").open;
  if (guideWasOpen) $("guide").close();

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Up late" : hour < 12 ? "Good morning"
    : hour < 17 ? "Good afternoon" : "Good evening";
  const name = (mine() || {}).name;

  // body circles of the caterpillar, tail first
  const bodyParts = [0, 1, 2, 3].map(i =>
    `<circle class="seg" style="animation-delay:${i * .12}s" cx="${35 + i * 30}" cy="80"
      r="${19 + i}" fill="${i % 2 ? "#8ccf5f" : "#6fbb45"}"/>`).join("");

  document.head.insertAdjacentHTML("beforeend", `<style>
    #intro { position: fixed; inset: 0; z-index: 50; display: flex; flex-direction: column;
      align-items: center; justify-content: center; text-align: center; padding: 20px;
      background: #fff6d8; color: #3a2300; cursor: pointer; transition: opacity .5s; }
    #intro.bye { opacity: 0; pointer-events: none; }
    #intro svg { width: min(280px, 80vw); }
    #intro .seg { animation: crawl .9s ease-in-out infinite; }
    #intro .glass { font-size: 3rem; animation: flip 1.6s ease-in-out infinite; }
    @keyframes crawl { 50% { transform: translateY(-8px); } }
    @keyframes flip { 0%, 40% { transform: rotate(0); } 70%, 100% { transform: rotate(180deg); } }
    @media (prefers-reduced-motion: reduce) { #intro * { animation: none !important; } }
  </style>`);

  document.body.insertAdjacentHTML("beforeend", `
    <div id="intro">
      <svg viewBox="0 0 200 120" aria-hidden="true">
        ${bodyParts}
        <path d="M145 40 q-8-22-18-22 M165 40 q8-22 18-22" fill="none"
          stroke="#3a2300" stroke-width="3" stroke-linecap="round"/>
        <circle cx="127" cy="18" r="5" fill="#d9481c"/>
        <circle cx="183" cy="18" r="5" fill="#d9481c"/>
        <circle cx="155" cy="66" r="31" fill="#9bdb6c"/>
        <circle cx="144" cy="60" r="6" fill="#3a2300"/>
        <circle cx="166" cy="60" r="6" fill="#3a2300"/>
        <circle cx="146" cy="58" r="2" fill="#fff"/>
        <circle cx="168" cy="58" r="2" fill="#fff"/>
        <path d="M145 76 q10 10 20 0" fill="none" stroke="#3a2300"
          stroke-width="3" stroke-linecap="round"/>
        <circle cx="135" cy="73" r="5" fill="#ff8fa3"/>
        <circle cx="175" cy="73" r="5" fill="#ff8fa3"/>
      </svg>
      <h1>${greeting}${name ? ", " + esc(name) : ""}!</h1>
      <p>Good things take a little time.</p>
      <div class="glass" aria-hidden="true">⏳</div>
      <p><small>Tap to start</small></p>
    </div>`);

  let done = false;

  function enter() {
    if (done) return;
    done = true;

    $("intro").classList.add("bye");

    setTimeout(() => {
      $("intro").remove();
      if (guideWasOpen) openGuide();
    }, 500);
  }

  $("intro").addEventListener("click", enter);
  setTimeout(enter, 3500);
})();