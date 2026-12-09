import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LITE } from './base.js';
import { scene, U } from './scene.js';
import { TP } from './terre-pleins.js';
import { ROAD_W, roadLines } from './ville.js';
import { poserObstacles } from './rue.js';

// ---------- Les fêtes de fin d'année : Cotonou illuminée ----------
// D'après La Nouvelle Tribune (6 janvier 2026) : sur le boulevard de la Marina, « les arches lumineuses et les sapins
// scintillants se succèdent le long de l'avenue, ponctués de lanternes suspendues et de motifs étoilés » ; la place de
// l'Amazone est décorée elle aussi. Place de l'Étoile Rouge : un « géant sapin de Noël » illuminé (gouv.bj, 22/12/2021).
// Le jour, on voit les arches dorées et les sapins ; la nuit, des milliers d'ampoules qui scintillent.
// Du 1er décembre au 15 janvier, à l'heure de Cotonou ; ?fetes=1 ou ?fetes=0 pour forcer.

export const FETES = { actif: false, groupe: null, arches: 0, sapins: 0, ampoules: 0 };

/** Vrai pendant la saison des fêtes (1er décembre – 15 janvier, heure de Cotonou). */
export function saisonDesFetes(d = new Date(Date.now() + 3600e3)) {
  const q = new URLSearchParams(location.search).get('fetes');
  if (q === '1' || q === '0') return q === '1';
  const m = d.getUTCMonth(), j = d.getUTCDate();
  return m === 11 || (m === 0 && j <= 15);
}

// Tirage pseudo-aléatoire fixe : les décorations sont les mêmes à chaque visite.
let graine = 1977;
const alea = () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;

const COUL = { blanc: '#ffe4b8', or: '#ffb23e', rouge: '#ff3a2e', vert: '#46ff86', bleu: '#6fb4ff' };
const C = Object.fromEntries(Object.entries(COUL).map(([k, v]) => [k, new THREE.Color(v)]));

// Les ampoules : un seul nuage de points (taille et phase de scintillement par ampoule).
const A = { pos: [], col: [], ph: [], t: [] };
function ampoule(x, y, z, c, ph = alea() * 6.283, t = 1) { A.pos.push(x, y, z); A.col.push(c.r, c.g, c.b); A.ph.push(ph); A.t.push(t); }

// Les structures (visibles le jour), fusionnées par matière.
const G = { or: [], arche: [], vert: [], rouge: [], fil: [] };
let M = null;
function matieres() {
  return {
    or: new THREE.MeshStandardMaterial({ color: '#d6ad52', metalness: .55, roughness: .35, emissive: '#ffb347', emissiveIntensity: 0, side: THREE.DoubleSide }),
    arche: new THREE.MeshStandardMaterial({ color: '#efe7d4', metalness: .2, roughness: .45, emissive: '#ffd89a', emissiveIntensity: 0 }),
    vert: new THREE.MeshStandardMaterial({ color: '#1f5a34', roughness: .85, emissive: '#0f4a24', emissiveIntensity: 0 }),
    rouge: new THREE.MeshStandardMaterial({ color: '#c3242c', roughness: .5, emissive: '#ff3b2a', emissiveIntensity: 0 }),
    fil: new THREE.MeshLambertMaterial({ color: '#3b3b3b' }),
  };
}

// Repère d'une arche : u le long de la normale à la route, y vers le haut, la route selon t.
const repere = (X, Z, nx, nz, y0 = 0) => new THREE.Matrix4().set(nx, 0, -nz, X, 0, 1, 0, y0, nz, 0, nx, Z, 0, 0, 0, 1);

function etoileForme(rExt, rInt) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? rInt : rExt, a = Math.PI / 2 + i * Math.PI / 5; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath(); return s;
}
/** Une étoile dorée dans le plan (u, y) du repère `m`, centrée en (u, y), avec ses ampoules sur le contour. */
function etoile(m, u, y, r, nAmp = 20) {
  const g = new THREE.ExtrudeGeometry(etoileForme(r, r * .42), { depth: .08, bevelEnabled: false }).translate(u, y, -.04);
  G.or.push(g.applyMatrix4(m));
  const v = new THREE.Vector3();
  for (let i = 0; i < 10; i++) {
    const a0 = Math.PI / 2 + i * Math.PI / 5, a1 = a0 + Math.PI / 5, r0 = i % 2 ? r * .42 : r, r1 = i % 2 ? r : r * .42, n = Math.max(1, Math.round(nAmp / 10));
    for (let k = 0; k < n; k++) { const f = k / n; v.set(u + Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f, y + Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f, .1).applyMatrix4(m); ampoule(v.x, v.y, v.z, i % 2 ? C.blanc : C.or, i * .6, 1.25); }
  }
  v.set(u, y, .12).applyMatrix4(m); ampoule(v.x, v.y, v.z, C.or, 0, 3.2);
}

// ---------- Arche lumineuse au-dessus du boulevard ----------
// Deux pieds sur les trottoirs, montants de 6,2 m, sommet arrondi à 8,4 m (les camions passent), une étoile au
// sommet, quatre lanternes rouges suspendues ; ampoules blanches et dorées qui « courent » le long de l'arche.
function arche(X, Z, tx, tz, eP, eN, k) {
  const nx = -tz, nz = tx, c = (eP - eN) / 2, hw = (eP + eN) / 2, hp = 6.2, ha = 2.2;
  const m = repere(X + nx * c, Z + nz * c, nx, nz);
  const pts = [];
  for (let y = 0; y < hp; y += hp / 4) pts.push(new THREE.Vector3(-hw, y, 0));
  for (let i = 0; i <= 24; i++) { const th = Math.PI - i * Math.PI / 24; pts.push(new THREE.Vector3(hw * Math.cos(th), hp + ha * Math.sin(th), 0)); }
  for (let y = hp - hp / 4; y >= 0; y -= hp / 4) pts.push(new THREE.Vector3(hw, Math.max(0, y), 0));
  const courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  G.arche.push(new THREE.TubeGeometry(courbe, LITE ? 40 : 64, .16, LITE ? 4 : 6, false).applyMatrix4(m));
  // Second cadre sous le sommet, relié au premier par des barreaux : l'arche se voit aussi le jour.
  const haut = [];
  for (let i = 0; i <= 16; i++) { const th = Math.PI - i * Math.PI / 16; haut.push(new THREE.Vector3((hw - .55) * Math.cos(th), hp - .1 + (ha - .45) * Math.sin(th), 0)); }
  G.arche.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(haut), LITE ? 24 : 40, .1, 4, false).applyMatrix4(m));
  for (let i = 1; i < 12; i++) {
    const th = Math.PI - i * Math.PI / 12, a = new THREE.Vector3(hw * Math.cos(th), hp + ha * Math.sin(th), 0), b = new THREE.Vector3((hw - .55) * Math.cos(th), hp - .1 + (ha - .45) * Math.sin(th), 0);
    const L = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5), bar = new THREE.CylinderGeometry(.05, .05, L, 4);
    bar.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(mid.x, mid.y, mid.z);
    G.or.push(bar.applyMatrix4(m));
  }
  // Socles des pieds.
  for (const s of [-1, 1]) G.or.push(new THREE.CylinderGeometry(.28, .34, .5, 8).translate(s * hw, .25, 0).applyMatrix4(m));
  // Ampoules : sur l'arche, et une seconde rangée dorée juste en dessous du sommet.
  const L = courbe.getLength(), n = Math.round(L / .42), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { courbe.getPointAt(i / n, v); v.z += .12; v.applyMatrix4(m); ampoule(v.x, v.y, v.z, i % 3 === 0 ? C.or : C.blanc, -i * .35 + k, 1); }
  for (let i = 1; i < 30; i++) { const th = Math.PI - i * Math.PI / 30; v.set((hw - .55) * Math.cos(th), hp - .1 + (ha - .45) * Math.sin(th), .12).applyMatrix4(m); ampoule(v.x, v.y, v.z, C.or, i * .5, .9); }
  etoile(m, 0, hp + ha + 1.3, 1.25, 30);
  // Lanternes rouges suspendues.
  for (const f of [-.62, -.25, .25, .62]) {
    const u = hw * f, yTop = hp + ha * Math.sqrt(1 - f * f), yL = yTop - 1.2;
    G.fil.push(new THREE.CylinderGeometry(.012, .012, 1, 3).translate(u, yTop - .5, 0).applyMatrix4(m));
    G.rouge.push(new THREE.CylinderGeometry(.2, .24, .5, 10).translate(u, yL, 0).applyMatrix4(m));
    G.or.push(new THREE.CylinderGeometry(.12, .2, .08, 10).translate(u, yL + .29, 0).applyMatrix4(m), new THREE.CylinderGeometry(.2, .12, .08, 10).translate(u, yL - .29, 0).applyMatrix4(m));
    v.set(u, yL, 0).applyMatrix4(m); ampoule(v.x, v.y, v.z, C.rouge, alea() * 6, 2.6);
  }
  FETES.arches++;
}

// ---------- Sapin scintillant ----------
// Un cône vert sur un pot doré, une guirlande d'ampoules en spirale, une étoile au sommet.
// `riche` : le grand sapin de l'Étoile Rouge (plus d'ampoules, des guirlandes verticales).
function sapin(x, z, h, r, sol = 0, angle = 0, riche = false) {
  const pot = Math.max(.35, h * .06);
  G.or.push(new THREE.CylinderGeometry(r * .3, r * .24, pot, 12).translate(x, sol + pot / 2, z));
  G.vert.push(new THREE.ConeGeometry(r, h * .9, riche ? 24 : 12).translate(x, sol + pot + h * .45, z));
  const tours = riche ? 11 : 5.5, N = riche ? (LITE ? 300 : 480) : 70;
  // Guirlande dorée en spirale (visible le jour), et des boules rouges sur le grand sapin.
  const spirale = [];
  for (let i = 0; i <= 120; i++) { const f = i / 120, a = f * tours * Math.PI * 2 + .3, rad = r * (1 - f * .98) + .04; spirale.push(new THREE.Vector3(x + Math.cos(a) * rad, sol + pot + .15 + f * h * .86, z + Math.sin(a) * rad)); }
  G.or.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spirale), riche ? 360 : 160, riche ? .1 : .04, 4, false));
  if (riche) for (let i = 0; i < 70; i++) { const f = alea() * .85, a = alea() * Math.PI * 2, rad = r * (1 - f) + .1; G.rouge.push(new THREE.SphereGeometry(.28, 8, 6).translate(x + Math.cos(a) * rad, sol + pot + f * h * .9, z + Math.sin(a) * rad)); }
  for (let i = 0; i < N; i++) {
    const f = i / N, y = sol + pot + .15 + f * h * .86, rad = r * (1 - f * .98) + .06, a = f * tours * Math.PI * 2;
    ampoule(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, [C.or, C.blanc, C.rouge, C.blanc][i % 4], alea() * 6.283, riche ? 1.4 : 1);
  }
  if (riche) for (let s = 0; s < 14; s++) {
    const a = s / 14 * Math.PI * 2;
    for (let i = 0; i < 26; i++) { const f = i / 26, y = sol + pot + .2 + f * h * .86, rad = r * (1 - f * .98) + .1; ampoule(x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, s % 2 ? C.bleu : C.blanc, -i * .4 + s, 1.1); }
  }
  const m = repere(x, z, Math.cos(angle), Math.sin(angle));
  etoile(m, 0, sol + pot + h * .9 + r * .25 + .2, Math.max(.4, r * .32), riche ? 40 : 14);
  FETES.sapins++;
  return [x, z, 0, r * 1.5, r * 1.5];
}

// Bords extérieurs du boulevard de part et d'autre d'un point du terre-plein (chaussées parallèles proches).
function bords(SEGS, X, Z, tx, tz, wMed) {
  const nx = -tz, nz = tx; let eP = 0, eN = 0;
  for (const [ax, az, bx, bz, hw] of SEGS) {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (!L) continue;
    if (Math.abs((dx * tx + dz * tz) / L) < .85) continue; // seulement les voies parallèles
    const t = Math.max(0, Math.min(1, ((X - ax) * dx + (Z - az) * dz) / (L * L))), px = ax + dx * t, pz = az + dz * t;
    if (Math.abs((px - X) * tx + (pz - Z) * tz) > 6) continue;
    const off = (px - X) * nx + (pz - Z) * nz; if (Math.abs(off) > 22) continue;
    const e = Math.abs(off) + hw;
    if (off > -1) eP = Math.max(eP, e);
    if (off < 1) eN = Math.max(eN, e);
  }
  const min = wMed / 2 + 7;
  return [Math.min(24, Math.max(eP, min)) + 1.3, Math.min(24, Math.max(eN, min)) + 1.3];
}

/** Pose les décorations des fêtes (après les terre-pleins et les lieux). `L` : data.L. */
export function construireFetes(L) {
  if (!(FETES.actif = saisonDesFetes())) return;
  const t0 = performance.now(); M = matieres();
  const obstacles = [];
  // Boulevard de la Marina : une arche tous les 64 m, un sapin sur le terre-plein entre deux arches.
  const marina = TP.bandes.filter(b => /Marina/.test(b.nom));
  if (marina.length) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of marina) for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const SEGS = [];
    for (const R of roadLines) {
      if (R.bridge || R.cls > 3) continue;
      const hw = (R.w ?? ROAD_W[R.cls]) / 2;
      for (let j = 1; j < R.pts.length; j++) { const [ax, az] = R.pts[j - 1], [bx, bz] = R.pts[j]; if (Math.max(ax, bx) < x0 - 40 || Math.min(ax, bx) > x1 + 40 || Math.max(az, bz) < z0 - 40 || Math.min(az, bz) > z1 + 40) continue; SEGS.push([ax, az, bx, bz, hw]); }
    }
    let k = 0; const posA = [], posS = [], libre = (l, x, z, d) => !l.some(([a, c]) => Math.hypot(a - x, c - z) < d);
    for (const b of marina) {
      const p = b.p; let cum = 0, tot = 0;
      for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      for (let i = 1; i < p.length; i++) {
        const [ax, az, wa] = p[i - 1], [bx, bz] = p[i], Ls = Math.hypot(bx - ax, bz - az); if (!Ls) continue;
        const tx = (bx - ax) / Ls, tz = (bz - az) / Ls;
        for (let d = 0; d < Ls; d += 1) {
          const loc = cum + d, s = (b.s0 || 0) + loc, x = ax + tx * d, z = az + tz * d;
          if (s % 64 < 1 && loc > 8 && loc < tot - 8 && libre(posA, x, z, 40)) {
            posA.push([x, z]); const [eP, eN] = bords(SEGS, x, z, tx, tz, wa); arche(x, z, tx, tz, eP, eN, k++);
            for (const [e, sg] of [[eP, 1], [eN, -1]]) obstacles.push([x - tz * e * sg, z + tx * e * sg, 0, .7, .7]);
          }
          if ((s + 32) % 64 < 1 && loc > 4 && loc < tot - 4 && libre(posS, x, z, 40)) posS.push([x, z]), obstacles.push(sapin(x, z, 4.6, .8, .2, Math.atan2(tz, tx) + Math.PI / 2));
        }
        cum += Ls;
      }
    }
    // Motifs étoilés sur les lampadaires du terre-plein.
    for (const [x, z, a, nom] of TP.lampes) if (/Marina/.test(nom || '')) etoile(repere(x, z, Math.cos(a), -Math.sin(a)), 0, 7.4, .85, 20);
  }
  // Place de l'Étoile Rouge : le grand sapin, à une pointe de l'étoile.
  if (L?.etoile?.star?.length) {
    const st = L.etoile.star, sc = [st.reduce((s, q) => s + q[0], 0) / st.length, st.reduce((s, q) => s + q[1], 0) / st.length];
    const rExt = Math.max(...st.map(q => Math.hypot(q[0] - sc[0], q[1] - sc[1]))) * 1.02, tete = Math.atan2(st[0][1] - sc[1], st[0][0] - sc[0]);
    const rc = centreAnneau(L.etoile.ring), rIle = Math.min(...L.etoile.ring.map(q => Math.hypot(q[0] - rc[0], q[1] - rc[1]))) - 9.5;
    const r = Math.min(rExt + 6.5, rIle - 4.6);
    obstacles.push(sapin(sc[0] + Math.cos(tete) * r, sc[1] + Math.sin(tete) * r, 19, 4, .33, tete + Math.PI / 2, true));
  }
  // Place de l'Amazone : quatre sapins autour du socle, entre le parvis et la couronne de bornes.
  if (L?.amazone?.pt) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) obstacles.push(sapin(L.amazone.pt[0] + sx * 13.1, L.amazone.pt[1] + sz * 13.1, 6.5, 1.5, .1, Math.atan2(sz, sx) + Math.PI / 2));
  poserObstacles('fetes', obstacles);

  // Assemblage : une maille par matière, un nuage de points pour les ampoules.
  const g = FETES.groupe = new THREE.Group(); g.name = 'fetes';
  for (const [cle, liste] of Object.entries(G)) if (liste.length) {
    const geo = mergeGeometries(liste.map(x => x.index ? x.toNonIndexed() : x).map(x => { for (const n of Object.keys(x.attributes)) if (n !== 'position' && n !== 'normal') x.deleteAttribute(n); return x; }));
    const mesh = new THREE.Mesh(geo, M[cle]); mesh.castShadow = false; mesh.receiveShadow = !LITE; g.add(mesh);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); pg.setAttribute('color', new THREE.Float32BufferAttribute(A.col, 3));
  pg.setAttribute('phase', new THREE.Float32BufferAttribute(A.ph, 1)); pg.setAttribute('taille', new THREE.Float32BufferAttribute(A.t, 1));
  const pts = new THREE.Points(pg, matAmpoules()); pts.frustumCulled = false; pts.renderOrder = 21;
  // La nuit, les structures s'allument avec les ampoules.
  pts.onBeforeRender = () => { const n = U.uNight.value; M.or.emissiveIntensity = .08 + n * 1.1; M.arche.emissiveIntensity = n * .9; M.vert.emissiveIntensity = n * .5; M.rouge.emissiveIntensity = .15 + n * 1.6; };
  g.add(pts); scene.add(g);
  FETES.ampoules = A.pos.length / 3;
  for (const k of Object.keys(G)) G[k] = []; A.pos = A.col = A.ph = A.t = null;
  console.info(`fêtes : ${FETES.arches} arches, ${FETES.sapins} sapins, ${FETES.ampoules} ampoules en ${Math.round(performance.now() - t0)} ms`);
}

const centreAnneau = r => [r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length];

// Ampoules : halo additif, couleur par ampoule, scintillement (phase par ampoule), à peine visibles le jour.
function matAmpoules() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,255,255,.8)'); gr.addColorStop(.5, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const m = new THREE.PointsMaterial({ size: 1.45, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; s.uniforms.uNight = U.uNight;
    s.vertexShader = 'attribute float phase;\nattribute float taille;\nuniform float uTime;\nvarying float vTw;\n' + s.vertexShader
      .replace('gl_PointSize = size;', 'gl_PointSize = size * taille;\n\tvTw = .35 + .65 * (.5 + .5 * sin(uTime * 2.4 + phase));')
      .replace('#include <logdepthbuf_vertex>', 'gl_PointSize = max(gl_PointSize, 1.5);\n#include <logdepthbuf_vertex>');
    s.fragmentShader = 'uniform float uNight;\nvarying float vTw;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= vTw * (1.1 + .9 * uNight);\n\tdiffuseColor.a *= .1 + .9 * uNight;');
  };
  return m;
}
