/* Sabr ka Phal: solid, textured fruits. Load after extra.js */

const camL = { value: new THREE.Vector3() };
const kind = { value: 1 };   // 1 orange, 2 pineapple, 3 watermelon

const solid = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { p: mat.uniforms.p, kind, camL },
  vertexShader: mat.vertexShader,
  fragmentShader: `
    uniform float p, kind;
    uniform vec3 camL;
    uniform mat3 normalMatrix;
    varying vec3 vP;
    varying vec3 vN;

    float noise(vec3 q) {
      return fract(sin(dot(q, vec3(12.9, 78.2, 37.7))) * 43758.5);
    }

    // scalloped edge, like teeth marks
    float edge(vec3 q) {
      return mix(1.2, -1.15, p)
        + .09 * (abs(sin(q.x * 8.0)) + abs(sin(q.z * 8.0))) - .09;
    }

    vec3 skinColor(vec3 q) {
      float a = atan(q.z, q.x);
      if (kind < 1.5) {                      // orange pores
        return vec3(.96, .48, .04) - .09 * step(.72, noise(floor(q * 38.0)));
      }
      if (kind < 2.5) {                      // pineapple diamonds
        vec2 d = abs(fract(vec2(a * 2.2 + q.y * 3.5, a * 2.2 - q.y * 3.5)) - .5);
        vec3 c = mix(vec3(.93, .66, .12), vec3(.48, .32, .07),
                     smoothstep(.34, .5, max(d.x, d.y)));
        return mix(vec3(.3, .2, .05), c, smoothstep(.03, .12, length(d)));
      }
      float s = sin(a * 11.0 + sin(q.y * 14.0) * .7); // watermelon stripes
      return mix(vec3(.32, .56, .18), vec3(.04, .22, .07),
                 smoothstep(-.2, .4, s));
    }

    vec3 fleshColor(vec3 q) {
      // r is 0 at the centre of the cut face and 1 at the skin
      float r = length(q.xz) / sqrt(max(1.0 - q.y * q.y, .001));
      float a = atan(q.z, q.x);
      float grain = noise(floor(q * 45.0)) * .08;
      vec3 c;
      if (kind < 1.5) {                      // segments and pith
        c = vec3(1.0, .62, .08) + grain;
        float wall = smoothstep(.9, .98, abs(cos(a * 5.0)));
        c = mix(c, vec3(1.0, .9, .68), max(wall, step(r, .12)));
        if (r > .88) c = vec3(1.0, .91, .72);
      } else if (kind < 2.5) {               // fibres and core
        c = vec3(1.0, .84, .25) + grain + .07 * sin(a * 40.0);
        if (r < .22) c = vec3(.98, .9, .55);
      } else {                               // red flesh, seeds, rind
        c = vec3(.91, .15, .18) + grain;
        vec2 seed = vec2(fract(a * 1.9) - .5, (r - .55) * 6.0);
        if (length(seed) < .28) c = vec3(.1, .05, .03);
        c = mix(c, vec3(.93, .94, .76), smoothstep(.78, .86, r));
      }
      if (r > .94) c = skinColor(q);
      return c;
    }

    void main() {
      if (vP.y > edge(vP)) discard;

      vec3 n = normalize(vN);
      vec3 color;
      float shine = .3;

      if (gl_FrontFacing) {
        color = skinColor(vP);
      } else {
        // we are looking into the cut, so draw a solid face there
        vec3 q = vP;
        for (int i = 0; i < 3; i++) {
          float t = (edge(q) - camL.y) / (vP.y - camL.y);
          q = mix(camL, vP, clamp(t, 0.0, 1.0));
        }
        color = fleshColor(q);
        n = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
        shine = .12;
      }

      float light = .45 + .6 * max(dot(n, normalize(vec3(.5, .8, .6))), 0.0);
      shine *= pow(max(dot(n, normalize(vec3(.3, .6, 1.0))), 0.0), 30.0);
      gl_FragColor = vec4(color * light + shine, 1.0);
    }
  `
});

body.material = solid;

/* ---------- Grapes: a real bunch, eaten one by one ---------- */

const bunch = new THREE.Group();
const grapeGeo = new THREE.SphereGeometry(.27, 24, 18);
const grapeMat = new THREE.MeshPhongMaterial({
  color: 0x6b2a86, specular: 0x665577, shininess: 50
});

[[.6, 7, .62], [.3, 8, .68], [-.02, 6, .52], [-.34, 5, .38],
 [-.64, 3, .2], [-.9, 1, 0]].forEach(([y, count, radius], row) => {
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2 + row;
    const grape = new THREE.Mesh(grapeGeo, grapeMat);
    grape.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    bunch.add(grape);
  }
});

const sun = new THREE.DirectionalLight(0xffffff, .8);
sun.position.set(2, 3, 4);
scene.add(sun, new THREE.AmbientLight(0xffffff, .5));

/* ---------- Pineapple crown ---------- */

const crown = new THREE.Group();
const leafMat = new THREE.MeshPhongMaterial({ color: 0x3f7a2e });

for (let i = 0; i < 9; i++) {
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(.11, .7, 6), leafMat);
  const a = i * 2.4;
  const lean = i ? .25 + (i % 3) * .18 : 0;
  leaf.position.set(Math.cos(a) * lean * .6, 1.35 - lean * .2, Math.sin(a) * lean * .6);
  leaf.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean);
  crown.add(leaf);
}

fruit.add(bunch, crown);

/* ---------- Keep the right fruit on screen ---------- */

(function style() {
  const s = selected();
  const type = s ? s.g.type : "day";
  const p = mat.uniforms.p.value;

  kind.value = type === "week" ? 2 : type === "year" ? 3 : 1;

  body.visible = type !== "hour";
  bunch.visible = type === "hour";
  bunch.children.forEach((g, i) => {
    g.visible = i < Math.ceil((1 - p) * bunch.children.length);
  });

  crown.visible = type === "week" && p < .03;
  stem.material.visible = type === "hour" ? p < .98 : type !== "week" && p < .03;

  fruit.updateMatrixWorld(true);
  camL.value.copy(body.worldToLocal(cam.position.clone()));

  requestAnimationFrame(style);
})();