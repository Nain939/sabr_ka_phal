
/* =========================================
   SABR KA PHAL
   Progress Tracker
========================================= */

/* ---------- FRUIT TYPES ---------- */

const T = {
  hour: {
    e: "🍇",
    l: "1 hour",
    skin: [.42, .2, .6],
    flesh: [.82, .76, .5],
    s: [.9, 1.05, .9]
  },

  day: {
    e: "🍊",
    l: "Daily",
    skin: [.95, .5, .1],
    flesh: [1, .75, .3],
    s: [1, .95, 1]
  },

  week: {
    e: "🍍",
    l: "Weekly",
    skin: [.9, .65, .2],
    flesh: [1, .95, .6],
    s: [.8, 1.15, .8]
  },

  year: {
    e: "🍉",
    l: "Yearly",
    skin: [.16, .45, .25],
    flesh: [.9, .2, .25],
    s: [1.15, .95, 1]
  }
};

const PROV = [
  "Sabr ka phal meetha hota hai.",
  "Boond boond se sagar banta hai.",
  "Chhote kadam hi badi manzil tak le jaate hain.",
  "Consistency is the sunlight that ripens effort.",
  "Every small bite shrinks the mountain ahead."
];


/* ---------- HELPERS ---------- */

const $ = id => document.getElementById(id);

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c])
);

const pct = g =>
  Math.min(100, Math.round(g.bites / g.total * 100));

let db = null;
let uid = null;
let players = new Map();
let sel = null;
let armed = false;

const mine = () => players.get(uid) || null;


/* ---------- TOAST ---------- */

function toast(message) {
  const t = $("toast");

  t.textContent = message;
  t.classList.add("on");

  clearTimeout(t._t);

  t._t = setTimeout(() => {
    t.classList.remove("on");
  }, 2800);
}


/* ---------- STORAGE ---------- */

function saveMe() {
  const d = mine();

  if (!d) return;

  d.at = Date.now();

  if (db) {
    db.doc("players/" + uid).set(d)
      .catch(e => {
        toast("Couldn't save: " + (e.message || "error"));
      });
  } else {
    try {
      localStorage.setItem(
        "sabr_local",
        JSON.stringify(d)
      );
    } catch(e) {
      toast("Couldn't save your progress.");
    }
  }

  render();
}


async function init() {
  let u = null;
  let d = null;

  try {
    if (window.claude) {
      [u, d] = await Promise.race([
        Promise.all([
          claude.use("user"),
          claude.use("db")
        ]),

        new Promise(resolve => {
          setTimeout(() => resolve([null, null]), 10000);
        })
      ]);
    }
  } catch(e) {}

  if (d && u) {
    uid = await u.id();

    if (uid) {
      db = d;

      $("sync").textContent = "Shared orchard";

      db.collection("players").onSnapshot(snapshot => {
        players = new Map();

        snapshot.docs.forEach(doc => {
          players.set(doc.id, doc.data());
        });

        render();
      }, error => {
        $("sync").textContent = "Sync problem";
        toast("Sync error: " + (error.message || ""));
      });

      return;
    }
  }

  uid = "local";

  $("sync").textContent = "Offline (this browser only)";

  try {
    const saved = localStorage.getItem("sabr_local");

    if (saved) {
      players.set(uid, JSON.parse(saved));
    }
  } catch(e) {}

  render();
}


/* =========================================
   3D FRUIT
========================================= */

const cv = $("cv");

const ren = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

ren.setPixelRatio(Math.min(window.devicePixelRatio, 2));

cv.appendChild(ren.domElement);


const scene = new THREE.Scene();

const cam = new THREE.PerspectiveCamera(
  40,
  1,
  .1,
  50
);

cam.position.set(0, .6, 4.6);
cam.lookAt(0, 0, 0);


/* ---------- FRUIT MATERIAL ---------- */

const mat = new THREE.ShaderMaterial({

  side: THREE.DoubleSide,

  uniforms: {
    p: { value: 0 },

    skin: {
      value: new THREE.Vector3(.95, .5, .1)
    },

    flesh: {
      value: new THREE.Vector3(1, .75, .3)
    }
  },


  /* VERTEX SHADER */

  vertexShader: `
    varying vec3 vP;
    varying vec3 vN;

    void main() {
      vP = position;
      vN = normalMatrix * normal;

      gl_Position =
        projectionMatrix *
        modelViewMatrix *
        vec4(position, 1.0);
    }
  `,


  /* FRAGMENT SHADER */

  fragmentShader: `
    uniform float p;

    uniform vec3 skin;
    uniform vec3 flesh;

    varying vec3 vP;
    varying vec3 vN;

    void main() {

      vec3 n = normalize(vN);

      if (!gl_FrontFacing) {
        n = -n;
      }

      float light = 0.4 + 0.6 * max(
        dot(n, normalize(vec3(.5, .8, .6))),
        0.0
      );

      vec3 color = skin;

      /*
        PROGRESSIVE EATING EDGE

        p = 0 means whole fruit
        p = 1 means completely eaten
      */

      float biteWave =
        0.11 * sin(vP.x * 18.0 + p * 2.0);

      float edge =
        mix(1.12, -1.12, p) + biteWave;


      /*
        Remove the part above the eating edge.
      */

      if (vP.y > edge) {
        discard;
      }


      /*
        Give the eating edge a flesh-coloured rim.
      */

      if (vP.y > edge - 0.045) {
        color = mix(
          flesh,
          skin,
          smoothstep(edge - 0.045, edge, vP.y)
        );
      }


      /*
        Soft highlight
      */

      float shine = pow(
        max(
          dot(n, normalize(vec3(.3, .6, 1.0))),
          0.0
        ),
        24.0
      ) * 0.25;

      color += shine;

      gl_FragColor = vec4(color * light, 1.0);
    }
  `
});


/* ---------- FRUIT OBJECTS ---------- */

const fruit = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.SphereGeometry(1, 64, 48),
  mat
);

const stem = new THREE.Mesh(
  new THREE.CylinderGeometry(.04, .05, .35, 8),

  new THREE.MeshBasicMaterial({
    color: 0x5a3a1e
  })
);

stem.position.y = 1.05;

fruit.add(body, stem);

scene.add(fruit);

fruit.rotation.x = .25;


/* ---------- ROTATION ---------- */

let shown = 0;
let target = 0;

let drag = false;
let lx = 0;
let spin = 0;

cv.addEventListener("pointerdown", e => {
  drag = true;
  lx = e.clientX;
});

addEventListener("pointerup", () => {
  drag = false;
});

addEventListener("pointermove", e => {
  if (drag) {
    spin += (e.clientX - lx) * .012;
    lx = e.clientX;
  }
});


/* ---------- RESPONSIVE CANVAS ---------- */

function resize() {
  const w = cv.clientWidth;
  const h = cv.clientHeight;

  if (!w || !h) return;

  ren.setSize(w, h, false);

  cam.aspect = w / h;
  cam.updateProjectionMatrix();
}

addEventListener("resize", resize);

resize();


/* ---------- ANIMATION LOOP ---------- */

(function loop() {

  // Smooth progress animation
  shown += (target - shown) * .08;

  if (Math.abs(target - shown) < .001) {
    shown = target;
  }

  mat.uniforms.p.value = shown;

  // Hide the stem as the fruit gets eaten
  stem.visible = shown < .98;

  // Automatic rotation
  if (!drag) {
    spin += .006;
  }

  fruit.rotation.y = spin;

  ren.render(scene, cam);

  requestAnimationFrame(loop);

})();


/* =========================================
   UI AND ORCHARD
========================================= */


/* ---------- SELECTED GOAL ---------- */

function selected() {

  if (sel) {
    const d = players.get(sel.u);

    const g = d &&
      (d.goals || []).find(x => x.id === sel.g);

    if (g) {
      return {
        d,
        g,
        u: sel.u
      };
    }
  }

  const order = [...players.keys()].sort((a, b) =>
    a === uid ? -1 :
    b === uid ? 1 :
    0
  );

  for (const u of order) {

    const g = (
      (players.get(u) || {}).goals || []
    )[0];

    if (g) {
      sel = {
        u,
        g: g.id
      };

      return {
        d: players.get(u),
        g,
        u
      };
    }
  }

  return null;
}


/* ---------- RENDER ---------- */

function render() {

  resize();

  const d = mine();


  /* JOIN SECTION */

  $("join").innerHTML = d ? "" : `
    <div class="join">

      <h2>Join the orchard 🌳</h2>

      <p class="tag">
        Pick a name your friends will see.
        You'll only ever edit your own fruits.
      </p>

      <div class="row">
        <input id="nm" maxlength="24"
          placeholder="Your name">

        <button id="go">Join</button>
      </div>

    </div>
  `;


  const s = selected();
  const info = $("info");


  /* EMPTY STATE */

  if (!s) {

    target = 0;

    mat.uniforms.p.value = 0;

    info.innerHTML = `
      <p class="empty">
        No fruits yet.
        ${
          d
            ? "Plant your first goal below 🌱"
            : "Join first, then plant a goal."
        }
      </p>
    `;

  } else {

    const { g } = s;

    const m = T[g.type] || T.day;

    const own = s.u === uid;

    const done = g.bites >= g.total;


    /* UPDATE FRUIT */

    mat.uniforms.skin.value.set(...m.skin);

    mat.uniforms.flesh.value.set(...m.flesh);

    body.scale.set(...m.s);

    target = Math.min(
      1,
      Math.max(0, g.bites / g.total)
    );


    /* GOAL INFORMATION */

    info.innerHTML = `

      <div class="who">
        ${esc(s.d.name)}
        ${own ? "(you)" : ""}
        · ${m.e} ${m.l}
      </div>

      <h2>${esc(g.title)}</h2>

      <p class="tag">
        ${g.bites} of ${g.total} bites
        · ${pct(g)}%

        ${done ? " · 🎉 Fully eaten!" : ""}
      </p>

      <div class="bar">
        <i style="width:${pct(g)}%"></i>
      </div>

      <div class="proverb">
        ${esc(PROV[g.bites % PROV.length])}
      </div>


      ${
        own
          ? `

            <div class="row">

              <input
                id="note"
                maxlength="60"
                placeholder="What did you finish? (optional)"
              >

              <button
                class="bite"
                id="bite"
                ${done ? "disabled" : ""}
              >
                🍴 Take a bite
              </button>

            </div>

            <div class="row">

              <button class="ghost" id="reset">
                Reset
              </button>

              <button class="danger" id="del">
                ${
                  armed
                    ? "Tap again to delete"
                    : "Delete goal"
                }
              </button>

            </div>

          `
          : `

            <p class="empty">
              Viewing ${esc(s.d.name)}'s fruit.
              Only they can take bites.
            </p>

          `
      }


      <ul class="log">

        ${(g.log || []).slice(0, 5).map(l => `

          <li>
            <span>🍴 ${esc(l.n)}</span>

            <span>
              ${new Date(l.t).toLocaleDateString(
                [],
                {
                  month: "short",
                  day: "numeric"
                }
              )}
            </span>
          </li>

        `).join("")}

      </ul>

    `;
  }


  /* ---------- ORCHARD CARDS ---------- */

  const order = [...players.keys()].sort((a, b) =>
    a === uid ? -1 :
    b === uid ? 1 :
    String(players.get(a).name).localeCompare(
      String(players.get(b).name)
    )
  );

  let h = "";


  order.forEach(u => {

    const p = players.get(u);

    const gs = p.goals || [];

    const own = u === uid;

    h += `

      <div class="sec">

        <h2>
          ${esc(p.name)}
          ${own ? "(you)" : ""}

          <small>
            ${gs.length} fruit${gs.length === 1 ? "" : "s"}
          </small>
        </h2>

        <div class="cards">

          ${
            gs.map(g => {

              const m = T[g.type] || T.day;

              return `

                <div
                  class="g ${
                    sel &&
                    sel.u === u &&
                    sel.g === g.id
                      ? "sel"
                      : ""
                  } ${
                    g.bites >= g.total ? "done" : ""
                  }"

                  data-u="${esc(u)}"
                  data-g="${esc(g.id)}"
                >

                  ${m.e}

                  <span>${m.l}</span>

                  <b>${esc(g.title)}</b>

                  <div class="bar">
                    <i style="width:${pct(g)}%"></i>
                  </div>

                  <span>
                    ${pct(g)}% · ${g.bites}/${g.total}
                  </span>

                </div>

              `;

            }).join("") ||

            `<p class="empty">Nothing planted yet.</p>`
          }

        </div>

    `;


    /* NEW GOAL FORM */

    if (own) {

      h += `

        <div class="form">

          <input
            id="gt"
            maxlength="40"
            placeholder="New goal, e.g. Learn Python"
          >

          <select id="gy">

            <option value="hour">🍇 1 hour</option>

            <option value="day" selected>
              🍊 Daily
            </option>

            <option value="week">
              🍍 Weekly
            </option>

            <option value="year">
              🍉 Yearly
            </option>

          </select>

          <input
            id="gn"
            value="10"
            inputmode="numeric"
            aria-label="Bites"
          >

          <button id="plant">
            Plant 🌱
          </button>

        </div>

      `;
    }

    h += `</div>`;

  });


  if (!order.length) {
    h = `<p class="empty">Nobody has joined yet.</p>`;
  }

  $("orchard").innerHTML = h;

}


/* =========================================
   INTERACTIONS
========================================= */

document.addEventListener("click", e => {

  const t = e.target;

  if (!(t instanceof Element)) return;


  /* SELECT FRUIT */

  const c = t.closest(".g");

  if (c) {

    sel = {
      u: c.dataset.u,
      g: c.dataset.g
    };

    armed = false;

    render();

    scrollTo({
      top: 0,
      behavior: "smooth"
    });

    return;
  }


  const d = mine();


  /* JOIN */

  if (t.id === "go") {

    const n = $("nm").value.trim();

    if (!n) return;

    players.set(uid, {
      name: n,
      goals: []
    });

    saveMe();

    return;
  }


  if (!d) return;


  /* PLANT GOAL */

  if (t.id === "plant") {

    const ti = $("gt").value.trim();

    if (!ti) return;

    const g = {

      id: "g" + Date.now(),

      title: ti,

      type: $("gy").value,

      total: Math.max(
        1,
        Math.min(
          100,
          parseInt($("gn").value) || 10
        )
      ),

      bites: 0,

      log: []

    };

    d.goals = [
      g,
      ...(d.goals || [])
    ];

    sel = {
      u: uid,
      g: g.id
    };

    armed = false;

    saveMe();

    toast("🌱 Planted “" + ti + "”");

    return;
  }


  /* CHECK SELECTED GOAL */

  const s = selected();

  if (!s || s.u !== uid) return;

  const g = s.g;


  /* TAKE A BITE */

  if (t.id === "bite" && g.bites < g.total) {

    g.bites++;

    const note = $("note").value.trim();

    g.log = [

      {
        n: note || "Bite #" + g.bites,
        t: Date.now()
      },

      ...(g.log || [])

    ].slice(0, 30);

    saveMe();

    toast(
      g.bites >= g.total
        ? "🎉 Sabr ka phal meetha hota hai!"
        : "😋 " + PROV[g.bites % PROV.length]
    );

  }


  /* RESET */

  else if (t.id === "reset") {

    g.bites = 0;

    g.log = [];

    armed = false;

    saveMe();

    toast("Fruit restored! 🌱");

  }


  /* DELETE */

  else if (t.id === "del") {

    if (!armed) {

      armed = true;

      render();

      return;
    }

    d.goals = d.goals.filter(
      x => x.id !== g.id
    );

    sel = null;

    armed = false;

    saveMe();

    toast("Goal removed.");

  }

});


/* ---------- START ---------- */

init();
