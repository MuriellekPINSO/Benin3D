import * as THREE from 'three';
import { coarse, reduceMotion } from './base.js';
import { construireReseau, noeudsPres } from './carrefours.js';
import { hauteur, itineraire, longueur } from './conduite.js';
import { personne } from './discussions.js';
import { camera, canvas, scene } from './scene.js';
import { AUDIO, audioCtx } from './audio.js';
import { lampeIci } from './interieurs.js';
import { SAISIE } from './saisie.js';

// ---------- Le Favi : le combat de la ligne ----------
// La nuit du chapitre 1, au bout de la ligne Vo de Cadjèhoun, les ombres de Sossa sortent de la nuit : des arpenteurs
// qui portent des bornes de terrain (rouges et blanches, « HB » pour Horizon Bleu). Chaque borne plantée sur la ligne
// la vide un peu. Mémé Houéfa, à travers le bracelet, prête à Koffi pour une nuit les pouvoirs que les vodoun lui ont
// donnés :
//   · la foudre de Hevioso (clic ou toucher sur une ombre, F : la plus proche) ;
//   · le cercle de Dan, le serpent arc-en-ciel du bracelet (E, puis tracer au doigt ou à la souris : quand le serpent
//     se mord la queue, tout ce qui est dans le cercle est lié, puis rendu à la lumière ; E deux fois : autour de soi) ;
//   · le miroir de Mami Wata (R : renvoie les malédictions, repousse les ombres) ;
//   · le pas de Legba (Espace : un bond, et un carrefour laissé derrière soi, qui attire les malédictions).
// Le rythme : la cloche (gankogui) et les tambours jouent ; la foudre tombée sur le temps frappe deux fois plus fort et
// remplit la transe ; transe pleine, la foudre suivante est la tempête de Hevioso. Rester sur la ligne rend l'àcɛ (la
// force du cercle de Dan) et le souffle (les cauris).
// Le 01/12 (retours d'un testeur) : jouable à la manette (RT foudre, X Dan, B miroir, A Legba, LT changer de cible) ; un
// cercle d'or montre l'ombre que la foudre va frapper ; au-dessus de chaque ombre, les pouvoirs qui la chassent ; le miroir
// tient plus longtemps et sa parade parfaite (levé juste avant le coup, quand les mains du jeteur s'allument) renvoie la
// malédiction deux fois plus fort ; le bouclier du Grand Arpenteur s'ouvre avec Dan OU avec ses propres malédictions
// renvoyées : les pouvoirs s'enchaînent (Dan + Hevioso, Mami Wata + Hevioso).
// Le vodoun n'est jamais le méchant : les ombres sont l'avidité de Sossa, elles ne meurent pas, elles retournent à la
// lumière. Quatre vagues : Hevioso, puis Dan, puis Mami Wata et Legba, puis le Grand Arpenteur, que la foudre ne touche
// que si Dan le tient. Perdre (la ligne éteinte, ou plus de souffle) fait rejouer la vague.

const CLE_V = 'kutonu.favi.combat';
const BEAT = .51, PAS = BEAT / 3; // 12/8 : la cloche sur douze pas, la pulsation tous les trois pas
const FENETRE = .12; // ± sur le temps
const PORTEE = 22; // 04/12 : 30 m, on foudroyait des ombres minuscules au bout de la rue ; le combat se rapproche
const ICONES = {
  foudre: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.6 2 5 13.4h6l-1.4 8.6L19 10.2h-6.1z"/></svg>',
  dan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19.4 9.2A8 8 0 1 1 14.6 4.4"/><path d="M14.2 2.6c2.4-.2 4.6 1.1 5.4 3.2.4 1-.1 2-1.1 2.3l-2.6.6"/><circle cx="17.2" cy="4.9" r=".6" fill="currentColor"/></svg>',
  miroir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="9" r="6"/><path d="M12 15v6M9 21h6M8.6 8.4c1.1-1 2.3-1 3.4 0s2.3 1 3.4 0M8.6 11c1.1-1 2.3-1 3.4 0s2.3 1 3.4 0"/></svg>',
  legba: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18"/><path d="m16.5 7.5 3 4.5-3 4.5M7.5 7.5l-3 4.5 3 4.5"/></svg>',
};
const NOMS = { foudre: 'Foudre de Hevioso', dan: 'Cercle de Dan', miroir: 'Miroir de Mami Wata', legba: 'Pas de Legba' };
// [clavier, Xbox, PlayStation] ; la feuille de style montre celle de la dernière saisie (saisie.js).
const TOUCHES = { foudre: ['Clic · F', 'RT', 'R2'], dan: ['E', 'X', '□'], miroir: ['R', 'B', '○'], legba: ['Espace', 'A', '✕'], cible: ['', 'LT', 'L2'] };
const kbdP = k => `<kbd class="tch"><span class="tc">${TOUCHES[k][0]}</span><span class="tx">${TOUCHES[k][1]}</span><span class="tp">${TOUCHES[k][2]}</span></kbd>`;
const toucheTexte = k => TOUCHES[k][SAISIE.manette ? (SAISIE.ps ? 2 : 1) : 0];
const RECHARGE = { foudre: .3, dan: 1, miroir: 3.2, legba: 1.8 }; // 04/12, « le combat est trop mou » : tout un peu plus vite
const MIROIR_DUREE = 2.2, PARADE = .35; // le miroir tient 2,2 s ; levé moins de 0,35 s avant le coup : parade parfaite
const PREPARE = .6; // les mains du jeteur s'allument 0,6 s avant qu'il jette
// Ce qui chasse chaque ombre : montré au-dessus d'elle, et la première fois qu'elle paraît.
const FICHES = {
  arpenteur: { nom: 'Arpenteur', quoi: 'Plante des bornes qui vident la ligne.', faible: ['foudre', 'dan'] },
  jeteur: { nom: 'Jeteur', quoi: 'Jette des malédictions : ses mains s’allument juste avant.', faible: ['miroir', 'foudre'] },
  grand: { nom: 'Grand Arpenteur', quoi: 'Son bouclier arrête la foudre. Dan le tient, ou le miroir lui renvoie ses malédictions : le bouclier s’ouvre.', faible: ['dan', 'miroir', 'foudre'] },
};
const ICONE_BOUCLIER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z"/></svg>';
// Ce que dit Mémé selon qu'on joue au doigt, à la souris ou à la manette.
const COMMENT = {
  foudre: () => (SAISIE.manette ? `appuie sur ${toucheTexte('foudre')}` : coarse ? 'touche une ombre' : 'clique sur une ombre (ou F)'),
  dan: () => (SAISIE.manette ? `Appuie sur ${toucheTexte('dan')} : il s’enroule autour de l’ombre marquée d’or et de ses voisines` : coarse ? 'Touche le serpent, puis trace un cercle autour d’eux' : 'Appuie sur E, puis trace un cercle autour d’eux'),
  miroir: () => (coarse && !SAISIE.manette ? 'touche le miroir de Mami Wata' : `lève le miroir de Mami Wata (${toucheTexte('miroir')})`),
  legba: () => (coarse && !SAISIE.manette ? 'La croix' : toucheTexte('legba')),
};

// Les vagues. `t` : secondes après le début de la vague ; `groupe` : ils marchent ensemble vers le même endroit.
const VAGUES = [
  {
    pouvoirs: ['foudre'],
    intro: [
      ['Les voilà. Les ombres de Sossa : des arpenteurs. Ils plantent des bornes sur la ligne, et chaque borne la vide.', 'Que dois-je faire ?'],
      [() => `Cette nuit, je te prête ce que les vodoun m’ont donné. Hevioso d’abord : ${COMMENT.foudre()}, et sa foudre tombe sur l’ombre marquée d’or. Au-dessus de chaque ombre, je te montre ce qui la chasse.`, 'Hevioso, avec moi.'],
    ],
    ennemis: [{ type: 'arpenteur', t: 0 }, { type: 'arpenteur', t: 1.2 }, { type: 'arpenteur', t: 2.6 }, { type: 'arpenteur', t: 4.2 }, { type: 'arpenteur', t: 5.6 }],
  },
  {
    pouvoirs: ['foudre', 'dan'],
    intro: [
      ['Ils viennent en groupe. Trop nombreux pour la foudre.', 'Alors quoi ?'],
      [() => `Ton bracelet, c’est Dan, le serpent arc-en-ciel. ${COMMENT.dan()}. Quand le serpent se mord la queue, rien ne sort du cercle.`, 'Dan, avec moi.'],
    ],
    ennemis: [...Array.from({ length: 7 }, (_, i) => ({ type: 'arpenteur', t: i * .3, groupe: 1 })), { type: 'arpenteur', t: 5 }, { type: 'arpenteur', t: 6 }],
  },
  {
    pouvoirs: ['foudre', 'dan', 'miroir', 'legba'],
    intro: [
      [() => `Ceux-là jettent des malédictions. Quand leurs mains s’allument, ${COMMENT.miroir()} : la malédiction repart vers qui l’a jetée. Levé juste avant le coup, il la renvoie deux fois plus fort.`, 'Et s’ils sont trop près ?'],
      [() => `${COMMENT.legba()} : Legba t’ouvre un passage, et laisse un carrefour derrière toi pour les tromper. Et reste près de la ligne : elle te rend tes forces.`, 'Compris, Mémé.'],
    ],
    ennemis: [{ type: 'jeteur', t: 0 }, { type: 'jeteur', t: 1.2 }, { type: 'jeteur', t: 2.4 }, { type: 'arpenteur', t: 4 }, { type: 'arpenteur', t: 5 }, { type: 'arpenteur', t: 8 }, { type: 'arpenteur', t: 9 }],
  },
  {
    pouvoirs: ['foudre', 'dan', 'miroir', 'legba'], boss: true,
    intro: [
      ['Le Grand Arpenteur. Il veut couper la ligne à sa source, là où elle brille.', 'Je l’arrête.'],
      ['Son bouclier arrête la foudre. Deux façons de l’ouvrir : que Dan le tienne dans son cercle, ou renvoie-lui ses propres malédictions avec le miroir. Alors Hevioso frappera.', 'Dan ou le miroir, puis Hevioso.'],
    ],
    ennemis: [{ type: 'grand', t: 0 }, { type: 'jeteur', t: 5 }, { type: 'arpenteur', t: 9 }, { type: 'jeteur', t: 15 }, { type: 'arpenteur', t: 20 }],
  },
];
// Les vagues du combat en cours : celles du chapitre 1 par défaut ; le chapitre 2 (favi-ouidah.js) passe les siennes (o.vagues).
let VG = VAGUES;
const TYPES = {
  // 04/12 : des ombres plus vives (elles marchaient comme des passants) ; la foudre fait 2 (4 sur le temps), une seule suffit pour un arpenteur.
  arpenteur: { pv: 2, vitesse: 2.7, taille: 1 },
  jeteur: { pv: 4, vitesse: 3.1, taille: 1, jette: 2.2 },
  grand: { pv: 14, vitesse: 1.8, taille: 1.42, jette: 2.8, bouclier: true },
};

const C = {
  actif: false, pause: true, o: null, t: 0, lent: 1, ennemis: [], bornes: [], sorts: [], effets: [], serpents: [],
  souffle: 5, ace: 100, vie: 100, transe: 0, cd: { foudre: 0, dan: 0, miroir: 0, legba: 0 }, vague: -1, file: [], fin: null,
  ui: null, pouvoirs: new Set(), trace: null, dessin: null, clic: null, dash: null, leurre: null, miroir: 0, invuln: 0, secousse: 0,
  pts: null, cum: null, L: 0, centre: null, y0: 0, rythme: { t0: 0, horloge: 'perf' }, musique: null, astuce: new Set(), stats: { temps: 0, foudres: 0 },
};
export const combatActif = () => C.actif;

// ---------- Matières et géométries partagées ----------
const M = {};
function tex(nom, w, h, dessin) {
  if (M[nom]) return M[nom];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; dessin(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (M[nom] = t);
}
const texLueur = () => tex('lueur', 128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
const texFlaque = () => tex('flaque', 128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.55, 'rgba(10,0,18,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
// La hache double de Hevioso (le sosso), dans un cercle : là où la foudre va tomber.
const texHache = () => tex('hache', 256, 256, (c) => {
  c.translate(128, 128); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 7;
  c.beginPath(); c.arc(0, 0, 112, 0, Math.PI * 2); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.fillRect(-2, -122, 4, 12); c.restore(); }
  c.fillRect(-6, -78, 12, 156); // le manche
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(s * 66, -84, s * 58, -26); c.quadraticCurveTo(s * 30, -40, 0, -30); c.fill(); } // les deux lames
  c.beginPath(); c.arc(0, -74, 9, 0, Math.PI * 2); c.fill();
});
// La borne d'Horizon Bleu : béton blanc, tête rouge, « HB ».
const texBorne = () => tex('borne', 128, 256, (c) => {
  c.fillStyle = '#eceae4'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#c0281e'; c.fillRect(0, 0, 128, 70);
  c.fillStyle = '#fff'; c.font = '900 52px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HB', 64, 38);
  c.fillStyle = '#1f3f7a'; c.font = '800 22px system-ui, sans-serif'; c.fillText('HORIZON', 64, 120); c.fillText('BLEU', 64, 146);
  for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .06})`; c.fillRect(Math.random() * 128, Math.random() * 256, 2, 2); }
});
// Le carrefour de Legba : deux routes qui se croisent, au sol.
const texCarrefour = () => tex('carrefour', 256, 256, (c) => {
  c.translate(128, 128); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 16; c.beginPath(); c.moveTo(0, -110); c.lineTo(0, 110); c.moveTo(-110, 0); c.lineTo(110, 0); c.stroke();
  c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 70, 0, Math.PI * 2); c.stroke();
});
function matAdd(couleur, opacite = 1, map = texLueur()) { return new THREE.MeshBasicMaterial({ map, color: couleur, transparent: true, opacity: opacite, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }); }
const geo = (nom, f) => (M['g:' + nom] ??= f());
const disque = r => geo('disque', () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2));

/** L'ombre de Sossa : presque noire, un liseré violet sur les bords ; elle blanchit quand on la touche, et se dissout en or. */
function matOmbre(rim = '#a34bff') {
  const m = new THREE.MeshStandardMaterial({ color: '#07050b', emissive: '#12061c', roughness: 1, metalness: 0, transparent: true, opacity: .93 });
  const u = { uRim: { value: new THREE.Color(rim) }, uFlash: { value: 0 }, uDissout: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uFlash, uDissout;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
        gl_FragColor.rgb += uRim * rim * 2.6 + vec3(1.0, .95, .85) * uFlash + vec3(1.0, .78, .32) * uDissout * 1.4;
        gl_FragColor.a *= 1.0 - uDissout;`);
  };
  m.customProgramCacheKey = () => 'ombre-favi';
  return m;
}

// ---------- Les particules : la lumière (additive) et la fumée (sombre) ----------
function systeme(additif, n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), taille = new Float32Array(n), alpha = new Float32Array(n);
  const dyn = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); // dynamiques : memoire.js ne rend pas leurs tableaux
  g.setAttribute('position', dyn(pos, 3)); g.setAttribute('color', dyn(col, 3)); g.setAttribute('aTaille', dyn(taille, 1)); g.setAttribute('aAlpha', dyn(alpha, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: texLueur() }, uEch: { value: 400 } },
    vertexShader: 'attribute float aTaille, aAlpha; varying vec3 vC; varying float vA; uniform float uEch; void main() { vC = color; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aTaille * uEch / max(-mv.z, .1); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying float vA; void main() { float a = texture2D(uMap, gl_PointCoord).a * vA; if (a < .01) discard; gl_FragColor = vec4(vC, a); }',
    vertexColors: true, transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = additif ? 8 : 6;
  const S = { pts, n, i: 0, vie: new Float32Array(n), duree: new Float32Array(n), v: new Float32Array(n * 3), t0: new Float32Array(n), grav: new Float32Array(n) };
  return S;
}
const coulTmp = new THREE.Color();
function emettre(P, x, y, z, nb, { couleur = '#ffd27a', vitesse = 3, vie = .8, taille = .5, monte = 0, gravite = 0, etale = .2 } = {}) {
  if (!P) return;
  coulTmp.set(couleur);
  const pos = P.pts.geometry.attributes.position.array, col = P.pts.geometry.attributes.color.array;
  for (let k = 0; k < nb; k++) {
    const i = P.i = (P.i + 1) % P.n, a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), v = vitesse * (.35 + Math.random() * .65);
    pos[i * 3] = x + (Math.random() - .5) * etale; pos[i * 3 + 1] = y + (Math.random() - .5) * etale; pos[i * 3 + 2] = z + (Math.random() - .5) * etale;
    P.v[i * 3] = Math.sin(b) * Math.cos(a) * v; P.v[i * 3 + 1] = Math.cos(b) * v * .6 + monte; P.v[i * 3 + 2] = Math.sin(b) * Math.sin(a) * v;
    col[i * 3] = coulTmp.r; col[i * 3 + 1] = coulTmp.g; col[i * 3 + 2] = coulTmp.b;
    P.vie[i] = P.duree[i] = vie * (.6 + Math.random() * .4); P.t0[i] = taille * (.6 + Math.random() * .8); P.grav[i] = gravite;
  }
}
function majParticules(P, dt) {
  if (!P) return;
  const A = P.pts.geometry.attributes, pos = A.position.array, ta = A.aTaille.array, al = A.aAlpha.array;
  for (let i = 0; i < P.n; i++) {
    if (P.vie[i] <= 0) { if (al[i] !== 0) { al[i] = 0; ta[i] = 0; } continue; }
    P.vie[i] -= dt; const k = Math.max(0, P.vie[i] / P.duree[i]);
    P.v[i * 3 + 1] -= P.grav[i] * dt; const fr = Math.exp(-dt * 1.8);
    P.v[i * 3] *= fr; P.v[i * 3 + 2] *= fr;
    pos[i * 3] += P.v[i * 3] * dt; pos[i * 3 + 1] += P.v[i * 3 + 1] * dt; pos[i * 3 + 2] += P.v[i * 3 + 2] * dt;
    al[i] = Math.min(1, k * 2.2); ta[i] = P.t0[i] * (.5 + .5 * k);
  }
  A.position.needsUpdate = A.aTaille.needsUpdate = A.aAlpha.needsUpdate = A.color.needsUpdate = true;
}

// ---------- Le son : le rythme du combat et les bruits des pouvoirs ----------
function horloge() { // en secondes, l'heure du son tel qu'on l'entend (la latence de sortie retirée)
  const ctx = AUDIO.ctx;
  if (C.rythme.horloge === 'audio' && ctx && ctx.state === 'running') return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  return performance.now() / 1000;
}
/** La phase du temps (0 juste après la pulsation, 1 juste avant) et l'écart à la pulsation la plus proche, en secondes. */
function phase() { const t = (horloge() - C.rythme.t0) / BEAT, f = t - Math.floor(t); return { f, ecart: Math.min(f, 1 - f) * BEAT }; }
function musique(on) {
  const M2 = C.musique;
  if (!on) { if (M2) { clearInterval(M2.iv); try { M2.g.gain.setTargetAtTime(0, AUDIO.ctx.currentTime, .3); } catch { /* fermé */ } setTimeout(() => M2.g.disconnect(), 1500); C.musique = null; } return; }
  if (M2) return;
  const ctx = AUDIO.muet ? null : audioCtx();
  if (!ctx) { C.rythme = { t0: performance.now() / 1000 + .3, horloge: 'perf' }; return; }
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.6, ctx.currentTime, .6); g.connect(ctx.destination);
  const t0 = ctx.currentTime + .15, mus = { g, pas: 0, t0, iv: 0 };
  C.rythme = { t0: t0, horloge: 'audio' };
  const note = (t, f, d, v, type = 'triangle', glisse = 1) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glisse !== 1) o.frequency.exponentialRampToValueAtTime(f * glisse, t + d); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .004); e.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(e).connect(g); o.start(t); o.stop(t + d + .05); };
  let bruitBuf = null;
  const souffle = (t, d, f, v) => { if (!bruitBuf) { bruitBuf = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const x = bruitBuf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const n = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), e = ctx.createGain(); n.buffer = bruitBuf; fi.type = 'highpass'; fi.frequency.value = f; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0005, t + d); n.connect(fi).connect(e).connect(g); n.start(t); n.stop(t + d + .02); };
  const CLOCHE = [0, 2, 4, 5, 7, 9, 11];
  mus.iv = setInterval(() => {
    while (mus.t0 + mus.pas * PAS < ctx.currentTime + .4) {
      const t = mus.t0 + mus.pas * PAS, k = mus.pas % 12, mesure = (mus.pas / 12) | 0, fort = Math.min(3, Math.max(0, C.vague)), calme = C.pause ? .45 : 1;
      if (CLOCHE.includes(k)) note(t, k === 0 || k === 7 ? 1180 : 1560, .14, .05 * calme); // la cloche
      if (k % 3 === 0) note(t, k === 0 ? 70 : 82, .32, (k === 0 ? .32 : .16) * calme, 'sine', .55); // la pulsation, au grand tambour
      if (fort >= 1 && (k === 5 || k === 11)) note(t, 196, .16, .08 * calme, 'sine', .7); // le tambour moyen répond
      if (fort >= 2) souffle(t, .05, 6000, (k % 3 === 0 ? .05 : .025) * calme); // le hochet
      if (fort >= 3 && (k === 2 || k === 8) && mesure % 2) note(t, 147, .2, .09 * calme, 'sine', .6);
      mus.pas++;
    }
  }, 100);
  C.musique = mus;
}
function sfx(nom, fort = 1) {
  const ctx = AUDIO.ctx; if (!ctx || AUDIO.muet) return; const t = ctx.currentTime;
  const bip = (type, f0, f1, d, v, t1 = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + t1); o.frequency.exponentialRampToValueAtTime(f1, t + t1 + d); g.gain.setValueAtTime(0, t + t1); g.gain.linearRampToValueAtTime(v, t + t1 + .006); g.gain.exponentialRampToValueAtTime(.0005, t + t1 + d); o.connect(g).connect(ctx.destination); o.start(t + t1); o.stop(t + t1 + d + .03); };
  const bruit = (d, type, f0, f1, v, t1 = 0) => { const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * d), ctx.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 1.6; n.buffer = b; const fi = ctx.createBiquadFilter(); fi.type = type; fi.frequency.setValueAtTime(f0, t + t1); fi.frequency.exponentialRampToValueAtTime(f1, t + t1 + d); const g = ctx.createGain(); g.gain.value = v; n.connect(fi).connect(g).connect(ctx.destination); n.start(t + t1); };
  if (nom === 'foudre') { bruit(.09, 'highpass', 2500, 1800, .5 * fort); bruit(1.4, 'lowpass', 2400, 120, .7 * fort, .03); bip('sine', 70, 34, .9, .45 * fort, .02); }
  else if (nom === 'charge') bip('sawtooth', 300, 900, .22, .03);
  else if (nom === 'rythme') { bip('triangle', 2350, 2350, .18, .09); bip('sine', 3520, 3520, .25, .05, .02); }
  else if (nom === 'trace') bip('sine', 520 + Math.random() * 400, 900, .08, .025);
  else if (nom === 'dan') [523, 659, 784, 1047, 1319].forEach((f, i) => bip('sine', f, f * 1.01, .35, .06, i * .045));
  else if (nom === 'morsure') { bip('sine', 180, 176, 1.6, .25); bip('sine', 271, 268, 1.3, .12); bip('sine', 433, 430, 1.0, .07); bruit(.12, 'bandpass', 900, 500, .25); }
  else if (nom === 'miroir') { bruit(.6, 'bandpass', 400, 2600, .45); bip('sine', 1760, 1760, .9, .08, .05); bip('sine', 2637, 2637, .7, .05, .1); }
  else if (nom === 'renvoi') bip('triangle', 900, 1800, .15, .08);
  else if (nom === 'legba') { bruit(.32, 'bandpass', 300, 3200, .4); bip('triangle', 392, 784, .2, .05); }
  else if (nom === 'sort') { bip('sawtooth', 110, 70, .5, .05); bip('square', 55, 52, .4, .03); }
  else if (nom === 'touche') { bip('sine', 160, 60, .35, .35); bruit(.2, 'lowpass', 700, 200, .4); }
  else if (nom === 'purifie') [1320, 1760, 2637, 3520].forEach((f, i) => bip('sine', f, f, .7 - i * .1, .05, i * .035));
  else if (nom === 'borne') { bip('sine', 75, 45, .35, .4); bruit(.15, 'lowpass', 500, 150, .5); bip('sawtooth', 233, 220, .5, .025, .05); }
  else if (nom === 'casse') { bruit(.25, 'bandpass', 1800, 600, .5); bip('square', 330, 200, .12, .04); }
  else if (nom === 'nait') bip('sawtooth', 62, 90, .6, .04);
  else if (nom === 'prepare') { bip('sawtooth', 140, 420, PREPARE, .025); bip('sine', 280, 840, PREPARE, .03); }
  else if (nom === 'parade') { [1047, 1319, 1568, 2093].forEach((f, i) => bip('triangle', f, f, .5, .07, i * .03)); bruit(.3, 'highpass', 3000, 5000, .25); }
  else if (nom === 'brise') { bruit(.5, 'bandpass', 2400, 400, .6); bip('square', 440, 110, .4, .06); bip('sine', 880, 220, .5, .05, .05); }
  else if (nom === 'bouclier') { bip('square', 220, 200, .12, .05); bip('square', 330, 300, .12, .04, .04); }
}

// ---------- L'interface : les cauris, la ligne, les vagues ; les quatre pouvoirs en rond, en bas à droite ----------
function creerUI() {
  if (C.ui) return C.ui;
  const app = document.getElementById('app'), el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstChild; app.append(n); return n; };
  const haut = el(`<div class="fc-haut" hidden aria-live="polite"><div class="fc-cauris" aria-label="Ton souffle">${'<i></i>'.repeat(5)}</div><div class="fc-ligne"><small>Ligne de Cadjèhoun</small><span class="fc-barre"><i></i></span></div><div class="fc-vagues" aria-label="Vagues">${'<i></i>'.repeat(VAGUES.length)}</div></div>`);
  const pouvoirs = el(`<div class="fc-pouvoirs" hidden>${Object.keys(ICONES).map(k => `<button type="button" class="fc-p fc-${k}" data-p="${k}" hidden aria-label="${NOMS[k]} (${TOUCHES[k][0]})" title="${NOMS[k]} (${TOUCHES[k][0]})">${ICONES[k]}${kbdP(k)}<span class="fc-nom">${NOMS[k]}</span></button>`).join('')}<p class="fc-aide-pad">${kbdP('cible')} changer de cible</p></div>`);
  const badges = el('<div class="fc-badges" aria-hidden="true"></div>'), fiche = el('<div class="fc-fiche" hidden aria-live="polite"></div>');
  const trace = el(`<div class="fc-trace" aria-hidden="true"><p>${coarse ? 'Trace un cercle autour des ombres avec ton doigt. Touche encore le serpent : il s’enroule autour de toi.' : 'Trace un cercle autour des ombres (clic maintenu). E encore : le serpent s’enroule autour de toi. Échap : annuler.'}</p></div>`);
  const touche = el('<div class="fc-touche" aria-hidden="true"></div>'), eclair = el('<div class="fc-eclair" aria-hidden="true"></div>');
  pouvoirs.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); bouton(b.dataset.p); }));
  pouvoirs.addEventListener('pointerdown', e => e.stopPropagation()); // pas de rotation de la caméra en touchant un pouvoir
  return (C.ui = { haut, pouvoirs, trace, touche, eclair, badges, fiche, b: Object.fromEntries([...pouvoirs.querySelectorAll('[data-p]')].map(b => [b.dataset.p, b])), cauris: [...haut.querySelectorAll('.fc-cauris i')], vagues: [...haut.querySelectorAll('.fc-vagues i')], barre: haut.querySelector('.fc-barre') });
}
function majUI() {
  const U = C.ui; if (!U) return;
  U.cauris.forEach((c, i) => c.classList.toggle('perdu', i >= C.souffle));
  U.barre.firstChild.style.width = `${Math.max(0, C.vie)}%`; U.barre.classList.toggle('faible', C.vie < 35);
  U.vagues.forEach((v, i) => { v.classList.toggle('faite', i < C.vague); v.classList.toggle('en-cours', i === C.vague); });
  for (const [k, b] of Object.entries(U.b)) {
    b.hidden = !C.pouvoirs.has(k);
    b.style.setProperty('--cd', (Math.max(0, C.cd[k]) / RECHARGE[k]).toFixed(3));
    b.classList.toggle('pret', C.cd[k] <= 0);
  }
  U.b.dan.style.setProperty('--anneau', (C.ace / 100).toFixed(3));
  U.b.foudre.style.setProperty('--anneau', (C.transe / 100).toFixed(3));
  U.b.foudre.classList.toggle('transe', C.transe >= 100);
  U.b.dan.classList.toggle('actif', !!C.trace);
}
function flotte(texte, x, y, z, classe = '') {
  const v = new THREE.Vector3(x, y, z).project(camera); if (v.z > 1) return;
  const r = canvas.getBoundingClientRect(), d = document.createElement('div');
  d.className = `fc-flotte ${classe}`; d.textContent = texte; d.style.left = `${r.left + (v.x + 1) / 2 * r.width}px`; d.style.top = `${r.top + (1 - v.y) / 2 * r.height}px`;
  document.getElementById('app').append(d); setTimeout(() => d.remove(), 1000);
}
function astuce(id, texte) { if (C.astuce.has(id)) return; C.astuce.add(id); C.o.ligne?.(texte); }
const icones = l => l.map(k => `<i class="fc-i fc-i-${k}">${ICONES[k]}</i>`).join('');
/** La première fois qu'une ombre paraît : son nom, ce qu'elle fait, ce qui la chasse (sans arrêter le combat). */
function presenter(type) {
  if (C.vus.has(type)) return; C.vus.add(type);
  const F = FICHES[type], U = C.ui; clearTimeout(C.ficheT);
  U.fiche.innerHTML = `<b>${F.nom}</b><span>${F.quoi}</span><span class="fc-faible">${type === 'grand' ? `${icones(['dan'])}<small>ou</small>${icones(['miroir'])}<small>puis</small>${icones(['foudre'])}` : icones(F.faible.filter(k => C.pouvoirs.has(k)))}</span>`;
  U.fiche.hidden = false; U.fiche.classList.remove('sort'); void U.fiche.offsetWidth; U.fiche.classList.add('entre');
  C.ficheT = setTimeout(() => { U.fiche.classList.add('sort'); C.ficheT = setTimeout(() => { U.fiche.hidden = true; }, 500); }, 6000);
}
/** Au-dessus de chaque ombre : ce qui la chasse. Le Grand Arpenteur montre son bouclier (et ce qui l'ouvre), puis la foudre. */
function majBadges() {
  const r = canvas.getBoundingClientRect(), vise = cibleActuelle();
  // Le bord du haut : sous les cauris et la ligne (en portrait, ils descendent bien plus bas qu'en paysage).
  const haut = Math.min(.7, 1 - 2 * ((C.ui.haut.getBoundingClientRect().bottom + 34 - r.top) / r.height));
  for (const E of C.ennemis) {
    if (!E.badge) { E.badge = document.createElement('div'); C.ui.badges.append(E.badge); }
    const d = E.badge, cache = E.etat === 'meurt' || E.etat === 'nait' || C.pause;
    const ouvert = E.lie > 0 || E.brise > 0;
    const faible = FICHES[E.type].faible.filter(k => C.pouvoirs.has(k)); // seulement les pouvoirs déjà reçus (vague 1 : la foudre)
    const cle = E.type === 'grand' ? (ouvert ? 'g-ouvert' : `g-${E.bouclierPv}`) : `${E.type}-${faible.join()}`;
    if (d.dataset.cle !== cle) {
      d.dataset.cle = cle; d.className = `fc-badge fc-b-${E.type}${ouvert ? ' ouvert' : ''}`;
      d.innerHTML = E.type !== 'grand' ? icones(faible)
        : ouvert ? `${icones(['foudre'])}<small>Frappe !</small>`
          : `<span class="fc-bouclier">${ICONE_BOUCLIER}<b>${'<u></u>'.repeat(E.bouclierPv)}${'<u class="vide"></u>'.repeat(3 - E.bouclierPv)}</b></span>${icones(['dan'])}<small>ou</small>${icones(['miroir'])}`;
    }
    d.classList.toggle('vise', E === vise);
    if (cache) { d.style.display = 'none'; continue; }
    const v = ombresTmp.set(E.x, sol(E.x, E.z) + 2.25 * E.T.taille + (E.lie > 0 ? .35 : 0), E.z).project(camera);
    // Hors de l'écran (ou derrière la caméra) : le signe reste au bord, avec une flèche vers l'ombre qui arrive.
    let x = v.x, y = v.y; const derriere = v.z > 1; if (derriere) { x = -x; y = -y; }
    const bord = derriere || x < -.86 || x > .86 || y < -.82 || y > haut;
    if (bord) { const k = Math.min(.86 / Math.max(Math.abs(x), 1e-3), (y > 0 ? haut : .82) / Math.max(Math.abs(y), 1e-3)); x *= Math.min(1, k); y *= Math.min(1, k); if (derriere && Math.hypot(x, y) < .5) { const a = Math.atan2(y, x) || -Math.PI / 2; x = Math.cos(a) * .82; y = Math.max(-.82, Math.min(haut, Math.sin(a) * .82)); } }
    d.classList.toggle('bord', bord); if (bord) d.style.setProperty('--fl', `${Math.atan2(-y, x).toFixed(3)}rad`);
    d.style.display = ''; d.style.transform = `translate(${(r.left + (x + 1) / 2 * r.width).toFixed(1)}px, ${(r.top + (1 - y) / 2 * r.height).toFixed(1)}px) translate(-50%, ${bord ? '-50%' : '-100%'})`;
  }
}

// ---------- La ligne : ses points, la distance qui y mène ----------
function preparerLigne(pts) {
  C.pts = pts; C.cum = [0];
  for (let i = 1; i < pts.length; i++) C.cum.push(C.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  C.L = C.cum[C.cum.length - 1];
}
function surLigne(d) { // le point à d mètres
  const P = C.pts, cum = C.cum; d = THREE.MathUtils.clamp(d, 0, C.L);
  let i = 1; while (i < P.length - 1 && cum[i] < d) i++;
  const k = (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1);
  return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k];
}
function distLigne(x, z) { // distance à la partie défendue (les 140 derniers mètres) et position le long de la ligne
  const P = C.pts; let best = 1e9, bd = 0;
  for (let i = 1; i < P.length; i++) {
    if (C.cum[i] < C.L - 140) continue;
    const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, k = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(ax + dx * k - x, az + dz * k - z); if (d < best) { best = d; bd = C.cum[i - 1] + Math.sqrt(l2) * k; }
  }
  return { d: best, le: bd };
}
const sol = (x, z) => hauteur(x, z, C.y0);

// ---------- Les ombres de Sossa ----------
const ombresTmp = new THREE.Vector3();
function lieuxDeSortie() {
  construireReseau();
  const [fx, fz] = C.centre, S = C.o.S, out = [];
  // Autour du bout de la ligne, devant Koffi : les carrefours à 6-30 m de la colonne de lumière, pas sur ses talons.
  const R = construireReseau();
  for (const [n] of noeudsPres(fx, fz, 30)) { const x = R.X[n], z = R.Z[n]; if (Math.hypot(x - S.x, z - S.z) > 10 && Math.hypot(x - fx, z - fz) > 5) out.push([x, z]); }
  if (out.length < 4) { // sinon, en arc de cercle de l'autre côté de la colonne
    const a0 = Math.atan2(fx - S.x, fz - S.z);
    for (let k = -2; k <= 2; k++) { const a = a0 + k * .55, x = fx + Math.sin(a) * 12, z = fz + Math.cos(a) * 12; out.push([x, z]); }
  }
  return out;
}
function choisirPlace(pres = null) { // où planter : sur les 55 derniers mètres, loin des autres bornes
  for (let essai = 0; essai < 30; essai++) {
    const d = pres !== null ? THREE.MathUtils.clamp(pres + (Math.random() - .5) * 7, 4, C.L - 2) : C.L - 3 - Math.random() * 36;
    if (pres !== null || C.bornes.every(b => !b.vivante || Math.abs(b.d - d) > 5) && C.ennemis.every(e => e.place === undefined || Math.abs(e.place - d) > 5)) return d;
  }
  return C.L - 3 - Math.random() * 36;
}
function chemin(x, z, tx, tz) {
  const droit = Math.hypot(tx - x, tz - z);
  try { const it = itineraire(x, z, null, tx, tz); if (it && it.length > 1 && longueur(it) < droit * 1.9 + 10) return [...it.slice(1), [tx, tz]]; } catch { /* pas de route : tout droit */ }
  return [[tx, tz]];
}
function creerOmbre(type, x, z, groupe) {
  const T = TYPES[type], graine = 9100 + ((Math.random() * 5000) | 0);
  const modele = personne(graine, {}), mat = matOmbre(type === 'grand' ? '#ff3b5c' : type === 'jeteur' ? '#c04bff' : '#7a4bff');
  modele.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; } });
  const g = new THREE.Group(); g.add(modele); modele.scale.setScalar(T.taille);
  // Les yeux : deux braises, qui suivent la tête.
  const yeux = new THREE.Group(), cY = type === 'grand' ? '#ff2a3a' : '#ff5a2a';
  for (const s of [-1, 1]) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: cY, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); o.scale.setScalar(.12); o.position.set(s * .045, -.2, .1); yeux.add(o); }
  (modele.userData.tete || g).add(yeux);
  // La nuit, une ombre noire ne se voit pas : une flaque violette sous ses pieds, et un halo derrière elle.
  const cA = type === 'grand' ? '#ff2a5a' : '#8a3bff';
  const flaque = new THREE.Mesh(disque(), matAdd(cA, .5)); flaque.scale.setScalar(1.15 * T.taille); flaque.position.y = .07; flaque.renderOrder = 4; g.add(flaque);
  const noyau = new THREE.Mesh(disque(), new THREE.MeshBasicMaterial({ map: texFlaque(), transparent: true, depthWrite: false, opacity: .8 })); noyau.scale.setScalar(.6 * T.taille); noyau.position.y = .08; noyau.renderOrder = 5; g.add(noyau);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: cA, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .5 })); aura.scale.set(1.9 * T.taille, 2.8 * T.taille, 1); aura.position.y = 1.05 * T.taille; aura.renderOrder = 3; g.add(aura);
  let borne = null;
  if (type !== 'jeteur') { borne = creerBorne(type === 'grand' ? 1.5 : 1); (modele.userData.main || g).add(borne); borne.position.set(.05, .1, 0); borne.rotation.set(.9, 0, .2); }
  let bouclier = null;
  if (T.bouclier) { // le bouclier de Sossa : une bulle rouge sombre, parcourue de veines, que seule la prise de Dan ouvre
    bouclier = new THREE.Mesh(geo('bulle', () => new THREE.SphereGeometry(1.25, 28, 18)), new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: .16 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uT, uA; varying vec3 vN, vV, vP; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0); float v = abs(sin(vP.y * 7.0 + sin(vP.x * 6.0 + uT * 1.7) * 1.6 + sin(vP.z * 5.0 - uT) * 1.2)); float veine = smoothstep(.12, .0, v); gl_FragColor = vec4(mix(vec3(.55, .02, .12), vec3(1.0, .25, .35), veine), (f * .8 + veine * .5) * (.4 + uA * 3.0)); }',
    }));
    bouclier.position.y = 1.25; bouclier.scale.set(1, 1.45, 1); bouclier.material.opacity = .16; g.add(bouclier);
  }
  g.position.set(x, sol(x, z), z); scene.add(g);
  const E = { type, T, g, modele, mat, pv: T.pv, x, z, cap: 0, etat: 'nait', t: 0, chemin: [], borne, bouclier, bouclierPv: 3, brise: 0, groupe, lie: 0, recharge: 1.5 + Math.random() * 1.5, flash: 0, vx: 0, vz: 0, recul: null, place: undefined, ancre: null };
  presenter(type);
  modele.scale.y = .01;
  sfx('nait'); emettre(C.fumee, x, sol(x, z) + .3, z, 16, { couleur: '#1b0a26', vitesse: 1.2, vie: 1.4, taille: 1.6, monte: .8 });
  C.ennemis.push(E);
  return E;
}
function creerBorne(ech = 1) {
  const m = new THREE.Mesh(geo('borne', () => new THREE.BoxGeometry(.24, .62, .24).translate(0, .31, 0)), M.matBorne ??= new THREE.MeshStandardMaterial({ map: texBorne(), roughness: .85, emissive: '#3a0a08', emissiveIntensity: .4 }));
  m.scale.setScalar(ech); return m;
}
function planter(E) {
  const d = E.place, [x, z] = surLigne(d), y = sol(x, z);
  const m = creerBorne(E.type === 'grand' ? 1.6 : 1.15); m.position.set(x, y - .6, z); m.rotation.y = Math.random() * 6; scene.add(m);
  const anneau = new THREE.Mesh(disque(), matAdd('#ff2a4a', .55)); anneau.scale.setScalar(1.4); anneau.position.set(x, y + .08, z); anneau.renderOrder = 6; scene.add(anneau);
  if (E.borne) { E.borne.parent?.remove(E.borne); E.borne = null; }
  const B = { m, anneau, x, z, y, d, pv: 1, vivante: true, monte: 0, drain: E.type === 'grand' ? 2.4 : 1.05 };
  C.bornes.push(B); sfx('borne'); emettre(C.fumee, x, y + .2, z, 10, { couleur: '#2a0a1a', vitesse: 1.6, vie: 1, taille: 1.1 });
  return B;
}
function casserBorne(B) {
  if (!B.vivante) return; B.vivante = false;
  sfx('casse'); emettre(C.lumiere, B.x, B.y + .5, B.z, 26, { couleur: '#7fe9ff', vitesse: 4, vie: .9, taille: .5, gravite: 4 }); emettre(C.lumiere, B.x, B.y + .3, B.z, 14, { couleur: '#ffd27a', vitesse: 1.5, vie: 1.4, taille: .7, monte: 1.4 });
  C.effets.push({ t: 0, d: .5, f: (k) => { B.m.scale.setScalar((1 - k) * B.m.scale.x || .001); B.anneau.material.opacity = .55 * (1 - k); }, fin: () => { scene.remove(B.m, B.anneau); B.anneau.material.dispose(); } });
}
function toucher(E, dmg, { force = false, de = null, combo = false } = {}) {
  if (E.etat === 'meurt' || E.etat === 'nait') return false;
  if (E.T.bouclier && E.lie <= 0 && !(E.brise > 0) && !force) { // le Grand Arpenteur : la foudre glisse sur son bouclier fermé
    sfx('bouclier'); E.bouclier.material.uniforms.uA.value = .6; flotte('Bouclier : Dan ou miroir d’abord !', E.x, sol(E.x, E.z) + 2.6, E.z, 'fc-non');
    astuce('bouclier', 'La foudre glisse sur le Grand Arpenteur : enferme-le dans le cercle de Dan, ou renvoie-lui ses malédictions avec le miroir.'); return false;
  }
  if (combo && (E.lie > 0 || E.brise > 0) && !E.comboDit) { // Dan ou Mami Wata ont ouvert la voie à Hevioso
    E.comboDit = true; dmg *= E.T.bouclier ? 1.5 : 1; flotte(E.lie > 0 ? 'Dan + Hevioso !' : 'Mami Wata + Hevioso !', E.x, sol(E.x, E.z) + 2.9, E.z, 'fc-or fc-grand');
  }
  E.pv -= dmg; E.flash = 1;
  if (de) { const dx = E.x - de[0], dz = E.z - de[1], l = Math.hypot(dx, dz) || 1; E.recul = { vx: dx / l * 11, vz: dz / l * 11, t: .2 }; }
  C.gel = Math.max(C.gel || 0, E.pv <= 0 ? .09 : .06); // un arrêt sur image au moment du coup : on le sent
  if (E.pv <= 0) liberer(E);
  return true;
}
/** Une malédiction renvoyée frappe le bouclier fermé du Grand Arpenteur : trois coups (deux pour une parade parfaite) l'ouvrent 6 s. */
function abimerBouclier(E, n) {
  E.bouclierPv = Math.max(0, E.bouclierPv - n); E.bouclier.material.uniforms.uA.value = .9; E.flash = .6;
  const y = sol(E.x, E.z);
  if (E.bouclierPv > 0) { sfx('bouclier'); flotte(`Bouclier ${E.bouclierPv}/3`, E.x, y + 2.8, E.z, 'fc-bleu'); return; }
  E.brise = 6; E.bouclierPv = 3; sfx('brise');
  flotte('Bouclier brisé ! Hevioso, maintenant !', E.x, y + 2.9, E.z, 'fc-or fc-grand');
  emettre(C.lumiere, E.x, y + 1.3, E.z, 40, { couleur: '#ff5a6a', vitesse: 5, vie: .8, taille: .5, gravite: 3, etale: .9 });
  emettre(C.lumiere, E.x, y + 1.3, E.z, 20, { couleur: '#7fe9ff', vitesse: 3, vie: .7, taille: .4 });
}
/** L'ombre retourne à la lumière : elle se dissout en or, sa borne tombe et disparaît. */
function liberer(E) {
  if (E.etat === 'meurt') return;
  E.etat = 'meurt'; E.t = 0; E.lie = 0;
  sfx('purifie'); const y = sol(E.x, E.z);
  emettre(C.lumiere, E.x, y + 1.1, E.z, 60, { couleur: '#ffd27a', vitesse: 5, vie: 1.1, taille: .6, monte: 1.6, etale: .8 });
  emettre(C.lumiere, E.x, y + 1.2, E.z, 28, { couleur: '#ffffff', vitesse: 7, vie: .45, taille: .5 });
  C.secousse = Math.max(C.secousse, .28);
  if (E.borne) { E.borne.parent?.remove(E.borne); E.borne = null; }
  C.stats.liberes = (C.stats.liberes || 0) + 1;
}
function retirerOmbre(E) {
  E.badge?.remove(); E.badge = null; if (C.cibleFixe === E) C.cibleFixe = null;
  scene.remove(E.g); E.modele.userData.liberer?.(); E.mat.dispose(); E.g.traverse(o => { if (o.isSprite || (o.isMesh && o.material !== E.mat && o.material !== M.matBorne)) o.material.dispose(); });
}
function majOmbres(dt) {
  const S = C.o.S, lent = dt * C.lent, leurre = C.leurre;
  for (const E of C.ennemis) {
    E.t += lent; E.flash = Math.max(0, E.flash - dt * 5); E.mat.userData.u.uFlash.value = E.flash * .9;
    if (E.brise > 0) { E.brise -= dt; if (E.brise <= 0) { E.brise = 0; flotte('Le bouclier revient', E.x, sol(E.x, E.z) + 2.8, E.z, 'fc-non'); } }
    if (E.lie <= 0 && !(E.brise > 0)) E.comboDit = false; // la voie refermée : la prochaine ouverture sera redite
    if (E.bouclier) { const u = E.bouclier.material.uniforms; E.bouclier.visible = E.lie <= 0 && !(E.brise > 0) && E.etat !== 'meurt'; u.uT.value = C.t; u.uA.value += (.16 - u.uA.value) * Math.min(1, dt * 4); }
    const y = sol(E.x, E.z);
    if (E.etat === 'nait') { // sort de sa flaque
      const k = Math.min(1, E.t / .9); E.modele.scale.y = E.T.taille * Math.max(.01, k * k * (3 - 2 * k));
      if (k >= 1) { E.etat = 'marche'; E.t = 0; }
      E.g.position.set(E.x, y, E.z); continue;
    }
    if (E.etat === 'meurt') {
      const k = Math.min(1, E.t / .6); E.mat.userData.u.uDissout.value = k; E.g.position.y = y + k * 1.2;
      E.g.children.forEach(c => { if (c !== E.modele && c.material) c.material.opacity *= .9; });
      continue;
    }
    if (E.recul) { E.x += E.recul.vx * dt; E.z += E.recul.vz * dt; E.recul.t -= dt; if (E.recul.t <= 0) E.recul = null; }
    if (E.lie > 0) { // tenu par Dan : immobile, un peu soulevé
      E.lie -= dt; if (E.charge) { E.charge.visible = false; E.chargeSon = false; } E.g.position.set(E.x, y + .35 + .05 * Math.sin(C.t * 9), E.z); E.modele.userData.jouer?.('idle'); E.modele.userData.allure?.(0);
      if (E.lien) { E.lien.visible = true; E.lien.rotation.y += dt * 3; E.lien.material.opacity = .5 + .3 * Math.sin(C.t * 10); }
      continue;
    }
    if (E.lien) E.lien.visible = false;
    let v = 0;
    const versKoffi = Math.atan2(S.x - E.x, S.z - E.z);
    if (E.type === 'arpenteur' || E.type === 'grand') {
      if (E.etat === 'marche') {
        if (E.place === undefined) {
          E.place = E.type === 'grand' ? C.L : E.groupe ? choisirPlace(C.groupeD ??= choisirPlace()) : choisirPlace();
          const [tx, tz] = surLigne(E.place); E.chemin = chemin(E.x, E.z, tx + (Math.random() - .5) * (E.groupe ? 1.6 : 0), tz + (Math.random() - .5) * (E.groupe ? 1.6 : 0));
        }
        const p = E.chemin[0];
        if (p) {
          const dx = p[0] - E.x, dz = p[1] - E.z, d = Math.hypot(dx, dz); v = E.T.vitesse;
          if (d < .4) E.chemin.shift(); else { E.x += dx / d * v * lent; E.z += dz / d * v * lent; E.cap = Math.atan2(dx, dz); }
        } else { E.etat = 'plante'; E.t = 0; }
      } else if (E.etat === 'plante') { // il enfonce sa borne (3 s) ; le Grand Arpenteur, lui, coupe la ligne à sa source
        if (E.type === 'grand') { E.etat = 'garde'; E.coupe = planter(E); }
        else if (E.t > 2.2) { planter(E); E.etat = 'garde'; E.t = 0; }
        else if (E.borne) { E.borne.rotation.x = .9 * (1 - E.t / 2.2); }
      } else if (E.etat === 'garde') { // il reste près de sa borne, tourné vers Koffi
        E.cap = versKoffi;
      }
    }
    if (E.type === 'jeteur') { // garde ses distances (7 à 11 m), le long de la ligne, et jette
      const cible = leurre ? [leurre.x, leurre.z] : [S.x, S.z];
      const d = Math.hypot(cible[0] - E.x, cible[1] - E.z);
      E.ancreT = (E.ancreT || 0) - lent;
      if (!E.ancre || E.ancreT <= 0) {
        E.ancreT = 2.5 + Math.random() * 2;
        let best = null, bs = 1e9;
        for (let k = 0; k < 16; k++) { const dd = C.L - Math.random() * 90, [x, z] = surLigne(dd), dk = Math.hypot(x - cible[0], z - cible[1]), s = Math.abs(dk - 9) + Math.hypot(x - E.x, z - E.z) * .15; if (s < bs) { bs = s; best = [x + (Math.random() - .5) * 3, z + (Math.random() - .5) * 3]; } }
        E.ancre = best;
      }
      const dx = E.ancre[0] - E.x, dz = E.ancre[1] - E.z, da = Math.hypot(dx, dz);
      if (da > .5) { v = E.T.vitesse; E.x += dx / da * v * lent; E.z += dz / da * v * lent; }
      E.cap = Math.atan2(cible[0] - E.x, cible[1] - E.z);
      if (d < 18) { E.recharge -= lent; preparer(E); if (E.recharge <= 0) { E.recharge = E.T.jette * (.8 + Math.random() * .4); jeter(E, cible); } }
    }
    if (E.type === 'grand' && E.etat === 'garde') { // et lui aussi jette : trois malédictions en éventail
      const cible = leurre ? [leurre.x, leurre.z] : [S.x, S.z];
      if (Math.hypot(cible[0] - E.x, cible[1] - E.z) < 16) { E.recharge -= lent; preparer(E); if (E.recharge <= 0) { E.recharge = E.T.jette; for (const a of [-.32, 0, .32]) jeter(E, cible, a); } }
    }
    E.g.position.set(E.x, y, E.z); E.g.rotation.y += Math.atan2(Math.sin(E.cap - E.g.rotation.y), Math.cos(E.cap - E.g.rotation.y)) * Math.min(1, dt * 8);
    const anim = v > .1 ? 'marche' : E.etat === 'plante' ? 'parle' : 'idle';
    E.modele.userData.allure?.(v * C.lent); if (E.gesteT > 0) E.gesteT -= dt; else E.modele.userData.jouer?.(anim); // le bras levé du jet, le temps du geste
    if (Math.random() < dt * 5) emettre(C.fumee, E.x + (Math.random() - .5) * .5, y + .2 + Math.random() * 1.2, E.z + (Math.random() - .5) * .5, 1, { couleur: '#170822', vitesse: .3, vie: 1.2, taille: 1.1, monte: .6 });
  }
  for (let i = C.ennemis.length - 1; i >= 0; i--) { const E = C.ennemis[i]; if (E.etat === 'meurt' && E.t > .65) { retirerOmbre(E); C.ennemis.splice(i, 1); } }
}

// ---------- Les malédictions : des boules violettes qui suivent Koffi (un peu) ----------
/** Les mains s'allument avant le jet : c'est le moment de lever le miroir (la parade). */
function preparer(E) {
  const k = 1 - E.recharge / PREPARE;
  if (E.recharge > PREPARE) { if (E.charge) E.charge.visible = false; return; }
  if (!E.charge) { E.charge = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: '#d07bff', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); E.charge.position.set(0, 1.75 * E.T.taille, .3); E.g.add(E.charge); }
  if (!E.charge.visible || !E.chargeSon) { E.charge.visible = true; E.chargeSon = true; sfx('prepare'); }
  E.charge.scale.setScalar((.4 + 1.1 * k) * E.T.taille); E.charge.material.opacity = .5 + .5 * k;
}
function jeter(E, cible, ecart = 0) {
  if (E.charge) E.charge.visible = false; E.chargeSon = false;
  const y = sol(E.x, E.z) + 1.5 * E.T.taille, a = Math.atan2(cible[0] - E.x, cible[1] - E.z) + ecart;
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: '#b04bff', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.scale.setScalar(.75); m.position.set(E.x, y, E.z); scene.add(m);
  C.sorts.push({ m, x: E.x, y, z: E.z, vx: Math.sin(a) * 6.5, vz: Math.cos(a) * 6.5, vie: 4.2, source: E, renvoye: false });
  E.modele.userData.jouer?.('salut'); E.gesteT = .7; sfx('sort');
}
function majSorts(dt) {
  const S = C.o.S, lent = dt * C.lent;
  for (let i = C.sorts.length - 1; i >= 0; i--) {
    const B = C.sorts[i]; B.vie -= lent;
    if (B.renvoye && B.source && B.source.etat !== 'meurt') { // renvoyée : elle retourne à qui l'a jetée
      const s = B.source, a = Math.atan2(s.x - B.x, s.z - B.z), b = Math.atan2(B.vx, B.vz), v = Math.hypot(B.vx, B.vz), d = Math.atan2(Math.sin(a - b), Math.cos(a - b)), nb = b + THREE.MathUtils.clamp(d, -5 * lent, 5 * lent);
      B.vx = Math.sin(nb) * v; B.vz = Math.cos(nb) * v;
    } else if (!B.renvoye) { // il vise Koffi, ou le carrefour de Legba
      const c = C.leurre ? [C.leurre.x, C.leurre.z] : [S.x, S.z], a = Math.atan2(c[0] - B.x, c[1] - B.z), b = Math.atan2(B.vx, B.vz);
      const v = Math.hypot(B.vx, B.vz), d = Math.atan2(Math.sin(a - b), Math.cos(a - b)), nb = b + THREE.MathUtils.clamp(d, -1.5 * lent, 1.5 * lent);
      B.vx = Math.sin(nb) * v; B.vz = Math.cos(nb) * v;
    }
    B.x += B.vx * lent; B.z += B.vz * lent; B.y += (sol(B.x, B.z) + 1.2 - B.y) * Math.min(1, dt * 2);
    B.m.position.set(B.x, B.y, B.z); B.m.scale.setScalar(.7 + .12 * Math.sin(C.t * 20 + i));
    if (Math.random() < dt * 30) emettre(C.lumiere, B.x, B.y, B.z, 1, { couleur: B.renvoye ? '#7fe9ff' : '#9a3bff', vitesse: .3, vie: .45, taille: .35 });
    let fini = B.vie <= 0;
    if (!fini && B.renvoye) { // renvoyé par le miroir : il frappe les ombres
      for (const E of C.ennemis) if (E.etat !== 'meurt' && E.etat !== 'nait' && Math.hypot(E.x - B.x, E.z - B.z) < .9 * E.T.taille) {
        if (E.T.bouclier && E.lie <= 0 && !(E.brise > 0)) abimerBouclier(E, B.parfait ? 2 : 1); // sa propre malédiction : elle use son bouclier
        else toucher(E, B.parfait ? 8 : 4, { de: [B.x, B.z] });
        fini = true; break;
      }
    } else if (!fini) {
      const dk = Math.hypot(S.x - B.x, S.z - B.z);
      if (C.miroir > 0 && dk < 1.7) { // le miroir de Mami Wata : la malédiction repart vers qui l'a jetée
        const s = B.source, a = s && s.etat !== 'meurt' ? Math.atan2(s.x - B.x, s.z - B.z) : Math.atan2(B.x - S.x, B.z - S.z), parfait = C.t - C.miroirT0 <= PARADE;
        const v = parfait ? 15 : 11; B.vx = Math.sin(a) * v; B.vz = Math.cos(a) * v; B.renvoye = true; B.parfait = parfait; B.vie = 3; B.m.material.color.set(parfait ? '#ffe08a' : '#7fe9ff'); sfx(parfait ? 'parade' : 'renvoi');
        C.stats.renvois = (C.stats.renvois || 0) + 1;
        if (parfait) { // la parade parfaite : le temps ralentit un instant, la transe monte, le miroir revient vite
          C.stats.parades = (C.stats.parades || 0) + 1; C.ralenti = .45; C.transe = Math.min(100, C.transe + 20); C.cd.miroir = Math.min(C.cd.miroir, .6);
          flotte('Parade parfaite !', S.x, S.y + 2.6, S.z, 'fc-or fc-grand'); B.m.scale.setScalar(1.1);
        } else if (!C.astuce.has('parade')) { flotte('Renvoyée !', S.x, S.y + 2.4, S.z, 'fc-bleu'); astuce('parade', 'Lève le miroir juste quand leurs mains s’allument : la parade parfaite renvoie la malédiction deux fois plus fort.'); }
      } else if (C.leurre && Math.hypot(C.leurre.x - B.x, C.leurre.z - B.z) < .9) { fini = true; emettre(C.lumiere, B.x, B.y, B.z, 12, { couleur: '#ffd27a', vitesse: 2, vie: .5 }); }
      else if (dk < .75 && !C.dash) { fini = true; blesser(); }
    }
    if (fini) { emettre(C.lumiere, B.x, B.y, B.z, 10, { couleur: B.renvoye ? '#7fe9ff' : '#b04bff', vitesse: 2.4, vie: .45, taille: .4 }); scene.remove(B.m); B.m.material.dispose(); C.sorts.splice(i, 1); }
  }
}
function blesser() {
  if (C.invuln > 0) return;
  C.invuln = 1.1; C.souffle = Math.max(0, C.souffle - 1); C.secousse = Math.max(C.secousse, .3); sfx('touche');
  const U = C.ui; U.touche.classList.add('on'); setTimeout(() => U.touche.classList.remove('on'), 120);
  astuce('touche', coarse ? 'Touché ! Le miroir renvoie les malédictions ; la croix de Legba te fait bondir.' : 'Touché ! R : le miroir renvoie les malédictions. Espace : Legba te fait bondir.');
}

// ---------- Hevioso : la foudre ----------
function cibleEcran(cx, cy) { // l'ombre ou la borne la plus proche du doigt, sur l'écran
  const r = canvas.getBoundingClientRect(), rayon = coarse ? 95 : 70; let best = null, bd = rayon;
  const tester = (x, y, z, quoi) => { const v = ombresTmp.set(x, y, z).project(camera); if (v.z > 1) return; const px = r.left + (v.x + 1) / 2 * r.width, py = r.top + (1 - v.y) / 2 * r.height, d = Math.hypot(px - cx, py - cy); if (d < bd) { bd = d; best = quoi; } };
  for (const E of C.ennemis) if (E.etat !== 'meurt') { const y = sol(E.x, E.z); tester(E.x, y + 1.1 * E.T.taille, E.z, E); tester(E.x, y + .3, E.z, E); }
  for (const B of C.bornes) if (B.vivante) tester(B.x, B.y + .4, B.z, B);
  return best;
}
const plan = new THREE.Plane(), rayon = new THREE.Raycaster();
function solEcran(cx, cy) {
  const r = canvas.getBoundingClientRect(), ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  rayon.setFromCamera(ndc, camera); plan.set(new THREE.Vector3(0, 1, 0), -(C.o.S.y + .05));
  const p = new THREE.Vector3(); return rayon.ray.intersectPlane(plan, p) ? p : null;
}
/** La cible de la foudre : celle qu'on a choisie (clic, LT), sinon la plus proche ; marquée d'un cercle d'or. */
const vivante = c => (c.etat ? c.etat !== 'meurt' && c.etat !== 'nait' : c.vivante);
function cibleActuelle() {
  const c = C.cibleFixe, S = C.o.S;
  if (c && vivante(c) && Math.hypot(c.x - S.x, c.z - S.z) <= PORTEE) return c;
  C.cibleFixe = null; return plusProche();
}
function cibleSuivante() {
  const S = C.o.S, l = [...C.ennemis.filter(vivante), ...C.bornes.filter(B => B.vivante)].filter(c => Math.hypot(c.x - S.x, c.z - S.z) <= PORTEE).sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z));
  if (!l.length) return; C.cibleFixe = l[(l.indexOf(cibleActuelle()) + 1) % l.length]; sfx('trace');
}
function plusProche(max = PORTEE) { // à portée ; le Grand Arpenteur tenu par Dan d'abord, les bornes après les ombres
  const S = C.o.S; let best = null, bs = 1e9;
  const voir = (c, bonus) => { const d = Math.hypot(c.x - S.x, c.z - S.z); if (d <= max && d + bonus < bs) { bs = d + bonus; best = c; } };
  for (const E of C.ennemis) if (E.etat !== 'meurt' && E.etat !== 'nait') voir(E, E.T.bouclier ? (E.lie > 0 ? -20 : 15) : 0);
  for (const B of C.bornes) if (B.vivante) voir(B, 1);
  return best;
}
function tournerVers(x, z) { const S = C.o.S, a = Math.atan2(x - S.x, z - S.z), d = Math.atan2(Math.sin(a - S.cap), Math.cos(a - S.cap)); S.cap += d; S.orbite -= d; }
// Le geste du sort : avant, « salut » (Koffi faisait coucou aux ombres) ; maintenant le bras se lève et s'abat vers la cible (poserSort, personnages.js).
function geste(genre = 'foudre', vers = null) {
  const S = C.o.S; S.geste = 'idle'; S.gesteFin = 0;
  const p = vers || [S.x + Math.sin(S.cap) * 6, S.z + Math.cos(S.cap) * 6];
  S.moi?.userData.sort?.(p[0], sol(p[0], p[1]) + .4, p[1], genre);
}
function foudre(cible, point = null) {
  if (!C.pouvoirs.has('foudre') || C.cd.foudre > 0) return;
  const S = C.o.S, pos = cible ? [cible.x, cible.z] : point ? [point.x, point.z] : null; if (!pos) return;
  if (cible?.etat) C.cibleFixe = cible; // la cible cliquée devient celle qu'on marque
  if (Math.hypot(pos[0] - S.x, pos[1] - S.z) > PORTEE) { flotte('Trop loin', pos[0], S.y + 1, pos[1], 'fc-non'); return; }
  C.cd.foudre = RECHARGE.foudre;
  const ph = phase(), surTemps = ph.ecart < FENETRE, tempete = C.transe >= 100;
  if (surTemps) { C.transe = Math.min(100, C.transe + 25); C.stats.temps++; sfx('rythme'); }
  C.stats.foudres++;
  tournerVers(pos[0], pos[1]); geste('foudre', pos); braceletLueur('#ffd27a');
  if (tempete) { C.transe = 0; tempeteHevioso(); return; }
  frapper(cible, pos, surTemps ? 4 : 2, surTemps, .13); // la foudre tombe quand le bras s'abat : 0,13 s au lieu de 0,26 s d'attente
  if (!surTemps && C.stats.foudres === 3) astuce('rythme', 'Écoute la cloche et les tambours : la foudre tombée sur le temps frappe deux fois plus fort.');
}
function frapper(cible, pos, dmg, fort, delai = .26) {
  const y = sol(pos[0], pos[1]);
  const glyphe = new THREE.Mesh(disque(), matAdd(fort ? '#ffe08a' : '#bfe8ff', .0, texHache())); glyphe.position.set(pos[0], y + .1, pos[1]); glyphe.renderOrder = 7; scene.add(glyphe);
  sfx('charge');
  C.effets.push({
    t: 0, d: delai, f: k => { const p = cible && (cible.vivante || cible.etat) ? [cible.x, cible.z] : pos; glyphe.position.set(p[0], sol(p[0], p[1]) + .1, p[1]); glyphe.scale.setScalar((fort ? 2.6 : 2) * (1.6 - .6 * k)); glyphe.rotation.y += .12; glyphe.material.opacity = .9 * k; },
    fin: () => { const p = cible && (cible.vivante || (cible.etat && cible.etat !== 'meurt')) ? [cible.x, cible.z] : pos; scene.remove(glyphe); glyphe.material.dispose(); eclair(p[0], p[1], dmg, fort); },
  });
}
function eclair(x, z, dmg, fort) {
  const y = sol(x, z), R = fort ? 2.8 : 2.1;
  // L'éclair : une ligne brisée de petits prismes, un cœur blanc et un halo bleu.
  const pts = [], n = 16, h = 42;
  for (let i = 0; i <= n; i++) { const k = i / n, ec = (1 - k) * 2.4 * (i && i < n ? 1 : 0); pts.push(new THREE.Vector3(x + (Math.random() - .5) * ec, y + h * (1 - k), z + (Math.random() - .5) * ec)); }
  const g = new THREE.Group(), traits = [pts];
  for (const i0 of [4 + (Math.random() * 3 | 0), 9 + (Math.random() * 3 | 0)]) { // deux fourches qui partent du tronc
    const f = [pts[i0]], dir = new THREE.Vector3(Math.random() - .5, -1.2, Math.random() - .5).normalize();
    for (let k = 1; k < 5; k++) f.push(f[k - 1].clone().addScaledVector(dir, 2.2).add(new THREE.Vector3((Math.random() - .5) * 1.4, 0, (Math.random() - .5) * 1.4)));
    traits.push(f);
  }
  g.userData.mats = [];
  for (const [larg, coul, op] of [[.13, '#ffffff', 1], [.7, '#8fd8ff', .38]]) {
    const mat = new THREE.MeshBasicMaterial({ color: coul, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    traits.forEach((T, ti) => { for (let i = 0; i < T.length - 1; i++) { const a = T[i], b = T[i + 1], l = a.distanceTo(b), w = larg * (fort ? 1.4 : 1) * (ti ? .55 : 1), m = new THREE.Mesh(geo('seg', () => new THREE.CylinderGeometry(1, 1, 1, 5, 1, true)), mat); m.scale.set(w, l, w); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); } });
    g.userData.mats.push(mat);
  }
  scene.add(g);
  const marque = new THREE.Mesh(disque(), matAdd('#9fe2ff', .9)); marque.scale.setScalar(R * 1.4); marque.position.set(x, y + .09, z); marque.renderOrder = 7; scene.add(marque);
  C.effets.push({ t: 0, d: .38, f: k => { g.visible = k < .45 || Math.random() < .5; g.userData.mats.forEach((m, i) => { m.opacity = (i ? .45 : 1) * (1 - k); }); }, fin: () => { scene.remove(g); g.userData.mats.forEach(m => m.dispose()); } });
  C.effets.push({ t: 0, d: 1.2, f: k => { marque.material.opacity = .9 * (1 - k); marque.material.color.set(k < .2 ? '#e8f7ff' : '#3a6aa8'); }, fin: () => { scene.remove(marque); marque.material.dispose(); } });
  C.eclairI = fort ? 260 : 170; C.eclairP = new THREE.Vector3(x, y + 7, z); // la lampe du jeu (interieurs.js), le temps d'un éclair
  emettre(C.lumiere, x, y + .3, z, fort ? 46 : 30, { couleur: '#cfeeff', vitesse: 7, vie: .55, taille: .35, gravite: 9 });
  emettre(C.lumiere, x, y + .2, z, 12, { couleur: '#ffd27a', vitesse: 2, vie: 1, taille: .8, monte: 1 });
  sfx('foudre', fort ? 1.3 : 1.1); C.secousse = Math.max(C.secousse, fort ? .5 : .36);
  const U = C.ui; U.eclair.classList.remove('on'); void U.eclair.offsetWidth; U.eclair.classList.add('on');
  let touche = false;
  for (const E of C.ennemis) if (Math.hypot(E.x - x, E.z - z) < R + .4 * E.T.taille) { if (toucher(E, dmg, { de: [x, z], combo: true })) touche = true; }
  for (const B of C.bornes) if (B.vivante && Math.hypot(B.x - x, B.z - z) < R) { casserBorne(B); touche = true; }
  if (fort) flotte('Rythme !', x, y + 2.4, z, 'fc-or');
  return touche;
}
function tempeteHevioso() {
  const S = C.o.S, cibles = [...C.ennemis.filter(E => E.etat !== 'meurt' && E.etat !== 'nait' && !(E.T.bouclier && E.lie <= 0)), ...C.bornes.filter(B => B.vivante)].filter(c => Math.hypot(c.x - S.x, c.z - S.z) < 26).slice(0, 7);
  flotte('Tempête de Hevioso !', S.x, S.y + 2.6, S.z, 'fc-or fc-grand');
  if (!cibles.length) { frapper(null, [S.x + Math.sin(S.cap) * 6, S.z + Math.cos(S.cap) * 6], 4, true); return; }
  cibles.forEach((c, i) => frapper(c, [c.x, c.z], 4, true, .15 + i * .1));
}
function braceletLueur(couleur) {
  const S = C.o.S, main = S.moi?.getObjectByName?.('L_Hand') || S.moi?.userData.main; if (!main) return;
  C.bracelet ??= new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const b = C.bracelet; if (b.parent !== main) main.add(b);
  const ws = new THREE.Vector3(); main.getWorldScale(ws); b.scale.setScalar(.6 / (ws.x || 1)); b.material.color.set(couleur); b.material.opacity = 1;
}

// ---------- Dan : le serpent arc-en-ciel ----------
const VS_SERPENT = `attribute float aU, aV; varying float vU, vV; varying vec3 vN, vVue;
  void main() { vU = aU; vV = aV; vec4 mv = modelViewMatrix * vec4(position, 1.0); vVue = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;
const FS_SERPENT = `uniform float uGrow, uT, uLong, uFade; varying float vU, vV; varying vec3 vN, vVue;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
  void main() {
    if (vU > uGrow) discard;
    float m = vU * uLong, a = vV * 6.2832, dos = sin(a); // dos : +1 en haut, -1 sous le ventre
    // La robe du python royal (Dangbé) : de grandes taches brun doré aux bords irréguliers, cernées de noir, sur fond
    // chocolat ; le ventre crème. Dan est l'arc-en-ciel : ses écailles n'en gardent qu'un reflet.
    vec2 p = vec2(m * 2.3, cos(a) * 1.5);
    float n = bruit(p) * .65 + bruit(p * 2.7 + 3.1) * .35;
    float tache = smoothstep(.5, .58, n), cerne = smoothstep(.42, .5, n) - tache;
    vec3 c = vec3(.11, .065, .03);
    c = mix(c, vec3(.7, .5, .22), tache);
    c = mix(c, vec3(.015, .01, .006), cerne * .85);
    c = mix(c, vec3(.84, .78, .62), smoothstep(-.55, -.85, dos));
    vec3 nn = normalize(vN), l = normalize(vec3(.3, .9, .4)), v = normalize(vVue);
    float lum = .55 + .7 * max(dot(nn, l), 0.0);
    float fres = pow(1.0 - abs(dot(nn, v)), 3.0), brille = pow(max(dot(reflect(-l, nn), v), 0.0), 20.0);
    vec3 arc = .5 + .5 * cos(6.2832 * (vec3(0.0, .33, .67) + m * .1 + dos * .2 - uT * .3));
    vec3 col = c * (lum + .45) + arc * (fres * .55 + brille * .5) + vec3(1.0, .8, .45) * tache * .18;
    gl_FragColor = vec4(col, 1.0 - uFade);
  }`;
function rayonSerpent(u, L) { const queue = Math.min(1, u * L / 2.6), cou = 1 - .25 * THREE.MathUtils.smoothstep(u * L, L - .5, L - .05); return (.025 + .105 * Math.sqrt(queue)) * cou; }
function corpsSerpent(courbe, L, ferme) {
  const N = Math.max(60, Math.ceil(L / .1)), R = 12, pos = [], nor = [], au = [], av = [], idx = [], up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), cote = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = courbe.getPointAt(u); courbe.getTangentAt(u, t); t.y = 0; t.normalize(); cote.crossVectors(t, up).normalize();
    const r = rayonSerpent(ferme ? Math.max(u, .1) : u, L);
    for (let j = 0; j <= R; j++) {
      const a = j / R * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      n.copy(cote).multiplyScalar(c).addScaledVector(up, s);
      pos.push(p.x + n.x * r * 1.12, p.y + r * .8 + n.y * r * .8, p.z + n.z * r * 1.12); nor.push(n.x, n.y, n.z); au.push(u); av.push(j / R);
      if (i && j) { const a0 = (i - 1) * (R + 1) + j - 1, a1 = a0 + 1, b0 = i * (R + 1) + j - 1, b1 = b0 + 1; idx.push(a0, b0, a1, a1, b0, b1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(au, 1)); g.setAttribute('aV', new THREE.Float32BufferAttribute(av, 1)); g.setIndex(idx);
  return g;
}
function teteSerpent() {
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: '#3a2410', roughness: .35, metalness: .1, emissive: '#1c1206', transparent: true });
  const crane = new THREE.Mesh(geo('crane', () => new THREE.SphereGeometry(1, 18, 12)), mat); crane.scale.set(.1, .062, .17); crane.position.set(0, .085, .06); g.add(crane);
  const museau = new THREE.Mesh(geo('crane'), mat); museau.scale.set(.068, .048, .1); museau.position.set(0, .078, .18); g.add(museau);
  for (const s of [-1, 1]) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: '#ffb020', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); o.scale.setScalar(.07); o.position.set(s * .07, .12, .12); g.add(o); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(), color: '#ffe9a8', blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, opacity: .35 })); halo.scale.setScalar(.8); halo.position.set(0, .12, .1); g.add(halo);
  g.userData.mats = [mat, ...g.children.filter(c => c.isSprite).map(c => c.material)];
  return g;
}
function entrerTrace(on) {
  if (on && (!C.pouvoirs.has('dan') || C.cd.dan > 0)) return;
  if (on && C.ace < 20) { flotte('Plus assez d’àcɛ : reviens sur la ligne', C.o.S.x, C.o.S.y + 2.2, C.o.S.z, 'fc-non'); return; }
  if (on && C.trace) { finirTrace(); enrouler(); return; } // deux fois : autour de soi
  if (!on && C.dessin) finirTrace();
  C.trace = on ? { t: 0 } : null; C.lent = on ? .25 : 1; C.dessin = null;
  document.getElementById('app').classList.toggle('fc-tracer', on); C.ui.trace.classList.toggle('on', on);
  if (on) { braceletLueur('#d38cff'); sfx('dan'); }
}
function debutDessin(cx, cy) {
  const p = solEcran(cx, cy); if (!p) return;
  const ligne = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  ligne.renderOrder = 7; ligne.frustumCulled = false; scene.add(ligne);
  C.dessin = { pts: [p], long: 0, ligne }; ajouterPoint(p);
}
function ajouterPoint(p) {
  const D = C.dessin, last = D.pts[D.pts.length - 1];
  if (D.pts.length > 1 || last !== p) {
    const l = Math.hypot(p.x - last.x, p.z - last.z); if (l < .45) return;
    const cout = l * 2.2; if (C.ace < cout) { flotte('àcɛ épuisé', p.x, p.y + 1, p.z, 'fc-non'); return; }
    C.ace -= cout; D.long += l; D.pts.push(p); if (D.pts.length % 3 === 0) sfx('trace');
  }
  // Un ruban arc-en-ciel au sol, sous le doigt.
  const P = D.pts, pos = [], col = [], idx = [], w = .22, c = new THREE.Color();
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, n = Math.hypot(dx, dz) || 1, y = sol(P[i].x, P[i].z) + .16;
    pos.push(P[i].x - dz / n * w, y, P[i].z + dx / n * w, P[i].x + dz / n * w, y, P[i].z - dx / n * w);
    c.setHSL((i * .025 + C.t * .2) % 1, .9, .62); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = D.ligne.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
}
function finirTrace() {
  const D = C.dessin; C.dessin = null;
  if (D) { scene.remove(D.ligne); D.ligne.geometry.dispose(); D.ligne.material.dispose(); }
  C.trace = null; C.lent = 1; document.getElementById('app').classList.remove('fc-tracer'); C.ui.trace.classList.remove('on');
  if (!D || D.pts.length < 4 || D.long < 2.5) return;
  const P = D.pts, ferme = Math.hypot(P[0].x - P[P.length - 1].x, P[0].z - P[P.length - 1].z) < Math.max(3.2, D.long * .16) && D.long > 7;
  lacherSerpent(P.map(p => [p.x, p.z]), ferme);
}
/** E deux fois : le serpent s'enroule autour de Koffi (4,2 m), sans dessiner. */
function enrouler() {
  const S = C.o.S, r = 4.2, cout = 2 * Math.PI * r * 1.6;
  if (C.ace < cout * .6) { flotte('Plus assez d’àcɛ', S.x, S.y + 2.2, S.z, 'fc-non'); return; }
  C.ace = Math.max(0, C.ace - cout);
  const P = Array.from({ length: 28 }, (_, i) => { const a = S.cap + Math.PI + i / 28 * Math.PI * 2; return [S.x + Math.sin(a) * r, S.z + Math.cos(a) * r]; });
  lacherSerpent(P, true);
}
function dansPolygone(x, z, P) { let dedans = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) dedans = !dedans; } return dedans; }
function lacherSerpent(P, ferme) {
  C.cd.dan = RECHARGE.dan; geste('avant'); braceletLueur('#d38cff');
  const pts = P.map(([x, z]) => new THREE.Vector3(x, sol(x, z) + .02, z));
  if (ferme) pts.push(pts[0].clone().lerp(pts[1], .15)); // la tête rejoint la queue
  const courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = courbe.getLength();
  const mat = new THREE.ShaderMaterial({ uniforms: { uGrow: { value: 0 }, uT: { value: 0 }, uLong: { value: L }, uFade: { value: 0 } }, vertexShader: VS_SERPENT, fragmentShader: FS_SERPENT, transparent: true, toneMapped: false });
  const corps = new THREE.Mesh(corpsSerpent(courbe, L, ferme), mat); corps.frustumCulled = false; corps.renderOrder = 6;
  const tete = teteSerpent(), g = new THREE.Group(); g.add(corps, tete); scene.add(g);
  const centre = P.reduce((a, [x, z]) => [a[0] + x / P.length, a[1] + z / P.length], [0, 0]);
  const Sp = { g, corps, tete, mat, courbe, L, ferme, P, centre, t: 0, duree: Math.min(1.1, .35 + L / 40), etat: 'glisse', touches: new Set() };
  C.serpents.push(Sp); sfx('dan');
}
function majSerpents(dt) {
  const tg = new THREE.Vector3();
  for (let i = C.serpents.length - 1; i >= 0; i--) {
    const Sp = C.serpents[i]; Sp.t += dt; Sp.mat.uniforms.uT.value = C.t;
    if (Sp.etat === 'glisse') {
      const k = Math.min(1, Sp.t / Sp.duree), e = 1 - (1 - k) ** 2; Sp.mat.uniforms.uGrow.value = e;
      const p = Sp.courbe.getPointAt(Math.min(e, 1)); Sp.courbe.getTangentAt(Math.min(e, .999), tg);
      Sp.tete.position.copy(p); Sp.tete.position.y += k < 1 ? .06 : 0; Sp.tete.rotation.y = Math.atan2(tg.x, tg.z);
      if (Math.random() < dt * 40) emettre(C.lumiere, p.x, p.y + .25, p.z, 1, { couleur: new THREE.Color().setHSL(Math.random(), .9, .65).getStyle(), vitesse: .8, vie: .7, taille: .4, monte: .5 });
      if (!Sp.ferme) { // ouvert : il frappe ce qu'il touche en passant
        for (const E of C.ennemis) if (!Sp.touches.has(E) && E.etat !== 'meurt' && Math.hypot(E.x - p.x, E.z - p.z) < 1.3) { Sp.touches.add(E); if (E.T.bouclier) { E.lie = Math.max(E.lie, 1.6); lienSur(E); } else toucher(E, 2, { de: [p.x, p.z] }); }
        for (const B of C.bornes) if (B.vivante && Math.hypot(B.x - p.x, B.z - p.z) < 1.1) casserBorne(B);
      }
      if (k >= 1) {
        Sp.etat = Sp.ferme ? 'serre' : 'part'; Sp.t = 0;
        if (Sp.ferme) { // la morsure : tout ce qui est dans le cercle est lié
          sfx('morsure'); emettre(C.lumiere, p.x, p.y + .3, p.z, 30, { couleur: '#ffe9a8', vitesse: 4, vie: .7, taille: .5 });
          let n = 0;
          for (const E of C.ennemis) if (E.etat !== 'meurt' && E.etat !== 'nait' && dansPolygone(E.x, E.z, Sp.P)) { E.lie = E.T.bouclier ? 5 : 1.4; lienSur(E); n++; if (!E.T.bouclier) E.purifier = .9; }
          for (const B of C.bornes) if (B.vivante && dansPolygone(B.x, B.z, Sp.P)) { B.purifier = .9; n++; }
          if (n >= 3) flotte(`Dan en lie ${n} !`, Sp.centre[0], C.o.S.y + 2.4, Sp.centre[1], 'fc-arc');
          C.stats.cercles = (C.stats.cercles || 0) + 1;
        }
      }
    } else if (Sp.etat === 'serre') { // le cercle se resserre un peu, puis libère ce qu'il tient
      const k = Math.min(1, Sp.t / 1), s = 1 - .14 * Math.sin(k * Math.PI / 2);
      Sp.g.position.set(Sp.centre[0] * (1 - s), 0, Sp.centre[1] * (1 - s)); Sp.g.scale.set(s, 1, s);
      if (k >= 1) {
        for (const E of C.ennemis) if (E.purifier) { E.purifier = 0; liberer(E); }
        for (const B of C.bornes) if (B.purifier) { B.purifier = 0; casserBorne(B); }
        Sp.etat = 'part'; Sp.t = 0;
      }
    } else { // il rentre dans le bracelet : il s'efface
      const k = Math.min(1, Sp.t / .7); Sp.mat.uniforms.uFade.value = k; Sp.tete.userData.mats?.forEach(m => { m.opacity = 1 - k; });
      if (k >= 1) { scene.remove(Sp.g); Sp.corps.geometry.dispose(); Sp.mat.dispose(); Sp.tete.userData.mats?.forEach(m => m.dispose()); C.serpents.splice(i, 1); }
    }
  }
  for (const B of C.bornes) if (B.purifier) { B.purifier -= dt; } // casse au resserrement
}
function lienSur(E) {
  if (!E.lien) { E.lien = new THREE.Mesh(geo('lien', () => new THREE.TorusGeometry(.48, .035, 8, 32).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); E.lien.position.y = 1; E.g.add(E.lien); }
  E.lien.scale.setScalar(E.T.taille); E.lien.visible = true;
}

// ---------- Mami Wata : le miroir ; Legba : le pas ----------
function miroir() {
  if (!C.pouvoirs.has('miroir') || C.cd.miroir > 0) return;
  C.cd.miroir = RECHARGE.miroir; C.miroir = MIROIR_DUREE; C.miroirT0 = C.t; const S = C.o.S; geste('avant'); braceletLueur('#7fe9ff'); sfx('miroir');
  if (!C.bulle) {
    C.bulle = new THREE.Mesh(geo('bulle', () => new THREE.SphereGeometry(1.25, 28, 18)), new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float uT, uA; varying vec3 vN, vV, vP; void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); float o = .5 + .5 * sin(vP.y * 9.0 - uT * 6.0 + sin(vP.x * 5.0 + uT * 2.0)); gl_FragColor = vec4(mix(vec3(.2, .6, 1.0), vec3(.75, 1.0, 1.0), o), (f * .9 + o * .08) * uA); }',
    }));
    C.bulle.renderOrder = 8; scene.add(C.bulle);
  }
  // La vague : un anneau d'eau qui repousse les ombres proches.
  const y = sol(S.x, S.z), onde = new THREE.Mesh(geo('onde', () => new THREE.RingGeometry(.85, 1, 48).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  onde.position.set(S.x, y + .15, S.z); scene.add(onde);
  C.effets.push({ t: 0, d: .6, f: k => { onde.scale.setScalar(.5 + k * 5); onde.material.opacity = .8 * (1 - k); }, fin: () => { scene.remove(onde); onde.material.dispose(); } });
  emettre(C.lumiere, S.x, y + .4, S.z, 36, { couleur: '#9fe8ff', vitesse: 6, vie: .6, taille: .4, gravite: 6 });
  for (const E of C.ennemis) { const d = Math.hypot(E.x - S.x, E.z - S.z); if (d < 4.8 && E.etat !== 'meurt' && E.etat !== 'nait') { const l = d || 1; E.recul = { vx: (E.x - S.x) / l * 14, vz: (E.z - S.z) / l * 14, t: .25 }; E.flash = 1; if (E.type === 'jeteur') E.recharge += 1.2; } }
}
function pasDeLegba() {
  if (!C.pouvoirs.has('legba') || C.cd.legba > 0) return;
  const S = C.o.S, j = S.joy, t = S.touches;
  let a = S.cap;
  const av = (t.has('avant') ? 1 : 0) - (t.has('arriere') ? 1 : 0) + (j ? j.y : 0), tr = (t.has('gauche') ? 1 : 0) - (t.has('droite') ? 1 : 0) + (j ? -j.x : 0);
  if (Math.hypot(av, tr) > .2) a = S.cap + S.orbite + Math.atan2(tr, av);
  C.cd.legba = RECHARGE.legba; C.dash = { t: .2, dx: Math.sin(a), dz: Math.cos(a) }; C.invuln = Math.max(C.invuln, .35);
  sfx('legba'); braceletLueur('#ff9a3a');
  // Le carrefour laissé derrière : il attire les malédictions et les jeteurs, 2,6 s.
  const y = sol(S.x, S.z), m = new THREE.Mesh(disque(), matAdd('#ffb35a', .9, texCarrefour())); m.position.set(S.x, y + .1, S.z); m.scale.setScalar(1.1); m.renderOrder = 7; scene.add(m);
  C.leurre = { x: S.x, z: S.z, t: 2.6, m };
  emettre(C.lumiere, S.x, y + 1, S.z, 24, { couleur: '#ffb35a', vitesse: 3, vie: .6, taille: .45 });
}

// ---------- Les entrées : clavier, souris, doigt ----------
function bouton(p) {
  if (!C.actif || C.pause) return;
  if (p === 'foudre') { const c = cibleActuelle(); if (c) foudre(c); else flotte('Personne à frapper', C.o.S.x, C.o.S.y + 2.2, C.o.S.z, 'fc-non'); }
  else if (p === 'dan') entrerTrace(true);
  else if (p === 'miroir') miroir();
  else if (p === 'legba') pasDeLegba();
}
window.addEventListener('keydown', e => {
  if (!C.actif || C.pause || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = { KeyE: 'dan', KeyR: 'miroir', Space: 'legba', KeyF: 'foudre' }[e.code];
  if (e.key === 'Escape' && C.trace) { e.preventDefault(); e.stopImmediatePropagation(); entrerTrace(false); return; }
  if (!k) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) bouton(k);
}, true);
window.addEventListener('pointerdown', e => {
  if (!C.actif || C.pause || e.target !== canvas) return;
  if (C.trace) { e.stopPropagation(); e.preventDefault(); if (!C.dessin) debutDessin(e.clientX, e.clientY); C.trace.id = e.pointerId; return; }
  C.clic = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
}, true);
window.addEventListener('pointermove', e => {
  if (!C.actif || !C.dessin || C.trace?.id !== e.pointerId) return;
  e.stopPropagation(); const p = solEcran(e.clientX, e.clientY); if (p) ajouterPoint(p);
}, true);
window.addEventListener('pointerup', e => {
  if (!C.actif) return;
  if (C.dessin && C.trace?.id === e.pointerId) { e.stopPropagation(); finirTrace(); return; }
  const k = C.clic; C.clic = null;
  if (!k || k.id !== e.pointerId || C.pause || C.trace) return;
  if (Math.hypot(e.clientX - k.x, e.clientY - k.y) > 9 || performance.now() - k.t > 450) return; // c'était un glisser : la caméra
  const c = cibleEcran(e.clientX, e.clientY); if (c) foudre(c); else { const p = solEcran(e.clientX, e.clientY); if (p) foudre(null, p); }
}, true);

/** À la manette, dessiner un cercle est impossible : Dan s'enroule autour de l'ombre marquée et de ses voisines. */
function danManette() {
  if (!C.pouvoirs.has('dan') || C.cd.dan > 0) return;
  if (C.trace) entrerTrace(false);
  const c = cibleActuelle(); if (!c) { enrouler(); return; }
  const voisins = C.ennemis.filter(E => vivante(E) && Math.hypot(E.x - c.x, E.z - c.z) < 4.2);
  const cx = voisins.length ? voisins.reduce((a, E) => a + E.x, 0) / voisins.length : c.x, cz = voisins.length ? voisins.reduce((a, E) => a + E.z, 0) / voisins.length : c.z;
  const r = Math.min(5, Math.max(2.6, ...voisins.map(E => Math.hypot(E.x - cx, E.z - cz) + 1.4))), cout = 2 * Math.PI * r * 1.6;
  if (C.ace < cout * .6) { flotte('Plus assez d’àcɛ : reviens sur la ligne', C.o.S.x, C.o.S.y + 2.2, C.o.S.z, 'fc-non'); return; }
  C.ace = Math.max(0, C.ace - cout);
  const S = C.o.S, a0 = Math.atan2(S.x - cx, S.z - cz); // la tête part du côté de Koffi
  lacherSerpent(Array.from({ length: 28 }, (_, i) => { const a = a0 + i / 28 * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; }), true);
}
/**
 * La manette pendant le combat (manette.js) : RT ou Y la foudre, X Dan, B le miroir, A Legba, LT changer de cible. Le stick
 * gauche fait toujours marcher Koffi (salon.js). Vrai : les boutons sont pris, le salon n'en fait rien.
 */
export function manetteCombat(m) {
  if (!C.actif) return false;
  const rt = m.rt > .5, lt = m.lt > .5, rtA = rt && !C.padRT, ltA = lt && !C.padLT; C.padRT = rt; C.padLT = lt;
  if (C.pause) return true;
  if (rtA || m.y) bouton('foudre');
  if (m.x) danManette();
  if (m.b) bouton('miroir');
  if (m.a) bouton('legba');
  if (ltA) cibleSuivante();
  return true;
}

// ---------- Une vague, et tout le combat ----------
function lancerVague(i) {
  const V = VG[i], sorties = lieuxDeSortie(), S = C.o.S;
  sorties.sort(() => Math.random() - .5);
  const groupeSortie = sorties.reduce((b, p) => (Math.hypot(p[0] - S.x, p[1] - S.z) > Math.hypot(b[0] - S.x, b[1] - S.z) ? p : b), sorties[0]);
  C.groupeD = null;
  C.file = V.ennemis.map((e, k) => ({ ...e, sortie: e.groupe ? [groupeSortie[0] + (k % 3 - 1) * 1.2, groupeSortie[1] + ((k / 3) | 0) * 1.2] : sorties[k % sorties.length] }));
  C.tVague = 0;
  for (const p of V.pouvoirs) if (!C.pouvoirs.has(p)) { C.pouvoirs.add(p); const b = C.ui.b[p]; b.classList.remove('nouveau'); void b.offsetWidth; b.classList.add('nouveau'); }
}
function vagueFinie() { return !C.file.length && C.ennemis.length === 0 && C.bornes.every(b => !b.vivante); }
function viderVague() {
  for (const E of [...C.ennemis]) retirerOmbre(E); C.ennemis = [];
  for (const B of C.bornes) { scene.remove(B.m, B.anneau); B.anneau.material.dispose(); } C.bornes = [];
  for (const B of C.sorts) { scene.remove(B.m); B.m.material.dispose(); } C.sorts = [];
  C.file = [];
}

/**
 * Le combat de la ligne. o : { S, deplacer, ligne(texte), dire(texte, bouton) (une réplique de Mémé : le combat se fige),
 * centre: [x, z] (le bout de la ligne), pts (la ligne, de la porte au bout), mat (la matière de la ligne : ses bornes et
 * sa force y sont montrées) }. Rend 'gagne' ; quitter l'histoire l'interrompt (finirCombat).
 */
export async function combattre(o) {
  finirCombat();
  C.o = o; C.actif = true; C.pause = true; C.t = 0; C.vague = -1; C.souffle = 5; C.ace = 100; C.vie = 100; C.transe = 0; C.pouvoirs = new Set(); C.astuce = new Set(); C.stats = { temps: 0, foudres: 0 };
  C.vus = new Set(); C.cibleFixe = null; C.ralenti = 0; C.miroirT0 = -9; C.orbiteMoi = undefined; C.mainT = 0; C.gel = 0;
  C.cd = { foudre: 0, dan: 0, miroir: 0, legba: 0 };
  C.centre = o.centre; C.y0 = sol(...o.centre); preparerLigne(o.pts);
  VG = o.vagues || VAGUES;
  creerUI(); C.ui.haut.hidden = false;
  { const U = C.ui, box = U.haut.querySelector('.fc-vagues'); U.haut.querySelector('.fc-ligne small').textContent = o.nomLigne || 'Ligne de Cadjèhoun'; if (box.children.length !== VG.length) { box.innerHTML = '<i></i>'.repeat(VG.length); U.vagues = [...box.children]; } } C.ui.pouvoirs.hidden = false; document.getElementById('app').classList.add('favi-combat');
  C.lumiere = systeme(true, 700); C.fumee = systeme(false, 360); scene.add(C.lumiere.pts, C.fumee.pts);
  C.eclairI = 0;
  C.anneau = new THREE.Mesh(geo('anneauRythme', () => new THREE.RingGeometry(.94, 1, 56).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  C.anneau.renderOrder = 7; scene.add(C.anneau);
  C.pied = new THREE.Mesh(disque(), matAdd('#7fe9ff', 0)); C.pied.renderOrder = 6; scene.add(C.pied);
  C.marque = new THREE.Mesh(geo('marque', () => new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  C.marque.renderOrder = 7; scene.add(C.marque);
  // De haut : on voit venir les ombres de tous les côtés (à .6, celles de devant passaient sous les bandeaux du haut, 01/12).
  C.vueAvant = { dist: o.S.dist, tangage: o.S.tangage }; o.S.dist = 8.5; o.S.tangage = .6; // 04/12 : plus près et plus bas qu'avant (12 ; 1,0) ; de si haut, tout paraissait petit et lent. La caméra vise l'ombre marquée (majCombat).
  musique(true); majUI();
  try {
    for (let i = 0; i < VG.length; i++) {
      C.vague = i; majUI();
      C.pause = true; for (const [t, b, qui] of VG[i].intro) await o.dire(typeof t === 'function' ? t() : t, b, qui); C.pause = false;
      for (; ;) {
        lancerVague(i);
        const r = await new Promise(ok => { C.fin = ok; });
        if (r === 'annule') return 'annule';
        if (r === 'gagne') break;
        C.pause = true; // perdu : on rejoue la vague
        await o.dire(r === 'souffle' ? 'Tu tombes… Relève-toi, vi cé. Reste près de la ligne : elle te rend tes forces.' : 'La ligne s’éteint… Relève-toi, vi cé. Encore une fois.', 'Encore une fois.');
        viderVague(); C.vie = 100; C.souffle = 5; C.ace = 100; C.pause = false;
      }
      C.vie = Math.min(100, C.vie + 30); C.souffle = Math.min(5, C.souffle + 2); C.ace = 100;
    }
    C.vague = VG.length; majUI();
    C.pause = true;
    try { localStorage.setItem(CLE_V, JSON.stringify({ ...C.stats, date: Date.now() })); } catch { /* privé */ }
    return 'gagne';
  } finally { C.fin = null; }
}
export const statsCombat = () => C.stats;
/** Arrête tout et retire ce que le combat a posé (fin, ou histoire quittée). */
export function finirCombat() {
  if (!C.actif && !C.ui) return;
  const fin = C.fin; C.fin = null; fin?.('annule');
  if (C.dessin) { scene.remove(C.dessin.ligne); C.dessin = null; }
  C.trace = null; C.lent = 1; C.dash = null;
  viderVague();
  for (const Sp of C.serpents) { scene.remove(Sp.g); Sp.corps.geometry.dispose(); Sp.mat.dispose(); } C.serpents = [];
  for (const F of C.effets) { try { F.fin?.(); } catch { /* déjà retiré */ } } C.effets = [];
  if (C.leurre) { scene.remove(C.leurre.m); C.leurre.m.material.dispose(); C.leurre = null; }
  for (const o of [C.lumiere?.pts, C.fumee?.pts]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
  for (const o of [C.anneau, C.pied, C.bulle, C.marque]) if (o) { scene.remove(o); o.material.dispose(); } // leurs formes sont partagées (M)
  C.lumiere = C.fumee = C.bulle = C.anneau = C.pied = C.marque = null;
  clearTimeout(C.ficheT); C.cibleFixe = null;
  if (C.eclairI > 0) { lampeIci(null); C.eclairI = 0; }
  if (C.bracelet) { C.bracelet.parent?.remove(C.bracelet); }
  if (C.o?.mat) { const u = C.o.mat.uniforms; if (u.uBn) u.uBn.value = 0; if (u.uVie) u.uVie.value = 1; }
  if (C.o?.S) C.o.S.viseCam = null;
  if (C.vueAvant && C.o?.S) { C.o.S.dist = C.vueAvant.dist; C.o.S.tangage = C.vueAvant.tangage; C.vueAvant = null; }
  musique(false);
  const U = C.ui; if (U) { U.haut.hidden = true; U.pouvoirs.hidden = true; U.trace.classList.remove('on'); U.fiche.hidden = true; U.badges.textContent = ''; }
  document.getElementById('app')?.classList.remove('favi-combat', 'fc-tracer');
  C.actif = false; C.pause = true;
}

// ---------- À chaque image (majFavi) ----------
export function majCombat(dt) {
  if (!C.actif) return;
  dt = Math.min(dt, .05);
  const S = C.o.S; C.t += dt;
  majParticules(C.lumiere, dt); majParticules(C.fumee, dt);
  for (let i = C.effets.length - 1; i >= 0; i--) { const F = C.effets[i]; F.t += dt; F.f?.(Math.min(1, F.t / F.d)); if (F.t >= F.d) { C.effets.splice(i, 1); F.fin?.(); } }
  if (C.eclairI > 0) { C.eclairI *= Math.exp(-dt * 16); if (C.eclairI < 2) { C.eclairI = 0; lampeIci(null); } else lampeIci(C.eclairP, 45, C.eclairI, '#cfe4ff'); }
  // Le rythme : un anneau d'or se resserre sur les pieds de Koffi à chaque temps ; le bouton de la foudre bat avec lui.
  const ph = phase(), y = sol(S.x, S.z);
  C.anneau.position.set(S.x, y + .12, S.z); C.anneau.scale.setScalar(.7 + 1.5 * (1 - ph.f)); C.anneau.material.opacity = C.pause ? 0 : (ph.ecart < FENETRE ? .85 : .08 + .32 * ph.f);
  C.ui.b.foudre.classList.toggle('temps', ph.ecart < FENETRE && !C.pause);
  majBadges();
  const vise = C.pause || C.trace ? null : cibleActuelle();
  C.marque.material.opacity = vise ? .55 + .3 * Math.sin(C.t * 8) : 0;
  if (vise) { const t = vise.T?.taille || .8; C.marque.position.set(vise.x, sol(vise.x, vise.z) + .14 + (vise.lie > 0 ? .35 : 0), vise.z); C.marque.scale.setScalar(1.15 * t); C.marque.rotation.y += dt * 1.5; }
  // La caméra suit le combat (04/12, « joue toi-même… ça ne donne pas envie ») : elle restait dans le dos de Koffi et les
  // ombres passaient hors de l'écran ; on frappait des ennemis invisibles. Elle se place maintenant derrière Koffi, tournée
  // vers l'ombre marquée, et le laisse au premier tiers de l'écran. On peut toujours la tourner au doigt : elle attend 1,5 s.
  S.viseCam = C.pause || C.trace ? null : vise || plusProche(70); // la caméra regarde aussi l'ombre (salon.js), même encore hors de portée
  if (vise && !C.pause && !C.trace) {
    if (C.orbiteMoi !== undefined && S.orbiteT !== C.orbiteMoi) C.mainT = performance.now(); // le joueur a tourné la caméra lui-même
    if (performance.now() - (C.mainT || 0) > 1500) {
      const voulu = Math.atan2(vise.x - S.x, vise.z - S.z) - S.cap, d = Math.atan2(Math.sin(voulu - S.orbite), Math.cos(voulu - S.orbite));
      S.orbite += d * (1 - Math.exp(-dt * 3.2));
      S.orbiteT = C.orbiteMoi = performance.now(); // le salon ne la ramène pas dans le dos pendant ce temps
    }
  }
  if (C.pause) { majUI(); return; }
  C.ralenti = Math.max(0, (C.ralenti || 0) - dt); C.lent = C.trace ? .25 : C.ralenti > 0 ? .35 : 1;
  C.tVague += dt;
  // Les ombres qui arrivent.
  for (let i = C.file.length - 1; i >= 0; i--) { const e = C.file[i]; if (C.tVague >= e.t) { C.file.splice(i, 1); creerOmbre(e.type, e.sortie[0], e.sortie[1], e.groupe); } }
  const dg = C.gel > 0 ? dt * .08 : dt; C.gel = Math.max(0, (C.gel || 0) - dt); // l'arrêt sur image du coup (toucher)
  majOmbres(dg); majSorts(dg); majSerpents(dt);
  // Les bornes vident la ligne ; le Grand Arpenteur à sa source la vide plus vite.
  let drain = 0; const ds = [];
  for (const B of C.bornes) if (B.vivante) {
    drain += B.drain; ds.push(B.d);
    B.monte = Math.min(1, B.monte + dt * 2); B.m.position.y = B.y - .6 * (1 - B.monte); B.anneau.material.opacity = .35 + .25 * Math.sin(C.t * 6 + B.d);
    if (Math.random() < dt * 8) { const [lx, lz] = surLigne(B.d + (Math.random() - .5) * 8); emettre(C.fumee, lx, sol(lx, lz) + .3, lz, 1, { couleur: '#3a0a2a', vitesse: .2, vie: .9, taille: .9, monte: .4 }); }
  }
  C.vie = Math.max(0, C.vie - drain * dt);
  const u = C.o.mat?.uniforms; if (u?.uB) { for (let k = 0; k < 8; k++) u.uB.value[k] = ds[k] ?? -1e3; u.uBn.value = Math.min(8, ds.length); u.uVie.value = C.vie / 100; }
  // Sur la ligne : l'àcɛ et le souffle reviennent.
  const L = distLigne(S.x, S.z), sur = L.d < 2.4;
  C.ace = Math.min(100, C.ace + dt * (sur ? 14 : 2.5));
  C.regen = sur && C.souffle < 5 ? (C.regen || 0) + dt : 0; if (C.regen > 5) { C.regen = 0; C.souffle++; flotte('+1 souffle', S.x, y + 2.2, S.z, 'fc-bleu'); }
  C.pied.position.set(S.x, y + .1, S.z); C.pied.scale.setScalar(1.3); C.pied.material.opacity = sur ? .45 + .15 * Math.sin(C.t * 4) : 0;
  if (sur && C.ace < 60) astuce('ligne', 'Sur la ligne, l’àcɛ revient vite.');
  // Les recharges, le miroir, le pas de Legba, le carrefour.
  for (const k of Object.keys(C.cd)) C.cd[k] = Math.max(0, C.cd[k] - dt);
  C.invuln = Math.max(0, C.invuln - dt); C.transe = Math.max(0, C.transe - dt * 1.5);
  if (C.miroir > 0) { C.miroir -= dt; C.bulle.visible = true; C.bulle.position.set(S.x, y + 1.05, S.z); C.bulle.material.uniforms.uT.value = C.t; C.bulle.material.uniforms.uA.value = Math.min(1, C.miroir * 3) * (C.t - C.miroirT0 <= PARADE ? 1 : .7); } else if (C.bulle) C.bulle.visible = false;
  if (C.dash) { const v = 34; C.o.deplacer?.(S.x + C.dash.dx * v * dt, S.z + C.dash.dz * v * dt); C.dash.t -= dt; if (Math.random() < .8) emettre(C.lumiere, S.x, S.y + 1, S.z, 2, { couleur: '#ffb35a', vitesse: .4, vie: .4, taille: .5 }); if (C.dash.t <= 0) C.dash = null; }
  if (C.leurre) { C.leurre.t -= dt; C.leurre.m.material.opacity = Math.min(.9, C.leurre.t); C.leurre.m.rotation.y += dt; if (C.leurre.t <= 0) { scene.remove(C.leurre.m); C.leurre.m.material.dispose(); C.leurre = null; } }
  if (C.bracelet) C.bracelet.material.opacity *= Math.exp(-dt * 3);
  if (C.trace) { C.trace.t += dt; if (C.trace.t > 7 && !C.dessin) entrerTrace(false); }
  // La caméra tremble sous la foudre.
  if (C.secousse > 0 && !reduceMotion) { C.secousse = Math.max(0, C.secousse - dt); const a = C.secousse * 1.3; camera.position.x += (Math.random() - .5) * a; camera.position.y += (Math.random() - .5) * a; camera.position.z += (Math.random() - .5) * a; }
  C.majT = (C.majT || 0) - dt; if (C.majT <= 0) { C.majT = .06; majUI(); } // l'interface, quinze fois par seconde
  // Fin de vague, ou défaite.
  if (C.fin) {
    if (C.vie <= 0) { const f = C.fin; C.fin = null; f('ligne'); }
    else if (C.souffle <= 0) { const f = C.fin; C.fin = null; f('souffle'); }
    else if (vagueFinie()) { C.attente = (C.attente || 0) + dt; if (C.attente > 1.2) { C.attente = 0; const f = C.fin; C.fin = null; f('gagne'); } }
  }
}
if (import.meta.env.DEV) { window.__cam = camera; window.__V3 = THREE.Vector3; } if (import.meta.env.DEV) window.__combat = { C, creerOmbre, jeter, planter, foudre, frapper, entrerTrace, lacherSerpent, enrouler, miroir, pasDeLegba, bouton, phase, VAGUES }; // pour les tests
