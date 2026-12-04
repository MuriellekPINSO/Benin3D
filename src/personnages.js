import * as THREE from 'three';
import { clone as clonerSquelette } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { LITE, hash } from './base.js';
import { camera } from './scene.js';
import { plusTard } from './telechargements.js';
import { chargeurGLB } from './textures.js';
import { actif, fetchActif } from './actifs.js';

// ---------- Personnages béninois réalistes et animés ----------
// scripts/personnages.mjs fabrique public/modeles/personnages/<id>.glb avec Tripo : un modèle
// texturé (vendeuse en pagne wax, jeune en maillot, ancien en boubou, policier…), un squelette
// humain et ses animations (idle, marche, salut, parle, telephone, assis, rire). Ici, chaque
// personnage du jeu est une copie qui partage maillage et textures, avec son propre squelette et
// son AnimationMixer. Tant que les modèles ne sont pas chargés (ou s'ils manquent), le jeu garde
// ses personnages dessinés en code (personne() de discussions.js).

const P = { modeles: {}, pret: false, actifs: new Set(), accessoires: {}, index: {}, danses: null };
// Rôles : on ne tire pas au hasard le policier ni le zém, ils servent quand on les demande.
const ROLES = new Set(['policier', 'zem']);
const TAILLE = { femme: [1.6, 1.7], homme: [1.68, 1.82], ancien: [1.64, 1.72], maman: [1.56, 1.64], 'eleve-garcon': [1.24, 1.38], 'eleve-fille': [1.22, 1.36],
  // L'histoire du Favi : chacun sa taille, la même d'une scène à l'autre.
  'favi-koffi': [1.77, 1.77], 'favi-ayike': [1.66, 1.66], 'favi-guerisseuse': [1.69, 1.69], 'favi-agnes': [1.58, 1.58], 'favi-chef': [1.73, 1.73], 'favi-pere': [1.8, 1.8] };
const v = new THREE.Vector3(), v2 = new THREE.Vector3();

/** Charge les personnages (en tâche de fond : le jeu marche sans eux). */
let PRETS = null;
export function chargerPersonnages() { return PRETS ??= chargerTous(); }
/** Promesse : true quand les personnages animés sont chargés, false s'ils ne le seront pas. */
export const personnagesCharges = () => PRETS ?? Promise.resolve(false);
async function chargerTous() {
  let idx = {};
  try { const r = await fetchActif('modeles/personnages/index.json'); if (r.ok && /json/.test(r.headers.get('content-type') || '')) idx = await r.json(); } catch { }
  P.index = idx;
  const chargeur = chargeurGLB();
  await Promise.all(Object.entries(idx).map(async ([id, info]) => {
    try {
      const g = await plusTard(() => chargeur.loadAsync(actif(`modeles/personnages/${id}.glb?v=${info.octets}`)), true); // avant les monuments : on les voit de près
      P.modeles[id] = preparer(id, g, info);
    } catch (e) { console.warn('personnage', id, e.message); }
  }));
  P.pret = Object.keys(P.modeles).length > 0;
  if (P.pret) console.info(`personnages : ${Object.keys(P.modeles).join(', ')}`);
  chargerAccessoires(chargeur);
  return P.pret;
}

// Accessoires (modèles Tripo sans squelette) : bassines de fruits portées sur la tête…
async function chargerAccessoires(chargeur) {
  let liste = {};
  try { const r = await fetchActif('modeles/personnages/accessoires/index.json'); if (r.ok && /json/.test(r.headers.get('content-type') || '')) liste = await r.json(); } catch { }
  await Promise.all(Object.entries(liste).map(async ([id, info]) => {
    try {
      const s = (await chargeur.loadAsync(actif(`modeles/personnages/accessoires/${id}.glb?v=${info.octets}`))).scene;
      const b = new THREE.Box3().setFromObject(s), t = b.getSize(new THREE.Vector3()), ech = (info.largeur || .55) / Math.max(t.x, t.z);
      s.scale.setScalar(ech); s.position.set(-(b.min.x + b.max.x) / 2 * ech, -b.min.y * ech, -(b.min.z + b.max.z) / 2 * ech);
      s.traverse(o => { if (o.isMesh) o.castShadow = !LITE; });
      const g = new THREE.Group(); g.add(s); P.accessoires[id] = g;
    } catch (e) { console.warn('accessoire', id, e.message); }
  }));
}
/** Une copie de l'accessoire `prefixe` (ex. « bassine »), variante `k`, ou null s'il n'est pas chargé. */
export function accessoire(prefixe, k = 0) {
  const ids = Object.keys(P.accessoires).filter(id => id.startsWith(prefixe)); if (!ids.length) return null;
  return P.accessoires[ids[k % ids.length]].clone();
}
export const personnagesPrets = () => P.pret;

// Tenues de la boutique de mode (public/modeles/mode/, voir mode.js) : chargées à la demande, et jamais
// tirées au hasard pour les passants (ce sont des rôles, comme le policier).
const TENUES = {};
let INDEX_MODE = null;
const indexMode = () => (INDEX_MODE ??= fetchActif('modeles/mode/index.json').then(r => r.json()).catch(() => ({})));
/** Charge la tenue `id` (modèle animé) ; renvoie true si elle est prête. */
export function chargerTenue(id, info) {
  if (P.modeles[id]) return Promise.resolve(true);
  TENUES[id] ??= (async () => {
    info ??= (await indexMode())[id] || {};
    const [g] = await Promise.all([chargeurGLB().loadAsync(actif(`modeles/mode/${id}.glb?v=${info.octets || 0}`)), personnagesCharges()]);
    emprunterAnimations(g, P.modeles[info.femme ? 'etudiante' : 'jeune'] || Object.values(P.modeles).find(M => !M.mode && M.femme === !!info.femme));
    P.modeles[id] = Object.assign(preparer(id, g, info), { mode: true }); return true;
  })().catch(e => { delete TENUES[id]; console.warn('tenue', id, e.message); return false; });
  return TENUES[id];
}
// Les tenues de la boutique n'ont que six animations (repos, marche, salut, deux danses, acclamer) : sans « assis », on
// restait debout sur la selle du zém, sur les chaises, dans les gradins de l'arène. Elles ont le même squelette (41 os)
// que les personnages : on leur prête les animations qui manquent, celles d'un personnage du même genre, la position du
// bassin (seul os déplacé) remise à l'échelle de la tenue.
const PRETEES = ['assis', 'telephone', 'parle', 'rire'];
function emprunterAnimations(g, base) {
  const hip = g.scene.getObjectByName('Hip'); if (!base?.hipRepos || !hip) return;
  const a = base.hipRepos, b = hip.position.clone(), k = b.length() / (a.length() || 1), ont = new Set(g.animations.map(c => c.name));
  for (const nom of PRETEES) {
    const src = base.clips[nom]; if (!src || ont.has(nom)) continue;
    const c = src.clone();
    for (const t of c.tracks) if (t.name.endsWith('Hip.position')) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = b.x + (v[i] - a.x) * k; v[i + 1] = b.y + (v[i + 1] - a.y) * k; v[i + 2] = b.z + (v[i + 2] - a.z) * k; } }
    g.animations.push(c);
  }
}
// Les personnages de l'histoire du Favi (public/modeles/favi/, faits par scripts/personnages.mjs d'après les croquis de Murielle et
// des portraits Higgsfield) : chargés seulement quand l'histoire commence (favi.js), et des rôles, jamais tirés au hasard (`mode`).
const ACTEURS = {};
let INDEX_FAVI = null;
/** Charge le personnage d'histoire `id` (ex. « favi-koffi ») ; renvoie true quand il est prêt, false s'il manque. */
export function chargerActeur(id) {
  if (P.modeles[id]) return Promise.resolve(true);
  ACTEURS[id] ??= (async () => {
    INDEX_FAVI ??= fetchActif('modeles/favi/index.json').then(r => (r.ok && /json/.test(r.headers.get('content-type') || '') ? r.json() : {})).catch(() => ({}));
    const info = (await INDEX_FAVI)[id]; if (!info) return false;
    const g = await chargeurGLB().loadAsync(actif(`modeles/favi/${id}.glb?v=${info.octets || 0}`));
    P.modeles[id] = Object.assign(preparer(id, g, info), { mode: true }); return true;
  })().catch(e => { delete ACTEURS[id]; console.warn('acteur', id, e.message); return false; });
  return ACTEURS[id];
}
/** Le modèle `id` est-il chargé ? */
export const modeleCharge = id => !!P.modeles[id];
/** Les danses du concert (danse1, danse2, acclame), dans des fichiers à part : chargées à la première entrée au concert. */
export function chargerDanses() {
  if (P.danses) return P.danses;
  const chargeur = chargeurGLB();
  P.danses = Promise.all(Object.entries(P.modeles).map(async ([id, M]) => {
    const o = P.index[id]?.danses; if (!o) return;
    try { const g = await chargeur.loadAsync(actif(`modeles/personnages/${id}-danses.glb?v=${o}`)); for (const c of g.animations) M.clips[c.name] = c; }
    catch (e) { console.warn('danses', id, e.message); }
  }));
  return P.danses;
}

// Les clips de Tripo déplacent parfois tout le corps malgré « sur place » : le salut fait deux pas en
// avant (≈ 2 m), la marche avance d'un mètre et demi puis revient d'un coup en boucle. Le jeu déplace
// lui-même ses personnages : on garde le bassin à sa place, seule sa hauteur bouge encore. Les danses,
// elles, gardent leur balancement.
function surPlace(clips) {
  for (const [nom, clip] of Object.entries(clips)) {
    if (/^danse|acclame/.test(nom)) continue;
    for (const t of clip.tracks) {
      if (!t.name.endsWith('Hip.position')) continue;
      const v = t.values, haut = [0, 1, 2].reduce((a, k) => Math.abs(v[k]) > Math.abs(v[a]) ? k : a, 0); // l'axe vertical : la hauteur du bassin
      for (let i = 3; i < v.length; i += 3) for (let k = 0; k < 3; k++) if (k !== haut) v[i + k] = v[k];
    }
  }
}
// « La maman est encore coincée dans la chaise » (Carlos, 26/10) : on posait le BASSIN des personnes assises à
// la hauteur de l'assise, alors que les fesses sont 14 à 21 cm plus bas (mesuré sur les dix modèles) — la chaise
// leur passait à travers les cuisses. On mesure donc, dans la pose assise, sur la peau elle-même : la profondeur des
// fesses et des pieds sous le bassin, et jusqu'où le dos recule derrière lui (pour ne pas entrer dans un dossier).
// Repère du personnage : regard vers +z, en unités du modèle (personnage3d les met à l'échelle).
function mesurerAssis(scene, b, rot, hauteur) {
  const k = hauteur / 1.7, p = new THREE.Vector3(), cos = Math.cos(rot), sin = Math.sin(rot);
  let fesses = 0, pieds = 0, dos = 0;
  scene.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const n = o.geometry.attributes.position.count;
    for (let i = 0; i < n; i += 2) {
      o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld).sub(b);
      const x = p.x * cos + p.z * sin, z = -p.x * sin + p.z * cos, y = p.y; // tourné comme corps.rotation.y = rot
      pieds = Math.max(pieds, -y);
      if (Math.abs(x) < .16 * k && z < .03 * k) fesses = Math.max(fesses, -y); // sous le bassin, pas sous les cuisses
      if (y > -.15 * k && y < .55 * k && Math.abs(x) < .22 * k) dos = Math.max(dos, -z);
    }
  });
  return { fesses, pieds, dos };
}
/**
 * Pose un personnage assis (créé avec `assise`) sur un siège dont le dessus est à `y` : les fesses sur l'assise, et,
 * s'il y a un dossier à `dossier` mètres derrière le centre du siège, assez en avant pour que le dos ne le traverse pas.
 * Les personnages dessinés en code (sans mesures) restent posés comme avant, le bassin au ras de l'assise.
 */
export function poserAssis(p, x, y, z, cap, dossier = 0) {
  const A = p.userData.assise, recul = A && dossier ? Math.max(0, A.dos + .01 - dossier) : 0;
  p.position.set(x + Math.sin(cap) * recul, A ? y + A.fesses : y - .005, z + Math.cos(cap) * recul); p.rotation.y = cap;
}

// Allure : la vitesse à laquelle le pied d'appui recule sous le corps quand la marche (ou la course) joue à vitesse 1,
// en hauteurs du modèle par seconde. personnage3d en tire le rythme des pas pour la vitesse réelle (userData.allure).
// « Ils ne marchent pas proprement » (Murielle, 26/11) : le joueur avançait à 1,7 m/s sur des pas faits pour ≈ 1,1 m/s,
// et courait à 5,2 m/s sur ≈ 3 m/s : les pieds glissaient sur le sol (0,7 m/s mesurés sous Koffi, 0,2 après).
function mesurerAllure(scene, clip, hauteur) {
  const pieds = [scene.getObjectByName('L_Foot'), scene.getObjectByName('R_Foot')]; if (!clip || !pieds[0] || !pieds[1]) return 0;
  const mixer = new THREE.AnimationMixer(scene), a = mixer.clipAction(clip); a.play();
  const N = 120, dt = clip.duration / N, T = [[], []], vit = [];
  for (let i = 0; i <= N; i++) { a.time = i * dt; mixer.update(0); scene.updateMatrixWorld(true); pieds.forEach((o, k) => T[k].push(o.getWorldPosition(new THREE.Vector3()))); }
  mixer.stopAllAction(); mixer.uncacheRoot(scene);
  const bas = T.map(l => Math.min(...l.map(p => p.y)));
  for (let i = 1; i <= N; i++) {
    const k = T[0][i].y < T[1][i].y ? 0 : 1; // le pied d'appui : le plus bas des deux, posé au sol
    if (T[k][i].y - bas[k] < hauteur * .012) vit.push(Math.hypot(T[k][i].x - T[k][i - 1].x, T[k][i].z - T[k][i - 1].z) / dt);
  }
  if (vit.length <= 8) return 0;
  vit.sort((x, y) => x - y); return vit[vit.length >> 1] / hauteur;
}
/** Les acteurs de l'histoire n'ont pas de course : celui qu'on joue (Koffi) prend celle d'une tenue de la boutique, du même
 *  genre (même squelette de 41 os, le bassin remis à son échelle). Sans elle, il « courait » avec sa marche, les pieds glissant. */
export async function preterCourse(id) {
  const M = P.modeles[id]; if (!M || M.clips.course || !M.hipRepos) return;
  const tenue = M.femme ? 'urbaine-f' : 'tshirt-h';
  let src = Object.values(P.modeles).find(m => m.mode && m.clips.course && m.femme === M.femme && m.hipRepos);
  if (!src && await chargerTenue(tenue).catch(() => false)) src = P.modeles[tenue];
  if (!src?.clips.course || !src.hipRepos) return;
  const c = src.clips.course.clone(), a = src.hipRepos, b = M.hipRepos, k = b.length() / (a.length() || 1);
  for (const t of c.tracks) if (t.name.endsWith('Hip.position')) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = b.x + (v[i] - a.x) * k; v[i + 1] = b.y + (v[i + 1] - a.y) * k; v[i + 2] = b.z + (v[i + 2] - a.z) * k; } }
  M.allure.course = mesurerAllure(M.scene, c, M.hauteur); M.clips.course = c;
}

// Mesures faites une fois par modèle : hauteur en position d'attente, sens du regard (des pieds
// vers les orteils), hauteur du bassin assis.
function preparer(id, g, info) {
  const scene = g.scene, clips = Object.fromEntries(g.animations.map(c => [c.name, c])), hipRepos = scene.getObjectByName('Hip')?.position.clone() ?? null;
  surPlace(clips);
  scene.traverse(o => { if (o.isMesh) { o.castShadow = !LITE; o.receiveShadow = false; o.frustumCulled = false; } });
  const os = nom => scene.getObjectByName(nom);
  const mixer = new THREE.AnimationMixer(scene), poser = (clip, t) => { mixer.stopAllAction(); const a = mixer.clipAction(clip); a.play(); a.time = t; mixer.update(0); scene.updateMatrixWorld(true); };
  // Debout : hauteur (sommet de la tête) et sol.
  if (clips.idle) poser(clips.idle, 0);
  // Écartés du dessin hors de l'écran, comme le reste : sans ça (frustumCulled false), chaque passant, marchande ou client
  // de la ville était dessiné même dans le dos de la caméra, 13 800 triangles chacun (566 000 en course sur téléphone).
  // La sphère, prise debout, est élargie de 80 % pour couvrir les gestes et la marche.
  scene.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingSphere(); o.boundingSphere.radius *= 1.8; o.frustumCulled = true; } });
  const boite = new THREE.Box3();
  scene.traverse(o => { if (o.isSkinnedMesh) { o.computeBoundingBox(); boite.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  const hauteur = boite.max.y - boite.min.y, sol = boite.min.y;
  // Du haut de l'os de la tête au sommet du crâne (foulard, casquette compris) : là où se posent bassine et casque.
  const crane = os('Head') ? boite.max.y - os('Head').getWorldPosition(v).y : hauteur * .14;
  // Sens du regard : du talon vers les orteils, sur les deux pieds.
  const avant = new THREE.Vector3();
  for (const c of ['L', 'R']) { const pied = os(`${c}_Foot`), orteil = os(`${c}_ToeBase`); if (pied && orteil) avant.add(orteil.getWorldPosition(v).sub(pied.getWorldPosition(v2))); }
  const rot = avant.lengthSq() > 1e-8 ? -Math.atan2(avant.x, avant.z) : 0;
  // Assis : l'instant où le bassin est le plus bas, et sa hauteur à ce moment.
  let assis = null;
  if (clips.assis && os('Pelvis')) {
    let tMin = 0, yMin = Infinity;
    for (let k = 0; k <= 40; k++) { const t = clips.assis.duration * k / 40; poser(clips.assis, t); const y = os('Pelvis').getWorldPosition(v).y; if (y < yMin - 1e-4) { yMin = y; tMin = t; } }
    poser(clips.assis, tMin); const b = os('Pelvis').getWorldPosition(new THREE.Vector3());
    assis = { t: tMin, bassin: b, ...mesurerAssis(scene, b, rot, hauteur) };
  }
  mixer.stopAllAction(); mixer.uncacheRoot(scene);
  const allure = {}; for (const nom of ['marche', 'course']) { const a = mesurerAllure(scene, clips[nom], hauteur); if (a) allure[nom] = a; }
  return { id, scene, clips, hauteur, sol, rot, assis, crane, hipRepos, allure, femme: !!info.femme, enfant: !!info.enfant };
}

function choisirId(i, femme, role, enfant = false) {
  if (role) { if (P.modeles[role]) return role; if (ROLES.has(role)) return null; } // pas de faux policier : on garde celui dessiné en code
  // Les écoliers ne sortent que si on les demande (passants, concert) : jamais comme clients du zém.
  const ids = Object.keys(P.modeles).filter(k => !ROLES.has(k) && !P.modeles[k].mode && P.modeles[k].enfant === enfant && (femme === null || femme === undefined || P.modeles[k].femme === femme));
  return ids.length ? ids[Math.floor(hash(i, 91) * ids.length)] : null;
}

/**
 * Un personnage animé (face à +z, pieds au sol) ou null si les modèles ne sont pas là.
 * Même contrat que personne() : userData.tete (bulles), userData.anim(t, parle, signe), userData.liberer().
 * En plus : userData.main (objets remis de main en main), userData.coiffer(objet) (casque sur la tête),
 * userData.jouer(nom) (idle, marche, salut, parle, telephone, assis, rire ; « dort » : la pose d'attente figée).
 */
export function personnage3d(i, { assise = false, femme = null, role = null, enfant = false, manuel = false } = {}) {
  if (!P.pret && !(role && P.modeles[role])) return null;
  const id = choisirId(i, femme, role, enfant); if (!id) return null;
  const M = P.modeles[id], corps = clonerSquelette(M.scene);
  const gamme = TAILLE[id] || TAILLE[M.femme ? 'femme' : 'homme'], taille = gamme[0] + hash(i, 92) * (gamme[1] - gamme[0]);
  const ech = taille / M.hauteur;
  corps.scale.setScalar(ech); corps.rotation.y = M.rot;
  const g = new THREE.Group(); g.add(corps);
  if (assise && M.assis) { // le bassin à l'origine, comme les personnages assis dessinés en code
    const b = M.assis.bassin.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), M.rot).multiplyScalar(ech);
    corps.position.set(-b.x, -b.y, -b.z);
  } else corps.position.y = -M.sol * ech;
  const mixer = new THREE.AnimationMixer(corps), actions = {};
  for (const [nom, clip] of Object.entries(M.clips)) actions[nom] = mixer.clipAction(clip);
  const os = nom => corps.getObjectByName(nom);
  const E = { g, mixer, actions, courante: null, corps, velo: null, osVelo: null, oreille: false, tete: new THREE.Object3D(), main: new THREE.Object3D(), osTete: os('Head'), osMain: os('R_Hand'), osMains: [os('L_Hand'), os('R_Hand')].filter(Boolean), tel: null, crane: M.crane * ech, orphelin: 0, ph: hash(i, 93) * 10 };
  g.add(E.tete); E.main.position.set(0, 1.1, .25); g.add(E.main);
  E.tete.position.set(0, taille + .08, 0);
  const jouer = (nom, fondu = .35) => {
    // Assis, on le reste : un salut ou un rire (animations debout) relevait la voisine à travers sa chaise au lever du
    // joueur (maison.js), et le client du food court qui appelle le serveur (« coincée dans la chaise », Carlos, 26/10).
    if (assise && nom !== 'assis' && nom !== 'telephone') return;
    // « dort » : couché dans son lit (maison.js), la pose d'attente figée, d'un coup — on ne se balance pas en dormant,
    // et le pagne est drapé sur cette pose-là (« le pagne est un pavé », Carlos, 26/10).
    if (nom === 'dort') {
      if (E.courante === 'dort' || !actions.idle) return;
      mixer.stopAllAction(); const a = actions.idle; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play(); a.paused = true; E.courante = 'dort'; return;
    }
    if (!actions[nom] && M.clips[nom]) actions[nom] = mixer.clipAction(M.clips[nom]); // danse chargée après coup
    if (!actions[nom]) nom = 'idle'; if (E.courante === nom || !actions[nom]) return;
    const a = actions[nom]; a.reset(); a.enabled = true; a.setEffectiveWeight(1);
    if (nom === 'assis') { a.time = M.assis?.t ?? a.getClip().duration; a.paused = true; } // on garde la pose assise
    else if (fondu === 0) a.time = (E.ph * 7.3) % a.getClip().duration; // chacun à son rythme, pas tous en même temps
    a.play();
    const prec = E.courante && actions[E.courante === 'dort' ? 'idle' : E.courante]; // au lever, « idle » reprend l'action figée elle-même
    if (prec && prec !== a && fondu > 0) a.crossFadeFrom(prec, fondu, false); else if (prec && prec !== a) prec.stop();
    E.courante = nom;
  };
  // Chacun ne fait pas la même chose au même moment : début décalé, et certains, assis, téléphonent.
  // « telephone » est une pose assise (bassin bas, genoux pliés) : seulement pour ceux qui sont assis, sinon ils s'assoiraient dans le vide.
  const repos = 'idle';
  jouer(assise ? (hash(i, 94) < .22 && actions.telephone ? 'telephone' : 'assis') : repos, 0);
  mixer.update(assise ? 0 : E.ph); suivre(E);
  if (!manuel) P.actifs.add(E); // manuel : animé par son propriétaire (userData.maj), ex. la cabine d'essayage
  g.userData = {
    tete: E.tete, main: E.main, femme: M.femme, graine: i, modele: id, haut: 1.15, jouer, peut: nom => !!(actions[nom] || M.clips[nom]), // peut('course') : seuls les modèles des joueurs savent courir
    // Les pas au rythme du déplacement (v en m/s) : les pieds restent posés au lieu de glisser (preparer, « Allure »).
    allure: v => { for (const nom of ['marche', 'course']) { const a = actions[nom], n = (M.allure?.[nom] || 0) * taille; if (a && n) a.timeScale = v > .05 ? THREE.MathUtils.clamp(v / n, .5, 2.5) : 1; } },
    assise: assise && M.assis?.pieds ? { fesses: M.assis.fesses * ech, pieds: M.assis.pieds * ech, dos: M.assis.dos * ech } : null, // sous le bassin, en mètres (poserAssis)
    maj: dt => { mixer.update(dt); if (E.velo !== null) poserVelo(E, E.velo); else if (E.culte) poserCulte(E); else if (E.oreille && E.courante !== 'telephone') poserOreille(E); if (E.sort) poserSort(E); suivre(E); },
    // Messe et prière (culte.js) : 'debout', 'qiyam', 'ruku', 'sujud', 'jalsa', 'orant', 'mains-jointes' ; null rend l'animation.
    culte: pose => { if (!pose) { E.culte = null; return; } const t = performance.now() / 1000; if (!E.culte) E.culte = { de: pose, vers: pose, t0: t }; else if (E.culte.vers !== pose) E.culte = { de: E.culte.vers, vers: pose, t0: t }; },
    oreille: on => { E.oreille = !!on; }, // au téléphone, debout : la main à l'oreille, le téléphone dedans (poserOreille)
    sort: (x, y, z, genre = 'foudre') => { E.sort = { t0: performance.now() / 1000, but: new THREE.Vector3(x, y, z), genre }; }, // un sort du combat (poserSort)
    // null rend le personnage à son animation.
    velo: v => { E.velo = v; }, // { a, bb, r, ecart, guidon } : à vélo (trajets.js, veloSous) ; 'moto' : les pieds sur les cale-pieds ; { voiture, … } : assis en voiture ; null : rien
    anim: (t, parle, signe) => {
      if (assise) return;
      if (signe) jouer('salut');
      else if (parle) jouer(Math.sin(t * .37 + E.ph) > .75 && actions.rire ? 'rire' : 'parle');
      else if (E.courante !== 'marche') jouer(repos);
    },
    habiller: f => { const a = E.habit; E.habit = a ? (E2, os) => { a(E2, os); f(E2, os); } : f; }, // f(E, os) après chaque pose de culte : poser l'aube, la chasuble (culte.js)
    coiffer: objet => { E.tete.add(objet); objet.position.set(0, -.15, -.01); objet.scale.setScalar(1.08); },
    liberer: () => { P.actifs.delete(E); mixer.stopAllAction(); mixer.uncacheRoot(corps); },
  };
  return g;
}

// ---------- La pose à vélo ----------
// L'animation « assis » laisse les bras le long du corps et les jambes pendantes : sur un vélo, on a les
// mains au guidon et les pieds qui tournent. On repose donc les os par-dessus l'animation, à chaque image et
// APRÈS le mixer — avant, il les réécrivait aussitôt.
const OS_VELO = ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot', 'L_Upperarm', 'R_Upperarm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'Spine01'];
const vAv = new THREE.Vector3(), vCote = new THREE.Vector3(), vBut = new THREE.Vector3(), vHaut = new THREE.Vector3(0, 1, 0), qTmp = new THREE.Quaternion();
const iA = new THREE.Vector3(), iB = new THREE.Vector3(), iC = new THREE.Vector3(), iD = new THREE.Vector3(), iK = new THREE.Vector3(), iP = new THREE.Vector3(), iF = new THREE.Vector3();
const vRacine = new THREE.Vector3(), qRacine = new THREE.Quaternion(), vLoc = new THREE.Vector3(), vPole = new THREE.Vector3();
/** Oriente un os vers `vBut` (direction, en repère monde). Plutôt que de deviner des angles d'Euler — ce qui
 *  donnait une cycliste les jambes en l'air —, on part de la direction de l'os au repos (vers son premier
 *  enfant) et on calcule la rotation qui l'amène là où on la veut. Marche quel que soit le squelette. */
function viser(o, x, y, z) {
  if (!o) return;
  // L'os suivant du membre, pas un os de torsion (L_ForearmTwist01, posé presque sur l'avant-bras) : l'avant-bras
  // visait ce petit os au lieu de la main, et la main revenait à l'épaule (bras en l'air, mesuré le 30/10).
  const enfant = o.userData.suiteVelo ??= o.children.filter(c => c.isBone).sort((m, n) => (/Twist/i.test(m.name) - /Twist/i.test(n.name)) || n.position.length() - m.position.length())[0];
  if (!enfant) return;
  const repos = o.userData.reposVelo ||= enfant.position.clone().normalize();
  o.parent.getWorldQuaternion(qTmp).invert();
  vBut.set(x, y, z).normalize().applyQuaternion(qTmp);
  o.quaternion.setFromUnitVectors(repos, vBut);
}
/**
 * Deux os d'un membre (cuisse et mollet, bras et avant-bras) : le bout (la cheville, le poignet) va au point `but`
 * (monde), l'articulation du milieu (le genou, le coude) pliée du côté de `pole`. Les longueurs sont celles du
 * personnage : un enfant qui n'atteint pas la pédale du bas tend la jambe vers elle.
 */
function membre(haut, bas, bout, but, pole) {
  if (!haut || !bas || !bout) return;
  haut.getWorldPosition(iA); bas.getWorldPosition(iB); bout.getWorldPosition(iC);
  const l1 = iA.distanceTo(iB), l2 = iB.distanceTo(iC);
  iD.subVectors(but, iA); let d = iD.length(); if (d < 1e-4 || !l1 || !l2) return; iD.divideScalar(d); d = Math.min(d, (l1 + l2) * .999);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  iP.copy(pole).addScaledVector(iD, -pole.dot(iD)); if (iP.lengthSq() < 1e-8) iP.copy(vHaut); iP.normalize();
  iK.copy(iA).addScaledVector(iD, x).addScaledVector(iP, h); // le genou, le coude
  viser(haut, iK.x - iA.x, iK.y - iA.y, iK.z - iA.z); haut.updateMatrixWorld(true);
  bas.getWorldPosition(iB); iF.copy(iA).addScaledVector(iD, d);
  viser(bas, iF.x - iB.x, iF.y - iB.y, iF.z - iB.z); bas.updateMatrixWorld(true);
}
/** Un point donné dans le repère du personnage en selle (l'avant vers +z, la gauche vers +x), en repère monde. */
const versMonde = (x, y, z, out) => out.set(x, y, z).applyQuaternion(qRacine).add(vRacine);
/**
 * Au guidon. Pour un vélo, `velo` dit où sont le pédalier et le guidon sous le personnage (trajets.js, veloSous) et
 * l'angle des manivelles : chaque pied suit sa pédale, le genou plie vers l'avant, les mains tiennent les poignées, le
 * buste penché un peu, comme sur un vélo de ville. « L'animation de conduire vélo est bizarre » (Murielle, 30/10) :
 * avant, les cuisses et les mollets suivaient deux sinus sans rapport avec les pédales, qui ne tournaient pas.
 * 'moto' : pour une moto ou un zém, dont le pilote tient le guidon mais garde les pieds sur les cale-pieds. Avant, le
 * pilote d'une moto jouait simplement « assis » — la pose d'une chaise, jambes tendues devant lui : « l'animation du
 * personnage qui conduit n'est pas bien » (Murielle, 25/10).
 */
// À moto, les mêmes os qu'à vélo, mais le pied reste sur son cale-pied et les mains tiennent les poignées. Points mesurés
// sur la moto du jeu, dans le repère du pilote assis au milieu de la selle (conduite.js SELLES : l'avant vers +z, la
// gauche vers +x) : « elle n'est pas bien assise… qu'elle garde bien le guidon » (Murielle, 03/11). Avant, la pilote
// était assise au bord du réservoir, les jambes droites dans le moteur et les mains posées sur le réservoir (« assis »).
const MOTO = { pied: [.2, -.06, .1], guidon: [.36, .73, .76], buste: [.56, .83] };
// En voiture (trajets.js, asseoirDans), `velo` est { voiture, pied, buste, mains } : les pieds au plancher devant soi, le dos
// de la pose « assis » (`buste` : renversé dans les coupés), les mains au volant pour le conducteur (`mains` nul : les passagers gardent
// celles de la pose « assis »). Avec la seule pose « assis », les jambes pendaient sous la voiture.
function poserVelo(E, velo) {
  const os = E.osVelo ||= Object.fromEntries(OS_VELO.map(n => [n, E.corps.getObjectByName(n)]));
  E.g.getWorldDirection(vAv); // l'avant du personnage (+z de son groupe) : il regarde où va le vélo
  vCote.crossVectors(vAv, vHaut).normalize(); // sa droite
  const moto = velo === 'moto', auto = !!velo.voiture;
  E.g.updateMatrixWorld(true); E.g.getWorldPosition(vRacine); E.g.getWorldQuaternion(qRacine);
  // Le buste penché vers le guidon : de 24° à vélo, un peu plus à moto, où les poignées sont plus loin. Droit, les mains
  // n'arrivaient pas aux poignées.
  const [bAv, bHaut] = moto ? MOTO.buste : auto ? velo.buste || [0, 1] : [.41, .91];
  if (os.Spine01 && (!auto || velo.buste)) { viser(os.Spine01, vAv.x * bAv, bHaut, vAv.z * bAv); os.Spine01.updateMatrixWorld(true); } // en voiture, le dos de la pose « assis », sauf renversé dans un coupé
  for (const p of ['L_', 'R_']) {
    // De quel côté est cette jambe ? On le mesure (le modèle peut être tourné) : +1 à gauche, −1 à droite.
    const cuisse = os[p + 'Thigh']; if (!cuisse) continue;
    cuisse.getWorldPosition(vLoc); const s = vLoc.sub(vRacine).dot(vCote) > 0 ? -1 : 1;
    if (moto) versMonde(s * MOTO.pied[0], MOTO.pied[1], MOTO.pied[2], iC); // le pied sur son cale-pied
    else if (auto) versMonde(s * velo.pied[0], velo.pied[1], velo.pied[2], iC); // au plancher, devant soi
    else {
      // La pédale : la manivelle gauche à l'angle a, la droite à l'opposé ; la cheville un peu au-dessus et en arrière de son axe.
      const a = velo.a + (s > 0 ? 0 : Math.PI), [, by, bz] = velo.bb;
      versMonde(s * velo.ecart, by + velo.r * Math.sin(a) + .065, bz + velo.r * Math.cos(a) - .04, iC);
    }
    vPole.copy(vAv).addScaledVector(vCote, -s * .15).addScaledVector(vHaut, auto ? .8 : .1); // le genou devant, un peu écarté (en voiture : vers le haut)
    membre(cuisse, os[p + 'Calf'], os[p + 'Foot'], iC.clone(), vPole);
    viser(os[p + 'Foot'], vAv.x * .95, -.3, vAv.z * .95); // le pied à plat sur la pédale
    // La main sur sa poignée, le coude plié vers l'extérieur et vers le bas.
    if (auto && !velo.mains) continue;
    const [gx, gy, gz] = moto ? MOTO.guidon : auto ? velo.mains : velo.guidon;
    versMonde(s * gx, gy, gz, iC);
    vPole.copy(vCote).multiplyScalar(-s * .6).addScaledVector(vHaut, -.5).addScaledVector(vAv, -.4);
    membre(os[p + 'Upperarm'], os[p + 'Forearm'], os[p + 'Hand'], iC.clone(), vPole);
  }
}

// La tête et la main suivent les os (pour les bulles, le casque, les objets échangés).
function suivre(E) {
  if (E.osTete) { E.osTete.getWorldPosition(v); E.g.updateMatrixWorld(); E.g.worldToLocal(v); E.tete.position.set(v.x, v.y + E.crane + .03, v.z); } // juste au-dessus du crâne
  if (E.osMain) { E.osMain.getWorldPosition(v); E.g.worldToLocal(v); E.main.position.copy(v); }
  if ((E.courante === 'telephone' || E.oreille) && E.osTete && E.osMains.length) placerTelephone(E); else if (E.tel) E.tel.visible = false;
}

// Un téléphone à écran allumé (vu de devant comme de derrière). « Quand le joueur téléphone, on ne voit pas son
// appareil » (un testeur, 26/10) : c'était un pavé noir de 7 cm ; un peu plus grand, et l'écran allumé.
const TEL = { coque: new THREE.BoxGeometry(.09, .17, .02), ecran: new THREE.PlaneGeometry(.076, .145), noir: new THREE.MeshLambertMaterial({ color: '#1d2024' }), lumiere: new THREE.MeshBasicMaterial({ color: '#9fd8ff' }) };
export function telephone3d() {
  const t = new THREE.Group();
  for (const z of [.0105, -.0105]) { const e = new THREE.Mesh(TEL.ecran, TEL.lumiere); e.position.z = z; if (z < 0) e.rotation.y = Math.PI; t.add(e); }
  t.add(new THREE.Mesh(TEL.coque, TEL.noir));
  return t;
}
// « Quand je prends un appel, on ne voit pas le téléphone, juste ma main sur ma joue » (Murielle, 04/11) : dans la pose
// « telephone », c'est la main GAUCHE qui monte à la joue, et le téléphone suivait la droite, posée sur le genou. Il va
// donc dans la main qui est à la joue (la plus proche de la tête, mesurée à chaque image : la pose bouge), entre la paume
// et la joue, l'écran contre elle, le haut vers l'oreille. Il n'apparaît qu'une fois la main arrivée près de la tête.
// Pour le joueur, ses amis et les passants assis qui téléphonent. Repère du personnage : regard vers +z, gauche en +x.
const vT = new THREE.Vector3(), vM = new THREE.Vector3(), axeX = new THREE.Vector3(), axeY = new THREE.Vector3(), axeZ = new THREE.Vector3(), mT = new THREE.Matrix4();
// Au téléphone debout (un appel, salon.js) : il n'y a pas d'animation pour ça. Le téléphone pendait dans la main, le long de
// la cuisse, loin de la paume (« le téléphone est censé tenir dans sa main », Carlos, 05/11). On repose donc le bras droit
// par-dessus l'animation, comme au guidon : la main à la joue, le coude plié vers l'extérieur et vers le bas ; placerTelephone
// met ensuite l'appareil entre la paume et l'oreille. En marchant aussi : les jambes gardent leur pas.
function poserOreille(E) {
  const os = E.osVelo ||= Object.fromEntries(OS_VELO.map(n => [n, E.corps.getObjectByName(n)]));
  const bras = os.R_Upperarm, main = os.R_Hand; if (!bras || !main || !E.osTete) return;
  E.g.updateMatrixWorld(true); E.g.getWorldPosition(vRacine); E.g.getWorldDirection(vAv); vCote.crossVectors(vAv, vHaut).normalize(); // sa droite
  bras.getWorldPosition(vLoc); const s = vLoc.sub(vRacine).dot(vCote) > 0 ? 1 : -1; // le côté de ce bras (le modèle peut être tourné)
  E.osTete.getWorldPosition(iC); iC.addScaledVector(vCote, s * .1).addScaledVector(vHaut, .02).addScaledVector(vAv, .05); // contre la joue
  vPole.copy(vCote).multiplyScalar(s * .6).addScaledVector(vHaut, -.8).addScaledVector(vAv, .1);
  membre(bras, os.R_Forearm, main, iC.clone(), vPole);
}
// ---------- Un sort du combat (combat.js) ----------
// Les personnages n'ont pas d'animation d'attaque : pour lancer la foudre, Koffi jouait « salut » et faisait coucou aux
// ombres (« le combat est trop mou », 04/12). Comme au téléphone, on repose le bras droit par-dessus l'animation :
// 'foudre' : la main monte au-dessus de la tête, puis s'abat vers la cible ; 'avant' : le bras se tend vers elle (Dan, miroir).
const SORT = { foudre: .55, avant: .45 }, sEp = new THREE.Vector3(), sHaut = new THREE.Vector3(), sVers = new THREE.Vector3(), sMain = new THREE.Vector3(), sPole = new THREE.Vector3();
const lisse = k => k * k * (3 - 2 * k);
function poserSort(E) {
  const S = E.sort, k = (performance.now() / 1000 - S.t0) / (SORT[S.genre] || .5);
  if (k >= 1 || k < 0) { E.sort = null; return; }
  const os = E.osVelo ||= Object.fromEntries(OS_VELO.map(n => [n, E.corps.getObjectByName(n)]));
  const bras = os.R_Upperarm, coude = os.R_Forearm, main = os.R_Hand; if (!bras || !coude || !main) return;
  E.g.updateMatrixWorld(true); E.g.getWorldPosition(vRacine); E.g.getWorldDirection(vAv); vAv.y = 0; vAv.normalize(); vCote.crossVectors(vAv, vHaut).normalize();
  bras.getWorldPosition(sEp); coude.getWorldPosition(iB); main.getWorldPosition(sMain);
  const L = sEp.distanceTo(iB) + iB.distanceTo(sMain); if (!L) return;
  const c = vLoc.copy(sEp).sub(vRacine).dot(vCote) > 0 ? 1 : -1; // le côté de ce bras (le modèle peut être tourné)
  sVers.copy(S.but).sub(sEp); sVers.y = Math.min(sVers.y, sVers.length() * .15); sVers.normalize(); // vers la cible, à peine plus haut que l'épaule
  const tendu = sVers.multiplyScalar(L * .97).add(sEp);
  let but, w;
  if (S.genre === 'foudre') { // 0-0,25 : la main monte ; 0,25-0,4 : elle s'abat ; 0,4-0,75 : tenue ; puis elle redescend
    sHaut.copy(sEp).addScaledVector(vHaut, L * .95).addScaledVector(vAv, L * .12).addScaledVector(vCote, c * L * .12);
    but = k < .25 ? sHaut : k < .4 ? sHaut.lerp(tendu, lisse((k - .25) / .15)) : tendu;
    w = k < .25 ? lisse(k / .25) : k < .75 ? 1 : 1 - lisse((k - .75) / .25);
    sPole.copy(vCote).multiplyScalar(c).addScaledVector(k < .3 ? vAv : vHaut, k < .3 ? -.4 : -.6);
  } else { but = tendu; w = k < .2 ? lisse(k / .2) : k < .7 ? 1 : 1 - lisse((k - .7) / .3); sPole.copy(vCote).multiplyScalar(c).addScaledVector(vHaut, -.7); }
  membre(bras, coude, main, sMain.lerp(but, w).clone(), sPole);
}
// ---------- La messe et la prière (culte.js) ----------
// Il n'y a pas d'animation pour lever les mains à l'autel, s'incliner, se prosterner ou s'asseoir sur les talons : comme
// à vélo, on repose les os par-dessus l'animation « idle », à chaque image, après le mixer. Une pose est un jeu de buts
// dans le repère du personnage (f vers l'avant, u vers le haut, r vers sa droite, en mètres) : le bassin, la direction
// du buste et de la nuque, les chevilles, les mains, et de quel côté plient genoux et coudes. D'une pose à l'autre, on
// glisse d'un jeu de buts à l'autre en 0,9 s (E.culte = { de, vers, t0 }) : on se penche, on descend, on se relève.
const OS_CULTE = ['Hip', 'Waist', 'Spine01', 'Spine02', 'NeckTwist01', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot', 'L_Upperarm', 'R_Upperarm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand'];
const cV = Array.from({ length: 12 }, () => new THREE.Vector3());
/** Comme viser(), mais en partant de l'orientation que l'animation a donnée à l'os : on le tourne du plus court chemin vers
 *  `but` sans perdre sa torsion. viser() repart de l'os au repos ; pour le buste et la nuque, ce plus court chemin pouvait
 *  passer par un demi-tour autour de l'os : pieds vers l'avant, buste et tête vers l'arrière (le prêtre tournait le dos). */
const qD = new THREE.Quaternion(), vCur = new THREE.Vector3();
function viserDoux(o, x, y, z) {
  if (!o) return;
  const enfant = o.userData.suiteVelo ??= o.children.filter(c => c.isBone).sort((m, n) => (/Twist/i.test(m.name) - /Twist/i.test(n.name)) || n.position.length() - m.position.length())[0];
  if (!enfant) return;
  const repos = o.userData.reposVelo ||= enfant.position.clone().normalize();
  o.parent.getWorldQuaternion(qTmp).invert();
  vBut.set(x, y, z).normalize().applyQuaternion(qTmp);
  vCur.copy(repos).applyQuaternion(o.quaternion);
  qD.setFromUnitVectors(vCur, vBut); o.quaternion.premultiply(qD);
}
function mesurerCulte(E, os) { // une fois, dans la pose d'attente : longueurs des jambes, hauteurs du bassin et des épaules
  E.g.updateMatrixWorld(true); E.g.getWorldPosition(vRacine);
  const p = n => os[n].getWorldPosition(new THREE.Vector3());
  const hip = p('Hip'), th = p('L_Thigh').add(p('R_Thigh')).multiplyScalar(.5), ca = p('L_Calf'), fo = p('L_Foot'), sh = p('L_Upperarm');
  return { h: hip.y - vRacine.y, decal: hip.y - th.y, l1: p('L_Thigh').distanceTo(ca), l2: ca.distanceTo(fo), s: sh.y - vRacine.y };
}
/** Les buts d'une pose, dans le repère du personnage : { hip:[f,u], buste:[f,u], nuque:[f,u], ch:[f,u,r], genou:[f,u], pied:[f,u], main:[f,u,r]|'genou', coude:[f,u,r] }. */
function butsCulte(nom, M) {
  // ch 'sous' : chaque cheville juste sous sa hanche, un peu plus bas que la jambe tendue — l'IK la garde droite (les genoux pliaient).
  const debout = { hip: [0, M.h], buste: [0, 1], nuque: [0, 1], ch: 'sous', genou: [1, 0], pied: [1, -.25], main: null, coude: [-.2, -1, .8] };
  switch (nom) {
    case 'qiyam': return { ...debout, main: [[.21, M.s - .3, -.05], [.24, M.s - .28, .03]] }; // debout, la main droite sur la gauche, sur la poitrine
    case 'mains-jointes': return { ...debout, main: [[.28, M.s - .2, -.015], [.28, M.s - .2, .015]] };
    case 'orant': return { ...debout, main: [[.3, M.s + .04, -.42], [.3, M.s + .04, .42]], coude: [-.3, -1, .4] }; // le prêtre, les mains levées et ouvertes
    case 'ruku': return { ...debout, hip: [-.13, M.h - .03], buste: [1, -.1], nuque: [1, -.3], ch: [.02, .07, .1], main: 'genou', coude: [-.3, .2, 1] }; // incliné, le dos droit, les mains sur les genoux
    case 'sujud': { const hy = .07 + M.l1 * .93 + M.decal; // prosterné : genoux, mains et front au sol
      return { hip: [-.1, hy], buste: [.8, -.6], nuque: [.45, -.89], ch: [-M.l2 * .97, .07, .11], genou: [1, -.5], pied: [-.25, -1], main: [[.56, .04, -.2], [.56, .04, .2]], coude: [0, .7, .7] }; }
    case 'jalsa': { const kf = .3, af = kf - M.l2 * .95, hf = af + .07, ty = .07 + Math.sqrt(Math.max(.01, M.l1 * M.l1 - (kf - hf) ** 2)); // assis sur les talons
      return { hip: [hf, ty + M.decal], buste: [.06, 1], nuque: [.12, 1], ch: [af, .07, .1], genou: [1, .4], pied: [-1, -.15], main: [[.2, ty + .07, -.13], [.2, ty + .07, .13]], coude: [-.3, -.4, 1] }; }
    default: return debout;
  }
}
function poserCulte(E) {
  const os = E.osCulte ||= Object.fromEntries(OS_CULTE.map(n => [n, E.corps.getObjectByName(n)]));
  if (!os.Hip || !os.L_Thigh || !os.L_Calf) return;
  const M = E.mesureCulte ||= mesurerCulte(E, os);
  const C = E.culte, t = Math.min(1, (performance.now() / 1000 - C.t0) / .9), k = t * t * (3 - 2 * t);
  const A = butsCulte(C.de, M), B = butsCulte(C.vers, M);
  E.g.updateMatrixWorld(true); E.g.getWorldPosition(vRacine); E.g.getWorldDirection(vAv); vCote.crossVectors(vAv, vHaut).normalize();
  const pt = (f, u, r, out) => out.copy(vRacine).addScaledVector(vAv, f).addScaledVector(vHaut, u).addScaledVector(vCote, r);
  const dir = (f, u, r, out) => out.set(0, 0, 0).addScaledVector(vAv, f).addScaledVector(vHaut, u).addScaledVector(vCote, r);
  const mix = (a, b, out) => out.lerpVectors(a, b, k);
  // Le bassin.
  mix(pt(A.hip[0], A.hip[1], 0, cV[0]), pt(B.hip[0], B.hip[1], 0, cV[1]), cV[2]);
  os.Hip.parent.updateMatrixWorld(true); os.Hip.position.copy(os.Hip.parent.worldToLocal(cV[2])); os.Hip.updateMatrixWorld(true);
  // Le buste (trois os, pour que le dos reste droit) et la nuque.
  mix(dir(A.buste[0], A.buste[1], 0, cV[0]).normalize(), dir(B.buste[0], B.buste[1], 0, cV[1]).normalize(), cV[2]).normalize();
  for (const n of ['Waist', 'Spine01', 'Spine02']) if (os[n]) { viserDoux(os[n], cV[2].x, cV[2].y, cV[2].z); os[n].updateMatrixWorld(true); }
  mix(dir(A.nuque[0], A.nuque[1], 0, cV[0]).normalize(), dir(B.nuque[0], B.nuque[1], 0, cV[1]).normalize(), cV[3]).normalize();
  if (os.NeckTwist01) { viserDoux(os.NeckTwist01, cV[3].x, cV[3].y, cV[3].z); os.NeckTwist01.updateMatrixWorld(true); }
  // Les jambes : chaque cheville à son but, le genou plié du bon côté ; le pied à plat, sur les orteils ou retourné.
  mix(dir(A.genou[0], A.genou[1], 0, cV[0]), dir(B.genou[0], B.genou[1], 0, cV[1]), cV[4]);
  mix(dir(A.pied[0], A.pied[1], 0, cV[0]).normalize(), dir(B.pied[0], B.pied[1], 0, cV[1]).normalize(), cV[5]).normalize();
  const cheville = (P, c, sg, out) => {
    if (P.ch !== 'sous') return pt(P.ch[0], P.ch[1], sg * P.ch[2], out);
    os[c + '_Thigh'].getWorldPosition(out); out.y = vRacine.y + .04; return out.addScaledVector(vAv, .02);
  };
  for (const [c, sg] of [['L', -1], ['R', 1]]) {
    mix(cheville(A, c, sg, cV[0]), cheville(B, c, sg, cV[1]), cV[6]);
    membre(os[c + '_Thigh'], os[c + '_Calf'], os[c + '_Foot'], cV[6], cV[4]);
    if (os[c + '_Foot']) { viserDoux(os[c + '_Foot'], cV[5].x, cV[5].y, cV[5].z); os[c + '_Foot'].updateMatrixWorld(true); }
  }
  // Les bras : les mains à leur but (sur les genoux : là où l'IK des jambes vient de les mettre) ; sans but, l'animation.
  const main = (P, i, c, sg, out) => {
    if (P.main === 'genou') { os[c + '_Calf'].getWorldPosition(out); return out.addScaledVector(vAv, .06).addScaledVector(vHaut, .04); }
    if (!P.main) return null;
    const m = P.main[i]; return pt(m[0], m[1], m[2], out);
  };
  for (const [c, sg, i] of [['L', -1, 0], ['R', 1, 1]]) {
    const a = main(A, i, c, sg, cV[7]), b = main(B, i, c, sg, cV[8]); if (!a && !b) continue;
    if (!a) { os[c + '_Hand'].getWorldPosition(cV[7]); } if (!b) { os[c + '_Hand'].getWorldPosition(cV[8]); }
    mix(cV[7], cV[8], cV[9]);
    mix(dir(A.coude[0], A.coude[1], sg * A.coude[2], cV[0]), dir(B.coude[0], B.coude[1], sg * B.coude[2], cV[1]), cV[10]);
    membre(os[c + '_Upperarm'], os[c + '_Forearm'], os[c + '_Hand'], cV[9].clone(), cV[10]);
  }
  if (E.habit) E.habit(E, os); // l'aube, la chasuble (culte.js)
}
function placerTelephone(E) {
  E.osTete.getWorldPosition(vT); E.g.worldToLocal(vT);
  let d = Infinity;
  for (const o of E.osMains) { o.getWorldPosition(v2); E.g.worldToLocal(v2); const dd = v2.distanceTo(vT); if (dd < d) { d = dd; vM.copy(v2); } }
  if (!E.tel) { E.tel = telephone3d(); E.g.add(E.tel); }
  E.tel.visible = d < .32 && vM.y > vT.y - .16; if (!E.tel.visible) return;
  const s = Math.sign(vM.x - vT.x) || 1, ecart = Math.abs(vM.x - vT.x); // côté de la main, et sa distance au milieu de la tête
  E.tel.position.set(vT.x + s * Math.max(.1, ecart - .04), vM.y + .1, (vM.z + vT.z) / 2); // contre la joue, dans la paume, le haut à l’oreille
  axeY.set(0, .8, -.6); axeZ.set(-s, 0, 0); axeX.crossVectors(axeY, axeZ); // le haut vers l'oreille (en arrière), l'écran vers la joue
  E.tel.quaternion.setFromRotationMatrix(mT.makeBasis(axeX, axeY, axeZ));
}
function dansScene(o) { while (o.parent) o = o.parent; return o.isScene; }

/** À chaque image : anime les personnages présents et assez proches de la caméra. */
export function majPersonnages(dt) {
  if (!P.actifs.size) return;
  for (const E of P.actifs) {
    if (!dansScene(E.g)) { if (++E.orphelin > 600) P.actifs.delete(E); continue; } // retiré sans liberer() : on l'oublie au bout d'un moment
    E.orphelin = 0;
    let vis = E.g.visible; for (let o = E.g.parent; vis && o; o = o.parent) vis = o.visible;
    if (!vis) continue;
    E.g.getWorldPosition(v); if (v.distanceToSquared(camera.position) > 160 * 160) continue;
    E.mixer.update(dt); if (E.velo !== null) poserVelo(E, E.velo); else if (E.culte) poserCulte(E); else if (E.oreille && E.courante !== 'telephone') poserOreille(E); if (E.sort) poserSort(E); suivre(E);
  }
}
