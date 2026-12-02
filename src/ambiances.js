import * as THREE from 'three';
import { majPortesDeNuit } from './interieurs.js';
import { reduceMotion } from './base.js';
import { E } from './etat.js';
import { CIEL_RUE, U, hemi, renderer, scene, skyMat, sun } from './scene.js';

// ---------- Ambiances ----------
export const MOODS = {
  jour: { el: 50, az: 238, sun: '#fff1dc', sunI: 2.9, sky: '#cfe2f2', gnd: '#cbb993', hemiI: 1.25, top: '#3c7cc4', hor: '#d4e3ec', low: '#c9b99a', exp: 1.0, night: 0, glow: 0.25, foam: 1.0 },
  // La fin d'après-midi, comme la « Golden Hour » de Slop New York (mrdoob) : soleil bas et doré, longues ombres, ciel
  // encore bleu en haut et chaud à l'horizon (Murielle, 29/10). De 16 h à 17 h 30 au Bénin, ou au bouton « Fin d'après-midi ».
  doree: { el: 19, az: 252, sun: '#ffcf8a', sunI: 3.1, sky: '#d9cdb8', gnd: '#a8916f', hemiI: 1.0, top: '#4d7fc0', hor: '#f3c894', low: '#b89d7c', exp: 1.04, night: 0.04, glow: 0.75, foam: 0.95 },
  soir: { el: 7, az: 262, sun: '#ffb47a', sunI: 2.2, sky: '#b9b3c9', gnd: '#4a4042', hemiI: 1.05, top: '#2e4677', hor: '#f4a96d', low: '#6d5444', exp: 1.05, night: 0.32, glow: 1.0, foam: 0.85 },
  nuit: { el: 46, az: 140, sun: '#9db4e6', sunI: 0.38, sky: '#2a3d66', gnd: '#0b0e16', hemiI: 0.5, top: '#050914', hor: '#17233c', low: '#0b0f18', exp: 1.15, night: 1, glow: 0, foam: 0.32 },
};
export const colorKeys = ['sun', 'sky', 'gnd', 'top', 'hor', 'low'];
export const toMood = m => { const o = { ...m }; for (const k of colorKeys) o[k] = new THREE.Color(m[k]); return o; };
export let moodCur = toMood(MOODS.jour), moodTgt = toMood(MOODS.jour);

// ---------- L'heure de Cotonou ----------
// « Si je pars sur le site à 13 h, Kutɔnu Vibes doit être ensoleillé ; si je passe le soir, la simulation doit
// être le soir » (Murielle, 25/10). On lit l'heure réelle du Bénin (UTC+1), pas celle du navigateur : un
// visiteur à Paris ou à Montréal doit voir Cotonou telle qu'elle est à ce moment-là, puisque c'est la ville
// qu'on montre. Dès qu'on touche aux boutons Jour / Soir / Nuit, on reprend la main et l'heure n'y touche plus.
const H = { choisi: false, dernier: '' };
/** L'heure de Cotonou, en heures décimales (UTC+1, pas de changement d'heure au Bénin). */
export const heureCotonou = () => { const d = new Date(Date.now() + 3600e3); return d.getUTCHours() + d.getUTCMinutes() / 60; };
/** Le moment du jour qui va avec l'heure : nuit avant 6 h et après 19 h 30, soir de 17 h 30 à 19 h 30, fin d'après-midi de 16 h à 17 h 30. */
export function momentDeLHeure(h = heureCotonou()) { return h < 6 || h >= 19.5 ? 'nuit' : h >= 17.5 ? 'soir' : h >= 16 ? 'doree' : 'jour'; }
/** À appeler régulièrement : suit l'heure de Cotonou, tant que le joueur n'a pas choisi lui-même. */
export function suivreLHeure() {
  if (H.choisi) return;
  const m = momentDeLHeure(); if (m === H.dernier) return;
  H.dernier = m; setMood(m, true);
}
/** Le joueur reprend-il la main ? (pour l'étiquette « à l'heure de Cotonou » de l'interface) */
export const heureAutomatique = () => !H.choisi;
/** On rend la main à l'horloge de Cotonou (la nuit forcée de l'histoire du Favi, favi.js, une fois finie). */
export function reprendreLHeure() { H.choisi = false; H.dernier = ''; suivreLHeure(); }

export function setMood(name, parLHeure = false, net = false) { // net : sans transition (sous un fondu au noir, les visions du Favi)
  if (!parLHeure) H.choisi = true; // un clic sur Jour / Soir / Nuit : on cesse de suivre l'horloge
  moodTgt = toMood(MOODS[name]);
  if (reduceMotion || net) moodCur = toMood(MOODS[name]);
  document.querySelectorAll('[data-mood]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mood === name)));
  const app = document.getElementById('app'); if (app) app.dataset.moment = name; // la Vue réelle s'assombrit aussi (style.css)
}
/** Une ambiance entre deux (t = 0 : a, t = 1 : b). Pour une lumière qui baisse petit à petit : la journée du Favi
 *  (favi.js), où le soleil descend à mesure que Koffi gagne l'argent des funérailles (Murielle, 01/12). */
export function setMoodEntre(a, b, t) {
  t = Math.min(1, Math.max(0, t));
  setMood(t < .5 ? a : b); // les boutons, data-moment, l'horloge mise de côté
  const A = toMood(MOODS[a]), B = toMood(MOODS[b]);
  for (const k of Object.keys(A)) A[k] = colorKeys.includes(k) ? A[k].lerp(B[k], t) : A[k] + (B[k] - A[k]) * t;
  moodTgt = A;
  if (reduceMotion) { moodCur = { ...A }; for (const k of colorKeys) moodCur[k] = A[k].clone(); }
}
export const sunDir = new THREE.Vector3();
export function applyMood(dt) {
  const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 2.2);
  for (const key of ['el', 'az', 'sunI', 'hemiI', 'exp', 'night', 'glow', 'foam']) moodCur[key] += (moodTgt[key] - moodCur[key]) * k;
  for (const key of colorKeys) moodCur[key].lerp(moodTgt[key], k);
  const m = moodCur, el = m.el * Math.PI / 180, az = m.az * Math.PI / 180;
  sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  sun.color.copy(m.sun); sun.intensity = m.sunI;
  hemi.color.copy(m.sky); hemi.groundColor.copy(m.gnd); hemi.intensity = m.hemiI;
  skyMat.uniforms.uTop.value.copy(m.top); skyMat.uniforms.uHorizon.value.copy(m.hor); skyMat.uniforms.uGround.value.copy(m.low);
  skyMat.uniforms.uSunColor.value.copy(m.sun); skyMat.uniforms.uSunDir.value.copy(sunDir); skyMat.uniforms.uGlow.value = m.glow;
  scene.fog.color.copy(m.hor);
  renderer.toneMappingExposure = m.exp;
  U.uNight.value = m.night;
  if (E.foamMat) E.foamMat.uniforms.uBright.value = m.foam;
  if (E.lamps) { E.lamps.material.opacity = Math.min(1, m.night * 1.15); E.lamps.visible = m.night > 0.05; }
  if (E.zems) E.zems.material.emissiveIntensity = m.night * 0.9;
  majPortesDeNuit(m.night); // une ampoule au-dessus de chaque porte (interieurs.js)
  majCiel(m);
}

// ---------- La lumière du ciel : des reflets ----------
// Le ciel du moment, réduit en carte de reflets (PMREM) : les voitures, les vitres, le métal (les matières « Standard »)
// reflètent son bleu, son horizon et son soleil, au lieu de rester mates (« pourquoi sa ville est si réaliste ? »,
// Murielle, 29/10). Refaite quand l'ambiance change, toutes les 2 s au plus pendant la transition, une fois à la fin.
const CIEL = { pmrem: null, scene: null, rt: null, t: -1e9, signe: '' };
function majCiel(m) {
  const t = performance.now(); if (t - CIEL.t < 2000) return;
  const signe = `${m.el.toFixed(0)},${m.az.toFixed(0)},${m.glow.toFixed(2)},${m.top.getHexString()},${m.hor.getHexString()},${m.low.getHexString()},${m.sun.getHexString()}`;
  if (signe === CIEL.signe) return; CIEL.signe = signe; CIEL.t = t;
  CIEL.pmrem ??= new THREE.PMREMGenerator(renderer);
  CIEL.scene ??= (() => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat)); return s; })();
  const rt = CIEL.pmrem.fromScene(CIEL.scene, 0, .1, 200); CIEL.rt?.dispose(); CIEL.rt = rt;
  scene.environment = rt.texture; scene.environmentIntensity = .2 + .45 * (1 - m.night);
  CIEL.rue ??= sceneRue();
  const jour = .06 + .94 * (1 - m.night);
  CIEL.rue.traverse(o => { if (o.userData.teinte) o.material.color.copy(o.userData.teinte).multiplyScalar(jour); });
  const rr = CIEL.pmrem.fromScene(CIEL.rue, 0, .1, 200); CIEL.rtRue?.dispose(); CIEL.rtRue = rr; CIEL_RUE.value = rr.texture;
}
// Ce que reflètent les voitures (CIEL_RUE, conduite.js). Avec le ciel seul, clair tout autour, une carrosserie vernie
// paraissait délavée. Une vraie voiture coupe le monde en deux sur sa portière : le ciel en haut, la rue sombre en bas, et
// entre les deux une ligne d'arbres et de façades. C'est cette ligne qui fait « vraie voiture » (Murielle, 11/11 : « fais
// les reflets »). Le même ciel, une route sous l'horizon, et des blocs au hasard (toujours les mêmes) tout autour.
function sceneRue() {
  const s = new THREE.Scene(), bloc = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), sol = -1.2;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat));
  const peint = (geo, hex) => { const t = new THREE.Color(hex), o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: t })); o.userData.teinte = t; s.add(o); return o; };
  peint(new THREE.CircleGeometry(49, 48).rotateX(-Math.PI / 2), '#5b5b58').position.y = sol;
  let g = 11; const hasard = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let a = 0; a < Math.PI * 2; a += .18 + hasard() * .22) {
    const arbre = hasard() < .45, d = 24 + hasard() * 14, h = arbre ? 5 + hasard() * 6 : 3 + hasard() * 9;
    // des gris : une façade beige, reflétée sur une carrosserie bleue, y faisait des taches roses
    const o = peint(bloc, arbre ? '#2b3129' : ['#a7a7a3', '#c8c8c4', '#6c6c69', '#8e8e8a'][Math.floor(hasard() * 4)]);
    o.position.set(Math.cos(a) * d, sol, Math.sin(a) * d); o.scale.set(4 + hasard() * 8, h, 2); o.lookAt(0, sol, 0);
  }
  return s;
}

