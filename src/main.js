import './style.css';
import { DANS_APPLI } from './paiement.js';
import { initEvenement, majConcertDehors } from './evenement.js';
import { initCinema } from './cinema.js';
import { initMultijoueur, majMultijoueur } from './multijoueur.js';
import { construireFeux, majFeuxVille } from './feux.js';
import { construireTerrePleins, initTerrePleins, majTerrePleins } from './terre-pleins.js';
import { construireFetes } from './fetes.js';
import * as THREE from 'three';
import { applyMood, moodCur, sunDir } from './ambiances.js';
import { $, LITE, SECOURS, reduceMotion } from './base.js';
import { arreterConseils, conseils, decode, frame, loadTxt, status } from './chargement.js';
import { surveillerIncidents } from './incidents.js';
import { envoyerParCarres, preparerGeometries } from './memoire.js';
import { marquerSurRoute } from './chaussee.js';
import { E } from './etat.js';
import { accueil, initExplorer } from './explorer.js';
import { TRIPO, chargerIndexTripo, urlTripo } from './batiments-tripo.js';
import { chargerVille, poserReperes } from './ville-tripo.js';
import { chargerFoule, etatFoule } from './foule-reelle.js';
import { construireSalle, pieceVisitee } from './salle-jeux.js';
import { detailsToits, STATS_TOITS } from './toits-details.js';
import { chargerPersonnages, majPersonnages } from './personnages.js';
import { buildLabels, startFlight, updateFlight, updateHud, updateLabels } from './interface.js';
import { JEU, initJeu, majBullesMonde, majJeu } from './jeu.js';
import { podiumDemande } from './defi.js';
import { VEGETATION, animerLieux, construireLieux, portailUAC, prechargerAmazone, semeOne, visibiliteLieux } from './lieux.js';
import { COUCHES_SOL, U, camera, controls, renderer, scene, sky, sun } from './scene.js';
import { buildLamps, buildZems, zemsDetailles, construireTokpas, majTokpas, updateZems } from './trafic.js';
import { majCirculation } from './circulation.js';
import { MR, majMondeReel, vueReelleSeule } from './monde-reel.js';
import { avionsVisibles } from './vol.js';
import { changerMeteo, majMeteo } from './meteo.js';
import { majManette } from './manette.js';
import { googleDispo } from './google.js';
import { majSatellite } from './satellite.js';
import { degagerChaussees, initRue, majRue } from './rue.js';
import { initBatimentsGoogle, majBatimentsGoogle } from './batiments-google.js';
import { construireLieuxVideos } from './lieux-videos.js';
import { animerOuidah, construireOuidah } from './ouidah.js';
import { construireOuidahVille } from './ouidah-ville.js';
import { construireAkpakpa } from './akpakpa.js';
import { construirePortailsCulte } from './portails-culte.js';
import { animerEtals, construireEtals, initBoutique } from './artisans.js';
import { construireCaiCai } from './caicai.js';
import { construireStand } from './lancepierre.js';
import { construireMaquis } from './fauxfrere.js';
import { initOffre } from './publicites.js';
import { initMode } from './mode.js';
import { horsDeLaPiece } from './interieurs.js';
import { ouvrirCompte, synchroniserAuDemarrage } from './compte.js';
import { initSalon, majSalon, pieceDuSalon, salonActif } from './salon.js';
import { VR, avantRenduVR, initCasque } from './casque-vr.js';
import { chargerTokpa, chargerTrafic, chargerZems, prechargerZems } from './vehicules.js';
import { demarrerTelechargements, plusTard } from './telechargements.js';
import { demarrerStats } from './statistiques.js';
import { initZones } from './zones.js';
import { initLeger } from './leger.js';
import { buildBuildings, buildContainers, buildFoam, buildPalms, buildRoads, buildShips, buildSurfaces, buildingMeshes } from './ville.js';
// Dans l'appli Android ou iPhone (paiement.js, DANS_APPLI) : la classe « appli » cache ce qui n'a de sens que sur le site
// (« Installer », « Sans téléchargement », la recharge par Mobile Money).
if (DANS_APPLI) document.documentElement.classList.add('appli');

// ---------- Boucle ----------
// Le rendu soigné (rendu-soigne.js : l'ombre des recoins, les halos), sur ordinateur seulement, une fois la ville montée.
// Il cède la place au rendu direct en Vue réelle (la 3D de Google passe sous un canevas transparent) et s'arrête de
// lui-même si l'ordinateur ne suit pas (plus de 45 ms par image pendant 4 s). ?brut : sans lui, pour comparer.
const Q_RENDU = new URLSearchParams(location.search), SOIGNE = { r: null, voulu: (!LITE && !SECOURS && !Q_RENDU.has('brut')) || Q_RENDU.has('soigne'), force: Q_RENDU.has('soigne'), lent: 0 }; // ?soigne : même sur une machine lente (essais)
function chargerRenduSoigne() {
  if (!SOIGNE.voulu || SOIGNE.charge) return; SOIGNE.charge = true;
  import('./rendu-soigne.js').then(m => { SOIGNE.r = m.creerRenduSoigne(renderer, scene, camera); qualite(SOIGNE.hq); }).catch(e => { console.warn('rendu soigné', e.message); SOIGNE.voulu = false; });
}
// La haute qualité (rendu-soigne.js) : l'image à la pleine finesse de l'écran (×2 au plus, au lieu de ×1,5), des ombres
// quatre fois plus fines autour du joueur (carte de 4096 au lieu de 2048, posée sur 360 m au lieu de 600 au ras du sol),
// l'ombre des recoins en pleine résolution et l'étalonnage de l'image. Sur ordinateur, d'office ; le menu Plus l'enlève
// (« Haute qualité »), et elle s'enlève d'elle-même si l'ordinateur ne suit plus (plus de 34 ms par image pendant 4 s).
// ?hq / ?hq=0 : pour comparer.
const CLE_HQ = 'cotonou3d.hq', lireHQ = () => { try { return localStorage.getItem(CLE_HQ); } catch { return null; } };
SOIGNE.hq = SOIGNE.voulu && (Q_RENDU.has('hq') ? Q_RENDU.get('hq') !== '0' : lireHQ() !== '0');
function qualite(hq, garder = false) {
  SOIGNE.hq = hq && SOIGNE.voulu; SOIGNE.lentHQ = 0;
  if (garder) try { localStorage.setItem(CLE_HQ, hq ? '1' : '0'); } catch { /* navigation privée */ }
  renderer.setPixelRatio(Math.min(devicePixelRatio, SECOURS ? 1 : LITE ? 1.25 : SOIGNE.hq ? 2 : 1.5));
  const carte = SOIGNE.hq ? 4096 : 2048;
  if (sun.shadow.mapSize.x !== carte) { sun.shadow.mapSize.set(carte, carte); sun.shadow.map?.dispose(); sun.shadow.map = null; shadowSize = 0; }
  SOIGNE.r?.qualite(SOIGNE.hq); resize(); if (SOIGNE.hq) affiner();
  const b = $('#togHQ'); if (b) { b.hidden = !SOIGNE.voulu; b.setAttribute('aria-pressed', String(SOIGNE.hq)); }
}
// Le filtrage le plus fin que permet la carte graphique, sur toutes les images posées en motif (sol, murs, toits, routes) :
// vues de biais, elles restaient floues au bout de quelques mètres. Refait de temps en temps (les quartiers arrivent en marchant).
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy(), CARTES = ['map', 'normalMap', 'roughnessMap', 'aoMap', 'bumpMap'];
function affiner() {
  if (!SOIGNE.hq || MAX_ANISO <= 1) return;
  const vus = new Set();
  scene.traverse(o => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null; if (!ms) return;
    for (const m of ms) { if (vus.has(m)) continue; vus.add(m); for (const c of CARTES) { const t = m[c]; if (t?.isTexture && !t.isVideoTexture && t.image && t.anisotropy < MAX_ANISO) { t.anisotropy = MAX_ANISO; t.needsUpdate = true; } } }
  });
}
setInterval(affiner, 8000);
if (import.meta.env.DEV) window.__soigne = SOIGNE; // pour les tests
let W = 1, H = 1;
function resize() {
  const r = $('#app').getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  SOIGNE.r?.taille();
}
new ResizeObserver(resize).observe($('#app'));
resize();

let last = performance.now();
const extras = [];
let shadowSize = 0;
// Une erreur dans une image ne doit pas figer la ville ni le jeu : on la signale une fois et on continue.
const erreursVues = new Set();
// Écran à 120 Hz ou plus (MacBook Pro, beaucoup de téléphones Android) : requestAnimationFrame y tombe deux fois plus
// souvent, et chaque image coûte au processeur autant qu'à 60 Hz — 6 ms de JavaScript en ville, mesurées sur un Mac M3.
// Quand les appels arrivent à moins de 10 ms d'écart en moyenne, on n'en dessine qu'un sur deux : 60 images par seconde
// à 120 Hz, au même rythme régulier. Une image trop lourde pour tenir dans 8 ms écarte d'elle-même les appels suivants
// au-delà de 10 ms : on dessine alors chacun, comme avant.
let ecart = 16.7, precedent = 0, sauter = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (VR.actif) return; // casque VR : c'est la boucle du casque qui dessine, à son rythme (casque-vr.js)
  if (E.pauseRendu) return; // un jeu web de la salle de jeux est ouvert par-dessus (salle-jeux.js) : la ville attend
  ecart += (Math.min(100, now - precedent) - ecart) * .1; precedent = now; // écart moyen entre deux appels
  if (ecart < 10 && (sauter = !sauter)) return;
  try { image(now); } catch (err) { const k = String(err?.message); if (!erreursVues.has(k)) { erreursVues.add(k); console.error('image', err); } }
}
function image(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; E.frameN++;
  majManette(dt);
  U.uTime.value += dt;
  if (!E.riseDone) {
    U.uRiseT.value += dt;
    if (U.uRiseT.value > 7.5) finishRise();
  }
  if (JEU.actif) majJeu(dt);
  else { majSalon(dt); updateFlight(now); controls.update(dt); majBullesMonde(dt); } // salon entre amis : la caméra suit son personnage ; les paroles de la messe et de la prière (culte.js)
  majSatellite(dt);
  if (JEU.actif) { if (JEU.joueur) { majRue(dt, JEU.joueur.position, 60); majBatimentsGoogle(dt, JEU.joueur.position, 60); } }
  else { majRue(dt); majBatimentsGoogle(dt, controls.target, camera.position.distanceTo(controls.target)); }
  const t = controls.target;
  // De Ouidah (≈ 36 km à l'ouest) jusqu'à Sèmè.
  if (t.x < -42000 || t.x > 16000 || t.z < -16000 || t.z > 9000) { t.x = THREE.MathUtils.clamp(t.x, -42000, 16000); t.z = THREE.MathUtils.clamp(t.z, -16000, 9000); }
  const dist = camera.position.distanceTo(t);
  applyMood(dt);
  sun.position.copy(t).addScaledVector(sunDir, 4000); sun.target.position.copy(t);
  const want = THREE.MathUtils.clamp(dist * 0.85, SOIGNE.hq ? 180 : 300, 6000);
  if (Math.abs(want - shadowSize) / want > 0.15) {
    shadowSize = want; const c = sun.shadow.camera; c.left = c.bottom = -want; c.right = c.top = want; c.updateProjectionMatrix();
  }
  scene.fog.near = Math.min(dist * 1.3 + 1800, 26000); scene.fog.far = Math.min(dist * 4.2 + 9000, 62000);
  // Téléphone, au ras du sol (à pied, en course, ou de près) : le brouillard se rapproche, 4 km au lieu de 9. Entre les
  // bâtiments, on ne voit guère plus loin, et ce qui est au-delà n'est plus dessiné (Danfo Run en montre bien moins).
  if ((LITE || VR.actif) && dist < 200) { scene.fog.near = Math.min(scene.fog.near, 1400 + dist * 4); scene.fog.far = Math.min(scene.fog.far, 4000 + dist * 20); } // dans le casque aussi : chaque image y est dessinée deux fois
  // À pied et en course, rien n'est dessiné au-delà du brouillard, où tout a déjà la couleur de l'horizon : depuis les rues de Cotonou,
  // les 30 000 pilotis de Ganvié et Ouidah passaient sinon par la carte graphique. Le ciel est ramené en deçà.
  const loin = salonActif() || JEU.actif ? Math.ceil(scene.fog.far / 500) * 500 : 130000; // à pied et en course
  if (camera.far !== loin) { camera.far = loin; camera.updateProjectionMatrix(); sky.scale.setScalar(Math.min(1, loin * .9 / 100000)); }
  sky.position.copy(camera.position);
  if (E.foamMat) E.foamMat.uniforms.uTime.value = U.uTime.value;
  if (E.frameN % 12 === 0) { visibiliteLieux(camera.position); majTerrePleins(camera.position); }
  animerLieux(U.uTime.value); animerOuidah(U.uTime.value, camera.position); animerEtals(U.uTime.value, camera.position);
  const reelle = vueReelleSeule(); for (const e of extras) e.visible = E.riseDone && !reelle; avionsVisibles(!reelle); // Vue réelle seule : ni palmiers, ni conteneurs, ni bateaux, ni avions
  E.circulation.length = 0; E.zemsPres.length = 0; // refaites par updateZems / majTokpas, vides quand la circulation est cachée
  if (E.zems) { E.zems.visible = E.zemOn && E.riseDone && dist < 5000 && !JEU.actif && !reelle && !E.routeFermee; if (E.zemsProches) E.zemsProches.visible = E.zems.visible; if (E.zems.visible) updateZems(dt); }
  if (E.tokpas) { E.tokpas.visible = E.zemOn && E.riseDone && dist < 6000 && !JEU.actif && !reelle && !E.routeFermee; if (E.tokpas.visible) majTokpas(dt); } // ni zéms ni tokpas pendant une course à vélo (E.routeFermee)
  majCirculation(dt, E.joueur); // dans « Vivre à Cotonou » : voitures, taxis, camions, vélos autour du joueur (circulation.js)
  majConcertDehors(camera.position, dt); // les soirs de concert : la scène de l'Amazone se voit de loin (evenement.js)
  majMondeReel(JEU.actif && JEU.joueur ? JEU.joueur.position : t, JEU.actif);
  majMeteo(dt);
  majFeuxVille(U.uTime.value, JEU.actif || reelle); // feux tricolores cachés en jeu (le jeu a les siens) et en Vue réelle seule
  majMultijoueur(dt);
  majPersonnages(dt);
  if (VR.actif) avantRenduVR(dt); // le casque suit le joueur, les tableaux suivent la tête
  const hors = horsDeLaPiece(pieceDuSalon() || pieceVisitee(), camera.position), avant = hors.map(o => o.visible); // dans une pièce : la ville n'est pas dessinée
  for (const o of hors) o.visible = false;
  if (SOIGNE.r && SOIGNE.voulu && !MR.actif && !VR.actif) { // pas de rendu soigné dans le casque : trop lourd, et il ne sait pas dessiner deux yeux
    SOIGNE.r.rendre(moodCur.night || 0);
    SOIGNE.lent = dt > .045 ? SOIGNE.lent + dt : Math.max(0, SOIGNE.lent - dt);
    if (SOIGNE.hq && !SOIGNE.force) { SOIGNE.lentHQ = dt > .034 ? (SOIGNE.lentHQ || 0) + dt : Math.max(0, (SOIGNE.lentHQ || 0) - dt); if (SOIGNE.lentHQ > 4) { qualite(false); SOIGNE.lent = 0; console.info('haute qualité : l’ordinateur ne suit pas, qualité normale'); } }
    if (SOIGNE.lent > 4 && !SOIGNE.force) { SOIGNE.voulu = false; qualite(false); console.info('rendu soigné : l’ordinateur ne suit pas, rendu direct'); }
  } else renderer.render(scene, camera);
  hors.forEach((o, i) => { o.visible = avant[i]; });
  updateLabels(dist, W, H, JEU.actif && JEU.joueur ? JEU.joueur.position : null); // en jeu : les lieux proches du zém, pour se repérer
  if (E.frameN % 6 === 0) updateHud(dist, H);
}
function finishRise() {
  E.riseDone = true; U.uRiseT.value = 999;
  chargerRenduSoigne();
  for (const m of buildingMeshes) m.castShadow = !LITE;
  for (const e of extras) e.visible = true;
}

/*__LIEUX__*/
/*__JEU__*/


// ---------- Démarrage ----------
async function main() {
  surveillerIncidents(renderer.domElement); // compter les plantages, et survivre à une perte du contexte WebGL
  conseils(); // de quoi lire pendant que la ville arrive, sur une connexion lente
  status('Téléchargement de la ville…', 2); await frame();
  const mo = n => (n / 1048576).toFixed(1).replace('.', ',');
  // Zémidjans et statue : téléchargés pendant la construction de la ville (le réseau est libre, le processeur occupé).
  const prechargerModeles = () => { prechargerZems(); chargerTrafic(); prechargerAmazone().catch(() => { }); };
  const data = await decode((lu, total) => {
    if (total && lu >= total) { status('Décompression des données OpenStreetMap…', 7); prechargerModeles(); } // fini : on passe à la suite
    else status(total ? `Téléchargement de la ville… ${mo(lu)} / ${mo(total)} Mo` : `Téléchargement de la ville… ${mo(lu)} Mo`, total ? 2 + 5 * lu / total : null);
  });
  prechargerModeles(); // taille inconnue (serveur qui décompresse en route) : pas de signal de fin plus tôt
  $('#stats').innerHTML = `<span>${data.B.n.length.toLocaleString('fr-FR')} bâtiments</span><span>${data.R.c.length.toLocaleString('fr-FR')} voies</span><span>${(data.palms.length / 2).toLocaleString('fr-FR')} palmiers</span>`;
  status('Mise en eau du lac Nokoué et de la lagune…', 8); await frame();
  buildSurfaces(data.S); buildFoam();
  status('Tracé des routes…', 12); await frame();
  buildRoads(data.R);
  initTerrePleins(data.L.terrePleins); construireTerrePleins(); // terre-plein central des boulevards (gazon, haies, lampadaires)
  construireFeux(data.L.feux, data.L.passages); // feux tricolores et passages piétons réels (OSM)
  initZones(data.L); // zones où rien ne se construit (piste de Ouidah)
  const surRoute = marquerSurRoute(data.B); // les bâtiments OSM posés sur une rue où l'on roule : ni dessinés, ni obstacles (chaussee.js)
  if (import.meta.env.DEV) console.info(`bâtiments OSM sur une chaussée, retirés : ${surRoute}`);
  await buildBuildings(data.B);
  initRue(data);
  const nGoogle = await initBatimentsGoogle();
  if (nGoogle) $('#stats').innerHTML = `<span>${(data.B.n.length + nGoogle).toLocaleString('fr-FR')} bâtiments</span><span>${data.R.c.length.toLocaleString('fr-FR')} voies</span><span>${(data.palms.length / 2).toLocaleString('fr-FR')} palmiers</span>`;
  status('Cocotiers, conteneurs et pirogues…', 84); await frame();
  extras.push(buildPalms(data.palms), buildContainers(data.containers), buildShips());
  status('Monuments, Ganvié et marché de Dantokpa…', 90); await frame();
  await chargerIndexTripo(); // bâtiments reconnaissables générés par Tripo, s'il y en a
  chargerVille(); // objets et maisons de Cotonou d'après photo (ville-tripo.js) : en file, téléchargés en dernier
  poserReperes(); // église d'Avotrou, pharmacie Haie Vive, passerelle de Dantokpa (reperes.js), à leur arrivée
  chargerFoule(); // de vrais personnages à la place des silhouettes des foules, près de la caméra (foule-reelle.js)
  chargerPersonnages(); // personnages animés (en tâche de fond : le jeu garde ses personnages en code en attendant)
  await construireLieux(data);
  detailsToits(); // citernes, paraboles et fers à béton sur les toits plats (toits-details.js)
  construireSalle(); // la salle de jeux de Haie Vive : les jeux des créateurs (salle-jeux.js)
  if (import.meta.env.DEV) { window.__toits = STATS_TOITS; window.__foule = etatFoule; }
  construireLieuxVideos(data); construireOuidah(data.L); construireOuidahVille(); construireAkpakpa(); construirePortailsCulte(); construireEtals(data.L); construireCaiCai(); construireStand(); construireMaquis();
  semeOne(data.L.semeOne); portailUAC(data.L.campus, data.L.lignes?.find(l => l.id === 'calavi')?.pts); construireTokpas();
  const sansArbres = degagerChaussees(VEGETATION); // pas d'arbre au milieu de la rue
  if (import.meta.env.DEV) console.info(`arbres retirés des chaussées : ${sansArbres}`);
  status('Zémidjans et tokpa-tokpa…', 94); await frame();
  await chargerZems(); await chargerTrafic(); // les voitures et motos de la circulation, en 3D (scripts/trafic.mjs)
  // Le vrai minibus des tokpa-tokpa (Tripo) remplace celui dessiné en code dans la circulation de la ville.
  if (TRIPO.info.tokpa) plusTard(() => chargerTokpa(urlTripo('tokpa'))).then(t => { if (t.geo && E.tokpas) { E.tokpas.geometry = t.geo; E.tokpas.material = t.mat; E.tokpas.castShadow = !LITE; } });
  buildZems(); zemsDetailles(); buildLamps(); buildLabels();
  construireFetes(data.L); // fêtes de fin d'année : arches et sapins de la Marina, grand sapin de l'Étoile Rouge (fetes.js)
  initExplorer(); initJeu(data); initMultijoueur(); initEvenement(); initCinema(); initBoutique(); initOffre(); initMode(); initSalon(data); initLeger(); initCasque({ image });
  $('#togHQ')?.addEventListener('click', () => qualite(!SOIGNE.hq, true)); qualite(SOIGNE.hq);
  if (reduceMotion) finishRise();
  // Les routes, marquages, terre-pleins et surfaces sont posés à quelques centimètres du sol sans écrire leur profondeur.
  // Sur un téléphone, au loin, le test de profondeur hésitait entre eux et le sol d'une image à l'autre : ils clignotaient.
  // Un décalage de profondeur (polygonOffset), plus fort pour les couches du dessus, les fait toujours passer devant.
  for (const m of COUCHES_SOL.slice(1)) for (const mat of [].concat(m.material)) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -Math.round((m.renderOrder || 6) * 2) });
  status('Lever de la ville…', 100); await frame();
  // Vue d'ensemble depuis le large, au sud-est
  const target = new THREE.Vector3(600, 0, -900);
  controls.target.copy(target);
  camera.position.setFromSpherical(new THREE.Spherical(reduceMotion ? 12500 : 24000, reduceMotion ? 0.98 : 0.5, 0.42)).add(target);
  camera.lookAt(target);
  if (!reduceMotion) startFlight(target.clone(), 12500, 0.98, 0.42, 6.5);
  // Avant le tout premier rendu : chaque géométrie rendra sa copie JavaScript dès qu'elle aura été envoyée à la
  // carte graphique (memoire.js). Puis de nouveau, pour les modèles détaillés qui arrivent après coup.
  preparerGeometries();
  if (LITE) { const t0 = performance.now(), n = await envoyerParCarres(renderer, camera, frame); if (import.meta.env.DEV) console.info(`ville envoyée en ${n} carrés, ${Math.round(performance.now() - t0)} ms`); } // téléphone : la ville part vers la carte graphique par morceaux (memoire.js)
  requestAnimationFrame(t => { last = t; loop(t); });
  arreterConseils();
  for (const ms of [8000, 30000, 90000]) setTimeout(() => preparerGeometries(), ms);
  setTimeout(() => { $('#loader').classList.add('done'); demarrerTelechargements(); }, 150); // les modèles détaillés, une fois la ville affichée
  setTimeout(demarrerStats, 2500); // présence et compteurs du tableau de bord (statistiques.js)
  setTimeout(synchroniserAuDemarrage, 1500); // avec un compte : la partie jouée sur un autre téléphone (compte.js)
  accueil(); // d'abord la visite en musique, ou la ville tout de suite
  podiumDemande(); // ?podium=… (lien du tableau de bord) : le podium du défi de Zém Run, à publier
  // Le temps qu'il faisait la dernière fois.
  try { const m = localStorage.getItem('cotonou3d.meteo'); if (m && m !== 'soleil') changerMeteo(m); } catch { }
  // La Vue réelle (les tuiles 3D de Google) ne s'allume plus toute seule, nulle part : ce qu'on montre d'abord,
  // c'est la ville telle qu'on l'a reconstruite. Sur téléphone elle faisait en plus exploser la mémoire, l'onglet
  // était tué par le navigateur et la page se rechargeait en boucle. Et chaque visiteur coûtait des tuiles Google.
  // Elle reste à un clic du bouton, et le choix est gardé d'une visite à l'autre.
  let vueReelle = '0'; try { vueReelle = localStorage.getItem('cotonou3d.vueReelle') ?? '0'; } catch { }
  if (googleDispo && vueReelle !== '0') setTimeout(() => { if ($('#togGoogle').getAttribute('aria-pressed') !== 'true' && !JEU.actif && !document.getElementById('app').classList.contains('mode-salon') && $('#salon')?.hidden !== false) $('#togGoogle').click(); }, reduceMotion ? 300 : 2500); // pas si l'on est déjà entré dans le salon : à pied, il faut la maquette
}
// En développement, l'état est accessible depuis la console : __cotonou.E, __cotonou.camera…
if (import.meta.env.DEV) Promise.all([import('./jeu.js'), import('./bordure.js'), import('./discussions.js'), import('./personnages.js'), import('./pietons.js')]).then(([j, b, d, p, pi]) => { window.__cotonou = { E, camera, controls, JEU, scene, renderer, latTrottoir: j.latTrottoir, creerObjet: j.creerObjet, BORD: b.BORD, DISC: d.DISC, personnage3d: p.personnage3d, personnagesPrets: p.personnagesPrets, personne: d.personne, traverser: pi.traverser, marchandeReelle: pi.marchandeReelle }; });
// …et de quoi tourner la vidéo de présentation (survols, ambiance, musique) depuis un script.
if (import.meta.env.DEV) Promise.all([import('./explorer.js'), import('./interface.js'), import('./donnees-lieux.js'), import('./ambiances.js'), import('./monde-reel.js'), import('./musique.js')]).then(([ex, it, dl, am, mr, mu]) => { window.__video = { finVol: ex.finVol, startFlight: it.startFlight, PLACES: dl.PLACES, setMood: am.setMood, monumentsEnVisite: mr.monumentsEnVisite, musique: mu.musiqueForcee, THREE }; });

// Appli installable (public/manifest.webmanifest, public/sw.js), pas en développement : le cache gênerait Vite.
if (!import.meta.env.DEV && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { }));
// « Installer l'appli » sur l'accueil, quand le navigateur le propose (Chrome sur Android, comme Danfo Run).
let invitation = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e; const b = $('#acInstaller'); if (b) b.hidden = false; });
addEventListener('appinstalled', () => { invitation = null; const b = $('#acInstaller'); if (b) b.hidden = true; });
for (const id of ['#acCompte', '#vhCompte', '#jmCompte', '#vtCompte']) $(id)?.addEventListener('click', () => ouvrirCompte()); // #vtCompte : au tirage du départ, avant de recommencer une vie à zéro sans le savoir
$('#acInstaller')?.addEventListener('click', async () => { if (!invitation) return; invitation.prompt(); await invitation.userChoice.catch(() => { }); invitation = null; $('#acInstaller').hidden = true; });

main().catch(err => {
  console.error(err);
  const coupe = /fetch|network|réseau|load failed|connexion/i.test(err.message || ''); // la connexion a lâché (« Load failed » sur iPhone) : on propose de recommencer
  loadTxt.innerHTML = `<span class="err">Impossible d'afficher la ville.</span> ${coupe ? 'La connexion a coupé pendant le chargement.' : err.message || err} <button type="button" class="btn-ghost" onclick="location.reload()">Réessayer</button>`;
});
