import * as THREE from 'three';
import { toXZ } from './base.js';
import { personne } from './discussions.js';
import { hauteur, itineraire, longueur } from './conduite.js';
import { chercherPorte } from './maison.js';
import { dansBatiment, poserObstacles } from './rue.js';
import { profondeurEau } from './eau.js';
import { scene } from './scene.js';
import { setMood } from './ambiances.js';
import { creerZangbeto } from './egungun.js';
import { combattre, finirCombat } from './combat.js';
import { AUDIO, audioCtx } from './audio.js';
import { CHACHA, KPASSE, ROUTE, TEMPLE, monde, repereBasilique, repereTemple } from './ouidah-sites.js';
import { fermerPasse, ouvrirPasse, passeActif, serpent as serpentLumiere } from './favi-passe.js';

// ---------- Le Favi · Chapitre 2 · Le Python disparu (Ouidah) ----------
// Écrit le 02/12 d'après la version de l'histoire que Murielle a validée (« cool j'adore ») et ce qu'elle a demandé ensuite :
// « pour toutes ces histoires de Ouidah… raconter l'histoire de Koffi en racontant notre histoire » ; « est-ce qu'on peut au
// moins voir ce qui se passait » (les visions du passé, favi-passe.js). À chaque étape, quelqu'un de Ouidah raconte à Koffi
// une vraie histoire du lieu, et cette histoire le fait avancer. Le fil personnel : Mémé Houéfa est née à Ouidah, et
// Koffi y retourne sans le savoir (Dah Dossou reconnaît son bracelet).
// Déroulé : la radio (un python sacré a disparu) → la place Chacha, le guide, la vision des enchères → le Temple des
// Pythons, Dah Dossou → trois pythons égarés à ramener sans courir → la légende de la femme et des pythons (vision), 1727,
// le bracelet de Houéfa → le gardien de la basilique (la camionnette de 3 h) → les femmes du sel de Djègbadji, au bord de
// la lagune (on les aide, elles ont vu le sac) → la nuit, le Zangbeto devant la forêt de Kpassè (on l'observe de loin),
// « demander passage », les pythons de lumière jusqu'à l'iroko → la vision du roi Kpassè, et la ligne de Ouidah, noire
// près de la lagune → l'entrepôt : l'offre de Sossa (accepter = la voie sombre), Mamissi Akossiwa et son miroir, le combat
// → la Route des Esclaves remontée à l'envers, le python contre soi, sans combat : la Porte du Non-Retour, l'Arbre du
// Retour, la case Zomaï (écran noir), l'Arbre de l'Oubli (visions) → le temple à l'aube, Dan revient au bracelet →
// Cotonou et Ouidah dans vingt ans (trois fins) → les Vodun Days, « En savoir plus sur les vodun ».
// Les légendes sont dites comme des légendes (« on raconte », « la tradition dit ») ; Abomey n'est pas le méchant.

const CLE = 'kutonu.favi2';
const neuf = () => ({ v: 1, etape: 'depart', pythons: 0, sel: 0, choix: null, route: 0, fini: false });
function lire() { try { const e = JSON.parse(localStorage.getItem(CLE) || 'null'); return e?.v === 1 ? { ...neuf(), ...e } : neuf(); } catch { return neuf(); } }
const C = { e: lire(), acteurs: {}, balises: [], objets: [], python: null, porte: false, panier: null, lieux: null, v: 0, px: null, pz: null, glisse: 0, observe: 0, zb: null, immobile: 0, ruban: null, coupe: null, tambour: null };
function sauver() { try { localStorage.setItem(CLE, JSON.stringify(C.e)); } catch { /* navigation privée */ } }

// Les outils de favi.js (init) : on les reprend sous leur nom, pour que les répliques soient des appels dire('qui', '…')
// que la chaîne des voix sait lire (~/.local/share/cotonou-voix/fish/extraire.mjs).
let O = null, F = null, dire, fiche, titre, voile, pause, verifier, jouer, majHud, vision, cine, finCine, precharger, attendre, camMonde;
export function init(outils) {
  O = outils; F = O.F;
  ({ dire, fiche, titre, voile, pause, verifier, jouer, majHud, vision, cine, finCine, precharger, attendre, camMonde } = O);
}
const S = () => O.S();
const ligne = t => F.ctx.ligne(t);
const sol = (x, z) => hauteur(x, z, 0);
// Dans une vision, ce qui arrive plus tard (des pythons, une foule) : jamais après la fin de cette vision-là.
let NV = 0;
function plusTard(s, f) { const n = NV; setTimeout(() => { if (n === NV && passeActif()) f(); }, s * 1000 * (O.RAPIDE ? .4 : 1)); }
const libre = (x, z) => profondeurEau(x, z) <= 0 && !dansBatiment(x, z);
/** Un point libre à ~r m de (x, z), du côté `a` (radians, 0 = vers +z, la mer), en tournant autour s'il le faut. */
function approche(x, z, r = 22, a = 0) {
  for (const rr of [r, r * .75, r * 1.3, r * .5]) for (const da of [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1]) { const px = x + Math.sin(a + da) * rr, pz = z + Math.cos(a + da) * rr; if (libre(px, pz) && libre(px + .8, pz) && libre(px, pz + .8)) return [px, pz]; }
  return [x + Math.sin(a) * r, z + Math.cos(a) * r];
}

// ---------- Ce que favi.js demande ----------
export const commence = () => C.e.etape !== 'depart' || C.e.fini;
export const fini = () => C.e.fini;
export function etat() { const e = C.e; return e.fini ? 'terminé' : e.etape === 'depart' ? 'pas encore commencé' : `en cours : ${ETAPES[e.etape] || 'Ouidah'}`; }
export function recommencer() { C.e = neuf(); sauver(); }
const NUIT = ['kpasse', 'passage', 'foret', 'entrepot', 'route'];
export const nuit = () => NUIT.includes(C.e.etape);
const ETAPES = { temple: 'le Temple des Pythons', pythons: 'les pythons égarés', gardien: 'le gardien de la basilique', sel: 'les femmes du sel', kpasse: 'la forêt de Kpassè, la nuit', passage: 'la forêt de Kpassè, la nuit', foret: 'la forêt de Kpassè, la nuit', entrepot: 'l’entrepôt de la lagune', route: 'la Route des Esclaves', aube: 'le temple, à l’aube' };

// ---------- Les lieux, calculés une fois sur la carte du jeu ----------
const PORTE = toXZ(6.32414, 2.08918); // l'arche de la Porte du Non-Retour (la mer est au sud, vers +z)
function lieux() {
  if (C.lieux) return C.lieux;
  const RT = repereTemple(), RB = repereBasilique();
  const dossou = monde(RT, 2.2, 3.4), rueT = monde(RT, 2.2, -1.5), versRue = Math.atan2(rueT[0] - dossou[0], rueT[1] - dossou[1]);
  const gardien = monde(RB, 4, 9), versT = Math.atan2(TEMPLE.rue[0] - gardien[0], TEMPLE.rue[1] - gardien[1]);
  const porteDebout = [PORTE[0], PORTE[1] - 24];
  // La ligne de Ouidah : du temple jusqu'à la mer par la Route des Esclaves (les vraies routes du jeu). Là où elle passe la
  // lagune, au plus près de la plage, l'entrepôt de Sossa : c'est là qu'elle est coupée.
  const route = itineraire(TEMPLE.rue[0], TEMPLE.rue[1], null, porteDebout[0], porteDebout[1]) || [TEMPLE.rue, porteDebout];
  const eauPres = (x, z, r) => { for (let a = 0; a < 8; a++) if (profondeurEau(x + Math.sin(a * .785) * r, z + Math.cos(a * .785) * r) > 0) return true; return false; };
  let k = route.length - 1;
  for (let i = route.length - 2; i > 2; i--) { const [x, z] = route[i]; if (libre(x, z) && (eauPres(x, z, 25) || eauPres(x, z, 45))) { k = i; break; } }
  const [rx, rz] = route[k], [qx, qz] = route[Math.max(0, k - 1)], d = Math.hypot(rx - qx, rz - qz) || 1, ux = (rx - qx) / d, uz = (rz - qz) / d;
  let entrepot = null;
  for (const m of [17, 22, 28, 34]) for (const c of [1, -1]) { const x = rx - uz * m * c, z = rz + ux * m * c; if (!entrepot && libre(x, z) && libre(x - uz * 6 * c, z + ux * 6 * c)) entrepot = { x, z, cap: Math.atan2(rx - x, rz - z) }; }
  entrepot ??= { x: rx - uz * 20, z: rz + ux * 20, cap: Math.atan2(uz, -ux) };
  // Les femmes du sel : au bord de la lagune, à une centaine de mètres de l'entrepôt.
  let sel = null;
  for (let r = 90; r <= 260 && !sel; r += 25) for (let a = 0; a < 16 && !sel; a++) { const x = rx + Math.sin(a * .3927) * r, z = rz + Math.cos(a * .3927) * r; if (libre(x, z) && libre(x + 9, z) && eauPres(x, z, 22)) sel = [x, z]; }
  sel ??= [rx + 120, rz - 40];
  // Trois cours où des pythons se sont perdus : des portes de maisons à 45–200 m du temple, dans trois directions.
  const portes = []; chercherPorte(TEMPLE.rue[0], TEMPLE.rue[1], false, [4, 5], portes);
  const spots = [];
  for (const P of portes.sort((a, b) => Math.hypot(a.x - TEMPLE.rue[0], a.z - TEMPLE.rue[1]) - Math.hypot(b.x - TEMPLE.rue[0], b.z - TEMPLE.rue[1]))) {
    const dT = Math.hypot(P.x - TEMPLE.rue[0], P.z - TEMPLE.rue[1]); if (dT < 45 || dT > 200) continue;
    const ang = Math.atan2(P.x - TEMPLE.rue[0], P.z - TEMPLE.rue[1]);
    if (spots.some(s => Math.abs(Math.atan2(Math.sin(s.ang - ang), Math.cos(s.ang - ang))) < .9)) continue;
    spots.push({ x: P.x - P.nx * 1.2, z: P.z - P.nz * 1.2, ang }); if (spots.length === 3) break;
  }
  while (spots.length < 3) { const a = spots.length * 2.1; spots.push({ x: TEMPLE.rue[0] + Math.sin(a) * 80, z: TEMPLE.rue[1] + Math.cos(a) * 80, ang: a }); }
  const ligneOuidah = route.slice(0, k + 1);
  C.lieux = { RT, RB, dossou, versRue, gardien, versT, porteDebout, route, ligneOuidah, rue: [rx, rz], entrepot, sel, spots, chacha: CHACHA.centre };
  return C.lieux;
}

// ---------- Les personnages de Ouidah (dans la ville, pas dans une cour) ----------
function acteur(id, role, x, z, cap, { femme = null, graine = null } = {}) {
  retirer(id);
  const P = O.PERSONNES[id] || {}, g = personne(graine ?? P.graine ?? 7300 + Object.keys(C.acteurs).length, { role, femme: P.femme ?? femme });
  g.position.set(x, sol(x, z), z); g.rotation.y = cap; scene.add(g); g.userData.jouer?.('idle');
  const A = { id, g, x, z, cap, regarde: true, parle: false };
  C.acteurs[id] = A; obstacles(); return A;
}
function retirer(id) { const A = C.acteurs[id]; if (!A) return; scene.remove(A.g); A.g.userData.liberer?.(); delete C.acteurs[id]; obstacles(); }
function retirerTous() { for (const id of Object.keys(C.acteurs)) retirer(id); }
function obstacles() { poserObstacles('favi2', [...Object.values(C.acteurs).map(A => [A.x, A.z, 0, .5, .5]), ...(C.obstacles || [])]); }
/** Le joueur, posé quelque part dans Ouidah (à pied). */
function placer(x, z, cap = 0) {
  const s = S(); if (s.lieu) F.ctx.dehors(false);
  s.x = x; s.z = z; s.y = 0; s.cap = cap; s.saut = true; s.geste = 'idle'; s.orbite = 0;
  C.px = null;
}
const pres = (x, z, r) => { const s = S(); return Math.hypot(s.x - x, s.z - z) < r; };
const distance = (x, z) => { const s = S(); return Math.hypot(s.x - x, s.z - z); };

// Une balise au sol : un disque qui respire et une colonne de lumière (là où aller).
function balise(x, z, couleur = '#ffd27a') {
  const g = new THREE.Group(), y = sol(x, z); g.position.set(x, y, z);
  const d = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28).rotateX(-Math.PI / 2), O.matLueur(couleur, .7)); d.position.y = .22; d.renderOrder = 5; g.add(d);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.5, .8, 9, 16, 1, true), new THREE.MeshBasicMaterial({ map: O.degradeVertical(), color: couleur, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
  col.position.y = 4.5; g.add(col); scene.add(g); C.balises.push(g);
  return g;
}
function retirerBalises() { for (const g of C.balises) { scene.remove(g); g.traverse(o => { if (!o.isSprite) o.geometry?.dispose(); if (o.material && o.material.map !== O.degradeVertical()) o.material.dispose?.(); }); } C.balises = []; }
function poser(obj) { scene.add(obj); C.objets.push(obj); return obj; }
function retirerObjets() { for (const o of C.objets) { scene.remove(o); o.traverse?.(m => { if (!m.isSprite) m.geometry?.dispose(); }); } C.objets = []; C.obstacles = []; obstacles(); }
function vers(x, z, nom) { if (distance(x, z) > 14) F.ctx.gps(x, z, nom); }

// ---------- Le python royal (Python regius) : le corps, sa peau, porté sur les épaules ----------
let TEX_PY = null;
function texPython() {
  if (TEX_PY) return TEX_PY;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#c69a5c'; c.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 14; i++) { const x = i * 37 + (i % 3) * 6; c.fillStyle = '#3e2a17'; c.beginPath(); c.ellipse(x, 32, 15, 30, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7a5a33'; c.beginPath(); c.ellipse(x, 32, 7, 13, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = 'rgba(240,225,190,.55)'; c.fillRect(0, 26, 512, 12); // le ventre clair
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  return (TEX_PY = t);
}
function geoPython(points, rayon = .06) {
  const courbe = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg = 110, rad = 8;
  const g = new THREE.TubeGeometry(courbe, seg, rayon, rad, false), pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { // la tête un peu plus fine, la queue qui s'effile
    const u = i / seg, f = u < .06 ? .7 + u / .06 * .3 : u < .55 ? 1 : 1 - Math.pow((u - .55) / .45, 1.4) * .85;
    courbe.getPointAt(u, c);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(f).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}
const PY_ROULE = (() => { const p = []; for (let t = 0; t <= 2.6; t += .05) { const r = .1 + t * .07; p.push([Math.sin(t * Math.PI * 2) * r, .07, Math.cos(t * Math.PI * 2) * r]); } p.unshift([0, .2, -.05], [0, .14, .02]); return p; })();
// Sur les épaules de Koffi (repère du joueur, +z devant) : de la hanche gauche, par-dessus l'épaule, derrière la nuque, jusqu'à la poitrine.
const PY_PORTE = [[.17, 1.08, .17], [.2, 1.28, .12], [.2, 1.45, .02], [.12, 1.53, -.1], [0, 1.56, -.13], [-.13, 1.53, -.09], [-.21, 1.43, .03], [-.21, 1.22, .13], [-.15, 1.02, .17], [-.06, .9, .19]];
function creerPython() {
  if (C.python) return C.python;
  const mat = new THREE.MeshStandardMaterial({ map: texPython(), roughness: .5, metalness: .05 });
  const roule = new THREE.Mesh(geoPython(PY_ROULE, .055), mat), porte = new THREE.Mesh(geoPython(PY_PORTE, .045), mat);
  for (const m of [roule, porte]) { m.castShadow = true; m.visible = false; scene.add(m); }
  return (C.python = { roule, porte, mat, x: 0, z: 0 });
}
function poserPython(x, z) { const P = creerPython(); P.x = x; P.z = z; P.roule.position.set(x, sol(x, z), z); P.roule.visible = true; P.porte.visible = false; C.porte = false; P.cache = 0; }
function prendrePython() { const P = creerPython(); P.roule.visible = false; P.porte.visible = true; C.porte = true; C.glisse = 0; }
function rangerPython() { const P = C.python; if (!P) return; P.roule.visible = P.porte.visible = false; C.porte = false; }
function detruirePython() { const P = C.python; if (!P) return; for (const m of [P.roule, P.porte]) { scene.remove(m); m.geometry.dispose(); } P.mat.dispose(); C.python = null; C.porte = false; }

// ---------- Les décors posés par l'histoire : l'entrepôt de la lagune, le camp du sel ----------
function construireEntrepot() {
  const E = lieux().entrepot, g = new THREE.Group(); g.position.set(E.x, sol(E.x, E.z), E.z); g.rotation.y = E.cap;
  const mur = new THREE.MeshStandardMaterial({ color: '#a9a397', roughness: .9 }), tole = new THREE.MeshStandardMaterial({ color: '#7d868b', roughness: .45, metalness: .5 }), bois = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: .8 });
  const boite = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  // Repère local : la porte vers +z (vers la route). 12 m sur 8, 4,5 m de haut, grande porte ouverte.
  boite(12, 4.5, .25, mur, 0, 2.25, -4); boite(.25, 4.5, 8, mur, -6, 2.25, 0); boite(.25, 4.5, 8, mur, 6, 2.25, 0);
  boite(4, 4.5, .25, mur, -4, 2.25, 4); boite(4, 4.5, .25, mur, 4, 2.25, 4); boite(4, 1.2, .25, mur, 0, 3.9, 4);
  const toit = boite(12.8, .08, 8.8, tole, 0, 4.7, 0); toit.rotation.x = .06;
  // La caisse du python, au fond ; des sacs et des fûts.
  const caisse = boite(1.2, .7, .8, bois, 1.5, .35, -2.6); caisse.name = 'caisse';
  for (const [x, z] of [[-4.2, -2.5], [-4.6, -1.2], [-3.6, -1.6]]) boite(.9, .5, .6, new THREE.MeshStandardMaterial({ color: '#cbb994', roughness: 1 }), x, .25, z);
  for (const [x, z] of [[4.6, 2.6], [4.9, 1.7]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .9, 12), new THREE.MeshStandardMaterial({ color: '#2f5f8a', roughness: .5, metalness: .3 })); f.position.set(x, .45, z); g.add(f); }
  const lampe = new THREE.PointLight('#ffc77a', 16, 16, 1.5); lampe.position.set(0, 3.8, 0); g.add(lampe);
  poser(g); C.entrepot = g;
  // Les murs sont des obstacles (repère monde).
  const ob = (lx, lz, l, e) => { const [x, z] = [E.x + lx * Math.cos(E.cap) + lz * Math.sin(E.cap), E.z - lx * Math.sin(E.cap) + lz * Math.cos(E.cap)]; return [x, z, E.cap, l, e]; }; // [x, z, angle, longueur, épaisseur] (rue.js)
  C.obstacles = [ob(0, -4, 12, .4), ob(-6, 0, .4, 8), ob(6, 0, .4, 8), ob(-4, 4, 4, .4), ob(4, 4, 4, .4), ob(1.5, -2.6, 1.3, .9)]; obstacles();
}
function construireSel() {
  const [x0, z0] = lieux().sel, g = new THREE.Group(); g.position.set(x0, sol(x0, z0), z0);
  const sable = new THREE.MeshStandardMaterial({ color: '#cdb892', roughness: 1 }), bois = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: .85 }), terre = new THREE.MeshStandardMaterial({ color: '#8a5a36', roughness: .9 });
  // Le tas de sable salé (où l'on remplit les paniers), les filtres sur pilotis, les marmites sur le feu.
  for (const [x, z, r, h] of [[-4, 0, 1.6, 1], [-5.5, 1.6, 1.1, .7], [-3.2, 1.9, .9, .55]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), sable); c.position.set(x, h / 2, z); c.receiveShadow = true; g.add(c); }
  for (const [x, z] of [[4, -.8], [4, .8], [5.4, 0]]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(.55, .35, .6, 14, 1, true), new THREE.MeshStandardMaterial({ color: '#9a7a4c', roughness: .9, side: THREE.DoubleSide })); f.position.set(x, 1.3, z); g.add(f);
    for (const [a, b] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1.1, 6), bois); p.position.set(x + a, .55, z + b); g.add(p); }
  }
  for (const x of [1, 2]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.42, .32, .5, 16), terre); m.position.set(x, .55, -2.6); g.add(m);
    const feu = new THREE.Sprite(new THREE.SpriteMaterial({ map: O.matLueur('#ffae4a').map, color: '#ffb04a', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); feu.position.set(x, .25, -2.6); feu.scale.setScalar(.9); g.add(feu);
  }
  poser(g);
  C.obstacles = [[x0 - 4.5, z0 + .8, 0, 3.6, 3.4], [x0 + 4.5, z0, 0, 2.4, 2.8], [x0 + 1.5, z0 - 2.6, 0, 2, 1]]; obstacles();
  C.tas = [x0 - 2.3, z0 + .2]; C.filtre = [x0 + 2.8, z0];
}
function panier(on) { // le panier de sable sur la tête de Koffi
  if (on && !C.panier) { C.panier = poser(new THREE.Mesh(new THREE.CylinderGeometry(.28, .2, .22, 14), new THREE.MeshStandardMaterial({ color: '#b08a4f', roughness: .9 }))); }
  if (C.panier) C.panier.visible = on;
}

// ---------- La ligne de Ouidah ----------
function allumerRuban() {
  if (C.ruban) return C.ruban;
  const R = O.fabriquerRuban(lieux().ligneOuidah, { coupe: 1e9, sens: -1 }); R.mat.uniforms.uCoupe.value = 0;
  C.ruban = R; C.cum = [0]; for (let i = 1; i < R.pts.length; i++) C.cum.push(C.cum[i - 1] + Math.hypot(R.pts[i][0] - R.pts[i - 1][0], R.pts[i][1] - R.pts[i - 1][1]));
  return R;
}
function eteindreRuban() { const R = C.ruban; if (!R) return; scene.remove(R.mesh); R.mesh.geometry.dispose(); R.mat.dispose(); C.ruban = null; }
/** Le point de la ligne le plus proche de (x, z) : sa distance depuis le temple. */
function projeter(x, z) {
  const P = C.ruban?.pts; if (!P) return 0; let best = 1e9, bd = 0;
  for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * k - x, az + dz * k - z); if (d < best) { best = d; bd = C.cum[i - 1] + Math.sqrt(l2) * k; } }
  return bd;
}
/** La coupure près de l'entrepôt : la ligne y est noire (comme une borne d'Horizon Bleu). */
function coupure(on) { const u = C.ruban?.mat.uniforms; if (!u) return; u.uBn.value = on ? 1 : 0; u.uB.value[0] = C.ruban.longueur - 6; u.uVie.value = on ? .45 : 1; }

// ---------- Un peu de tambour (la forêt de Kpassè, la nuit) ----------
function tambours(on) {
  if (!on) { clearInterval(C.tambour); C.tambour = null; return; }
  if (C.tambour || AUDIO.muet) return;
  const ctx = audioCtx(); if (!ctx) return; let k = 0;
  C.tambour = setInterval(() => { const t = ctx.currentTime + .02, o = ctx.createOscillator(), e = ctx.createGain(), fort = k % 3 === 0; o.frequency.setValueAtTime(fort ? 82 : 120, t); o.frequency.exponentialRampToValueAtTime(45, t + .35); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(fort ? .2 : .09, t + .01); e.gain.exponentialRampToValueAtTime(.0005, t + .5); o.connect(e).connect(ctx.destination); o.start(t); o.stop(t + .55); k++; }, 380);
}

// ---------- Commencer, reprendre, arrêter ----------
export function lancer() {
  C.e = lire(); if (C.e.fini) C.e = neuf();
  const e = C.e.etape;
  if (e === 'depart') { jouer(sceneArrivee); return; }
  jouer(async () => { // reprise : on revient au bon endroit, à la bonne heure
    const j = F.jeton; F.bloque = true; majHud();
    F.ui.voile.style.transitionDuration = '0s'; F.ui.voile.classList.add('noir');
    await Promise.race([O.chargerActeurs(), pause(6)]); verifier(j);
    preparer(); await pause(.5); await voile(false, 1.2); verifier(j);
    F.bloque = false; majHud(); ligne(`Le Favi · chapitre 2 : ${ETAPES[C.e.etape] || 'Ouidah'}.`);
  });
}
/** Pose le décor, les personnages et Koffi pour l'étape en cours (reprise, raccourci). */
function preparer() {
  const L = lieux(), e = C.e.etape;
  retirerTous(); retirerBalises(); rangerPython(); panier(false); tambours(false);
  setMood(NUIT.includes(e) ? 'nuit' : e === 'sel' ? 'doree' : e === 'aube' ? 'soir' : 'jour');
  if (['temple', 'pythons', 'gardien'].includes(e)) {
    acteur('dossou', 'ancien', L.dossou[0], L.dossou[1], L.versRue);
    if (e === 'temple') placer(L.chacha[0], L.chacha[1] - 6, Math.PI);
    else placer(L.dossou[0] + Math.sin(L.versRue) * 6, L.dossou[1] + Math.cos(L.versRue) * 6, L.versRue + Math.PI);
    if (e === 'temple') vers(L.dossou[0], L.dossou[1], 'le Temple des Pythons');
    if (e === 'pythons') etapePython();
    if (e === 'gardien') { acteur('gardien', 'bureau', L.gardien[0], L.gardien[1], L.versT); balise(L.gardien[0], L.gardien[1]); }
  } else if (e === 'sel') {
    if (!C.entrepot) construireEntrepot();
    if (!C.tas) construireSel();
    const [x, z] = L.sel; acteur('assiba', 'maman', x - 1, z + 2.2, Math.PI); acteur('sel2', 'vendeuse', x + 3.5, z + 1.6, Math.PI, { femme: true, graine: 7411 }); acteur('sel3', 'etudiante', x + 1.4, z - 1.6, 0, { femme: true, graine: 7412 });
    placer(x - 1, z + 9, Math.PI); balise(...C.tas);
  } else if (['kpasse', 'passage', 'foret'].includes(e)) {
    const [x, z] = KPASSE.entree; placer(x + 4, z + 34, Math.PI); C.observe = 0;
    if (e === 'kpasse') poserZangbeto(); else { balise(x, z, '#9fe8ff'); if (e === 'foret') ouvrirForet(); }
  } else if (e === 'entrepot') {
    if (!C.entrepot) construireEntrepot();
    allumerRuban(); coupure(true);
    const E = L.entrepot; placer(L.rue[0] + (L.rue[0] - E.x) * 2.2, L.rue[1] + (L.rue[1] - E.z) * 2.2, E.cap); vers(E.x, E.z, 'l’entrepôt de la lagune');
  } else if (e === 'route') {
    allumerRuban(); creerPython(); prendrePython(); preparerRoute();
  } else if (e === 'aube') {
    allumerRuban(); creerPython(); prendrePython(); acteur('dossou', 'ancien', L.dossou[0], L.dossou[1], L.versRue);
    placer(L.dossou[0] + Math.sin(L.versRue) * 14, L.dossou[1] + Math.cos(L.versRue) * 14, L.versRue + Math.PI); balise(L.dossou[0], L.dossou[1]);
  }
}
export function arreter() {
  { const s = O?.S?.(); if (s) s.marcher = false; } // la course automatique revient (salon.js)
  retirerTous(); retirerBalises(); detruirePython(); retirerObjets(); eteindreRuban(); retirerZangbeto(); tambours(false); fermerPasse();
  C.entrepot = null; C.tas = null; C.filtre = null; C.panier = null; C.foret = false;
  poserObstacles('favi2', []);
}
/** Raccourci des testeurs (?favi=2&rapide) : passe à l'étape suivante. */
export function raccourci() {
  const ordre = ['depart', 'temple', 'pythons', 'gardien', 'sel', 'kpasse', 'passage', 'foret', 'entrepot', 'route', 'aube'];
  const i = ordre.indexOf(C.e.etape); if (i < 0 || i >= ordre.length - 1) return;
  C.e.etape = ordre[i + 1]; if (C.e.etape === 'route') C.e.route = 0; sauver(); preparer(); F.ui.voile.classList.remove('noir'); majHud();
  ligne(`Raccourci : ${ETAPES[C.e.etape]}.`);
}
function passer(etape) { C.e.etape = etape; sauver(); majHud(); }

// ---------- Les scènes ----------
async function sceneArrivee() {
  const j = F.jeton; F.bloque = true; majHud();
  F.ui.voile.style.transitionDuration = '0s'; F.ui.voile.classList.add('noir');
  const charges = Promise.race([O.chargerActeurs(), pause(8)]);
  await titre('Le Favi', 'Chapitre 2 · Le Python disparu', 'Le lendemain matin, à Cadjèhoun.', 3.4); verifier(j);
  await dire('radio', 'Flash info. À Ouidah, un python sacré a disparu cette nuit du Temple des Pythons. Les dignitaires demandent à la population de rester calme.', ['…']);
  await dire('meme', 'Dangbé… C’est lui qu’on a touché, vi cé. Va à Ouidah. Ramène-le chez lui.', ['J’y vais, Mémé.']);
  await titre('La route des pêches', 'Cotonou → Ouidah', 'Koffi roule le long de la mer, quarante kilomètres, jusqu’à Ouidah.', 3.4); verifier(j);
  await charges; verifier(j);
  const L = lieux(); setMood('jour');
  const [cx, cz] = L.chacha;
  acteur('guide', 'jeune', cx + 3, cz + 5, Math.PI * .8);
  acteur('touriste1', 'etudiante', cx + 5.5, cz + 7.5, -Math.PI * .4, { graine: 7421 }); acteur('touriste2', 'bureau', cx + 1.4, cz + 8.4, -Math.PI * .1, { graine: 7422 });
  placer(cx - 2, cz + 11, Math.PI * .9);
  camMonde([cx - 9, sol(cx, cz) + 3.2, cz + 17], [cx + 2, sol(cx, cz) + 1.6, cz + 5], { pos: [cx - 5, sol(cx, cz) + 2.4, cz + 15], vise: [cx + 2.5, sol(cx, cz) + 1.5, cz + 6] }, 10);
  await voile(false, 1.4); verifier(j);
  await titre('Ouidah', 'La place Chacha', 'Le matin, les guides y attendent les visiteurs.', 3); verifier(j);
  const G = C.acteurs.guide;
  await dire('guide', 'Bienvenue à Ouidah ! Ici, c’est la place Chacha. Autrefois, on l’appelait la place des enchères.', ['Des enchères ?'], { pnj: G });
  await dire('guide', 'Oui. C’est ici qu’on vendait les captifs, avant de les mener à la mer. Regardez bien autour de vous.', ['…'], { pnj: G });
  await vision({
    sons: ['foule'], sur: 'Le bracelet te montre', titre: 'La place des enchères', sous: 'Ouidah, il y a deux cents ans',
    // 02/12 : du nord-ouest, la file devant la caméra ; le grand arbre du rond (au centre) reste sur le côté de l'image.
    pos: [cx - 12, sol(cx, cz) + 4, cz - 18], vise: [cx - 6, sol(cx, cz) + 1.2, cz - 3], vers: { pos: [cx - 9, sol(cx, cz) + 3, cz - 13], vise: [cx - 4, sol(cx, cz) + 1.2, cz - 2] }, duree: 22,
    monter: P => {
      NV++; P.chainesSeules(6); const file = [];
      for (let i = 0; i < 6; i++) { const f = P.figure(cx - 16 - i * 1.5, cz - 3, { role: i % 2 ? 'etudiante' : 'jeune', graine: 8100 + i, cap: Math.PI / 2 }); file.push(f); P.aller(f, [[cx - 4 - i * 1.5, cz - 3]], { vitesse: .9 }); }
      P.enchainer(file);
      for (let i = 0; i < 11; i++) { const a = -1.1 + i * .22, r = 9 + (i % 3); P.figure(cx + Math.sin(a) * r, cz + Math.cos(a) * r * -1 + 2, { role: ['ancien', 'bureau', 'vendeuse', 'jeune'][i % 4], graine: 8200 + i, cap: Math.atan2(-Math.sin(a), Math.cos(a)), opacite: .38 }); }
      P.figure(cx - 9, cz - 8, { role: 'bureau', graine: 8301, couleur: '#ffd98a', opacite: .7, cap: 0 }); // le Chacha, à part, devant la file
    },
    recit: [
      ['meme', 'La place a tout vu, vi cé. Des hommes et des femmes, attachés les uns aux autres. Autour, ceux qui achetaient et ceux qui vendaient.', 6],
      ['meme', 'Celui qu’on appelait le Chacha était l’un d’eux : Francisco de Souza, un marchand venu du Brésil.', 5],
      ['meme', 'Il s’est lié au roi Guézo par un pacte de sang, et Guézo l’a fait vice-roi de Ouidah. Il est devenu riche en vendant des hommes.', 7],
    ],
  }); verifier(j);
  camMonde([cx - 4.5, sol(cx, cz) + 2.2, cz + 14.5], [cx + 2.5, sol(cx, cz) + 1.5, cz + 6]);
  await dire('guide', 'Le Chacha est mort à Ouidah, en 1849. Sa famille porte encore son nom.', ['Et le Temple des Pythons ?'], { pnj: G });
  await dire('guide', 'Tout droit vers le nord, en face de la basilique. Mais aujourd’hui, ils ne reçoivent personne : un python a disparu.', ['Merci.'], { pnj: G });
  F.cam = null;
  passer('temple'); acteur('dossou', 'ancien', L.dossou[0], L.dossou[1], L.versRue);
  vers(L.dossou[0], L.dossou[1], 'le Temple des Pythons');
  F.bloque = false; majHud();
  ligne('Le Favi · chapitre 2 : va au Temple des Pythons, en face de la basilique. Le chemin est au sol.');
}
async function sceneDossou() {
  const j = F.jeton, L = lieux(), D = C.acteurs.dossou || acteur('dossou', 'ancien', L.dossou[0], L.dossou[1], L.versRue); F.bloque = true; majHud();
  retirer('guide'); retirer('touriste1'); retirer('touriste2');
  const y = sol(L.dossou[0], L.dossou[1]), ox = Math.sin(L.versRue), oz = Math.cos(L.versRue);
  camMonde([L.dossou[0] + ox * 4 + oz * 2.4, y + 1.9, L.dossou[1] + oz * 4 - ox * 2.4], [L.dossou[0] + ox * 1.2, y + 1.4, L.dossou[1] + oz * 1.2]);
  await dire('dossou', 'Le temple est fermé, mon fils. Les visiteurs reviendront quand Dangbé sera rentré.', ['Je ne suis pas un visiteur. Je viens pour Dangbé.'], { pnj: D });
  await dire('dossou', 'Un zém de Cotonou, avec un bracelet de fer… Tout le monde veut aider, et personne ne sait comment.', ['Dites-moi quoi faire.'], { pnj: D });
  await dire('dossou', 'Depuis le vol, nos pythons ont peur. Ils sortent du temple et se perdent dans les cours. Trois familles m’ont appelé ce matin.', ['Je vais les chercher.'], { pnj: D });
  await dire('dossou', 'Ramène-les sans leur faire de mal. Approche doucement, et ne cours jamais avec un python sur les épaules.', ['Promis.'], { pnj: D });
  verifier(j); F.cam = null;
  C.e.pythons = 0; passer('pythons'); etapePython();
  F.bloque = false; majHud();
}
function etapePython() {
  const L = lieux(), k = C.e.pythons, P = L.spots[k]; if (!P) return;
  retirerBalises(); poserPython(P.x, P.z); balise(P.x, P.z, '#ffd27a'); vers(P.x, P.z, 'le python égaré');
  ligne(['Une femme a appelé : un python dort devant sa porte. Le chemin est au sol.', 'Un deuxième python, dans une autre cour. Doucement.', 'Le dernier. Il est loin du temple, et il a peur.'][k]);
}
async function rendrePython() {
  const j = F.jeton, D = C.acteurs.dossou; F.bloque = true; majHud();
  rangerPython(); O.son('arret');
  C.e.pythons++; sauver();
  if (C.e.pythons < 3) {
    await dire('dossou', C.e.pythons === 1 ? 'Bien. Doucement, comme ça. Il en reste deux.' : 'Encore un. Tu as la main douce, mon fils. Le dernier, maintenant.', ['J’y retourne.'], { pnj: D });
    verifier(j); etapePython(); F.bloque = false; majHud(); return;
  }
  await sceneHistoireTemple();
}
async function sceneHistoireTemple() {
  const j = F.jeton, L = lieux(), D = C.acteurs.dossou; F.bloque = true; majHud(); retirerBalises();
  const y = sol(L.dossou[0], L.dossou[1]), ox = Math.sin(L.versRue), oz = Math.cos(L.versRue);
  camMonde([L.dossou[0] + ox * 3.6 - oz * 2.2, y + 1.8, L.dossou[1] + oz * 3.6 + ox * 2.2], [L.dossou[0] + ox * 1, y + 1.4, L.dossou[1] + oz * 1]);
  await dire('dossou', 'Tu les as ramenés tous les trois. Assieds-toi. Tu sais pourquoi le python est sacré, ici ?', ['Non. Racontez-moi.'], { pnj: D });
  await dire('dossou', 'Il y a longtemps, un jour de guerre, une femme est allée cueillir dans la forêt…', ['…'], { pnj: D });
  // Repère du temple (ouidah-sites.js) : l'origine dans la rue, +z vers le temple. La caméra est dans la rue, face au temple.
  const M = (lx, lz, h = 0) => { const [x, z] = monde(L.RT, lx, lz); return [x, y + h, z]; };
  const [ax, az] = monde(L.RT, -13, 1.5), [bx, bz] = monde(L.RT, -1, 1.5);
  await vision({
    sons: ['chant'], sur: 'Dah Dossou raconte', titre: 'La femme et les pythons', sous: 'Une légende de Ouidah',
    pos: M(5, -9, 2.6), vise: M(-3, 1.5, 1), vers: { pos: M(2, -6, 1.9), vise: M(-1, 1.5, .8) }, duree: 24,
    monter: P => {
      NV++; const femme = P.figure(ax, az, { role: 'vendeuse', femme: true, graine: 8401, cap: Math.atan2(bx - ax, bz - az) });
      P.aller(femme, [[bx, bz]], { vitesse: .8 });
      plusTard(7, () => { for (let k = 0; k < 3; k++) { const a = k * 2.1, ch = [monde(L.RT, 1.5 + k, 8), monde(L.RT, .5 + k * .6, 4)]; for (let t = 0; t <= 8; t++) ch.push([bx + Math.sin(a + t * .8) * (1.2 + t * .05), bz + Math.cos(a + t * .8) * (1.2 + t * .05)]); P.serpent(ch, { vitesse: 1, couleur: '#ffd27a', nuit: false }); } });
      plusTard(15, () => { for (let i = 0; i < 6; i++) { const g0 = monde(L.RT, i < 3 ? -12 : 10, -1 - (i % 3) * 1.4), g1 = monde(L.RT, i < 3 ? -6.5 - (i % 3) * 1.3 : 3.5 + (i % 3) * 1.3, .5 - (i % 3) * .8); const g = P.figure(g0[0], g0[1], { role: ['ancien', 'maman', 'jeune'][i % 3], graine: 8410 + i, opacite: .4 }); P.aller(g, [g1], { vitesse: .7 }); } });
    },
    recit: [
      ['dossou', 'Elle a trouvé des serpents que personne ne connaissait. Et les serpents lui ont parlé.', 6],
      ['dossou', '« Prenez-nous pour vos dieux, et nous vous protégerons. » Depuis ce jour, pour le peuple xwéda, Dangbé est un protecteur.', 7],
      ['dossou', 'C’est ce que racontent nos anciens. Personne ne fait de mal à un python, à Ouidah.', 5],
    ],
  }); verifier(j);
  camMonde([L.dossou[0] + ox * 3.6 - oz * 2.2, y + 1.8, L.dossou[1] + oz * 3.6 + ox * 2.2], [L.dossou[0] + ox * 1, y + 1.4, L.dossou[1] + oz * 1]);
  await dire('dossou', 'Mais en 1727, les soldats du roi Agadja ont pris la ville. Un marchand anglais l’a écrit : ils ont attrapé nos pythons et les ont mangés.', ['Et le royaume ?'], { pnj: D });
  await dire('dossou', 'Le royaume xwéda est tombé. Aujourd’hui, Abomey et Ouidah sont le même pays. Mais on dit encore : quand on touche au python, c’est la ville qu’on touche.', ['Alors il faut le retrouver vite.'], { pnj: D });
  await dire('dossou', 'Montre-moi ce bracelet… Je le connais. Il était à Houéfa.', ['Vous connaissiez ma grand-mère ?'], { pnj: D });
  await dire('dossou', 'Sa mère servait ici, au temple. Houéfa jouait dans cette cour avant de partir pour Cotonou. Si elle t’a donné ce bracelet, alors je t’écoute.', ['Qui a volé Dangbé ?'], { pnj: D });
  await dire('dossou', 'Je ne sais pas. Mais le gardien de la basilique, en face, ne dort jamais. Va le voir.', ['J’y vais.'], { pnj: D });
  verifier(j); F.cam = null;
  passer('gardien'); acteur('gardien', 'bureau', L.gardien[0], L.gardien[1], L.versT); balise(L.gardien[0], L.gardien[1]);
  F.bloque = false; majHud();
}
async function sceneGardien() {
  const j = F.jeton, L = lieux(), G = C.acteurs.gardien; F.bloque = true; majHud(); retirerBalises();
  const y = sol(L.gardien[0], L.gardien[1]), ox = Math.sin(L.versT), oz = Math.cos(L.versT);
  camMonde([L.gardien[0] + ox * 3.4 + oz * 2, y + 1.8, L.gardien[1] + oz * 3.4 - ox * 2], [L.gardien[0], y + 1.45, L.gardien[1]]);
  await dire('gardien', 'Le python du temple ? Cette nuit-là, à trois heures, une camionnette s’est garée entre l’église et le temple.', ['Vous avez vu qui ?'], { pnj: G });
  await dire('gardien', 'Deux hommes, un sac. Ils sont partis vers le sud, vers la mer. J’ai prié pour Dangbé, tu sais. Ici, le temple et l’église se regardent depuis plus de cent ans.', ['Merci, papa.'], { pnj: G });
  await dire('gardien', 'Va voir les femmes du sel, au bord de la lagune. Elles travaillent avant le jour : elles voient tout ce qui passe sur la route.', ['J’y vais.'], { pnj: G });
  verifier(j); F.cam = null;
  await voile(true, 1); verifier(j);
  retirer('gardien'); retirer('dossou'); construireEntrepot(); construireSel(); passer('sel'); C.e.sel = 0; sauver();
  const [x, z] = lieux().sel;
  acteur('assiba', 'maman', x - 1, z + 2.2, Math.PI); acteur('sel2', 'vendeuse', x + 3.5, z + 1.6, Math.PI, { femme: true, graine: 7411 }); acteur('sel3', 'etudiante', x + 1.4, z - 1.6, 0, { femme: true, graine: 7412 });
  placer(x - 1, z + 9, Math.PI); setMood('doree');
  await pause(.5); await voile(false, 1.2);
  await titre('Djègbadji', 'Les femmes du sel', 'Au bord de la lagune, la fin de l’après-midi.', 3); verifier(j);
  const A = C.acteurs.assiba;
  await dire('assiba', 'Eh, le zém ! Tu viens nous aider, ou tu viens regarder ?', ['Je viens aider, Mama.'], { pnj: A });
  await dire('assiba', 'Alors porte-nous trois paniers de sable salé, du tas jusqu’aux filtres. Après, on causera.', ['D’accord.'], { pnj: A });
  verifier(j); balise(...C.tas, '#ffe0a0');
  F.bloque = false; majHud();
}
async function sceneSel() {
  const j = F.jeton, A = C.acteurs.assiba; F.bloque = true; majHud(); retirerBalises();
  await dire('assiba', 'Merci, mon fils. On filtre l’eau de la lagune à travers ce sable, puis on la fait bouillir. Le sel de Djègbadji, nos mères le faisaient déjà.', ['Mama, vous avez vu passer un sac, cette nuit ?'], { pnj: A });
  await dire('assiba', 'Un sac qui bougeait tout seul ! Deux hommes l’ont porté vers les entrepôts, au bord de l’eau. Il y en a beaucoup, et la nuit, ils sont gardés.', ['Lequel ?'], { pnj: A });
  await dire('assiba', 'Ça, seul quelqu’un qui voit la nuit peut te le dire.', ['…'], { pnj: A });
  await dire('meme', 'Vi cé… Va voir le roi Kpassè. Son iroko voit tout Ouidah. Mais à la forêt, la nuit, on demande la permission.', ['J’y vais, Mémé.']);
  verifier(j);
  await voile(true, 1); verifier(j);
  retirer('assiba'); retirer('sel2'); retirer('sel3'); panier(false);
  passer('kpasse'); setMood('nuit');
  const [x, z] = KPASSE.entree; placer(x + 4, z + 34, Math.PI); C.observe = 0; poserZangbeto();
  await pause(.5); await voile(false, 1.2);
  await titre('La nuit', '22 h', 'La forêt sacrée de Kpassè. On y entend des tambours, et personne pour les jouer.', 3.4); verifier(j);
  // Le Zangbeto, près de son feu, devant la forêt : qu'on le voie avant de le chercher.
  const Z = C.zb, yz = sol(Z.x, Z.z);
  camMonde([Z.x + 4, yz + 2.4, Z.z + 10], [Z.x, yz + 1.5, Z.z], { pos: [Z.x + 2, yz + 1.9, Z.z + 6.5], vise: [Z.x, yz + 1.7, Z.z] }, 5);
  await pause(4.5); verifier(j); F.cam = null;
  F.bloque = false; majHud();
  ligne('Un Zangbeto garde l’entrée de la forêt. Ne t’approche pas : observe-le de loin.');
}
// Le Zangbeto devant la forêt : comme au chapitre 1, on l'observe de loin ; trop près, il vous renvoie.
function poserZangbeto() {
  retirerZangbeto();
  const [x, z] = KPASSE.entree, g = creerZangbeto(5, 2.5);
  g.traverse(o => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#5a4424'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = .55; } });
  g.position.set(x, sol(x, z), z + 3); scene.add(g);
  // Un feu à côté de lui : la nuit, sans lui, on ne voyait qu'une rue bleu nuit (essai du 02/12).
  const y = sol(x + 2.4, z + 5.5), feu = new THREE.PointLight('#ffb35c', 26, 24, 1.4); feu.position.set(x + 2.4, y + 1.3, z + 5.5);
  const flamme = new THREE.Sprite(new THREE.SpriteMaterial({ map: O.matLueur('#ffae4a').map, color: '#ffae4a', transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  flamme.position.set(x + 2.4, y + .45, z + 5.5); flamme.scale.setScalar(1.3);
  const braises = new THREE.Mesh(new THREE.CylinderGeometry(.45, .55, .18, 12), new THREE.MeshStandardMaterial({ color: '#2a1a10', emissive: '#ff6a1a', emissiveIntensity: .7, roughness: 1 })); braises.position.set(x + 2.4, y + .09, z + 5.5);
  scene.add(feu, flamme, braises);
  C.zb = { g, x, z: z + 3, part: 0, feu, flamme, decor: [feu, flamme, braises] };
  tambours(true);
}
function retirerZangbeto() { if (!C.zb) return; scene.remove(C.zb.g, ...C.zb.decor); C.zb = null; }
async function scenePermission() {
  const j = F.jeton; F.bloque = true; majHud();
  const Z = C.zb, s = S(); acteur('zangan', 'jeune', Z.x + 3, Z.z + 2.5, Math.atan2(s.x - Z.x, s.z - Z.z));
  camMonde([s.x + 2, s.y + 2.2, s.z + 2], [Z.x, s.y + 1.4, Z.z]);
  await dire('zangan', 'Le Zangbeto t’a vu attendre. Il te laisse passer.', ['Merci.'], { pnj: C.acteurs.zangan });
  await dire('zangan', 'Il te fait dire autre chose. La nuit du vol, un sac bougeait. Il est parti vers l’eau, là où la route des esclaves touche la lagune.', ['Vers la lagune…'], { pnj: C.acteurs.zangan });
  await dire('zangan', 'Avant d’entrer dans la forêt, salue, et demande passage. Puis ne bouge plus.', ['Je comprends.'], { pnj: C.acteurs.zangan });
  verifier(j); F.cam = null; retirerZangbeto();
  passer('passage'); balise(...KPASSE.entree, '#9fe8ff');
  F.bloque = false; majHud();
}
function ouvrirForet() {
  if (C.foret) return; C.foret = true;
  const [ex, ez] = KPASSE.entree, [ix, iz] = KPASSE.iroko, ch = [];
  for (let k = 0; k <= 10; k++) { const t = k / 10; ch.push([ex + (ix - ex) * t + Math.sin(t * 9) * 3, ez + (iz - ez) * t]); }
  ouvrirPasse(['nuit'], { sepia: false });
  for (let k = 0; k < 3; k++) serpentLumiere(ch.map(([x, z]) => [x + (k - 1) * 1.2, z]), { vitesse: 1.1 + k * .15, boucle: true, couleur: '#9fe8ff', rayon: .17, esp: .24, n: 26 });
  retirerBalises(); balise(ix, iz + 4, '#ffd27a');
}
async function scenePassage() {
  const j = F.jeton; F.bloque = true; majHud();
  await dire('koffi', 'Roi Kpassè… Je suis Koffi, le petit de Houéfa. Je demande passage.', ['…'], { voix: false });
  verifier(j); C.immobile = 0; C.attendPassage = true; F.bloque = false; majHud();
}
async function sceneIroko() {
  const j = F.jeton, [ix, iz] = KPASSE.iroko, [ex, ez] = KPASSE.entree, y = sol(ix, iz); F.bloque = true; majHud(); retirerBalises();
  fermerPasse(); C.foret = false; tambours(false);
  const dx = ex - ix, dz = ez - iz, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  await vision({
    sons: ['tambour'], ambiance: 'doree', sur: 'Le bracelet te montre', titre: 'Le roi Kpassè', sous: 'Une légende de Ouidah',
    // Sur le sentier (entre les arbres, la caméra ne voyait que des troncs), à 2 m de côté ; le roi passe à côté d'elle.
    // 02/12 : plus en arrière (le tronc remplissait l'image) ; le roi apparaît devant la caméra et marche jusqu'à l'iroko.
    pos: [ix + ux * 18 - uz * 2.5, y + 2.4, iz + uz * 18 + ux * 2.5], vise: [ix + ux * 7, y + 1.9, iz + uz * 7], vers: { pos: [ix + ux * 15 - uz * 2.5, y + 2.8, iz + uz * 15 + ux * 2.5], vise: [ix, y + 3.8, iz] }, duree: 20,
    monter: P => {
      NV++; const roi = P.figure(ix + ux * 14, iz + uz * 14, { role: 'ancien', graine: 8501, couleur: '#ffe2a6', opacite: .9, seul: true });
      P.aller(roi, [[ix + ux * 1.5, iz + uz * 1.5]], { vitesse: 1.8 }).then(() => { P.effacer(roi, 2); P.halo(ix, y + 5, iz, { couleur: '#ffd78a', taille: 11, opacite: .75 }); for (let k = 0; k < 3; k++) { const ch = []; for (let a = 0; a <= 12; a++) ch.push([ix + Math.sin(a * .55 + k * 2) * (2.2 + a * .05), iz + Math.cos(a * .55 + k * 2) * (2.2 + a * .05)]); P.serpent(ch, { vitesse: .9, boucle: true, nuit: false, rayon: .13 }); } });
      for (let i = 0; i < 4; i++) { const f = P.figure(ix + ux * (36 + i * 2) + uz * (i - 1.5) * 2, iz + uz * (36 + i * 2) - ux * (i - 1.5) * 2, { role: 'jeune', graine: 8510 + i, couleur: '#f2c9b8', opacite: .32 }); P.aller(f, [[ix + ux * (10 + i * .8) + uz * (i - 1.5) * 2.4, iz + uz * (10 + i * .8) - ux * (i - 1.5) * 2.4]], { vitesse: 2.5 }); }
    },
    recit: [
      ['meme', 'Ici, il y a des siècles, le roi Kpassè fuyait ses ennemis. On dit que c’est lui qui avait fondé Ouidah.', 6],
      ['meme', 'Il est entré dans la forêt, et il n’en est jamais ressorti. La tradition dit qu’il est devenu cet iroko.', 6],
      ['meme', 'Depuis, le roi veille sur sa ville. Regarde, vi cé : il te montre le chemin.', 5],
    ],
  }); verifier(j);
  // La ligne de Ouidah, vue du ciel au-dessus du temple : elle descend jusqu'à la mer, noire près de la lagune.
  const R = allumerRuban(); R.mat.uniforms.uForce.value = 0; coupure(true);
  const L = lieux(), [tx, tz] = TEMPLE.rue, [fx, fz] = L.rue;
  camMonde([tx - 40, sol(tx, tz) + 160, tz - 170], [tx + (fx - tx) * .35, 0, tz + (fz - tz) * .35], { pos: [tx - 20, 190, tz + 600], vise: [fx, 0, fz] }, 9);
  await titre('La ligne de Ouidah', 'Du temple jusqu’à la mer', '', 3.2); verifier(j);
  await dire('meme', 'La ligne de Ouidah descend du temple jusqu’à la mer, par la route des esclaves. Là où elle est noire, près de la lagune : c’est là qu’ils le gardent.', ['J’y vais.']);
  verifier(j); F.cam = null;
  await voile(true, 1); verifier(j);
  construireEntrepot(); passer('entrepot');
  const E = L.entrepot; placer(L.rue[0] + (L.rue[0] - E.x) * 2.2, L.rue[1] + (L.rue[1] - E.z) * 2.2, E.cap);
  await pause(.4); await voile(false, 1);
  await titre('La lagune', 'Minuit', 'Koffi a filé vers la mer. Devant lui, un entrepôt éclairé.', 3); verifier(j);
  vers(E.x, E.z, 'l’entrepôt de la lagune');
  F.bloque = false; majHud();
}
async function sceneEntrepot() {
  const j = F.jeton, L = lieux(), E = L.entrepot; F.bloque = true; majHud();
  precharger('p21-sossa-borne');
  await voile(true, .7); verifier(j);
  await cine('p21-sossa-borne', 'Devant l’entrepôt, quelqu’un attend Koffi.'); await voile(false, .7); await attendre(2.4); verifier(j);
  F.ui.cine.querySelector('.fcn-legende').textContent = '';
  await dire('sossa', 'Tu es venu jusqu’ici, petit. Houéfa serait fière… ou pas.', ['Rends le python, Sossa.']);
  await dire('sossa', 'Le python ? C’est une clé. Avec lui, toutes les lignes de la côte s’ouvrent. Laisse-le-moi, et je paie ta maison, un zém neuf, tout ce que tu veux.', ['Jamais.', 'Combien ?']).then(async r => {
    if (r === 1) {
      const r2 = await dire('sossa', 'Assez pour ne plus jamais rouler sous la pluie. Le Chacha a fait un pacte, et il est mort riche. Fais comme lui.', ['Refuser', 'Accepter l’offre de Sossa']);
      C.e.choix = r2 === 1 ? 'accepte' : 'refuse';
    } else {
      await dire('sossa', 'Le Chacha a fait un pacte, et il est mort riche. Toi, tu mourras zém.', ['Je préfère.']);
      C.e.choix = 'refuse';
    }
  });
  sauver(); verifier(j);
  if (C.e.choix === 'accepte') {
    await dire('sossa', 'Sage décision. Le python reste avec moi. Rentre chez toi, riche.', ['…']);
    verifier(j); await finCine(); await sceneFins(); return;
  }
  await dire('sossa', 'Alors, mes ombres vont te raccompagner.', ['…']);
  verifier(j); await finCine();
  // Mamissi Akossiwa sort de l'ombre, côté mer.
  const s = S(), [mx, mz] = approche(s.x, s.z, 4.5, Math.atan2(E.x - s.x, E.z - s.z) + 1.2), M = acteur('mamissi', 'vendeuse', mx, mz, Math.atan2(s.x - mx, s.z - mz), { femme: true });
  camMonde([s.x + 3, s.y + 2, s.z + 3.5], [mx, s.y + 1.4, mz]);
  await dire('mamissi', 'Pas si vite, Sossa. La mer m’a dit qu’un petit de Houéfa viendrait cette nuit.', ['Qui êtes-vous ?'], { pnj: M });
  await dire('mamissi', 'Akossiwa, prêtresse de Mami Wata. Prends mon miroir pour la nuit. Avec ta foudre, ça suffira.', ['Merci, Mamissi.'], { pnj: M });
  verifier(j); F.cam = null;
  await sceneCombat();
}
// Les vagues du combat de la lagune : la foudre de Hevioso (restée à Koffi depuis le chapitre 1) et le miroir de Mami Wata
// prêté par Mamissi Akossiwa. Le Grand Arpenteur s'ouvre quand le miroir lui renvoie ses malédictions (combat.js).
const VAGUES2 = [
  { pouvoirs: ['foudre'], intro: [['Les ombres de Sossa. La foudre de Hevioso est restée avec toi : elle tombe sur l’ombre marquée d’or.', 'Hevioso, avec moi.', 'meme']], ennemis: [{ type: 'arpenteur', t: 0 }, { type: 'arpenteur', t: 3 }, { type: 'arpenteur', t: 6 }, { type: 'arpenteur', t: 9 }] },
  { pouvoirs: ['foudre', 'miroir'], intro: [['Ceux-là jettent des malédictions. Quand leurs mains s’allument, lève mon miroir : la malédiction repart vers celui qui l’a jetée.', 'Le miroir, avec moi.', 'mamissi']], ennemis: [{ type: 'jeteur', t: 0 }, { type: 'jeteur', t: 1.5 }, { type: 'arpenteur', t: 5 }, { type: 'arpenteur', t: 9 }] },
  { pouvoirs: ['foudre', 'miroir'], boss: true, intro: [['Le Grand Arpenteur. Son bouclier arrête la foudre. Renvoie-lui ses propres malédictions avec le miroir : le bouclier tombera. Alors, frappe.', 'Le miroir, puis la foudre.', 'mamissi']], ennemis: [{ type: 'grand', t: 0 }, { type: 'jeteur', t: 6 }, { type: 'arpenteur', t: 12 }] },
];
async function sceneCombat() {
  const j = F.jeton, L = lieux(), R = allumerRuban(); F.bloque = true; majHud();
  coupure(false); R.mat.uniforms.uCoupe.value = 0;
  const s = S(), p = R.pts, k = Math.max(0, p.length - 14); placer(p[k][0], p[k][1], Math.atan2(L.rue[0] - p[k][0], L.rue[1] - p[k][1]));
  retirer('mamissi');
  await pause(.3);
  await titre('La lagune', 'Les ombres de Sossa', 'Elles sortent de la nuit, une borne sur l’épaule.', 3); verifier(j);
  const r = await combattre({
    S: s, deplacer: F.ctx.deplacer, ligne: t => ligne(t), centre: L.rue, pts: R.pts, mat: R.mat, vagues: VAGUES2, nomLigne: 'Ligne de Ouidah',
    dire: async (texte, bouton, qui) => { F.bloque = true; majHud(); try { await dire(qui || 'meme', texte, [bouton]); } finally { F.bloque = false; majHud(); } },
  });
  verifier(j); if (r !== 'gagne') return;
  F.bloque = true; finirCombat();
  await dire('sossa', 'Tu as gagné une nuit, petit. Les lignes sont longues.', ['…']);
  await dire('koffi', 'Dangbé… Il est là, dans la caisse. Je te ramène chez toi.', ['Prendre le python'], { voix: false });
  creerPython(); prendrePython(); O.son('arret');
  const [mx2, mz2] = approche(s.x, s.z, 2.6, 2.4), M = acteur('mamissi', 'vendeuse', mx2, mz2, Math.atan2(s.x - mx2, s.z - mz2), { femme: true });
  await dire('mamissi', 'Avant le jour, vi. Remonte la route des esclaves jusqu’au temple. Les hommes de Sossa n’oseront pas t’y suivre.', ['Avant le jour.'], { pnj: M });
  verifier(j);
  await voile(true, 1); verifier(j); retirer('mamissi');
  C.e.route = 0; passer('route'); preparerRoute();
  await pause(.4); await voile(false, 1.2);
  await titre('La Route des Esclaves', 'À l’envers', 'De la plage jusqu’au temple, Dangbé sur les épaules. Avant le jour.', 3.4); verifier(j);
  F.bloque = false; majHud();
}

// ---------- La Route des Esclaves, remontée à l'envers, le python contre soi ----------
// De la mer vers la ville : « c'est le chemin du retour ». À chaque mémorial, une vision ; entre deux, Koffi marche (on
// raccourcit les kilomètres par un fondu). La ligne de Ouidah se rallume derrière lui, de la mer jusqu'à lui.
const ARRETS = [
  { id: 'porte', nom: 'la Porte du Non-Retour', p: () => lieux().porteDebout, r: 9 },
  { id: 'retour', nom: 'l’Arbre du Retour', p: () => ROUTE.retour.p, r: 8 },
  { id: 'zomai', nom: 'la case Zomaï', p: () => ROUTE.zomachi.p, r: 11 },
  { id: 'oubli', nom: 'l’Arbre de l’Oubli', p: () => ROUTE.oubli.p, r: 8 },
];
function preparerRoute() {
  retirerBalises();
  const A = ARRETS[C.e.route]; if (!A) { versAube(); return; }
  const [x, z] = A.p(); balise(x, z, '#fff1c8');
  // Le fondu de la marche : on arrive à une vingtaine de mètres du mémorial, en venant de la mer (la Porte : de la lagune).
  const [rx, rz] = A.id === 'porte' ? approche(x, z, 24, Math.PI) : approche(x, z, 20, 0); placer(rx, rz, Math.atan2(x - rx, z - rz));
  vers(x, z, A.nom);
  if (C.ruban) C.coupe = Math.min(C.ruban.longueur, projeter(S().x, S().z));
}
async function arretRoute() {
  const j = F.jeton, A = ARRETS[C.e.route], [x, z] = A.p(), y = sol(x, z); F.bloque = true; majHud(); retirerBalises();
  if (A.id === 'porte') await visionPorte(x, z, y);
  else if (A.id === 'retour') await visionRetour(x, z, y);
  else if (A.id === 'zomai') await visionZomai();
  else if (A.id === 'oubli') await visionOubli(x, z, y);
  verifier(j);
  C.e.route++; sauver();
  if (C.e.route < ARRETS.length) { await voile(true, .9); verifier(j); preparerRoute(); await pause(.3); await voile(false, 1); }
  else await versAube();
  F.bloque = false; majHud();
}
async function visionPorte(x, z, y) {
  const P0 = PORTE, yp = sol(P0[0], P0[1]);
  await vision({
    sons: ['mer', 'chant'], ambiance: 'doree', sur: 'Le bracelet te montre', titre: 'La Porte du Non-Retour', sous: 'Ouidah, la plage',
    // Au nord de l'arche, face à la mer : la file passe devant la caméra, sous l'arche, vers la plage (02/12 : l'ancien cadre
    // regardait à côté de la file).
    pos: [P0[0] - 16, yp + 6, P0[1] - 46], vise: [P0[0] - 1, yp + 3, P0[1] + 2], vers: { pos: [P0[0] - 7, yp + 3.4, P0[1] - 24], vise: [P0[0] - 1, yp + 2.6, P0[1] + 60] }, duree: 30,
    monter: P => {
      NV++; P.chainesSeules(10); const file = [];
      for (let i = 0; i < 12; i++) { const f = P.figure(P0[0] - 2, P0[1] - 12 - i * 1.6, { role: ['jeune', 'etudiante', 'ancien', 'vendeuse'][i % 4], graine: 8600 + i, opacite: .6 }); file.push(f); P.aller(f, [[P0[0] - 2, P0[1] + 40 - i * 1.6]], { vitesse: 1 }); }
      P.enchainer(file);
      P.navire(P0[0] - 140, P0[1] + 520, Math.PI / 2, { echelle: 1.1 }); P.navire(P0[0] + 170, P0[1] + 660, -Math.PI / 2.4);
      for (let k = 0; k < 3; k++) P.pirogue([[P0[0] - 6 + k * 4, P0[1] + 46], [P0[0] - 60 - k * 30, P0[1] + 300], [P0[0] - 130 + k * 10, P0[1] + 505]], { vitesse: 4, delai: 9 + k * 5 });
    },
    recit: [
      ['meme', 'Ici finissait la route. Les captifs arrivaient à la plage, enchaînés, après des kilomètres à pied.', 7],
      ['meme', 'Des pirogues les menaient jusqu’aux bateaux, au large. Ceux qui montaient à bord ne revoyaient jamais leur terre.', 7],
      ['meme', 'Cette porte a été bâtie en 1995, pour qu’on ne les oublie pas. La Porte du Non-Retour. Toi, tu vas faire le chemin dans l’autre sens.', 7],
    ],
  });
}
async function visionRetour(x, z, y) {
  await vision({
    sons: ['mer', 'chant'], ambiance: 'soir', sur: 'Le bracelet te montre', titre: 'L’Arbre du Retour', sous: 'La tradition raconte',
    pos: [x - 9, y + 3.2, z - 12], vise: [x, y + 2.2, z + 4], vers: { pos: [x - 6, y + 2.6, z - 8], vise: [x, y + 3.5, z] }, duree: 18,
    monter: P => {
      for (let i = 0; i < 10; i++) {
        const ch = [[x + (i - 5) * 6, y + 2 + (i % 3), z + 260 + i * 15], [x + (i - 5) * 2, y + 2.5, z + 30]];
        for (let a = 0; a <= 24; a++) ch.push([x + Math.sin(a * .785 + i) * 3, y + 1.6 + a * .05, z + Math.cos(a * .785 + i) * 3]);
        ch.push([x, y + 12, z]);
        P.lumiere(ch, { vitesse: 7, delai: 2 + i * 1.1, taille: .9 });
      }
      for (let i = 0; i < 3; i++) { const f = P.figure(x + Math.sin(i * 2.1) * 3, z + Math.cos(i * 2.1) * 3, { role: ['ancien', 'maman', 'jeune'][i], graine: 8700 + i, nuit: true, opacite: .45 }); const tour = Array.from({ length: 9 }, (_, k) => [x + Math.sin(i * 2.1 + k * .785) * 3, z + Math.cos(i * 2.1 + k * .785) * 3]); P.aller(f, tour, { vitesse: .9, boucle: true }); }
    },
    recit: [
      ['meme', 'La tradition raconte qu’ici, les captifs faisaient trois fois le tour d’un arbre. Pour que leur âme, un jour, revienne sur la terre des ancêtres.', 7],
      ['meme', 'Regarde, vi cé. Elles reviennent.', 6],
    ],
  });
}
async function visionZomai() {
  await vision({
    sons: ['vent'], noir: true, chaines: 7, sur: 'La Route des Esclaves', titre: 'La case Zomaï', sous: 'Ouidah',
    recit: [
      ['meme', 'Zomaï : « là où le feu n’entre pas ». On enfermait les captifs dans le noir, des jours entiers, avant le départ.', 7],
      ['meme', 'On n’en montre rien. Écoute seulement.', 6],
      ['meme', 'Plus loin, à Zoungbodji, on a bâti un mémorial à l’endroit où l’on enterrait ceux qui mouraient avant de partir.', 7],
    ],
  });
}
async function visionOubli(x, z, y) {
  await vision({
    sons: ['chant'], ambiance: 'doree', sur: 'Le bracelet te montre', titre: 'L’Arbre de l’Oubli', sous: 'La tradition raconte',
    pos: [x - 10, y + 3.6, z + 10], vise: [x, y + 1.3, z], vers: { pos: [x - 7, y + 2.6, z + 6], vise: [x, y + 1.6, z] }, duree: 20,
    monter: P => {
      NV++; P.chainesSeules(6); const file = [];
      for (let i = 0; i < 7; i++) { const a = i * .9, f = P.figure(x + Math.sin(a) * 3.4, z + Math.cos(a) * 3.4, { role: i % 2 ? 'etudiante' : 'jeune', graine: 8800 + i, opacite: .55 }); file.push(f); }
      const tour = Array.from({ length: 13 }, (_, k) => [x + Math.sin(-k * .52) * 3.4, z + Math.cos(-k * .52) * 3.4]);
      file.forEach((f, i) => P.aller(f, [...tour.slice(Math.round(i * 13 / 7)), ...tour.slice(0, Math.round(i * 13 / 7))], { vitesse: .7, boucle: true }));
      P.enchainer(file);
    },
    recit: [
      ['meme', 'L’Arbre de l’Oubli. On dit que les hommes en faisaient neuf fois le tour, les femmes sept. Pour oublier leur nom, leur village, leurs dieux.', 8],
      ['meme', 'On voulait leur faire oublier qui ils étaient. Toi, n’oublie jamais qui tu es, vi cé.', 6],
    ],
  });
}
async function versAube() {
  const j = F.jeton, L = lieux(); F.bloque = true;
  await voile(true, 1); verifier(j);
  passer('aube'); setMood('soir');
  acteur('dossou', 'ancien', L.dossou[0], L.dossou[1], L.versRue);
  placer(L.dossou[0] + Math.sin(L.versRue) * 14, L.dossou[1] + Math.cos(L.versRue) * 14, L.versRue + Math.PI); balise(L.dossou[0], L.dossou[1]);
  if (C.ruban) C.coupe = 40;
  await pause(.4); await voile(false, 1.2);
  await titre('Ouidah', 'L’aube', 'Le jour se lève sur le Temple des Pythons.', 3); verifier(j);
  F.bloque = false; majHud();
}
async function sceneAube() {
  const j = F.jeton, L = lieux(), D = C.acteurs.dossou; F.bloque = true; majHud(); retirerBalises();
  rangerPython(); O.son('piece');
  const y = sol(L.dossou[0], L.dossou[1]), ox = Math.sin(L.versRue), oz = Math.cos(L.versRue);
  camMonde([L.dossou[0] + ox * 4 + oz * 2.6, y + 2, L.dossou[1] + oz * 4 - ox * 2.6], [L.dossou[0], y + 1.4, L.dossou[1]]);
  await dire('dossou', 'Dangbé… Tu l’as ramené avant le jour.', ['Il est chez lui.'], { pnj: D });
  if (C.ruban) C.coupe = 0;
  const [tx, tz] = TEMPLE.rue, [fx, fz] = L.rue;
  camMonde([tx - 30, 120, tz - 120], [tx, 0, tz + 200], { pos: [tx - 10, 170, tz + 300], vise: [fx, 0, fz + 400] }, 8);
  await titre('La ligne de Ouidah', 'Elle se rallume', 'Du temple jusqu’à la mer, et le long de la côte jusqu’à Cotonou.', 3.6); verifier(j);
  O.son('arret');
  await dire('meme', 'Dan est revenu à ton poignet, vi cé. Pour de bon, cette fois.', ['Mémé…']);
  camMonde([L.dossou[0] + ox * 4 + oz * 2.6, y + 2, L.dossou[1] + oz * 4 - ox * 2.6], [L.dossou[0], y + 1.4, L.dossou[1]]);
  await dire('dossou', 'Houéfa n’est jamais revenue à Ouidah. Aujourd’hui, elle est rentrée chez elle. Avec toi.', ['…'], { pnj: D });
  await dire('dossou', 'Reviens pour les Vodun Days, mon fils. Toute la ville descendra cette route jusqu’à la mer.', ['Je reviendrai.'], { pnj: D });
  verifier(j); F.cam = null;
  await sceneFins();
}
// ---------- Dans vingt ans, et la fin ----------
async function sceneFins() {
  const j = F.jeton; F.bloque = true; majHud();
  const signe = !!F.e?.signe, fin = C.e.choix === 'accepte' ? 'brisee' : signe ? 'partagee' : 'racines';
  const T = {
    racines: ['Fin · Racines', 'La côte s’est modernisée. Mais la cour de Mémé Houéfa est toujours là, et à Ouidah, le temple et la forêt de Kpassè aussi. Chaque janvier, tout le monde danse sur la plage de Ouidah.'],
    partagee: ['Fin · Partagée', 'Ouidah a gardé son python. Mais à Cadjèhoun, une résidence a remplacé la cour de Mémé Houéfa. Koffi garde le carnet, pour le transmettre un jour.'],
    brisee: ['Fin · Brisée', 'Koffi est riche. La nuit, la côte est silencieuse : plus de Zangbeto, plus de voix. Il est devenu le nouveau Sossa. Quelque part, un jeune zém regarde son bracelet…'],
  }[fin];
  await voile(true, 1); verifier(j);
  retirerTous(); rangerPython();
  setMood(fin === 'brisee' ? 'nuit' : 'doree');
  const [tx, tz] = TEMPLE.rue; camMonde([tx - 60, 70, tz + 160], [tx, 0, tz], { pos: [tx + 40, 55, tz + 120], vise: [tx, 0, tz - 20] }, 12);
  app().classList.add('favi-vision'); F.cacherMoi = true;
  await pause(.4); await voile(false, 1.4);
  await titre('Le bracelet te montre', 'Cotonou et Ouidah, dans vingt ans', '', 3.4); verifier(j);
  await fiche(`<small class="ev-sur">Dans vingt ans</small><h2>${T[0]}</h2><p class="fv-texte">${T[1]}</p>`, ['Continuer']); verifier(j);
  await voile(true, 1); app().classList.remove('favi-vision'); F.cacherMoi = false; F.cam = null; verifier(j);
  C.e.fini = true; sauver();
  await voile(false, .8);
  for (;;) {
    const r = await fiche('<small class="ev-sur">Le Favi · Chapitre 2 terminé</small><h2>Le Python disparu</h2><div class="fv-vodun-days"><b>Les Vodun Days</b><span>En janvier, à Ouidah. Koffi y sera. Et toi ?</span></div><p class="fv-texte">Les histoires de ce chapitre viennent de Ouidah : de ses anciens, de ses guides, de ses historiens. Les légendes sont dites comme on les raconte là-bas.</p>', ['En savoir plus sur les vodun', 'Continuer en ville', 'Rejouer le chapitre 2']); verifier(j);
    if (r === 0) { await savoir(); continue; }
    O.terminer2();
    if (r === 2) { recommencer(); O.lancerChapitre(2); }
    return;
  }
}
const app = () => document.getElementById('app');
async function savoir() {
  await fiche(`<div class="fv-savoir"><small class="ev-sur">En savoir plus</small><h2>Les vodun et Ouidah</h2><dl>
    <dt>Dangbé, le python</dt><dd>Le vodun protecteur de Ouidah et du peuple xwéda. Des dizaines de pythons royaux vivent au Temple des Pythons, en face de la basilique. Personne ne leur fait de mal : quand un python entre dans une maison, on appelle le temple.</dd>
    <dt>Hevioso, le tonnerre</dt><dd>Le vodun de la foudre et de la justice.</dd>
    <dt>Mami Wata, l’esprit de l’eau</dt><dd>La mer, les lagunes, la beauté. Ses prêtresses s’appellent les Mamissi.</dd>
    <dt>Dan, le serpent arc-en-ciel</dt><dd>Le serpent qui tient le monde en se mordant la queue ; on le retrouve dans le nom de Dantokpa, « au bord de la lagune de Dan ».</dd>
    <dt>Legba, le gardien des passages</dt><dd>On le salue aux carrefours et devant les maisons.</dd>
    <dt>Zangbeto, les gardiens de la nuit</dt><dd>Zan, la nuit ; gbeto, ceux qui chassent. Ils veillaient sur les villages avant qu’il y ait une police, et sortent encore la nuit.</dd>
    <dt>Le roi Kpassè et sa forêt</dt><dd>Selon la tradition, le roi qui a fondé Ouidah s’est changé en iroko pour échapper à ses ennemis. Sa forêt sacrée se visite.</dd>
    <dt>La Route des Esclaves</dt><dd>Environ quatre kilomètres, de la place Chacha à la Porte du Non-Retour (1995). L’Arbre de l’Oubli, la case Zomaï, Zoungbodji et l’Arbre du Retour sont des lieux de mémoire : certains sont connus par la tradition plus que par les archives.</dd>
    <dt>Les Vodun Days</dt><dd>La grande fête des vodun, chaque mois de janvier à Ouidah. Le 10 janvier est un jour férié au Bénin depuis les années 1990, après le festival Ouidah 92.</dd>
  </dl></div>`, ['Retour']);
}

// ---------- À chaque image ----------
export function maj(dt) {
  const s = S(), e = C.e.etape; if (!s) return;
  s.marcher = e === 'pythons' || e === 'route'; // pas de course automatique quand il faut marcher (salon.js) : Maj ou « Courir » seulement
  // La vitesse du joueur (pour savoir s'il court) : mesurée, lissée.
  if (C.px !== null && dt > 0) { const v = Math.hypot(s.x - C.px, s.z - C.pz) / dt; C.v += (Math.min(v, 12) - C.v) * Math.min(1, dt * 8); }
  C.px = s.x; C.pz = s.z;
  for (const A of Object.values(C.acteurs)) { if (A.regarde && Math.hypot(s.x - A.x, s.z - A.z) < 7) { const v = Math.atan2(s.x - A.x, s.z - A.z); A.cap += Math.atan2(Math.sin(v - A.cap), Math.cos(v - A.cap)) * Math.min(1, dt * 3); A.g.rotation.y = A.cap; } }
  for (const b of C.balises) { b.children[0].scale.setScalar(1 + .12 * Math.sin(F.t * 2)); b.children[1].material.opacity = .25 + .12 * Math.sin(F.t * 1.4); }
  if (C.zb) { C.zb.g.userData.anim?.(F.t); const k = .82 + .1 * Math.sin(F.t * 11) + .08 * Math.sin(F.t * 23.7); C.zb.feu.intensity = 26 * k; C.zb.flamme.scale.setScalar(1.15 + .25 * k); }
  // Le python porté suit Koffi ; s'il court, il glisse.
  const P = C.python;
  if (P && C.porte) { const y = sol(s.x, s.z); P.porte.position.set(s.x, y, s.z); P.porte.rotation.y = s.cap; P.porte.visible = !F.cacherMoi; }
  if (C.ruban) { const u = C.ruban.mat.uniforms; u.uT.value = F.t; u.uForce.value = Math.min(1, u.uForce.value + dt * .5); if (C.coupe !== null) u.uCoupe.value += (C.coupe - u.uCoupe.value) * Math.min(1, dt * .8); }
  if (C.panier?.visible) C.panier.position.set(s.x, sol(s.x, s.z) + 1.92, s.z);
  if (F.bloque || F.enScene || F.dlg) return;
  const L = lieux();
  if (e === 'temple' && pres(L.dossou[0], L.dossou[1], 9)) jouer(sceneDossou);
  else if (e === 'pythons') {
    if (P && !C.porte && P.roule.visible) {
      const d = distance(P.x, P.z);
      if (d < 9 && C.v > 3.2) { // il a peur : il se cache, puis reparaît un peu plus loin
        P.roule.visible = false; P.cache = 3.5; O.son('choc'); ligne('Le python a eu peur : tu as couru. Il s’est caché. Attends, puis approche en marchant.');
      }
    } else if (P && !C.porte && P.cache > 0) { P.cache -= dt; if (P.cache <= 0) { const a = Math.random() * 6.28; poserPython(P.x + Math.sin(a) * 3, P.z + Math.cos(a) * 3); } }
    if (C.porte) {
      if (C.v > 3.2) C.glisse += dt; else C.glisse = Math.max(0, C.glisse - dt);
      if (C.glisse > 1.1) { poserPython(s.x + Math.sin(s.cap) * .8, s.z + Math.cos(s.cap) * .8); O.son('choc'); ligne('Tu as couru : le python a glissé. Reprends-le doucement, et marche.'); C.glisse = 0; }
    }
  } else if (e === 'gardien' && pres(L.gardien[0], L.gardien[1], 4)) jouer(sceneGardien);
  else if (e === 'sel' && C.e.sel >= 3) jouer(sceneSel);
  else if (e === 'kpasse' && C.zb) {
    const d = distance(C.zb.x, C.zb.z);
    if (d < 6) { O.son('choc'); ligne('Trop près ! Le Zangbeto ne laisse personne passer sans sa permission. Recule, et observe-le de loin.'); placer(C.zb.x + 2, C.zb.z + 26, Math.PI); C.observe = 0; }
    else if (d < 30) { C.observe += dt; if (C.observe >= (O.RAPIDE ? 3 : 9)) jouer(scenePermission); }
  } else if (e === 'passage' && C.attendPassage) {
    if (C.v > .35) { if (C.immobile > .6) ligne('Tu as bougé. Recommence : reste immobile, et écoute.'); C.immobile = 0; }
    else { C.immobile += dt; tambours(true); }
    if (C.immobile >= (O.RAPIDE ? 2 : 5)) { C.attendPassage = false; tambours(false); passer('foret'); ouvrirForet(); ligne('Le chemin s’ouvre. Suis les pythons de lumière jusqu’au grand iroko.'); }
  } else if (e === 'foret' && pres(KPASSE.iroko[0], KPASSE.iroko[1], 9)) jouer(sceneIroko);
  else if (e === 'entrepot' && pres(L.entrepot.x, L.entrepot.z, 24)) jouer(sceneEntrepot);
  else if (e === 'route') {
    const A = ARRETS[C.e.route];
    if (A) { const [x, z] = A.p(); if (pres(x, z, A.r)) jouer(arretRoute); }
    if (C.ruban) { const k = projeter(s.x, s.z); if (C.coupe === null || k < C.coupe) C.coupe = k; }
    if (C.v > 3.2) { C.glisse += dt; if (C.glisse > 1.4) { C.glisse = 0; ligne('Doucement : Dangbé est sur tes épaules. Marche.'); } } else C.glisse = 0;
  }
}
/** Les actions du moment (touche E). */
export function actions() {
  const out = [], e = C.e.etape, L = lieux(), P = C.python;
  if (e === 'pythons') {
    if (P && !C.porte && P.roule.visible && distance(P.x, P.z) < 2.2) out.push({ texte: 'Prendre le python doucement', f: () => { prendrePython(); O.son('arret'); retirerBalises(); balise(L.dossou[0], L.dossou[1]); vers(L.dossou[0], L.dossou[1], 'Dah Dossou, au temple'); ligne('Ramène-le à Dah Dossou, au temple. Marche : si tu cours, il glisse.'); } });
    if (C.porte && distance(L.dossou[0], L.dossou[1]) < 3.4) out.push({ texte: 'Rendre le python à Dah Dossou', f: () => jouer(rendrePython) });
  }
  if (e === 'sel' && C.tas) {
    if (!C.panier?.visible && distance(...C.tas) < 3) out.push({ texte: 'Prendre un panier de sable', f: () => { panier(true); retirerBalises(); balise(...C.filtre, '#ffe0a0'); } });
    if (C.panier?.visible && distance(...C.filtre) < 3) out.push({ texte: 'Verser le sable dans le filtre', f: () => { panier(false); O.son('piece'); C.e.sel++; sauver(); retirerBalises(); if (C.e.sel < 3) balise(...C.tas, '#ffe0a0'); majHud(); } });
  }
  if (e === 'passage' && !C.attendPassage && distance(...KPASSE.entree) < 5) out.push({ texte: 'Saluer et demander passage', f: () => jouer(scenePassage) });
  if (e === 'aube' && distance(L.dossou[0], L.dossou[1]) < 3.6) out.push({ texte: 'Rendre Dangbé au temple', f: () => jouer(sceneAube) });
  return out;
}
/** Le bandeau du haut : ce qu'il faut faire maintenant. */
export function texte() {
  const e = C.e;
  switch (e.etape) {
    case 'temple': return 'Va au Temple des Pythons, en face de la basilique : suis le chemin au sol.';
    case 'pythons': return C.porte ? 'Ramène le python à Dah Dossou, au temple. Marche : si tu cours, il glisse.' : `Ramène les pythons égarés au temple (${e.pythons} sur 3). Approche en marchant : ne cours pas.`;
    case 'gardien': return 'Va parler au gardien de la basilique, sur le parvis en face du temple.';
    case 'sel': return C.panier?.visible ? 'Verse le sable dans un filtre, sur les pilotis.' : `Aide les femmes du sel : porte les paniers de sable jusqu’aux filtres (${e.sel} sur 3).`;
    case 'kpasse': return C.observe > 0 ? `Ne t’approche pas. Observe le Zangbeto… ${Math.max(0, Math.ceil((O.RAPIDE ? 3 : 9) - C.observe))} s` : 'Un Zangbeto garde l’entrée de la forêt de Kpassè : observe-le de loin, sans t’approcher.';
    case 'passage': return C.attendPassage ? `Ne bouge plus. Écoute les tambours… ${Math.max(0, Math.ceil((O.RAPIDE ? 2 : 5) - C.immobile))} s` : 'Devant la forêt : « Saluer et demander passage ».';
    case 'foret': return 'Suis les pythons de lumière jusqu’au grand iroko.';
    case 'entrepot': return 'Va à l’entrepôt au bord de la lagune, là où la ligne est noire.';
    case 'route': { const A = ARRETS[e.route]; return A ? `Remonte la Route des Esclaves, Dangbé sur les épaules : ${A.nom}. Marche, ne cours pas.` : ''; }
    case 'aube': return 'Rends Dangbé au temple : Dah Dossou t’attend.';
    default: return '';
  }
}
/** La barre du bandeau (0 à 1), ou −1. */
export function progres() {
  const e = C.e;
  if (e.etape === 'pythons') return e.pythons / 3;
  if (e.etape === 'sel') return e.sel / 3;
  if (e.etape === 'kpasse' && C.observe > 0) return Math.min(1, C.observe / (O.RAPIDE ? 3 : 9));
  if (e.etape === 'passage' && C.attendPassage) return Math.min(1, C.immobile / (O.RAPIDE ? 2 : 5));
  if (e.etape === 'route') return e.route / ARRETS.length;
  return -1;
}
if (import.meta.env.DEV) window.__favi2 = { C, lieux, raccourci, actions, aller: (x, z, cap = 0) => placer(x, z, cap), ARRETS, KPASSE, finirCombat, cam: (...a) => camMonde(...a), preparer: () => preparer(), etape: e => { C.e.etape = e; sauver(); preparer(); F.ui.voile.classList.remove('noir'); majHud(); } };
