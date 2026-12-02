import * as THREE from 'three';
import { scene } from './scene.js';
import { personne } from './discussions.js';
import { hauteur } from './conduite.js';
import { AUDIO, audioCtx } from './audio.js';
import { creerZangbeto } from './egungun.js';

// ---------- Le Favi : les visions du passé ----------
// « Lorsqu'on raconte l'histoire, est-ce qu'on peut au moins voir ce qui se passait ? » (Murielle, 02/12). Au chapitre 1,
// le bracelet de Mémé Houéfa montre l'avenir ; ici, il montre le passé : l'image se fait sépia, la ville d'aujourd'hui
// s'efface dans le grain, et des silhouettes de lumière rejouent ce que le lieu a vu.
// Les règles (proposées et acceptées le 02/12) : les personnes du passé sont des silhouettes de lumière blanche, sans
// visage — jamais des captifs réalistes en gros plan ; aucune violence montrée (ni coups, ni marquage : on les dit, on
// ne les montre pas) ; le son porte l'émotion (la mer, les chaînes, un chant) ; le joueur ne court pas, ne se bat pas.
// Le blanc des silhouettes les sépare des ombres noires de Sossa (combat.js) : les ancêtres ne sont pas des ennemis.
// Ce module ne fait que le décor, les silhouettes et le son ; favi.js (vision()) mène la scène : le fondu, la caméra,
// le récit et ses voix.

const P = { actif: false, t: 0, objets: [], jetables: [], figures: [], chaines: [], serpents: [], lumieres: [], bateaux: [], mats: new Map(), son: null, ui: null, cliquetis: 0 };
const sol = (x, z) => hauteur(x, z, 0);

export const passeActif = () => P.actif;

/** Le décor du passé : le grain sépia (favi.css, #app.favi-passe) et les sons demandés. `sepia: false` : les silhouettes et
 *  les pythons de lumière seulement, dans l'image d'aujourd'hui. */
export function ouvrirPasse(sons = [], { sepia = true } = {}) {
  fermerPasse();
  P.actif = true; P.t = 0; P.cliquetis = 0;
  creerUI();
  if (sepia) document.getElementById('app')?.classList.add('favi-passe'); // sans sépia : les pythons de lumière de la forêt, au présent
  sonsPasse(sons);
}
/** Retire tout ce que la vision a posé. */
export function fermerPasse() {
  for (const o of P.objets) { o.parent?.remove(o); o.userData?.liberer?.(); }
  for (const o of P.jetables) { if (!o.isSprite) o.geometry?.dispose(); // la forme d'un sprite est partagée par tous les sprites de la scène (étiquettes…) : ne jamais la jeter
    if (o.material && !P.mats.has(o.material.userData?.cle)) o.material.dispose?.(); }
  for (const m of P.mats.values()) m.dispose();
  for (const F of P.figures) if (F.propre) F.mat.dispose();
  P.objets = []; P.jetables = []; P.figures = []; P.chaines = []; P.serpents = []; P.lumieres = []; P.bateaux = []; P.halos = []; P.mats.clear();
  arreterSons();
  document.getElementById('app')?.classList.remove('favi-passe');
  cacherLegende();
  P.actif = false;
}

// ---------- La légende : ce que raconte la voix, en bas de l'écran, au-dessus du fondu ----------
function creerUI() {
  if (P.ui) return;
  const app = document.getElementById('app'); if (!app) return;
  const t = document.createElement('div'); t.className = 'favi-passe-texte'; t.hidden = true; t.setAttribute('aria-live', 'polite');
  t.innerHTML = '<small></small><p></p><span class="fpt-suite">Touche l’écran pour continuer</span>';
  const g = document.createElement('div'); g.className = 'favi-passe-grain'; g.setAttribute('aria-hidden', 'true');
  app.append(g, t); P.ui = { t, g };
}
/** Montre une phrase du récit ; `qui` : le nom affiché au-dessus (« Mémé Houéfa »). */
export function legende(qui, texte) {
  creerUI(); const U = P.ui; if (!U) return;
  U.t.querySelector('small').textContent = qui || '';
  const p = U.t.querySelector('p'); p.textContent = texte;
  U.t.hidden = false; U.t.classList.remove('entre'); void U.t.offsetWidth; U.t.classList.add('entre');
}
export function cacherLegende() { if (P.ui) P.ui.t.hidden = true; }
/** Le récit, posé par-dessus un écran noir (la case Zomaï) : la légende reste lisible au-dessus du fondu. */
export function legendeSurNoir(on) { P.ui?.t.classList.toggle('sur-noir', !!on); }

// ---------- Les silhouettes de lumière ----------
function matFantome(couleur = '#fff3dc', { nuit = false, opacite = .55 } = {}) {
  const cle = `${couleur}|${nuit}|${opacite}`; let m = P.mats.get(cle);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0, depthWrite: false, blending: nuit ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false, side: THREE.DoubleSide });
    m.userData = { cle, cible: opacite }; P.mats.set(cle, m);
  }
  return m;
}
/**
 * Une silhouette de lumière, debout en (x, z). `role` : le corps d'un habitant du jeu (personnages.js) ; `zangbeto` :
 * un Zangbeto ; `seul` : sa propre matière (pour l'effacer seule, comme le roi Kpassè dans l'iroko).
 */
export function figure(x, z, { role = null, femme = null, graine = 9100 + P.figures.length * 7, couleur = '#fff3dc', nuit = false, opacite = .55, cap = 0, echelle = 1, zangbeto = false, seul = false } = {}) {
  const g = zangbeto ? creerZangbeto(graine % 9, 2.5) : personne(graine, { role, femme });
  let mat = matFantome(couleur, { nuit, opacite });
  if (seul) { const c = mat.clone(); c.userData = { cible: opacite }; mat = c; }
  g.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; o.renderOrder = 4; } });
  g.position.set(x, sol(x, z), z); g.rotation.y = cap; g.scale.setScalar(echelle);
  scene.add(g); P.objets.push(g);
  const F = { g, x, z, cap, chemin: [], vitesse: 1.1, mat, propre: seul, boucle: null, zb: zangbeto, fin: null, tourne: 0 };
  P.figures.push(F); g.userData.jouer?.('idle');
  return F;
}
/** Fait marcher une silhouette le long d'un chemin ; `boucle` : elle recommence sans fin. Rend une promesse (l'arrivée). */
export function aller(F, chemin, { vitesse = 1.1, boucle = false } = {}) {
  F.chemin = chemin.map(p => [...p]); F.vitesse = vitesse; F.boucle = boucle ? chemin.map(p => [...p]) : null;
  return new Promise(ok => { F.fin = ok; });
}
/** Efface une silhouette qui a sa propre matière (seul: true). */
export function effacer(F, duree = 1.4) { if (F.propre) { F.mat.userData.cible = 0; F.mat.userData.vitesse = 1 / duree; } }
/** Toutes les silhouettes s'éteignent doucement (avant le fondu de fin). */
export function eteindreTout() { for (const m of P.mats.values()) m.userData.cible = 0; for (const F of P.figures) if (F.propre) F.mat.userData.cible = 0; }

/** Les chaînes : un trait clair d'une silhouette à la suivante, à hauteur des mains. */
export function enchainer(figs, { y = 1.0, couleur = '#e3dacb' } = {}) {
  if (figs.length < 2) return;
  const geo = new THREE.BufferGeometry(), pos = new Float32Array((figs.length - 1) * 6), a = new THREE.BufferAttribute(pos, 3);
  a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', a);
  const m = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: couleur, transparent: true, opacity: .85, depthWrite: false, fog: false, toneMapped: false }));
  m.frustumCulled = false; m.renderOrder = 5; scene.add(m); P.objets.push(m); P.jetables.push(m);
  P.chaines.push({ m, figs, y });
}

/** Un python de lumière qui glisse le long d'un chemin (la légende de la femme, la forêt de Kpassè). */
export function serpent(chemin, { couleur = '#ffd27a', vitesse = 1.2, n = 22, esp = .16, rayon = .09, boucle = false, nuit = true } = {}) {
  const pts = chemin.map(p => [...p]), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const geo = new THREE.SphereGeometry(1, 10, 8), mat = new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0, depthWrite: false, blending: nuit ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false, toneMapped: false });
  mat.userData = { cible: .85 };
  const inst = new THREE.InstancedMesh(geo, mat, n); inst.frustumCulled = false; inst.renderOrder = 5; inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(inst); P.objets.push(inst); P.jetables.push(inst);
  const Sp = { inst, mat, pts, cum, L: cum.at(-1), s: n * esp, vitesse, n, esp, rayon, boucle, fini: false, fin: null };
  P.serpents.push(Sp);
  Sp.promesse = new Promise(ok => { Sp.fin = ok; });
  return Sp;
}

/** Une lumière (une âme, une flamme) qui suit un chemin en 3D [[x, y, z], …], puis s'éteint. */
export function lumiere(chemin, { couleur = '#fff1c8', taille = .7, vitesse = 2.2, delai = 0 } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: couleur, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  s.scale.setScalar(taille); s.renderOrder = 6; scene.add(s); P.objets.push(s); P.jetables.push(s);
  const pts = chemin.map(p => new THREE.Vector3(...p)), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = { s, pts, cum, d: -delai * vitesse, vitesse, taille };
  P.lumieres.push(L); return L;
}
/** Un halo posé (l'iroko qui s'éveille) ; rend le sprite, qu'on peut faire grandir. */
export function halo(x, y, z, { couleur = '#ffd78a', taille = 6, opacite = .8 } = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: couleur, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  s.position.set(x, y, z); s.scale.setScalar(taille); s.userData.cible = opacite; s.renderOrder = 6;
  scene.add(s); P.objets.push(s); P.jetables.push(s); P.halos ??= []; P.halos.push(s);
  return s;
}
let TEX_HALO = null;
function texHalo() {
  if (TEX_HALO) return TEX_HALO;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return (TEX_HALO = new THREE.CanvasTexture(cv));
}

/** Un navire négrier au large, en silhouette : coque, trois mâts, voiles. `cap` : la direction de la proue. */
export function navire(x, z, cap = 0, { echelle = 1 } = {}) {
  const g = new THREE.Group(), m = matFantome('#e9dfcd', { opacite: .42 });
  const coque = new THREE.Shape(); coque.moveTo(-14, 0); coque.lineTo(15, 0); coque.lineTo(19, 4.2); coque.lineTo(-16, 4.6); coque.lineTo(-14, 0);
  const gc = new THREE.ExtrudeGeometry(coque, { depth: 7, bevelEnabled: false }); gc.translate(0, -1.2, -3.5);
  const mc = new THREE.Mesh(gc, m); g.add(mc); P.jetables.push(mc);
  for (const [mx, h] of [[-8, 22], [2, 26], [11, 19]]) {
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(.25, .3, h, 6), m); mat.position.set(mx, 3 + h / 2, 0); g.add(mat); P.jetables.push(mat);
    for (const [y, w] of [[h * .45, 9], [h * .75, 7]]) { const v = new THREE.Mesh(new THREE.PlaneGeometry(w, h * .26), m); v.position.set(mx, 3 + y, .3); v.rotation.y = Math.PI / 2; g.add(v); P.jetables.push(v); }
  }
  g.position.set(x, -.4, z); g.rotation.y = cap; g.scale.setScalar(echelle);
  scene.add(g); P.objets.push(g); P.bateaux.push({ g, y0: -.4, ph: Math.random() * 6 });
  return g;
}
/** Une pirogue qui part de la plage vers un navire (chemin [[x, z], …]), quatre silhouettes assises dedans. */
export function pirogue(chemin, { vitesse = 2.4, delai = 0 } = {}) {
  const g = new THREE.Group(), m = matFantome('#efe5d3', { opacite: .5 });
  const coque = new THREE.Mesh(new THREE.CapsuleGeometry(.42, 6.4, 4, 10), m); coque.rotation.x = Math.PI / 2; coque.scale.set(1, 1, .45); coque.position.y = .1; g.add(coque); P.jetables.push(coque);
  for (const k of [-2.1, -.7, .7, 2.1]) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .5, 3, 8), m); c.position.set(0, .62, k); g.add(c); P.jetables.push(c); const t = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), m); t.position.set(0, 1.08, k); g.add(t); P.jetables.push(t); }
  g.visible = false; scene.add(g); P.objets.push(g);
  const B = { g, pts: chemin.map(p => [...p]), i: 1, vitesse, attente: delai, pirogue: true };
  B.x = B.pts[0][0]; B.z = B.pts[0][1];
  P.bateaux.push(B); return B;
}

// ---------- À chaque image (majFavi) ----------
export function majPasse(dt) {
  if (!P.actif) return;
  P.t += dt;
  for (const m of P.mats.values()) fondu(m, dt);
  for (const F of P.figures) if (F.propre) fondu(F.mat, dt);
  let marche = false;
  for (const F of P.figures) {
    if (F.chemin.length) {
      const [tx, tz] = F.chemin[0], dx = tx - F.x, dz = tz - F.z, d = Math.hypot(dx, dz), pas = F.vitesse * dt;
      if (d <= pas) {
        F.x = tx; F.z = tz; F.chemin.shift();
        if (!F.chemin.length && F.boucle) F.chemin = F.boucle.map(p => [...p]);
        if (!F.chemin.length) { F.g.userData.jouer?.('idle'); const f = F.fin; F.fin = null; f?.(); }
      } else {
        F.x += dx / d * pas; F.z += dz / d * pas; const vise = Math.atan2(dx, dz);
        F.cap += Math.atan2(Math.sin(vise - F.cap), Math.cos(vise - F.cap)) * Math.min(1, dt * 6);
        F.g.userData.allure?.(F.vitesse); F.g.userData.jouer?.(F.vitesse > 2.6 && F.g.userData.peut?.('course') ? 'course' : 'marche'); marche = true;
      }
    }
    if (F.tourne) F.cap += F.tourne * dt;
    F.g.position.set(F.x, sol(F.x, F.z), F.z); F.g.rotation.y = F.cap;
    F.g.userData.anim?.(P.t, false, false);
  }
  // Les chaînes suivent les mains ; quand la file marche, on les entend.
  for (const Ch of P.chaines) {
    const a = Ch.m.geometry.attributes.position, p = a.array;
    for (let i = 0; i < Ch.figs.length - 1; i++) {
      const A = Ch.figs[i], B = Ch.figs[i + 1], ya = sol(A.x, A.z) + Ch.y, yb = sol(B.x, B.z) + Ch.y;
      p.set([A.x - Math.sin(A.cap) * .18, ya, A.z - Math.cos(A.cap) * .18, B.x + Math.sin(B.cap) * .2, yb, B.z + Math.cos(B.cap) * .2], i * 6);
    }
    a.needsUpdate = true;
  }
  if (P.chaines.length && marche) { P.cliquetis -= dt; if (P.cliquetis <= 0) { P.cliquetis = .28 + Math.random() * .5; cliquetis(); } }
  // Les pythons de lumière.
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3();
  for (const Sp of P.serpents) {
    fondu(Sp.mat, dt);
    if (!Sp.fini) { Sp.s += Sp.vitesse * dt; if (Sp.s >= Sp.L) { if (Sp.boucle) Sp.s = Sp.n * Sp.esp; else { Sp.s = Sp.L; Sp.fini = true; Sp.fin?.(); } } }
    for (let k = 0; k < Sp.n; k++) {
      const d = Math.max(0, Sp.s - k * Sp.esp), p = surChemin(Sp.pts, Sp.cum, d), w = Math.sin(d * 2.2 - P.t * 5) * .14 * Math.min(1, k / 3);
      const r = Sp.rayon * (k < 2 ? .9 + k * .1 : 1 - (k / Sp.n) * .75);
      v.set(p.x - p.dz * w, sol(p.x, p.z) + .08 + r * .6, p.z + p.dx * w); e.setScalar(r);
      m4.compose(v, q, e); Sp.inst.setMatrixAt(k, m4);
    }
    Sp.inst.instanceMatrix.needsUpdate = true;
  }
  for (let i = P.lumieres.length - 1; i >= 0; i--) {
    const L = P.lumieres[i]; L.d += L.vitesse * dt;
    if (L.d < 0) continue;
    const tot = L.cum.at(-1), k = Math.min(L.d, tot);
    let j = 1; while (j < L.cum.length - 1 && L.cum[j] < k) j++;
    const a = L.pts[j - 1], b = L.pts[j], seg = (L.cum[j] - L.cum[j - 1]) || 1;
    L.s.position.lerpVectors(a, b, (k - L.cum[j - 1]) / seg);
    const bord = Math.min(1, L.d / 3, (tot + 4 - L.d) / 4);
    L.s.material.opacity = Math.max(0, bord) * (.75 + .25 * Math.sin(P.t * 6 + i));
    L.s.scale.setScalar(L.taille * (1 + .15 * Math.sin(P.t * 4 + i * 2)));
    if (L.d > tot + 4) { L.s.visible = false; P.lumieres.splice(i, 1); }
  }
  for (const s of P.halos || []) { const c = s.userData.cible ?? .8; s.material.opacity += (c - s.material.opacity) * Math.min(1, dt * .8); }
  for (const B of P.bateaux) {
    if (!B.pirogue) { B.g.position.y = B.y0 + Math.sin(P.t * .7 + B.ph) * .35; B.g.rotation.z = Math.sin(P.t * .5 + B.ph) * .03; continue; }
    if (B.attente > 0) { B.attente -= dt; continue; }
    if (B.i >= B.pts.length) { B.g.visible = false; continue; }
    B.g.visible = true;
    const [tx, tz] = B.pts[B.i], dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz), pas = B.vitesse * dt;
    if (d <= pas) { B.x = tx; B.z = tz; B.i++; } else { B.x += dx / d * pas; B.z += dz / d * pas; B.g.rotation.y = Math.atan2(dx, dz); }
    B.g.position.set(B.x, -.05 + Math.sin(P.t * 2 + B.x) * .06, B.z);
  }
}
function fondu(m, dt) { const c = m.userData.cible ?? .55, v = m.userData.vitesse ?? .9; m.opacity += Math.sign(c - m.opacity) * Math.min(Math.abs(c - m.opacity), dt * v); }
function surChemin(pts, cum, d) {
  let i = 1; while (i < pts.length - 1 && cum[i] < d) i++;
  const [ax, az] = pts[i - 1], [bx, bz] = pts[i] || pts[i - 1], l = (cum[i] - cum[i - 1]) || 1, k = Math.min(1, Math.max(0, (d - cum[i - 1]) / l));
  return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, dx: (bx - ax) / l, dz: (bz - az) / l };
}

// ---------- Le son du passé ----------
// Rien d'enregistré : la mer, la foule, les tambours, un chant sans paroles, les grillons et les chaînes sont joués par
// des oscillateurs et du bruit filtré (comme la musique des funérailles), à bas volume.
let BRUIT = null;
function bufferBruit(ctx) {
  if (BRUIT && BRUIT.sampleRate === ctx.sampleRate) return BRUIT;
  const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return (BRUIT = b);
}
function sonsPasse(sons) {
  if (AUDIO.muet || !sons.length) return;
  const ctx = audioCtx(); if (!ctx) return;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 1.2); g.connect(ctx.destination);
  const S = { g, noeuds: [], t: [] }; P.son = S;
  const bruit = (filtre, f, q, vol) => {
    const s = ctx.createBufferSource(); s.buffer = bufferBruit(ctx); s.loop = true;
    const b = ctx.createBiquadFilter(); b.type = filtre; b.frequency.value = f; b.Q.value = q;
    const v = ctx.createGain(); v.gain.value = vol; s.connect(b).connect(v).connect(g); s.start(); S.noeuds.push(s); return v;
  };
  if (sons.includes('mer')) { // la houle : un bruit sourd qui monte et retombe
    const v = bruit('lowpass', 520, .5, .1), lfo = ctx.createOscillator(), a = ctx.createGain(); lfo.frequency.value = .11; a.gain.value = .08; lfo.connect(a).connect(v.gain); lfo.start(); S.noeuds.push(lfo);
  }
  if (sons.includes('vent')) bruit('lowpass', 260, .4, .06);
  if (sons.includes('foule')) { const v = bruit('bandpass', 420, .8, .035); S.t.push(setInterval(() => { try { v.gain.setTargetAtTime(.02 + Math.random() * .04, ctx.currentTime, .3); } catch { } }, 700)); }
  if (sons.includes('chant')) { // un chant sans paroles, en la mineur, qui enfle et retombe
    const v = ctx.createGain(); v.gain.value = 0; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; v.connect(f).connect(g);
    for (const [hz, k] of [[110, .5], [130.81, .35], [164.81, .3], [220, .18]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.value = hz; e.gain.value = k; const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 4.6 + Math.random(); vg.gain.value = hz * .006; vib.connect(vg).connect(o.frequency); vib.start(); o.connect(e).connect(v); o.start(); S.noeuds.push(o, vib); }
    const lfo = ctx.createOscillator(), a = ctx.createGain(); lfo.frequency.value = .07; a.gain.value = .022; lfo.connect(a).connect(v.gain); lfo.start(); S.noeuds.push(lfo);
    v.gain.setTargetAtTime(.03, ctx.currentTime, 3);
  }
  if (sons.includes('tambour')) {
    let k = 0; const coup = () => { const t = ctx.currentTime + .02, o = ctx.createOscillator(), e = ctx.createGain(), fort = k % 4 === 0; o.type = 'sine'; o.frequency.setValueAtTime(fort ? 78 : 104, t); o.frequency.exponentialRampToValueAtTime(42, t + .4); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(fort ? .22 : .1, t + .008); e.gain.exponentialRampToValueAtTime(.0005, t + .55); o.connect(e).connect(g); o.start(t); o.stop(t + .6); k++; };
    S.t.push(setInterval(coup, 460));
  }
  if (sons.includes('nuit')) { // les grillons
    S.t.push(setInterval(() => { const t = ctx.currentTime + .01; for (let i = 0; i < 3; i++) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = 4300 + Math.random() * 300; e.gain.setValueAtTime(0, t + i * .07); e.gain.linearRampToValueAtTime(.006, t + i * .07 + .01); e.gain.linearRampToValueAtTime(0, t + i * .07 + .05); o.connect(e).connect(g); o.start(t + i * .07); o.stop(t + i * .07 + .06); } }, 900));
  }
}
/** Un cliquetis de chaînes : un éclat de bruit très aigu et deux partiels métalliques. */
function cliquetis() {
  const S = P.son; if (!S || AUDIO.muet) return;
  const ctx = AUDIO.ctx, t = ctx.currentTime + .01, s = ctx.createBufferSource(); s.buffer = bufferBruit(ctx);
  const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 3800 + Math.random() * 1400; b.Q.value = 9;
  const e = ctx.createGain(); e.gain.setValueAtTime(.16, t); e.gain.exponentialRampToValueAtTime(.0005, t + .13);
  s.connect(b).connect(e).connect(S.g); s.start(t, Math.random()); s.stop(t + .15);
  for (const hz of [1870 + Math.random() * 200, 2760 + Math.random() * 300]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = hz; v.gain.setValueAtTime(.025, t); v.gain.exponentialRampToValueAtTime(.0004, t + .18); o.connect(v).connect(S.g); o.start(t); o.stop(t + .2); }
}
/** Pour la case Zomaï (écran noir) : quelques chaînes, sans personne à voir. */
export function chainesSeules(n = 6) { for (let i = 0; i < n; i++) setTimeout(cliquetis, 300 + i * (380 + Math.random() * 520)); }
function arreterSons() {
  const S = P.son; if (!S) return; P.son = null;
  for (const t of S.t) clearInterval(t);
  try { S.g.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, .5); } catch { }
  setTimeout(() => { for (const n of S.noeuds) { try { n.stop(); } catch { } } try { S.g.disconnect(); } catch { } }, 2500);
}
