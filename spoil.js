/* Sabr ka Phal: late fruits slowly spoil. Load after fruits.js */

const rot = { value: 0 };
solid.uniforms.rot = rot;

solid.fragmentShader = solid.fragmentShader
  .replace("uniform float p, kind;", `uniform float p, kind, rot;

    // smooth noise, so spots look soft and round
    float blotch(vec3 q) {
      vec3 i = floor(q), f = fract(q);
      f = f * f * (3.0 - 2.0 * f);
      float n = 0.0;
      for (int k = 0; k < 8; k++) {
        vec3 o = vec3(mod(float(k), 2.0), mod(float(k / 2), 2.0), float(k / 4));
        vec3 w = mix(1.0 - f, f, o);
        n += w.x * w.y * w.z * fract(sin(dot(i + o, vec3(12.9, 78.2, 37.7))) * 4375.85);
      }
      return n;
    }`)
  .replace("float light = .45", `
      float patchy = blotch(vP * 4.0) * .75 + blotch(vP * 13.0) * .25;
      float spot = smoothstep(.78 - rot * .4, .86 - rot * .4, patchy) * step(.01, rot);
      color = mix(color, vec3(dot(color, vec3(.33))), rot * .45);     // dull
      color = mix(color, vec3(.24, .13, .05), spot * .9);             // brown patches
      n = normalize(n + (blotch(vP * 9.0) - .5) * rot * rot * 1.2);   // wrinkles
      shine *= 1.0 - rot;
      float light = .45`);
solid.needsUpdate = true;

const dayStart = () => new Date().setHours(0, 0, 0, 0);

function daysLate(g) {
  if (!g.due) return 0;
  return Math.max(0, Math.round((dayStart() - new Date(g.due + "T00:00")) / 864e5));
}

/* 0 = fresh, .9 = shrivelled. Each late bite heals a little. */
function spoil(g) {
  const late = daysLate(g);
  if (!late || g.bites >= g.total) return 0;

  const stage = late <= 2 ? .25 : late <= 6 ? .55 : .9;
  const deadline = new Date(g.due + "T23:59:59").getTime();
  const lateBites = (g.log || []).filter(l => l.t > deadline).length;

  return Math.max(0, stage - lateBites * .1);
}

const renderBeforeSpoil = render;

render = function () {
  const old = $("nd") ? $("nd").value : "";

  renderBeforeSpoil();

  const s = selected();
  rot.value = s ? spoil(s.g) : 0;
  grapeMat.color.set(0x6b2a86).lerp(new THREE.Color(0x4a3218), rot.value);
  bunch.children.forEach(x => x.scale.setScalar(1 - rot.value * .3));

  if (!s) return;

  const g = s.g;
  body.scale.multiplyScalar(1 - rot.value * .12);

  let text = g.moved ? "Date moved once. " : "";

  if (daysLate(g)) {
    const done = g.bites >= g.total;
    const lastBite = g.log && g.log[0];
    const late = done && lastBite && lastBite.t > new Date(g.due + "T23:59:59").getTime();

    if (late) text += "Late, but done. 🌾";
    else if (!done) text += "Still good. One bite today?";
  }

  const bar = $("info").querySelector(".bar");
  if (text) bar.insertAdjacentHTML("afterend", '<p class="tag">' + text + "</p>");

  if (s.u === uid && daysLate(g) && g.bites < g.total && !g.moved) {
    $("info").querySelector(".proverb").insertAdjacentHTML("afterend",
      '<div class="row"><input id="nd" type="date" aria-label="New date">' +
      '<button class="ghost" id="newdate">Set new date (once)</button></div>');
    $("nd").value = old;
  }
};

document.addEventListener("click", e => {
  if (e.target.id !== "newdate") return;

  const s = selected();
  const value = $("nd").value;

  if (!value || new Date(value + "T00:00") < dayStart()) {
    toast("Pick today or a later date.");
    return;
  }

  s.g.due = value;
  s.g.moved = true;
  saveMe();
});

render();