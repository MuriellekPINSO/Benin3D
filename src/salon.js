import * as THREE from 'three';
import { $, LITE, coarse, toXZ } from './base.js';
import { PLACES } from './donnees-lieux.js';
import { creerGuide } from './guide.js';
import { BALADES, DEVANT_CAI, RDV_AKPAKPA, STATIONS_RC, devantStation, stationRC } from './caicai.js';
import { actionsSalle, devantSalle } from './salle-jeux.js';
import { actionsAkpakpa, initAkpakpa } from './akpakpa.js';
import { actionsGarages, garageLePlusProche, initGarages } from './garages.js';
import { compterUneFois, lieuStats } from './statistiques.js';
import { obstacleArene, retirerVoisins, siegeGradins, voisinsDeGradin } from './ouidah.js';
import { BANCS, dansArbre, dansFoule } from './lieux.js';
import { personne } from './discussions.js';
import { INTERIEURS, arriveeDedans, arriveeDehors, cacherInterieurs, limiter, murEntre, ouvrirInterieur, porteProche, profondeurInterieur, siegeProche } from './interieurs.js';
import { couleurChaussures, piedsNus } from './pieds-nus.js';
import { A_LOUER, actionsMaison, initMaison, logement, maisonActuelle, majMaison, occupe, quitterMaison, reveil } from './maison.js';
import { actionsGarage, initGarage, majGarage, quitterGarage } from './garage.js';
import { E } from './etat.js';
import { firebase, joueur } from './firebase.js';
import { compte } from './compte.js';
import { startFlight } from './interface.js';
import { JEU } from './jeu.js';
import { chargerDanses, chargerTenue, personnage3d, personnagesCharges, personnagesPrets, preterCourse, telephone3d } from './personnages.js';
import { chargerVrai, placesDe, retirerRuban, stationLaPlusProche, surRoute } from './conduite.js';
import { dansBatiment, dansLEau, eauIci, obstaclesPres, profondeurRue } from './rue.js';
import { hauteurSol } from './sols.js';
import { PEIGNABLES, PEINTURES, PRIX_PEINTURE, actions, appelerZem, asseoir, asseoirSur, choisir, couleurValide, entrerMonde, garerSonVehicule, gps, pointDeRoute, initTrajets, majTrajets, peindreSonVehicule, peintureDe, prixZem, quitterMonde, reprendreVehicule, T, vehiculeDe, vehiculeGareDe, volerVehicule, lacherVehiculeVole } from './trajets.js';
import { dansCirculation } from './trafic.js';
import { creerAvion, etatVol, obstacleAvions, poserAvion, retirerAvion } from './vol.js';
import { A_VENDRE, LOGEMENTS, acheterVehicule, ouvertAu, vehiculeLoue, alerteDuJour, assurerVie, bonjourDuJour, depenser, ecrire as ecrireVie, HEURES_VELO, LOCATION_VELO, louerMoto, louerVelo, majVie, prechargerVie, rendreLocation, rendreVie, sauverVie, signaler as signalerVie, surAnnonce, VIE, vitesseFaim } from './vie.js';
const ecrireModele = modele => ecrireVie({ modele });
import { assoirApprenti, basculerPause, finirJournee, menuTravail, reprendreJournee } from './metiers.js';
import { actionsCommerces, corpsCommerces, entrerCommerces, genteCommerces, initCommerces, lieuxCommerces, listeCommerces, majCommerces, quitterCommerces, sauverCommerces } from './commerces.js';
import { majAmbianceSalon } from './ambiance-salon.js';
import { afficherChapitres, entrerChapitres, initChapitres, majChapitres, quitterChapitres } from './chapitres.js';
import { entrerJournee, initJournee, majJournee, quitterJournee, serieActuelle, visitesVoulues } from './journee.js';
import { fortune, rangDe, titreRang } from './echelle.js';
import { entrerDeco, initDeco, majDeco, quitterDeco, surAllerChezMoi } from './deco.js';
import { entrerAlbum, initAlbum, majAlbum, quitterAlbum } from './album.js';
import { entrerTresor, initTresor, majTresor, quitterTresor } from './tresor.js';
import { entrerEpargne, initEpargne, majEpargne, quitterEpargne } from './epargne.js';
import { entrerAdji, initAdji, majAdji, quitterAdji } from './adji.js';
import { basculerCarte, initCarteSalon, majCarteSalon, montrerDestination, quitterCarteSalon } from './carte-salon.js';
import { ouEstCe, texteOu } from './recherche.js';
import { TENUES, choixGenre, estFemme, grilleTenues, initGarderobe, modeleActuel, ouvrirGarderobe, prechargerVignettes } from './garderobe.js';
import { AUDIO, audioCtx, moteurMaj, son } from './audio.js';
import { taire } from './voix.js';
import { camera, canvas, controls, scene } from './scene.js';
import { filtrer } from './moderation.js';
import { actionsLancePierre, cameraTir, fovTir, initLancePierre, majLancePierre, tirEnCours } from './lancepierre.js';
import { actionsCourseVelo, courseVeloEnCours, initCourseVelo, majCourseVelo } from './course-velo.js';
import { STICKERS, elementSticker, stickerDe, texteSticker, toileSticker } from './stickers.js';
import { SIEGES as SIEGES_MAQUIS, actionsFauxFrere, initFauxFrere, majFauxFrere, quitterFauxFrere } from './fauxfrere.js';
import { SAISIE } from './saisie.js';
import { fermerFenetreDuDessus } from './manette.js';
import { initRecharge, proposerRecharge, verifierRecharges } from './recharge.js';
import { plusTard } from './telechargements.js';
import { annonce as annonceVillage, entrerVillage, initVillage, majVillage, prechargerVillage, quitterVillage } from './village.js';
import { ENTREE_VILLAGE, ESPACES as ESPACES_VILLAGE, VENIR, VILLAGE_ACTIF } from './village-plan.js';
import { initJeuxVillage, ouvrirJeux, quitterJeuxVillage, surMessageJeu } from './village-jeux.js';
import { actionsVillageGens, initVillageGens, majVillageGens, quitterVillageGens, voituresDuVillage } from './village-gens.js';
import { actionsVoleur, initVoleur, majVoleur, quitterVoleur } from './voleur.js';
import { actionsFavi, demanderFavi, entrerFavi, faviActif, faviBandeau, faviBloque, faviDemande, initFavi, majFavi, quitterFavi } from './favi.js';

// ---------- Salon entre amis : se retrouver dans Cotonou ----------
// Jusqu'à 8 amis dans la même ville : chacun se promène à pied avec son personnage, voit les autres,
// discute (chat et bulles au-dessus des têtes), salue, danse, rit, s'assoit, et propose d'aller ensemble
// à l'Amazone, à la Haie Vive, à la plage ou au siège de Moov, ou en avion jusqu'à Ouidah (vol.js). On invite
// ses amis par un lien (WhatsApp).
// En ligne : Firebase Realtime Database du projet zem-run-cotonou, connexion anonyme, règles dans
// database.rules.json. Avec ?salon-local dans l'adresse, les onglets du même navigateur se relient sans
// serveur (BroadcastChannel) : c'est le mode de test.

// Huit par ville : on n'y croisait presque jamais personne, alors que c'est tout l'intérêt (« 30 personnes pour
// la même map », « même sans inviter d'amis, il faut que je voie d'autres personnes : il faut remplir le jeu »).
// Trente, donc, avec deux garde-fous plus bas : on n'envoie pas sa position plus souvent parce qu'on est plus
// nombreux, et on ne dessine que ceux qui sont assez près pour être autre chose qu'un point.
const MAX = 30, ENVOI = .2, VU = LITE ? 90 : 160, LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CLE = 'cotonou3d.salon';
// La ville publique : on y entre sans invitation, au lieu d'un code que l'on s'envoie entre amis. Ces codes-là
// sont connus d'avance et les mêmes pour tout le monde. On remplit la première ville qui a de la place, dans
// l'ordre : mieux vaut huit personnes dans une ville que une personne dans huit villes. Douze villes de 8 font
// 96 places, à peu près la limite du plan gratuit de Firebase (100 connexions en même temps).
const PUBLICS = ['VILLEA', 'VILLEB', 'VILLEC', 'VILLED', 'VILLEE', 'VILLEF', 'VILLEG', 'VILLEH', 'VILLEJ', 'VILLEK', 'VILLEM', 'VILLEN'];
const GESTES = [['salut', 'Saluer'], ['danse1', 'Danser'], ['rire', 'Rire'], ['assis', 'S’asseoir'], ['telephone', 'Téléphoner']];
const ANIMS = new Set(['idle', 'marche', 'parle', ...GESTES.map(g => g[0])]);
const PHRASES = ['Salut !', 'Ça va ?', 'On y va !', 'On mange où ?', 'Attends-moi !', 'Trop bien ici', 'Viens voir !', 'Merci !', 'À plus !'];
// Lieux de rendez-vous : id dans PLACES, nom dans le menu, « je vais … », décalage du point d'arrivée (mètres,
// x vers l'est, z vers le sud) et direction du regard (0 = vers le sud). Toujours dans un espace dégagé : la
// caméra se tient 7 m derrière. Haie Vive : rue Les Cocotiers, celle des maquis (Le Lambi's, Cordon Bleu…).
const LIEUX = [['maison', 'Chez moi', 'chez moi', 0, 0, 0], ...(VILLAGE_ACTIF ? [['village', 'Le Village de l’innovation (Palais des Congrès)', 'au Village de l’innovation', 0, 0, 0]] : []), ['station', 'Station-service la plus proche', 'faire le plein', 0, 0, 0], ['garage', 'Garage le plus proche (mécanicien)', 'au garage', 0, 0, 0], ['amazone', 'Esplanade de l’Amazone', 'à l’esplanade de l’Amazone', 0, -62, 0], ['dome', 'Le Dôme du Sofitel (La Nuit Kutɔnu Vibes)', 'au Dôme du Sofitel', 0, 0, 0, 'dome-sofitel'], ['caicai', 'RideCorniche (location de vélos)', 'chez RideCorniche', 0, 0, 0], ...STATIONS_RC.map(S => [S.id, S.nom, S.dit, 0, 0, 0]), ['cathedrale', 'Cathédrale Notre-Dame (Ganhi)', 'à la cathédrale Notre-Dame', -32, 2, 1.41, 'cathedrale'], ['zongo', 'Mosquée de Zongo', 'à la mosquée de Zongo', 0, 0, 0, 'mosquee-zongo'], ['ganhi', 'Marché Ganhi', 'au marché Ganhi', 0, 10, Math.PI], ['akpakpa', 'Église Sainte-Trinité (Akpakpa)', 'à l’église Sainte-Trinité d’Akpakpa', 0, 0, 0], ['eya', 'Centre EYA (Akpakpa)', 'au Centre EYA', 11.5, 26.2, -2.8], ['sobebra', 'La Béninoise (SOBEBRA, PK 2,5)', 'à la SOBEBRA', 0, 0, 0, 'sobebra-visite'], ['hotel8janvier', 'Hôtel 8 Janvier (Missessin)', 'à l’Hôtel 8 Janvier', 0, 0, 0, 'hotel-8-janvier'], ['superu', 'Super U Akpakpa (supermarché)', 'au Super U d’Akpakpa', 0, 0, 0, 'super-u'], ['cite', 'Cité ministérielle (food court)', 'au food court de la Cité ministérielle', 0, 0, 0, 'cite-foodcourt'], ['haievive', 'Haie Vive (rue des maquis)', 'à la Haie Vive', -65, -153, Math.PI / 2], ['fidjrosse', 'Plage de Fidjrossè', 'à la plage de Fidjrossè', 0, 0, 0], ['moov', 'Siège de Moov Africa', 'au siège de Moov', 5, -22, 0], ['aeroport', 'Aéroport (vols pour Ouidah)', 'à l’aéroport', 0, 0, 0, 'aeroport-hall'], ['porte', 'Porte du Non-Retour (Ouidah)', 'à la Porte du Non-Retour, à Ouidah', 0, -30, 0], ['basilique-ouidah', 'Basilique de Ouidah', 'à la basilique de Ouidah', 0, 0, -2.855], ['temple-pythons', 'Temple des Pythons (Ouidah)', 'au Temple des Pythons, à Ouidah', 0, 0, .395], ['chacha', 'Place Chacha (Ouidah)', 'à la place Chacha, à Ouidah', -3, 14, 2.93], ['fort-ouidah', 'Fort portugais (Ouidah)', 'au fort portugais de Ouidah', 0, 0, .616], ['zinsou', 'Villa Ajavon, Fondation Zinsou (Ouidah)', 'à la villa Ajavon, à Ouidah', 0, 0, -3.003], ['kpasse', 'Forêt sacrée de Kpassè (Ouidah)', 'à la forêt sacrée de Kpassè, à Ouidah', 0, 0, -2.902], ['arbre-oubli', 'Arbre de l’Oubli (Route des Esclaves)', 'à l’Arbre de l’Oubli, sur la Route des Esclaves', 0, 0, 1.713], ['zomachi', 'Mémorial Zomachi (Zoungbodji)', 'au mémorial Zomachi, à Zoungbodji', 0, 0, -1.616], ['zoungbodji', 'Mémorial de Zoungbodji (fosse commune)', 'au mémorial de Zoungbodji', 0, 0, 0], ['arbre-retour', 'Arbre du Retour (Zoungbodji)', 'à l’Arbre du Retour, à Zoungbodji', 0, 0, 2.99], ['salle-jeux', 'Salle de jeux (jeux des créateurs)', VILLAGE_ACTIF ? 'à la salle de jeux, à côté du Village' : 'à la salle de jeux de Haie Vive', 0, 0, 0, 'salle-jeux']]; // 7e : intérieur dont on arrive devant la porte
const ACTION_DE = { porte: 0, action2: 1, action3: 2 }; // les touches des trois boutons d'action (E, R, F)
const CLAVIER = { KeyM: 'carte', KeyV: 'vue', KeyE: 'porte', KeyR: 'action2', KeyF: 'action3', ArrowUp: 'avant', KeyW: 'avant', ArrowDown: 'arriere', KeyS: 'arriere', ArrowLeft: 'gauche', KeyA: 'gauche', ArrowRight: 'droite', KeyD: 'droite', ShiftLeft: 'court', ShiftRight: 'court' }; // touches physiques : WASD en QWERTY = ZQSD en AZERTY

const S = { orbite: 0, orbiteT: 0, actif: false, public: false, balade: null, local: false, vueReelle: false, nonLus: 0, pad: null, tangage: .4, vue: 0, lieu: null, y: 0, devant: null, canal: null, code: '', nom: '', modele: 't:top-f', moi: null, bulle: null, bulleFin: 0, x: 0, z: 0, cap: 0, anim: 'idle', geste: 'idle', gesteFin: 0, touches: new Set(), joy: null, glisse: null, envoi: 0, depuis: 0, dernier: '', dist: 7, saut: false, minDist: 20, bras: 1, autres: new Map(), vus: new Set() };
export const salonActif = () => S.actif;
/** Pour le casque VR (casque-vr.js) : le joueur, quand on est dans Vivre à Cotonou. */
export const joueurSalon = () => (S.actif ? S : null);
export const pieceDuSalon = () => S.actif ? S.lieu : null; // la pièce où l'on est (main.js n'y dessine que ses abords)
const cible = new THREE.Vector3(), voulue = new THREE.Vector3();
const r2 = v => Math.round(v * 100) / 100;
const nettoyer = (t, n) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const graine = id => { let h = 0; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % 100000; };
const codeAleatoire = () => Array.from({ length: 6 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');
const statut = (t, ton = '') => { const el = $('#slEtat'); if (!el) return; el.hidden = !t; el.textContent = t || ''; el.className = `ev-etat ${ton}`; };
const attendre = ms => new Promise(r => setTimeout(r, ms));

// ---------- Connexion : Firebase, ou les onglets du même navigateur (mode test) ----------
// Une connexion : { id, envoyer(etat), dire(message), quitter() } ; R.etat(id, etat | null), R.message(m).
function canalLocal(code, R) {
  const id = Math.random().toString(36).slice(2, 10), bc = new BroadcastChannel(`zemrun-salon-${code}`), vus = new Map();
  R.id = id;
  bc.onmessage = ({ data: d }) => {
    if (!d || d.id === id) return;
    if (d.type === 'etat') { vus.set(d.id, performance.now()); R.etat(d.id, d.etat); }
    else if (d.type === 'part') { vus.delete(d.id); R.etat(d.id, null); }
    else if (d.type === 'msg') R.message(d.msg);
  };
  const veille = setInterval(() => { const t = performance.now(); for (const [k, v] of vus) if (t - v > 6000) { vus.delete(k); R.etat(k, null); } }, 2000);
  return {
    id, envoyer: etat => bc.postMessage({ type: 'etat', id, etat }),
    dire: msg => { const m = { ...msg, u: id, t: Date.now(), cle: `${id}-${Date.now()}` }; bc.postMessage({ type: 'msg', id, msg: m }); R.message(m); },
    quitter: () => { bc.postMessage({ type: 'part', id }); clearInterval(veille); bc.close(); },
  };
}
async function canalFirebase(code, R) {
  const { d, db } = await firebase(), user = await joueur();
  R.id = user.uid;
  const base = d.ref(db, `zem_salons/${code}`), joueurs = d.child(base, 'joueurs'), moi = d.child(joueurs, user.uid), msgs = d.child(base, 'messages');
  const deja = await d.get(joueurs);
  if (deja.size >= MAX && !deja.hasChild(user.uid)) throw Object.assign(new Error('complet'), { code: 'complet' });
  await d.onDisconnect(moi).remove(); // téléphone éteint, 4G coupée : on disparaît du salon tout seul
  const autre = f => s => { if (s.key !== user.uid) f(s); };
  const off = [
    // Revenu après une coupure (4G, téléphone en veille) : « me retirer si je pars » ne vaut que pour une connexion, le
    // serveur l'oublie ensuite. On le redemande à chaque reconnexion, sinon on restait dans la ville après avoir fermé l'appli.
    d.onValue(d.ref(db, '.info/connected'), s => { if (s.val() === true) d.onDisconnect(moi).remove().catch(() => { }); }),
    d.onChildAdded(joueurs, autre(s => R.etat(s.key, s.val()))),
    d.onChildChanged(joueurs, autre(s => R.etat(s.key, s.val()))),
    d.onChildRemoved(joueurs, s => R.etat(s.key, null)),
    d.onChildAdded(d.query(msgs, d.limitToLast(30)), s => R.message({ ...s.val(), cle: s.key })),
  ];
  return {
    id: user.uid,
    envoyer: etat => d.set(moi, etat).catch(() => { }),
    dire: msg => d.push(msgs, { ...msg, u: user.uid, t: d.serverTimestamp() }).catch(() => ligne('Message non envoyé : vérifie ta connexion.')),
    quitter: () => { off.forEach(f => f()); d.onDisconnect(moi).cancel().catch(() => { }); d.remove(moi).catch(() => { }); },
  };
}
/** La première ville publique où il reste une place. Les villes déjà pleines à notre arrivée sont passées. */
async function villeLibre(pleines = []) {
  if (S.local) return PUBLICS[0];
  const { d, db } = await firebase(); await joueur();
  for (const code of PUBLICS) {
    if (pleines.includes(code)) continue;
    try { if ((await d.get(d.ref(db, `zem_salons/${code}/joueurs`))).size < MAX) return code; }
    catch { return code; } // on n'a pas pu compter : on tente quand même, canalFirebase refusera si c'est plein
  }
  return null;
}
function erreur(e) {
  const c = e?.code || '';
  if (c === 'complet') return `Ce salon est complet (${MAX} amis au maximum).`;
  if (/operation-not-allowed|admin-restricted/.test(c)) return 'Le salon en ligne n’est pas encore activé (connexion anonyme Firebase).';
  if (/network|unavailable/.test(c) || !navigator.onLine) return 'Pas de connexion internet : réessaie dans un instant.';
  if (/permission|PERMISSION_DENIED/i.test(c + e?.message)) return 'Le salon en ligne n’est pas encore prêt (base Firebase).';
  return `Connexion impossible (${c || e?.message || 'erreur'}).`;
}

// ---------- Personnages ----------
async function creerAvatar(modele, i) {
  for (let k = 0; k < 6 && !personnagesPrets(); k++) await attendre(250); // les modèles se chargent en tâche de fond : pas plus d'une seconde et demie, le personnage animé remplacera le dessiné à son arrivée
  let id = modele;
  if (id.startsWith('t:')) { id = id.slice(2); if (!(await chargerTenue(id))) id = 'jeune'; } // tenue de la boutique de mode
  const g = personnage3d(i, { role: id }) || personnage3d(i) || personne(i);
  g.userData.jouer ??= () => { };
  return g;
}
// L'histoire du Favi (favi.js) : on y est Koffi. Le temps de l'histoire seulement : rien n'est enregistré (ni ici ni dans la vie),
// et null rend la tenue choisie.
async function incarner(role) {
  if (!S.actif) return;
  S.etiqT = 0; // l'étiquette se refait : le titre s'accorde à Koffi, puis de nouveau à soi
  if (!role) { if (S.incarne) { S.incarne = null; porter(S.modele, true); } return; }
  if (S.incarne === role) return;
  const g = personnage3d(graine(S.canal?.id || S.nom), { role }); if (!g || g.userData.modele !== role) { g?.userData.liberer?.(); return; }
  S.incarne = role; g.userData.jouer ??= () => { }; preterCourse(role); // tenir la flèche fait courir : la course d'une tenue
  if (S.moi) { retirerBulle(S); scene.remove(S.moi); S.moi.userData.liberer?.(); }
  g.position.set(S.x, S.y, S.z); g.rotation.y = S.cap; g.visible = S.moi?.visible ?? true;
  S.moi = S.g = g; poserMonEtiquette(g); scene.add(g);
}
// Son nom en jaune, celui d'un ami venu avec soi (son lien, ou le nôtre) en vert : dans une ville de trente,
// on le repère d'un coup d'œil.
// Dessous, en plus petit (`sous`) : son titre à Cotonou et sa série de journées réussies (echelle.js, journee.js), ce que
// les autres voient de sa réussite, comme sur Lagos Life.
function etiquette(texte, moi = false, ami = false, sous = '') {
  const h = sous ? 100 : 72, cv = document.createElement('canvas'); cv.width = 320; cv.height = h; const c = cv.getContext('2d');
  const NOM = '700 30px system-ui, sans-serif', SOUS = '600 23px system-ui, sans-serif';
  c.font = NOM; let w = c.measureText(texte).width; if (sous) { c.font = SOUS; w = Math.max(w, c.measureText(sous).width); } w = Math.min(300, w + 44);
  c.fillStyle = moi ? '#f2b705' : ami ? '#1a7d52' : 'rgba(20, 24, 32, .84)'; c.beginPath(); c.roundRect(160 - w / 2, 8, w, h - 18, 27); c.fill();
  c.fillStyle = moi ? '#17130c' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = NOM; c.fillText(texte, 160, sous ? 33 : 36);
  if (sous) { c.font = SOUS; c.globalAlpha = .82; c.fillText(sous, 160, 66, 290); c.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  // Taille fixe à l'écran (comme dans les jeux) : lisible de loin, pas envahissant de près ni sur un téléphone en hauteur.
  // Ancrée par le bas (center), juste au-dessus du crâne : centrée à 36 cm, elle flottait loin de la tête vue de près et la couvrait vue de haut.
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false })); s.scale.set(.145, .033 * h / 72, 1); s.center.set(.5, .05 * 72 / h); s.position.y = .08; s.renderOrder = 30; return s;
}
const oterEtiquette = s => { if (!s) return; s.parent?.remove(s); s.material.map.dispose(); s.material.dispose(); };
/** Le titre et la série sous un nom ; rien pour un joueur d'avant ces champs (ti : barreau de l'échelle, sr : série). */
const sousTitre = (ti, sr, femme) => (typeof ti === 'number' ? `${titreRang(ti, femme)}${sr > 0 ? ` · 🔥${sr | 0}` : ''}` : '');
function poserMonEtiquette(g) { S.etiqMoi = etiquette(S.nom, true, false, S.sousMoi || ''); g.userData.tete.add(S.etiqMoi); }
/** Mon titre ou ma série a changé : mon étiquette est redessinée (toutes les deux secondes au plus). */
function majMonEtiquette(dt) {
  S.etiqT = (S.etiqT || 0) - dt; if (S.etiqT > 0 || !S.moi) return; S.etiqT = 2;
  const sous = VIE.data ? sousTitre(rangDe(fortune()), serieActuelle(), S.incarne ? false : VIE.femme) : ''; // dans l'histoire, on est Koffi : « Nouveau venu »
  if (sous === (S.sousMoi || '')) return;
  S.sousMoi = sous; oterEtiquette(S.etiqMoi); poserMonEtiquette(S.moi);
}
// Bulle de discussion au-dessus de la tête, six secondes ; un sticker s'y montre tel quel, sans la bulle.
function bulle(qui, texte, st = null) {
  if (!qui.g) return;
  retirerBulle(qui);
  if (st) {
    const t = new THREE.CanvasTexture(toileSticker(st)); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false })); s.scale.set(.15, .15 * 300 / 320, 1); s.center.set(.5, 0); s.position.y = .62; s.renderOrder = 31;
    qui.g.userData.tete.add(s); qui.bulle = s; qui.bulleFin = performance.now() + 6000; return;
  }
  const mots = nettoyer(texte, 90).split(' '), lignes = ['']; for (const m of mots) { const l = lignes[lignes.length - 1]; if ((l + ' ' + m).trim().length > 28 && l) { if (lignes.length === 3) break; lignes.push(m); } else lignes[lignes.length - 1] = (l + ' ' + m).trim(); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64 + 48 * lignes.length; const c = cv.getContext('2d');
  c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(8, 8, 496, cv.height - 30, 28); c.fill();
  c.beginPath(); c.moveTo(236, cv.height - 23); c.lineTo(256, cv.height - 4); c.lineTo(276, cv.height - 23); c.fill();
  c.fillStyle = '#1f1b16'; c.font = '600 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  lignes.forEach((l, k) => c.fillText(l, 256, 44 + k * 48));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false })); s.scale.set(.26, .26 * cv.height / 512, 1); s.center.set(.5, 0); s.position.y = .62; s.renderOrder = 31; // posée au-dessus du nom
  qui.g.userData.tete.add(s); qui.bulle = s; qui.bulleFin = performance.now() + 6000;
}
function retirerBulle(qui) { if (!qui.bulle) return; qui.bulle.parent?.remove(qui.bulle); qui.bulle.material.map.dispose(); qui.bulle.material.dispose(); qui.bulle = null; }
function retirer(A) { if (A.g) { retirerBulle(A); scene.remove(A.g); A.g.userData.liberer?.(); A.g = null; } retirerAvion(A.avion); A.avion = null; }
/** Il quitte la ville : lui, et ses véhicules (celui qu'il conduisait restait sur la route après son départ). */
function oublier(A) { retirer(A); vehiculeDe(A, null); vehiculeGareDe(A, null); }

// ---------- Les autres joueurs ----------
// Le personnage d'un autre est une femme ou un homme : les phrases du jeu s'accordent (« arrivée », « la retrouver »).
// Chaque phrase s'écrit en entier dans les deux genres : la version anglaise traduit des phrases, pas « la » ou « il ».
const elle = A => estFemme(nettoyer(A?.etat?.m, 40) || A?.modele || 'jeune');
const accord = (A, f, h) => (elle(A) ? f : h);
/** Un ami : quelqu'un venu par notre lien, ou dont on a suivi le lien ; dans un salon privé, tout le monde. */
const estAmi = A => !S.public || !!A.ami;
function majEtiquette(A) { if (!A.g) return; oterEtiquette(A.etiquette); A.etiquette = etiquette(A.nom, false, S.public && A.ami, A.sous || ''); A.g.userData.tete.add(A.etiquette); }
function surEtat(id, e) {
  let A = S.autres.get(id);
  if (!e) { if (A) { if (S.appel?.avec === id) { ligne(`${A.nom || 'Ton correspondant'} a quitté la ville : l’appel est coupé.`); finAppel(); } oublier(A); S.autres.delete(id); majListe(); if (A.nom) ligne(S.public ? `${A.nom} a quitté la ville.` : `${A.nom} a quitté le salon.`); } return; }
  if (typeof e.x !== 'number' || typeof e.z !== 'number') return;
  if (!A) { A = { id, x: e.x, z: e.z, cap: e.h || 0, nom: '', modele: '', g: null, enCours: false, bulle: null, bulleFin: 0, ami: id === S.inviteur }; S.autres.set(id, A); }
  const avant = A.etat?.sur; A.etat = e;
  const nom = filtrer(nettoyer(e.n, 16)) || 'Ami';
  // Venu par notre lien : on le sait tout de suite, et on sait où il arrive (à côté de nous, voir rejoindre()).
  const parMonLien = !!e.inv && e.inv === S.R?.id && !A.ami;
  if (parMonLien) A.ami = true;
  if (nom !== A.nom || parMonLien) {
    const nouveau = !A.nom; A.nom = nom; majEtiquette(A); majListe();
    if (parMonLien) { // il vient d'arriver à côté de nous (ou devant notre porte), sauf si l'on n'a pas pu nous trouver
      son('piece');
      const ici = S.lieu?.prive ? arriveeDehors(S.lieu) : S, pres = Math.hypot(e.x - ici.x, e.z - ici.z) < 12;
      ligne(!pres ? `${nom} a suivi ton lien et arrive en ville. « Aller » → « Retrouver ${nom} ».`
        : S.lieu?.prive ? `${nom} ${accord(A, 'a suivi ton lien : elle t’attend devant ta porte. Sors la retrouver !', 'a suivi ton lien : il t’attend devant ta porte. Sors le retrouver !')}`
        : `${nom} ${accord(A, 'a suivi ton lien : la voilà à côté de toi !', 'a suivi ton lien : le voilà à côté de toi !')}`);
    }
    else if (nouveau) ligne(S.public ? `${nom} ${accord(A, 'est arrivée en ville.', 'est arrivé en ville.')}` : `${nom} ${accord(A, 'est arrivée dans le salon.', 'est arrivé dans le salon.')}`);
    // Celui dont on a suivi le lien n'était pas là à notre arrivée (parti envoyer le lien sur WhatsApp, son
    // navigateur en veille) : dès qu'il revient, on propose de le rejoindre.
    if (nouveau && id === S.inviteur && S.actif && !S.aRejoint) { S.aRejoint = true; choisir(`${nom} est en ville`, [{ texte: `Rejoindre ${nom}`, sous: 'Tu arrives juste à côté', f: () => retrouver(A) }], { annuler: 'Plus tard' }); }
  }
  const sous = sousTitre(e.ti, e.sr, elle(A)); if (sous !== (A.sous || '')) { A.sous = sous; majEtiquette(A); }
  const moi = S.R?.id; if (moi && (e.sur === moi) !== (avant === moi)) ligne(e.sur !== moi ? `${nom} descend.` : T.mode === 'conduit' ? `${nom} monte avec toi : roule, tu l’emmènes.` : `${nom} s’installe dans ${T.veh?.D.cache ? 'ta voiture' : 'ton véhicule'} : prends le volant, tu l’emmènes.`);
  if (e.m !== A.modele && !A.enCours) habiller(A);
}
async function habiller(A) {
  A.enCours = true; const m = nettoyer(A.etat.m, 40) || 'jeune';
  const g = await creerAvatar(m, graine(A.id));
  A.enCours = false;
  if (!S.actif || S.autres.get(A.id) !== A) { g.userData.liberer?.(); return; }
  retirer(A); A.g = g; A.modele = m; g.position.set(A.x, 0, A.z); g.rotation.y = A.cap; scene.add(g);
  A.etiquette = null; majEtiquette(A);
  if (A.etat.m !== m) habiller(A); // il a changé de personnage entre-temps
}
function majListe() {
  const el = $('#slNb'); if (!el) return;
  const autres = [...S.autres.values()].filter(A => A.nom), amis = autres.filter(estAmi).map(A => A.nom);
  if (!S.public) el.textContent = amis.length ? `Avec ${amis.join(', ')}` : 'Personne d’autre pour l’instant : invite tes amis';
  else if (!autres.length) el.textContent = 'Personne d’autre pour l’instant';
  else el.textContent = `${amis.length ? `Avec ${amis.join(', ')} · ` : ''}${autres.length + 1} personnes en ville`;
}

/** « Aller » (tuile du menu) : le zém qu'on hèle, les lieux et ses commerces. Chaque lieu dit combien de gens
 *  sont déjà sur place — on va là où il y a du monde. « Chez moi » et « Station-service » sont propres à chacun,
 *  on ne les compte pas. */
function menuAller() {
  const gens = S.public ? [...S.autres.values()].map(A => A.etat).filter(e => e && typeof e.x === 'number' && !e.fv) : []; // pas ceux qui sont dans l'histoire
  const options = [];
  // Ses amis d'abord : « Retrouver Aïcha », où qu'elle soit. Pas les inconnus de la ville publique.
  for (const A of S.autres.values()) {
    const e = A.etat; if (!estAmi(A) || !e || !A.nom) continue;
    const m = Math.hypot(e.x - S.x, e.z - S.z), loin = m < 30 ? 'Juste à côté' : m < 950 ? `${Math.round(m / 50) * 50} m d’ici` : `${(m / 1000).toFixed(1).replace('.', ',')} km d’ici`;
    const ou = e.vh === 'avion' ? accord(A, 'En avion : attends qu’elle atterrisse', 'En avion : attends qu’il atterrisse') : e.i?.includes('~') ? accord(A, 'Chez elle', 'Chez lui') : e.i ? `Dans ${INTERIEURS.get(e.i)?.nom || 'un lieu'}` : S.lieu ? '' : loin;
    options.push({ texte: `Retrouver ${A.nom}`, sous: e.fv ? accord(A, 'Dans l’histoire du Favi : attends qu’elle en sorte', 'Dans l’histoire du Favi : attends qu’il en sorte') : ou, desactive: e.vh === 'avion' || !!e.fv, f: () => retrouver(A) });
  }
  // « Héler un zém » : pas quand on roule déjà, ni à l'intérieur, ni quand on est soi-même zémidjan ou taximan en service.
  if (T.mode === 'pied' && !S.lieu && VIE.service !== 'zem' && VIE.service !== 'taxi') options.push({ texte: 'Héler un zém', sous: 'Il vient te chercher, tu négocies le prix', f: helerZem });
  for (const L of LIEUX) {
    const d = L[0] === 'maison' || L[0] === 'station' ? null : destination(L);
    const n = d ? gens.filter(e => Math.hypot(e.x - d[0], e.z - d[1]) < 70).length : 0;
    options.push({ texte: L[1], sous: n === 0 ? '' : n === 1 ? '1 personne sur place' : `${n} personnes sur place`, f: () => aller(L[0]) });
  }
  for (const c of lieuxCommerces()) options.push({ texte: c.nom, sous: 'Mon commerce', f: () => aller(c.id) });
  choisir('Aller…', options);
}

// ---------- Retrouver un ami ----------
const VEHICULES = ['moto', 'voiture', 'taxi', 'zem', 'tokpa', 'velo', 'citadine', 'bolide', 'roadster', 'jetour', 'berline', 'supercar', 'suv', 'pickup'];
/** « à côté d'Aïcha », « à côté de Kossi ». */
const deNom = n => (/^[aeiouyàâäéèêëîïôöùûü]/i.test(n) ? `d’${n}` : `de ${n}`);
/**
 * Se place à côté d'un ami, où qu'il soit : dehors à un pas de lui (à côté de son véhicule s'il conduit, pour
 * monter avec lui), dans la même salle s'il est dans un lieu public, devant sa porte s'il est chez lui. Rend la
 * phrase à écrire dans le fil, ou null si on ne peut pas le rejoindre (en avion, ou chez lui sans adresse connue).
 * C'est tout l'intérêt du lien d'invitation : avant, on se réveillait chacun chez soi, à des kilomètres l'un de
 * l'autre, sans savoir où était l'autre (« entrer en ville et être avec son amie, l'expérience n'y est pas »,
 * Murielle, 26/10).
 */
function rejoindre(A) {
  const e = A.etat; if (!e || e.vh === 'avion' || T.mode !== 'pied') return null;
  let texte;
  if (e.i?.includes('~')) { // chez lui : on l'attend devant sa porte (l'adresse vient avec sa position, voir « po »)
    if (!Array.isArray(e.po)) return null;
    if (S.lieu) dehors(false);
    S.x = e.po[0] + (Math.random() - .5) * 1.5; S.z = e.po[1] + (Math.random() - .5) * 1.5; S.y = 0; S.cap = e.po[2] || 0;
    texte = `${A.nom} ${accord(A, 'est encore chez elle : tu l’attends devant sa porte.', 'est encore chez lui : tu l’attends devant sa porte.')}`;
  } else if (e.i) { // dans un lieu public : la même salle, un pas devant lui, du côté de l'entrée
    const I = INTERIEURS.get(e.i); if (!I) return null;
    if (S.lieu !== I) { if (S.lieu) dehors(false); dedans(I, false); }
    const a = arriveeDedans(I), d = Math.hypot(a.x - e.x, a.z - e.z) || 1;
    [S.x, S.z] = limiter(I, e.x + (a.x - e.x) / d * .9, e.z + (a.z - e.z) / d * .9); S.y = typeof e.y === 'number' ? e.y : a.y;
    texte = `Te voilà avec ${A.nom}, dans ${I.nom}.`;
  } else { // dehors : sur le côté (de son véhicule s'il en a un), là où il n'y a pas de mur
    if (S.lieu) dehors(false);
    const veh = VEHICULES.includes(e.vh), r = veh ? 2.4 : 1.3, h = e.h || 0;
    const essais = [Math.PI / 2, -Math.PI / 2, Math.PI, 0, 3 * Math.PI / 4, -3 * Math.PI / 4].map(k => [e.x + Math.sin(h + k) * r, e.z + Math.cos(h + k) * r]);
    [S.x, S.z] = essais.find(([x, z]) => !dansBatiment(x, z)) || essais[0]; S.y = 0;
    texte = veh ? `Te voilà à côté ${deNom(A.nom)}. ${accord(A, 'Approche-toi de son véhicule pour monter avec elle.', 'Approche-toi de son véhicule pour monter avec lui.')}` : `Te voilà à côté ${deNom(A.nom)} !`;
  }
  if (!e.i?.includes('~')) S.cap = Math.atan2(e.x - S.x, e.z - S.z); // face à lui
  if (S.gradin) { S.gradin = null; retirerVoisins(); }
  retirerTabouret(); retirerRuban(T.gps?.m); T.gps = null;
  S.saut = true; S.geste = 'idle';
  return texte;
}
/** « Aller » → « Retrouver Aïcha » : gratuit, c'est un ami. Au volant, le GPS mène jusqu'à lui. */
function retrouver(A) {
  const e = A.etat; if (!e || !S.autres.has(A.id)) return;
  if (T.mode === 'conduit') { if (!e.i) gps(e.x, e.z, A.nom); else ligne(`${A.nom} ${accord(A, 'est à l’intérieur : gare-toi et descends pour la retrouver.', 'est à l’intérieur : gare-toi et descends pour le retrouver.')}`); return; }
  if (T.mode !== 'pied') { ligne('Termine d’abord ton trajet.'); return; }
  if (!e.i && !S.lieu && Math.hypot(e.x - S.x, e.z - S.z) < 6) { ligne(`${A.nom} est juste là.`); return; }
  const t = rejoindre(A);
  ligne(t || (e.vh === 'avion' ? `${A.nom} ${accord(A, 'est en avion : attends qu’elle atterrisse.', 'est en avion : attends qu’il atterrisse.')}` : `Impossible de rejoindre ${A.nom} pour l’instant.`));
}
/** Attend la position d'un ami (`id`), ou de n'importe qui dans un salon privé (`id` vide), `ms` au plus. */
async function chercherAmi(id, ms) {
  for (const fin = performance.now() + ms; performance.now() < fin; await attendre(150)) {
    const A = id ? S.autres.get(id) : [...S.autres.values()].find(B => B.etat && B.nom);
    if (A?.etat) return A;
  }
  return null;
}

// ---------- Chat ----------
function ligne(texte, { nom = '', lieu = null, pos = null, moi = false, u = '' } = {}) {
  const ol = $('#slMessages'); if (!ol) return;
  const li = document.createElement('li'); li.className = nom ? (moi ? 'moi' : '') : 'systeme';
  if (nom) {
    const b = document.createElement('b'); b.textContent = nom; li.append(b, ' ');
    if (u && !moi) { b.className = 'sl-qui'; b.tabIndex = 0; b.title = `${nom} : ne plus voir ses messages`; b.addEventListener('click', () => proposerMuet(u, nom)); }
  }
  li.append(texte);
  if (lieu && !moi) { const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = 'Y aller'; bt.addEventListener('click', () => aller(lieu, false)); li.append(' ', bt); }
  else if (pos && !moi) { // une position partagée : la grande carte s'ouvre dessus, avec l'itinéraire
    const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = 'Y aller';
    bt.addEventListener('click', () => { if (!montrerDestination({ nom: `Là où est ${nom}`, sous: texteOu(ouEstCe(pos[0], pos[1])), x: pos[0], z: pos[1], type: 'point' })) ligne('Sors d’abord pour y aller.'); });
    li.append(' ', bt);
  }
  ol.append(li); while (ol.children.length > 40) ol.firstChild.remove();
  if (nom && !moi && !$('#slChat').classList.contains('ouvert')) { S.nonLus++; const n = $('#slNonLus'); n.textContent = S.nonLus; n.hidden = false; }
  ol.scrollTop = ol.scrollHeight;
}
function surMessage(m) {
  if (!m || S.vus.has(m.cle)) return; S.vus.add(m.cle);
  if (MUETS.has(m.u)) return;
  if (m.appel) { surAppel(m); return; } // un appel (téléphoner) : jamais dans la discussion de la ville
  if (m.vj) { surMessageJeu(m); return; } // un jeu à deux du Village de l'innovation (village-jeux.js) : non plus
  const moi = m.u === S.R?.id, texte = filtrer(nettoyer(m.txt, 140)), lieu = LIEUX.some(l => l[0] === m.lieu) ? m.lieu : null, st = stickerDe(m.st);
  const pos = Array.isArray(m.pos) && m.pos.length === 2 && m.pos.every(v => Number.isFinite(v) && Math.abs(v) < 80000) ? m.pos : null; // « Partager ma position »
  if (!texte) return;
  ligne(st ? elementSticker(st) : texte, { nom: filtrer(nettoyer(m.n, 16)) || 'Ami', lieu, pos, moi, u: m.u });
  if (typeof m.t === 'number' && Date.now() - m.t > 15000) return; // l'historique ne fait pas de bulles
  if (moi) bulle(S, texte, st); else { const A = S.autres.get(m.u); if (A) bulle(A, texte, st); }
}
function dire(texte, st = null, plus = null) { // st : l'identifiant d'un sticker (stickers.js), `texte` étant alors ce qu'il dit ; plus : { pos }
  texte = filtrer(nettoyer(texte, 140)); if (!texte || !S.canal) return;
  const t = performance.now();
  if (texte === S.dernierMsg && t - S.dernierMsgT < 30000) return; // le même message, encore et encore
  if (t - (S.dernierMsgT || 0) < 2000) { ligne('Doucement : un message toutes les deux secondes.'); return; }
  S.dernierMsg = texte; S.dernierMsgT = t;
  if (S.appel?.etat === 'en cours' && !st && !plus) { signalAppel('dit', S.appel.avec, texte); ligne(texte, { nom: `📞 ${S.nom} → ${S.appel.nom}`, moi: true }); bulle(S, texte); return; } // au téléphone : à lui seul
  S.canal.dire({ n: S.nom, txt: texte, ...(st ? { st } : {}), ...plus });
  signalerVie('message'); // les missions du jour (journee.js)
}
// « Je vais à la Haie Vive, venez ! » partait tout seul à chaque déplacement : dans la ville publique, la
// discussion en était noyée et les vrais messages des joueurs s'y perdaient (un testeur, 26/10). Il ne part plus
// qu'entre amis, dans un salon privé ; en ville, les amis ont « Aller » → « Retrouver ».
const annoncer = (txt, lieu) => { if (!S.public) S.canal?.dire({ n: S.nom, txt, lieu }); };

// ---------- Modération de la discussion ----------
// La ville est ouverte à tous. Les gros mots sont masqués à l'envoi comme à la réception (un ancien client les
// enverrait encore), on n'écrit pas plus d'un message toutes les deux secondes, et toucher le nom de quelqu'un
// permet de ne plus voir ses messages — pour soi seulement, retenu d'une partie à l'autre. Les gros mots : moderation.js.
const CLE_MUETS = 'cotonou3d.muets';
const MUETS = new Set((() => { try { return JSON.parse(localStorage.getItem(CLE_MUETS) || '[]'); } catch { return []; } })());
function proposerMuet(u, nom) {
  choisir(nom, [{ texte: 'Ne plus voir ses messages', sous: 'Pour toi seulement. Ses bulles disparaissent aussi.', f: () => {
    MUETS.add(u); try { localStorage.setItem(CLE_MUETS, JSON.stringify([...MUETS].slice(-200))); } catch { /* navigation privée */ }
    for (const b of document.querySelectorAll('#slMessages b.sl-qui')) if (b.textContent === nom) b.closest('li')?.remove();
    const A = S.autres.get(u); if (A) retirerBulle(A);
    ligne(`Tu ne verras plus les messages de ${nom}.`);
  } }], { annuler: 'Annuler' });
}
// Le tabouret en plastique qu'on posait dans la rue (retiré le 04/11 : on s'assoit seulement sur un vrai siège) ; un ancien reste, on l'enlève.
function retirerTabouret() { if (!S.tabouret) return; scene.remove(S.tabouret.g); S.tabouret.g.traverse(o => o.geometry?.dispose()); S.tabouret = null; }
// Le rond, au volant : sur le côté seul, il ne donnait que le guidon, sans gaz — à l'arrêt, la moto ne bougeait pas d'un
// centimètre (mesuré : 0 km/h, 0°), et il fallait viser en diagonale (« la moto bouge plus ou c'est dur de guider », Honey,
// 03/11). Maintenant on le pousse vers où l'on veut aller : vers le haut ou sur le côté, on avance en tournant de ce côté
// (à fond dès 60°) ; vers le bas, on freine puis on recule.
function joyConduite(j) {
  const m = Math.min(1, Math.hypot(j.x, j.y)); if (m < .12) return { av: 0, tour: 0 };
  const a = Math.atan2(j.x, j.y); // 0 : vers le haut ; positif : à droite
  return Math.abs(a) < 2.1 ? { av: m, tour: -THREE.MathUtils.clamp(a / 1.05, -1, 1) } : { av: -m, tour: -j.x };
}
function geste(nom) {
  if (nom === 'telephone') { telephoner(); return; } // ses contacts : les joueurs en ville (plus bas)
  if (nom === 'assis') { // sur la chaise libre la plus proche, un banc, une chaise de maquis ou les gradins de l'arène
    if (!S.lieu && siegeGradins(S.x, S.z)) { assoirGradins(); return; }
    const c = S.lieu && siegeProche(S.lieu, S.x, S.z), d = !S.lieu && T.mode === 'pied' && siegeDehors(S.x, S.z);
    if (c) { S.x = c.x; S.z = c.z; S.cap = c.cap; asseoir(c); } // si l'on porte une assiette, on la pose et on mange
    // Dehors, on posait son tabouret en plastique n'importe où (24/10) : on s'asseyait au milieu de la rue, sans rien
    // dessous. « Il faut rendre impossible le fait de s'asseoir quand il n'y a pas une chaise à proximité » (testeur,
    // 04/11) : seulement sur un vrai siège.
    else if (d) { asseoirDehors(d); return; }
    else { ligne(S.lieu ? 'Pas de chaise libre près de toi : approche-toi d’une table.' : 'Pas de chaise ici : approche-toi d’un banc ou d’une chaise de maquis pour t’asseoir.'); return; }
  }
  S.geste = nom; S.gesteFin = nom === 'salut' || nom === 'rire' ? performance.now() + 3200 : 0; // saluer et rire durent un moment, danser et s'asseoir jusqu'au prochain pas
  if (nom === 'danse1' && personnagesPrets()) chargerDanses();
}
// Gradins de l'arène de Ouidah : on s'assoit face à la piste pour regarder les danses des Vodun ; « Se lever » (ou
// avancer) ramène au bord de la piste.
function assoirGradins() {
  const g = siegeGradins(S.x, S.z); if (!g) return;
  S.x = g.x; S.z = g.z; S.y = g.y; S.cap = g.cap; S.gradin = g; S.saut = true; S.geste = 'assis'; S.gesteFin = 0;
  S.dist = Math.min(S.dist, 4.5); S.tangage = Math.max(S.tangage, .62); // au-dessus de l'épaule, vers la piste (plus bas, on ne verrait que les dossiers)
  voisinsDeGradin(g); // de vrais spectateurs autour de soi, à la place des silhouettes (ouidah.js)
  ligne(`Tu t’assois dans les gradins (rang ${g.rang}) : regarde les danses des Vodun.`);
}
function leverGradins() {
  const g = S.gradin; if (!g) return;
  S.gradin = null; S.x = g.bas[0]; S.z = g.bas[1]; S.y = 0; S.geste = 'idle'; S.saut = true;
  retirerVoisins();
}
// Les sièges du dehors, à moins de 2,5 m : les bancs (lieux.js : esplanades, corniche) et les chaises du maquis Tanti
// Rosine (fauxfrere.js). { x, z, y, cap, bas } comme une place des gradins : « Se lever », ou avancer, ramène à `bas`.
const vB = new THREE.Vector3(), qB = new THREE.Quaternion(), eB = new THREE.Euler();
function siegeDehors(x, z) {
  let best = null, dm = 2.5;
  const prendre = (sx, sy, sz, cap, bx, bz) => { const d = Math.hypot(sx - x, sz - z); if (d < dm && !placePrise(sx, sz)) { dm = d; best = { x: sx, y: sy, z: sz, cap, bas: [bx, bz] }; } };
  for (const g of BANCS) {
    if (!g.parent) continue;
    g.updateWorldMatrix(true, false); const cap = eB.setFromQuaternion(g.getWorldQuaternion(qB), 'YXZ').y + Math.PI; // le dossier côté +z : on regarde vers −z
    for (const u of [-.55, .55]) {
      vB.set(u, 0, -.02).applyMatrix4(g.matrixWorld); const sx = vB.x, sy = vB.y + .16, sz = vB.z; // assise à 0,625 m, le bassin d'un assis à 0,465 m
      vB.set(u, 0, -.75).applyMatrix4(g.matrixWorld); prendre(sx, sy, sz, cap, vB.x, vB.z);
    }
  }
  for (const s of SIEGES_MAQUIS) prendre(s.x, 0, s.z, s.cap, s.x - Math.sin(s.cap) * .6, s.z - Math.cos(s.cap) * .6);
  return best;
}
/** Un autre joueur assis là. */
const placePrise = (x, z) => [...S.autres.values()].some(A => A.g?.visible && A.etat?.a === 'assis' && Math.hypot(A.g.position.x - x, A.g.position.z - z) < .35);
function asseoirDehors(s) {
  S.x = s.x; S.z = s.z; S.y = s.y; S.cap = s.cap; S.gradin = s; S.saut = true; S.geste = 'assis'; S.gesteFin = 0;
  asseoir(s, .55); // une assiette à la main : on mange sur les genoux
}
// Un téléphone dans la main droite, pour un appel debout (`duree` : 0 tant que l'appel dure). Assis, c'est le
// personnage qui le tient à l'oreille (personnages.js).
function telephoneEnMain(duree = 0) {
  if (!S.moi) return; rangerTelephone();
  if (S.moi.userData.oreille) { S.moi.userData.oreille(true); S.tel = { oreille: S.moi }; } // la main à l'oreille (personnages.js)
  else { const t = telephone3d(); t.position.set(0, .05, .05); (S.moi.userData.main || S.moi).add(t); S.tel = t; } // personnage dessiné en code
  S.telFin = duree ? setTimeout(rangerTelephone, duree) : 0;
}
function rangerTelephone() { clearTimeout(S.telFin); S.telFin = 0; if (S.tel?.oreille) S.tel.oreille.userData.oreille?.(false); else S.tel?.parent?.remove(S.tel); S.tel = null; }

// ---------- Téléphoner ----------
// « Il faut revoir l'option téléphoner, c'est un feature inutile puisqu'on ne peut pas appeler quelqu'un » (testeur,
// 04/11) : le geste montrait un téléphone, sans personne au bout. « Téléphoner » ouvre maintenant ses contacts, les
// joueurs en ville (et un zém). Ça sonne chez l'autre, qui décroche ou refuse ; pendant l'appel, ce qu'on écrit ne va
// qu'à lui, et chacun a le téléphone en main (à l'oreille s'il est assis). Les signaux passent par la discussion de la
// ville, avec `appel` et `pour` : les autres joueurs les ignorent, et les règles Firebase ne changent pas.
const SONNE = 30000; // ms avant « ne répond pas »
function telephoner() {
  if (S.appel) { choisir(S.appel.etat === 'recu' ? `${S.appel.nom} t’appelle` : `Au téléphone avec ${S.appel.nom}`, S.appel.etat === 'recu' ? optionsAppel() : [{ texte: 'Raccrocher', f: () => raccrocher() }], { annuler: 'Retour' }); return; }
  const autres = [...S.autres.values()].filter(A => A.nom).sort((a, b) => estAmi(b) - estAmi(a) || a.nom.localeCompare(b.nom));
  choisir(autres.length ? 'Qui appeler ?' : 'Personne d’autre en ville pour l’instant', [
    ...autres.slice(0, 30).map(A => ({ texte: `Appeler ${A.nom}`, sous: estAmi(A) && S.public ? 'Ton ami' : '', f: () => appeler(A) })),
    { texte: 'Appeler un zém', sous: 'Il vient te chercher ici', f: helerZem },
  ], { annuler: 'Annuler' });
}
const signalAppel = (appel, pour, txt = '📞') => S.canal?.dire({ n: S.nom, txt, appel, pour });
function appeler(A) {
  if (!S.canal || S.appel) return;
  S.appel = { avec: A.id, nom: A.nom, etat: 'sonne', fin: setTimeout(() => { if (S.appel?.etat === 'sonne') { signalAppel('fin', S.appel.avec); ligne(`${S.appel.nom} ne répond pas.`); finAppel(); } }, SONNE) };
  signalAppel('sonne', A.id); prendreTelephone(); bulle(S, 'Allô ?');
  ligne(`Ça sonne chez ${A.nom}…`);
}
const optionsAppel = () => [{ texte: 'Décrocher', f: decrocher }, { texte: 'Refuser', f: refuser }];
/** Le bouton du moment : décrocher quand ça sonne, raccrocher pendant l'appel ou tant que ça sonne chez l'autre. */
const actionsAppel = () => !S.appel ? [] : S.appel.etat === 'recu' ? [{ texte: `Décrocher · ${S.appel.nom}`, f: decrocher }] : [{ texte: 'Raccrocher', f: raccrocher }];
function decrocher() {
  const P = S.appel; if (!P || P.etat !== 'recu') return;
  clearTimeout(P.fin); P.etat = 'en cours'; signalAppel('decroche', P.avec); prendreTelephone();
  ligne(`Tu as décroché : ce que tu écris ne va qu’à ${P.nom}.`);
}
function refuser() { const P = S.appel; if (!P || P.etat !== 'recu') return; signalAppel('refuse', P.avec); finAppel(); }
function raccrocher() { const P = S.appel; if (!P) return; signalAppel('fin', P.avec); ligne(P.etat === 'en cours' ? `Tu as raccroché. Fin de l’appel avec ${P.nom}.` : 'Tu as raccroché.'); finAppel(); }
function finAppel() {
  const P = S.appel; if (!P) return; clearTimeout(P.fin); S.appel = null;
  if (P.etat === 'recu' && !$('#choix').hidden && $('#chTitre').textContent.includes(P.nom)) $('#choix').hidden = true; // la sonnerie s'arrête : la fenêtre aussi
  rangerTelephone(); if (S.geste === 'telephone') S.geste = 'assis';
}
/** Le téléphone à l'oreille, assis (la pose « telephone » le porte : personnages.js), sinon en main, debout. */
function prendreTelephone() {
  if (S.geste === 'assis') { rangerTelephone(); S.geste = 'telephone'; S.gesteFin = 0; }
  else if (T.mode === 'pied' && !S.tel) telephoneEnMain(0);
}
/** Les signaux d'appel qu'on reçoit (surMessage) : seulement ceux qui nous sont adressés, et récents. */
function surAppel(m) {
  if (m.u === S.R?.id || m.pour !== S.R?.id) return;
  if (typeof m.t === 'number' && Date.now() - m.t > 20000) return; // l'historique de la discussion, à l'arrivée
  const nom = filtrer(nettoyer(m.n, 16)) || 'Quelqu’un', P = S.appel, lui = P?.avec === m.u;
  if (m.appel === 'sonne') {
    if (P && !lui) { signalAppel('occupe', m.u); return; } // déjà au téléphone
    if (P) clearTimeout(P.fin); // il rappelle : une seule sonnerie
    S.appel = { avec: m.u, nom, etat: 'recu', fin: setTimeout(() => { if (S.appel?.etat === 'recu' && S.appel.avec === m.u) { ligne(`Appel manqué de ${nom}.`); finAppel(); } }, SONNE) };
    son('sonnerie'); ligne(`📞 ${nom} t’appelle.`);
    choisir(`📞 ${nom} t’appelle`, optionsAppel(), { annuler: 'Plus tard', puis: () => { } }); // « Plus tard » : ça sonne encore, « Téléphoner » rouvre l'appel
  } else if (!lui) return;
  else if (m.appel === 'decroche' && P.etat === 'sonne') { clearTimeout(P.fin); P.etat = 'en cours'; son('piece'); ligne(`${nom} a décroché : ce que tu écris ne va qu’à ${nom}.`); }
  else if (m.appel === 'refuse') { ligne(`${nom} ne peut pas répondre.`); finAppel(); }
  else if (m.appel === 'occupe') { ligne(`${nom} est déjà au téléphone.`); finAppel(); }
  else if (m.appel === 'fin') { ligne(P.etat === 'recu' ? `Appel manqué de ${nom}.` : `${nom} a raccroché.`); finAppel(); }
  else if (m.appel === 'dit' && P.etat === 'en cours') {
    const texte = filtrer(nettoyer(m.txt, 140)); if (!texte) return;
    ligne(texte, { nom: `📞 ${nom}`, moi: false, u: m.u });
    const A = S.autres.get(m.u); if (A?.g?.visible) bulle(A, texte);
  }
}
/** Le téléphone en main des autres joueurs, debout (`tl` dans leur état) ; assis, leur pose le porte déjà. */
function telDe(A, e) {
  const main = A.g && (A.g.userData.main || A.g), veut = !!e.tl && !!A.g?.visible && e.a !== 'telephone';
  if (A.g?.userData.oreille) { if (A.telOreille !== veut || A.telG !== A.g) { A.g.userData.oreille(veut); A.telOreille = veut; A.telG = A.g; } return; } // la main à l'oreille, comme le joueur
  if (veut && A.tel?.parent !== main) { A.tel?.parent?.remove(A.tel); A.tel ??= telephone3d(); A.tel.position.set(0, .05, .05); main.add(A.tel); }
  else if (!veut && A.tel) { A.tel.parent?.remove(A.tel); A.tel = null; }
}
/** Point d'arrivée d'un lieu de rendez-vous : [x, z, regard] (devant la porte pour un lieu où l'on entre). */
// Ses commerces (commerces.js) s'ajoutent aux lieux : « Aller à », GPS et zém y mènent comme ailleurs.
// Le logement qu'on est allé visiter (menu « Louer un logement ») : une destination de plus, le temps de la visite.
const lieuLogement = id => [`lg:${id}`, `${LOGEMENTS[id].nom} · à louer`, '', 0, 0, 0];
const tousLieux = () => [...LIEUX, ...lieuxCommerces().map(c => [c.id, c.nom, c.dit, 0, 0, 0]), ...(S.visite && S.visite !== VIE.data?.logement ? [lieuLogement(S.visite)] : [])];
const sansAnnonce = id => id === 'station' || id === 'garage' || id === 'maison' || id.startsWith('lg:'); // chez soi, ou un logement à visiter : on ne l'annonce pas aux autres
function destination(L) {
  if (L[0].startsWith('cm:')) { const c = lieuxCommerces().find(c => c.id === L[0]); return c && [c.x, c.z, c.cap]; }
  if (L[0].startsWith('lg:')) { const I = logement(L[0].slice(3)); if (!I) return null; const a = arriveeDehors(I); return [a.x, a.z, a.cap + Math.PI]; } // devant sa porte
  // La pompe, le mécanicien les plus proches de la rue où l'on est : dans un bâtiment (chez soi), S.x et S.z sont ceux de la
  // pièce, construite à l'écart (z ≈ 7 000) — « Garage le plus proche » envoyait chez un garage à l'autre bout de la ville.
  const o = S.lieu ? arriveeDehors(S.lieu) : S;
  if (L[0] === 'station') { const st = stationLaPlusProche(o.x, o.z); return st && [st[0], st[1], 0]; }
  if (L[0] === 'garage') { const g = garageLePlusProche(o.x, o.z); return g && [g.x + Math.sin(g.cap) * 3.5, g.z + Math.cos(g.cap) * 3.5, g.cap + Math.PI]; } // devant le mécanicien (garages.js)
  if (L[0] === 'caicai') return DEVANT_CAI; // devant le comptoir, face à la boutique
  if (L[0] === 'village') return ENTREE_VILLAGE; // devant le portique d'entrée, tourné vers le Village (village-plan.js)
  if (L[0].startsWith('rc-')) return devantStation(L[0]); // un garde-vélo RideCorniche (caicai.js)
  if (L[0] === 'akpakpa') return RDV_AKPAKPA; // le parvis de l'église d'Akpakpa (caicai.js) : un rendez-vous des balades, pas un lieu de la carte
  if (L[0] === 'salle-jeux') return devantSalle(); // devant la porte, face à la vitrine (salle-jeux.js)
  if (L[0] === 'maison') { const I = maisonActuelle(); if (!I) return null; const a = arriveeDehors(I); return [a.x, a.z, a.cap + Math.PI]; } // devant sa porte (maison.js)
  const p = PLACES.find(q => q.id === L[0]), I = L[6] && INTERIEURS.get(L[6]); if (!p) return null;
  if (I) { const a = arriveeDehors(I); return [a.x, a.z, a.cap + Math.PI]; }
  const [x, z] = toXZ(p.lat, p.lon); return [x + L[3], z + L[4], L[5]];
}
// ---------- Le Village de l'innovation : les bornes de L'Arcade (village-jeux.js) ----------
const ARCADE = ESPACES_VILLAGE.find(E => E.n === '08');
const actionsArcade = () => (VILLAGE_ACTIF && T.mode === 'pied' && !S.lieu && ARCADE && Math.hypot(S.x - ARCADE.x, S.z - ARCADE.z) < ARCADE.r ? [{ texte: 'Jouer à deux', f: ouvrirJeux }] : []);
// ---------- RideCorniche (ex-Caï Caï Vélo) : louer au comptoir ----------
function actionsCaiCai() {
  // En selle devant la boutique : « Course à vélo » (course-velo.js) ou « Partir en balade » (12/11).
  if (T.mode === 'conduit' && T.veh?.type === 'velo' && !S.lieu && !S.balade && !courseVeloEnCours() && Math.hypot(S.x - DEVANT_CAI[0], S.z - DEVANT_CAI[1]) < 30 && Math.abs(T.veh.v) <= 1.5) return [{ texte: 'Partir en balade', f: choisirBalade }];
  // À pied, à la boutique ou à l'un des gardes-vélos RideCorniche (13/11) : louer, ou rendre son vélo. La balade part de la boutique.
  const st = T.mode === 'pied' && !S.lieu && stationRC(S.x, S.z); if (!st) return [];
  if (VIE.data?.vehicule === 'velo') return [...(S.balade || st.id !== 'caicai' ? [] : [{ texte: 'Partir en balade', f: choisirBalade }]), { texte: 'Rendre le vélo', f: rendreVelo }];
  if (vehiculeLoue(VIE.data)) return []; // une moto louée : on la rend d'abord (vie.js, louerVelo)
  return [{ texte: `Louer un vélo · ${LOCATION_VELO.toLocaleString('fr-FR')} F`, f: () => prendreVelo(st) }]; // sa voiture à soi est mise de côté pendant la location
}
async function prendreVelo(st) {
  const avait = VIE.data?.vehicule;
  if (!(await louerVelo())) return;
  reprendreVehicule(); T.auGarage = false; garerSonVehicule(st.pose); son('piece'); // sa voiture, garée plus loin, est mise de côté
  const garde = avait ? ' Ta voiture est mise de côté : tu la retrouves en rendant le vélo.' : '';
  if (st.id !== 'caicai') return ligne(`Vélo loué pour ${HEURES_VELO} h. Il est posé à côté du garde-vélo : approche-toi et « Monter sur ton vélo ». Tu peux le rendre à n’importe quelle station RideCorniche.${garde}`);
  ligne(`Vélo loué pour ${HEURES_VELO} h. Il est posé devant la boutique : approche-toi et « Monter sur ton vélo ». En selle devant la boutique : « Course à vélo » jusqu’à la cathédrale contre trois cyclistes, ou « Partir en balade ».${garde}`);
}
async function rendreVelo() {
  if (!reprendreVehicule()) return ligne('Descends d’abord du vélo.');
  S.balade = null; const garde = !!VIE.data?.garde; await rendreLocation();
  if (garde) { T.auGarage = false; garerSonVehicule(); } // sa voiture revient, devant la boutique
  ligne(`Vélo rendu. Merci, à bientôt chez RideCorniche !${garde ? ' Ta voiture est de retour.' : ''}`);
}
// ---------- Les balades en groupe ----------
// Le meneur annonce chaque étape dans la discussion ; les autres n'ont qu'à cliquer « Y aller ». Rien à
// synchroniser entre les navigateurs : le fil du salon suffit, et il marche aussi bien entre inconnus.
function choisirBalade() {
  choisir('Quelle balade ?', BALADES.map(B => ({
    texte: B.nom, sous: `${B.etapes.length} étape${B.etapes.length > 1 ? 's' : ''} · ${B.etapes.map(e => LIEUX.find(l => l[0] === e)?.[1]).filter(Boolean).join(', ')}`,
    f: () => lancerBalade(B),
  })), { annuler: 'Pas maintenant' });
}
function lancerBalade(B) {
  S.balade = { id: B.id, etape: 0 };
  annoncerEtape(B, 0, `Je pars en balade « ${B.nom} » avec RideCorniche`);
}
function annoncerEtape(B, i, debut) {
  const id = B.etapes[i], L = LIEUX.find(l => l[0] === id); if (!L) return;
  S.canal?.dire({ n: S.nom, txt: `${debut || `Étape ${i + 1} de la balade « ${B.nom} »`} : rendez-vous ${L[2]} !`, lieu: id });
  aller(id, false);
}
function actionsBalade() {
  const b = S.balade; if (!b) return [];
  const B = BALADES.find(x => x.id === b.id); if (!B) return [];
  const out = [];
  if (b.etape < B.etapes.length - 1) out.push({ texte: `Balade : annoncer l’étape ${b.etape + 2}`, f: () => { b.etape++; annoncerEtape(B, b.etape); } });
  else out.push({ texte: 'Finir la balade', f: () => { S.balade = null; S.canal?.dire({ n: S.nom, txt: `Fin de la balade « ${B.nom} ». Merci à tous !` }); } });
  return out;
}
/** Se rend à un lieu de rendez-vous ; `proposer` : prévient les autres, qui peuvent suivre d'un clic.
 *  On n'y saute plus, à pied non plus : le chemin s'allume au sol et l'on y va à pied, en zém ou au volant.
 *  Seuls les lieux qu'aucune route ne relie (Ouidah, à 35 km) gardent l'ancien saut. */
function aller(id, proposer = true) {
  if (id.startsWith('cm:')) { const c = lieuxCommerces().find(c => c.id === id); if (c) allerVers(c.x, c.z, c.cap, c.nom); return; } // chez soi, au travail : on ne l'annonce pas
  const L = id.startsWith('lg:') ? LOGEMENTS[id.slice(3)] && lieuLogement(id.slice(3)) : LIEUX.find(l => l[0] === id), p = PLACES.find(q => q.id === id) || ((id === 'station' || id === 'garage' || id === 'maison' || id === 'caicai' || id === 'akpakpa' || id === 'village' || id.startsWith('rc-') || id.startsWith('lg:')) && {}); if (!L || !p) return;
  if (T.mode === 'conduit') { const d = destination(L); if (d) gps(d[0], d[1], id === 'station' ? (stationLaPlusProche(S.x, S.z)?.[2] || L[1]) : L[1]); return; }
  if (T.mode === 'ami') { const A = S.autres.get(S.ami); S.canal?.dire({ n: S.nom, txt: `${A ? `${A.nom}, emmène-moi` : 'Emmène-moi'} ${L[2]} !`, lieu: id }); return; }
  if (T.mode !== 'pied') return;
  const I = id === 'maison' ? maisonActuelle() : id.startsWith('lg:') ? logement(id.slice(3)) : L[6] && INTERIEURS.get(L[6]);
  if (I && S.lieu === I) return; // on y est déjà
  if (S.lieu) dehors(false);
  const d0 = destination(L), nom0 = id === 'station' ? (stationLaPlusProche(S.x, S.z)?.[2] || L[1]) : L[1];
  if (d0 && Math.hypot(d0[0] - S.x, d0[1] - S.z) > 12) {
    // Loin : à pied en suivant les chevrons, ou s'y retrouver tout de suite contre 200 F. C'est l'autre façon
    // de traverser la ville quand on ne veut pas attendre un zém (demande de Murielle, 25/10).
    const km = Math.hypot(d0[0] - S.x, d0[1] - S.z) / 1000;
    const suivre = () => { if (gps(d0[0], d0[1], nom0) && proposer && !sansAnnonce(id)) annoncer(`Je vais ${L[2]}, venez !`, id); };
    if (km < .25 || id === 'station' || id === 'garage') { suivre(); return; } // tout près, ou la pompe la plus proche : on y va à pied
    choisir(`${nom0} · ${km < .95 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1).replace('.', ',')} km`}`, [
      { texte: 'Y aller à pied', sous: 'Le chemin s’allume au sol', f: suivre },
      { texte: `M’y téléporter · ${TELEPORT.toLocaleString('fr-FR')} F`, sous: (VIE.data?.argent ?? 0) < TELEPORT ? 'Tu n’as pas assez d’argent' : 'Tu y es tout de suite', desactive: (VIE.data?.argent ?? 0) < TELEPORT, f: () => teleporter(id, L, p, I, nom0, proposer) },
      { texte: 'Prendre un zém', sous: 'Il vient te chercher, tu négocies le prix', f: helerZem },
    ]);
    return;
  }
  if (!poser(id, L, p, I)) return;
  if (proposer && !sansAnnonce(id)) annoncer(`Je vais ${L[2]}, venez !`, id);
}
/** Pose le joueur à l'arrivée d'un lieu : devant la porte, au bord de la pompe, sur le trottoir. */
function poser(id, L, p, I) {
  if (id === 'caicai' || id === 'salle-jeux' || id === 'akpakpa' || id === 'village' || id === 'garage' || id.startsWith('rc-')) { const d = destination(L); if (!d) return false; S.x = d[0] + (Math.random() - .5) * 3; S.z = d[1]; S.cap = d[2]; }
  else if (id === 'station') { const d = destination(L); if (!d) return false; S.x = d[0] + 6; S.z = d[1]; S.cap = -Math.PI / 2; }
  else if (I) { const a = arriveeDehors(I); S.x = a.x + (Math.random() - .5) * 2; S.z = a.z; S.cap = a.cap + Math.PI; } // devant la porte, face à elle
  else { const [x, z] = toXZ(p.lat, p.lon); S.x = x + L[3] + (Math.random() - .5) * 4; S.z = z + L[4] + (Math.random() - .5) * 4; S.cap = L[5]; }
  S.saut = true; S.geste = 'idle'; return true;
}
// Les lieux que demandent les missions du jour (journee.js) : on y est à moins de 30 m, ou dans son intérieur (la Cité).
function majVisites(dt) {
  S.visiteT = (S.visiteT || 0) - dt; if (S.visiteT > 0) return; S.visiteT = .5;
  for (const id of visitesVoulues()) {
    const L = LIEUX.find(l => l[0] === id); if (!L) continue;
    const d = !L[6] && destination(L);
    if (L[6] ? S.lieu?.id === L[6] : d && Math.hypot(d[0] - S.x, d[1] - S.z) < 30) signalerVie(`visite:${id}`);
  }
}
/** Se téléporter à un lieu contre 200 F : on arrive là où « Aller à » déposerait de toute façon. */
const TELEPORT = 200;
async function teleporter(id, L, p, I, nom0, proposer) {
  if (!(await depenser(TELEPORT, `téléportation jusqu’à ${nom0}`))) { ligne(`Il te faut ${TELEPORT} F pour te téléporter.`); return; }
  retirerRuban(T.gps?.m); T.gps = null;
  poser(id, L, p, I);
  ligne(`Te voilà à ${nom0}. −${TELEPORT} F.`);
  if (proposer && !sansAnnonce(id)) annoncer(`Je vais ${L[2]}, venez !`, id);
}

/** Va jusqu'à un point de la ville (une boutique, commerces.js) : le chemin s'allume au sol, à pied comme au volant. */
function allerVers(x, z, cap, nom) {
  if (T.mode === 'conduit') { gps(x, z, nom); return; }
  if (T.mode !== 'pied') { ligne('Termine d’abord ton trajet.'); return; }
  if (S.lieu) dehors(false);
  if (Math.hypot(x - S.x, z - S.z) > 12 && gps(x, z, nom)) return;
  S.x = x; S.z = z; S.y = 0; S.cap = cap; S.saut = true; S.geste = 'idle';
}

// ---------- La grande carte : l'itinéraire, comment y aller, partager sa position (carte-salon.js) ----------
/** L'itinéraire jusqu'à une destination de la carte, à pied ou au volant ; en route avec quelqu'un, rien à tracer. */
function tracerVers(D) { return (T.mode === 'pied' || T.mode === 'conduit') && gps(D.x, D.z, D.nom); }
/** Les boutons de sa fiche : comment y aller, selon qu'on est à pied, au volant ou passager. */
function moyensVers(D) {
  const fermer = () => basculerCarte();
  if (T.mode === 'conduit') return D.route ? [{ texte: 'Y aller', sous: 'Suis la ligne bleue', f: fermer }] : [];
  if (T.mode === 'ami') { // dans la voiture d'un ami : on lui demande, il reçoit le point avec « Y aller »
    const A = S.autres.get(S.ami);
    return [{ texte: `Demander à ${A?.nom || 'ton ami'}`, sous: 'Qu’il t’y emmène', f: () => { dire(`${A ? `${A.nom}, emmène-moi` : 'Emmène-moi'} : ${D.nom} !`, null, { pos: [r2(D.x), r2(D.z)] }); fermer(); } }];
  }
  if (T.mode !== 'pied') return [{ texte: 'Termine d’abord ton trajet', desactive: true, f: () => {} }];
  const out = [], argent = VIE.data?.argent ?? 0;
  if (D.route) out.push({ texte: 'Y aller à pied', sous: 'Le chemin s’allume au sol', f: fermer });
  if (D.metres > 150) {
    const q = D.route && prixZem(S.x, S.z, S.cap, D.x, D.z);
    if (q) out.push({ texte: 'Prendre un zém', sous: `Environ ${q.prix.toLocaleString('fr-FR')} F, tu négocies`, f: () => { fermer(); negocierZem([D.x, D.z], D.nom); } });
    out.push({ texte: `Me téléporter · ${TELEPORT} F`, sous: argent < TELEPORT ? 'Tu n’as pas assez d’argent' : 'Tu y es tout de suite', desactive: argent < TELEPORT, f: () => { fermer(); teleporterVers(D); } });
  }
  return out;
}
/** La téléportation jusqu'à un point de la carte : au bout de l'itinéraire (sur la route, devant), pas dans un mur. */
async function teleporterVers(D) {
  const fin = T.gps?.pts?.at(-1), p = fin && Math.hypot(fin[0] - D.x, fin[1] - D.z) < 60 ? fin : pointDeRoute(D.x, D.z, 0, 80) || [D.x, D.z];
  if (!(await depenser(TELEPORT, `téléportation jusqu’à ${D.nom}`))) { ligne(`Il te faut ${TELEPORT} F pour te téléporter.`); return; }
  retirerRuban(T.gps?.m); T.gps = null;
  S.x = p[0]; S.z = p[1]; S.y = 0; S.saut = true; S.geste = 'idle';
  ligne(`Te voilà : ${D.nom}. −${TELEPORT} F.`);
}
/** « Partager ma position » : dans la discussion, avec un bouton « Y aller » chez les autres (sa position dans le jeu, jamais la vraie). */
function partagerPosition(x, z, ou) { dire(`📍 Je suis ici : ${ou}`, null, { pos: [r2(x), r2(z)] }); }

// ---------- Intérieurs : entrer dans un bâtiment, en sortir ----------
// La caméra se rapproche dans une pièce (3,6 m chez soi) : on retient son recul du dehors pour le lui rendre en sortant.
// Au réveil, elle restait à 3,6 m toute la partie, et sur téléphone (pas de molette) rien ne l'éloignait (testeur, 03/11).
function dedans(I, parler = true) {
  ouvrirInterieur(I); const a = arriveeDedans(I);
  if (!S.lieu) S.distDehors = S.dist;
  S.lieu = I; S.y = a.y; S.x = a.x; S.z = a.z; S.cap = a.cap; S.saut = true; S.geste = 'idle'; S.dist = Math.min(S.dist, I.prive ? 3.6 : 4.5);
  document.getElementById('app').classList.add('dedans');
  if (I.bienvenue) ligne(I.bienvenue); // la salle de jeux : où s'asseoir pour voir les jeux
  if (I.piedsNus) { I.deposer?.(I, couleurChaussures(S.moi)); ligne('Tu laisses tes chaussures à l’entrée, comme tout le monde.'); } // la mosquée (culte.js)
  if (!I.prive && !I.discret && parler) annoncer(`Je suis dans ${I.nom}, venez !`, LIEUX.find(l => l[6] === I.id)?.[0]); // chez soi : on ne l'annonce pas
}
function dehors(replacer = true) {
  const I = S.lieu; if (!I) return;
  quitterMaison(); // plus couché ni sous la douche
  if (I.piedsNus) { I.deposer?.(I, null); ligne('Tu remets tes chaussures.'); }
  S.lieu = null; S.y = 0; S.geste = 'idle'; // assis à table dedans : debout dans la rue
  if (S.distDehors) { S.dist = S.distDehors; S.distDehors = 0; }
  cacherInterieurs(); document.getElementById('app').classList.remove('dedans');
  if (replacer) { const a = arriveeDehors(I); S.x = a.x; S.z = a.z; S.cap = a.cap; S.saut = true; partirGoDrive(); }
}
// Touche E : l'action principale du moment. Pas deux d'affilée en moins de 0,7 s : E, E au réveil levait le joueur puis
// le faisait sortir aussitôt (la deuxième action arrive à la place de la première).
function porte() { const t = performance.now(); if (t - (S.actionT || 0) < 700) return; S.actionT = t; S.actions?.[0]?.f(); }
// Une action peut se tenir (`tenir` : secondes, `long` : ce qu'elle fait au bout) ; relâchée avant, c'est l'appui court
// (`f`). Les propulseurs de la Roadster : un bond par-dessus les voitures, ou le vol au bout de 5 s (testeur, 04/11). Au
// doigt ou à la souris sur le bouton, avec E, R, F au clavier, ou A, X, B à la manette. Le bouton compte les secondes.
const TENU = { k: -1, cle: '', t0: 0, fait: false, f: null, long: null, duree: 0, relache: 0 };
const cleAction = a => a?.cle || a?.texte || '';
function appuyer(k) {
  const a = S.actions?.[k]; if (!a) return;
  if (!a.tenir) { if (k === 0) porte(); else a.f(); return; }
  if (TENU.k >= 0) return;
  Object.assign(TENU, { k, cle: cleAction(a), t0: performance.now(), fait: false, f: a.f, long: a.long, duree: a.tenir * 1000 });
}
function relacher(k) {
  if (TENU.k !== k) return;
  TENU.k = -1; TENU.relache = performance.now();
  if (!TENU.fait) TENU.f?.();
}
function majTenu() {
  if (TENU.k < 0 || TENU.fait) return;
  if (cleAction(S.actions?.[TENU.k]) !== TENU.cle) { TENU.k = -1; return; } // l'action n'est plus là (descendu, en panne)
  if (performance.now() - TENU.t0 >= TENU.duree) { TENU.fait = true; TENU.long?.(); }
}
/** Le clic qui suit un appui tenu (doigt, souris) ne compte pas une seconde fois ; Entrée sur le bouton, si. */
function cliquer(k) {
  const a = S.actions?.[k];
  if (a?.tenir) { if (performance.now() - TENU.relache > 600) a.f(); return; }
  if (k === 0) porte(); else a?.f();
}

// ---------- Entrer, quitter ----------
// Un double clic sur « Créer » (ou Entrée puis clic) lançait deux entrées pendant le chargement de la vie, chacune avec
// son code : deux salons ouverts, deux messages de bienvenue. Une seule entrée à la fois.
let entreeEnCours = false;
async function entrer(code, options) {
  if (S.actif || entreeEnCours) return;
  entreeEnCours = true;
  try { return await entrerSalon(code, options); } finally { entreeEnCours = false; }
}
/** Le lien d'un ami : son salon, ou sa ville publique ; on arrive à côté de lui. Sa ville est pleine : une autre. */
async function suivreInvitation(I) {
  const e = await entrer(I.code, { ami: I.ami });
  if (e?.code === 'complet' && PUBLICS.includes(I.code)) {
    await entrerVille();
    if (S.actif) ligne(`${I.de || 'Ton ami'} était dans une ville pleine : tu es dans une autre. Invitez-vous de nouveau pour être ensemble.`);
  }
}
/** « Entrer en ville » : la ville publique, sans code ni invitation. */
async function entrerVille() {
  if (S.actif || entreeEnCours) return;
  entreeEnCours = true;
  try {
    const pleines = [];
    for (let essai = 0; essai < 3; essai++) {
      const code = await villeLibre(pleines);
      if (!code) break;
      const e = await entrerSalon(code);
      if (e?.code !== 'complet') return; // entré, ou une autre erreur déjà affichée
      pleines.push(code); // quelqu'un a pris la dernière place pendant qu'on arrivait
    }
    statut('Il y a beaucoup de monde en ce moment : toutes les villes sont pleines. Réessaie dans un instant, ou crée un salon entre amis.', 'mal');
  } finally { entreeEnCours = false; }
}
/**
 * Entre dans un salon ; rend l'erreur si la connexion a échoué (le message est déjà affiché).
 * `ami` : l'identifiant de celui dont on suit le lien — on arrive à côté de lui au lieu de se réveiller chez soi.
 * `nouveau` : un salon privé qu'on vient de créer — on propose aussitôt d'y inviter ses amis.
 */
async function entrerSalon(code, { ami = '', nouveau = false } = {}) {
  // Sans nom, on en propose un (il se change dans la fenêtre du salon) : refuser « Commencer » faisait partir des joueurs.
  if (!nettoyer($('#slNom').value, 16)) $('#slNom').value = nomAuHasard(estFemme(S.modele));
  const nom = nettoyer($('#slNom').value, 16);
  S.nom = nom; try { localStorage.setItem(CLE, JSON.stringify({ nom, modele: S.modele })); } catch { /* navigation privée */ }
  navigator.storage?.persist?.().catch(() => { }); // que le navigateur ne vide pas la partie de lui-même (iPhone : après 7 jours sans visite)
  audioCtx(); // le clic « Entrer » permet le son : les bruits de la ville (ambiance-salon.js), les pièces, les klaxons
  statut('Chargement de ta vie…');
  VIE.femme = estFemme(S.modele); // les métiers au féminin ou au masculin
  S.autres.clear(); S.vus.clear();
  S.public = PUBLICS.includes(code); S.inviteur = ami; // avant la connexion : les premiers arrivés sont déjà reconnus
  const R = S.R = { etat: surEtat, message: surMessage }; // R.id : mon identifiant, connu avant les premiers messages
  // Le salon se connecte pendant que la vie se charge (et pendant le tirage du départ, la première fois).
  const canal = (S.local ? Promise.resolve().then(() => canalLocal(code, R)) : canalFirebase(code, R)).then(c => ({ c }), e => ({ e }));
  const vie = await assurerVie(S.local, { nom, modele: S.modele }); // la première fois : tirage du départ
  if (!vie) { (await canal).c?.quitter(); statut('Le serveur ne répond pas : ta partie est en sécurité. Vérifie ta connexion, puis réessaie.', 'mal'); return; }
  statut('Connexion au salon…');
  const { c, e } = await canal;
  if (e) { console.warn('salon', e); statut(erreur(e), 'mal'); return e; }
  S.canal = c;
  if (S.inviteur === c.id) S.inviteur = ''; // on a ouvert son propre lien
  // Avec qui arrive-t-on ? Celui dont on suit le lien ; dans un salon privé, n'importe lequel des amis déjà là.
  let A = null;
  if (S.inviteur || (!S.public && !nouveau)) {
    statut(S.inviteur && S.invitation?.de ? `On retrouve ${S.invitation.de}…` : 'On retrouve tes amis…');
    A = await chercherAmi(S.inviteur, 6000);
    if (A) A.ami = true;
  }
  S.code = code; S.actif = true; S.entreeT = performance.now(); S.invitation = null; statut(''); compterUneFois('salon'); lieuStats('salon');
  $('#salon').hidden = true; $('#salonHud').hidden = false; $('#slJoy').hidden = !coarse; $('#slCourir').hidden = !coarse;
  mesurerBandeau();
  // En ville, pas de code à montrer. Le chat libre reste ouvert : on vient justement pour se présenter
  // et se parler, ce que des phrases toutes faites ne permettent pas.
  $('#slSalonLbl').textContent = S.public ? 'En ville' : `Salon ${code}`;
  $('#slTexte').placeholder = S.public ? 'Écris à tout le monde… (Entrée)' : 'Écris à tes amis… (Entrée)';
  // « C'est qui Gildas ? La messagerie est publique ? » (Carlos, 25/10) : la ville est un salon ouvert, un salon
  // privé a son propre fil — on l'écrit en haut de la discussion au lieu de le laisser deviner.
  $('#slChatSur').textContent = S.public ? 'Discussion de la ville · tout le monde te lit' : `Salon ${code} · seulement tes amis`;
  document.getElementById('app').classList.add('mode-salon');
  // À pied, il faut la ville en 3D autour de soi : la « Vue réelle » (images Google à plat) attendra la sortie.
  S.vueReelle = $('#togGoogle')?.getAttribute('aria-pressed') === 'true'; if (S.vueReelle) $('#togGoogle').click();
  E.flight = null; S.minDist = controls.minDistance; controls.minDistance = 1.5; controls.enabled = false; controls.autoRotate = false;
  camera.near = .3; camera.updateProjectionMatrix(); // caméra proche du personnage (comme dans Zém Run)
  // La partie commence chez soi, au lit (maison.js) — sauf si l'on vient retrouver quelqu'un : alors à côté de lui.
  const pres = A && rejoindre(A); S.aRejoint = !!pres;
  // Venu par le QR code du Village de l'innovation (?village) : la première entrée se fait à son portique, pas au lit.
  const auVillage = !pres && VENIR.village && VILLAGE_ACTIF && !S.villageArrive;
  if (auVillage) { S.villageArrive = true; poser('village', LIEUX.find(l => l[0] === 'village'), {}, null); }
  else if (!pres && faviDemande()) entrerFavi(); // l'histoire du Favi (favi.js) : on arrive aux funérailles de Mémé Houéfa, pas au lit
  else if (!pres) { const maison = maisonActuelle(); if (maison) { dedans(maison); reveil(maison); } else aller('amazone', false); }
  majListe(); rendreVie();
  const test = S.local ? ' (mode test : seuls les onglets de ce navigateur se voient)' : '';
  ligne(S.public
    ? `Bienvenue en ville${test} ! Ici tu croises des gens que tu ne connais pas. Salue-les, et regarde « Aller » : il dit où il y a du monde.`
    : nouveau ? `Bienvenue dans ton salon ${code}${test} ! Personne d’autre que tes amis ne peut y entrer.` : `Bienvenue dans le salon ${code}${test} !`);
  if (pres) ligne(pres);
  else if (A) ligne(`Tu ne peux pas rejoindre ${A.nom} tout de suite (en avion, ou à l’intérieur) : tu te réveilles chez toi. Dans un instant, « Aller » → « Retrouver ${A.nom} ».`);
  else if (S.inviteur) ligne(`${A?.nom || 'Ton ami'} n’est pas en ville pour l’instant : tu te réveilles chez toi. Dès son retour, « Aller » → « Retrouver ».`);
  else if (!S.public && !nouveau && !A) ligne('Personne n’est encore là : tu te réveilles chez toi.');
  if (nouveau) setTimeout(() => { if (S.actif && S.code === code && !S.autres.size) proposerInvitation(); }, 900);
  conseilSauvegarde();
  const alerte = alerteDuJour(); if (alerte) ligne(alerte);
  bonjourDuJour().then(b => { if (b && S.actif) { ligne(b); son('piece'); } }).catch(() => { });
  for (const m of entrerCommerces()) ligne(m); // ce que les commerces ont vendu pendant l'absence (commerces.js)
  entrerChapitres(); // la prochaine étape (chapitres.js)
  entrerAlbum(); // les lieux déjà découverts (album.js), avant les missions : l'une d'elles demande une carte nouvelle
  entrerJournee(); // les trois missions du jour, la série, le coffre du dimanche (journee.js)
  entrerDeco(); // les objets de sa maison (deco.js)
  entrerTresor(); entrerEpargne(); entrerAdji(); // le trésor de la semaine (tresor.js), les intérêts de l'épargne (epargne.js), les défis d'adji (adji.js)
  entrerVillage(); // le passeport du Village de l'innovation (village.js)
  setTimeout(() => { if (S.actif) verifierRecharges(); }, 5000); // une recharge payée pas encore créditée (recharge.js), après le bonjour du jour
  // Les danses (dix fichiers, 4,3 Mo) partaient à l'entrée, avant les monuments : en fond, après le reste. Danser, le concert
  // ou la fête de l'entreprise les demandent tout de suite (chargerDanses).
  plusTard(async () => { if (S.actif && personnagesPrets()) await chargerDanses(); }, { apres: true }).catch(() => { });
  const g = await creerAvatar(S.modele, graine(S.canal.id));
  if (!S.actif) { g.userData.liberer?.(); return; }
  if (S.incarne) g.userData.liberer?.(); // déjà Koffi (l'histoire, plus rapide que la tenue) : on le garde
  else { S.moi = g; S.g = g; poserMonEtiquette(g); scene.add(g); }
  entrerMonde(); // son véhicule garé à côté (Fils à papa, moto louée)
  S.reprise = true; // la journée chez le patron reprend à la première sortie (majSalon, metiers.js reprendreJournee)
  if (!personnagesPrets()) personnagesCharges().then(ok => { // arrivés après nous : le personnage animé remplace le dessiné, le sien et ceux des amis
    if (!ok || !S.actif) return;
    if (!S.incarne) porter(S.modele, true); // dans l'histoire du Favi, on reste Koffi
    for (const A of S.autres.values()) if (!A.enCours && A.etat) { A.modele = ''; habiller(A); }
  });
}
/** Change de tenue pendant le salon : le nouveau personnage remplace l'ancien, là où il est ; les amis le voient. */
async function porter(modele, forcer = false) {
  if (!S.actif || modele === S.modele && S.moi && !forcer) return;
  if (S.moi && modele !== S.modele) signalerVie('tenue'); // une nouvelle tenue : les missions du jour (journee.js)
  S.modele = modele; VIE.femme = estFemme(modele); rendreVie(); try { localStorage.setItem(CLE, JSON.stringify({ nom: S.nom, modele })); } catch { /* navigation privée */ }
  if (VIE.data && VIE.data.modele !== modele) ecrireModele(modele);
  const g = await creerAvatar(modele, graine(S.canal?.id || S.nom));
  // S.incarne : l'histoire a repris Koffi pendant le chargement (Recommencer, chapitre 2…) ; sa tenue arrivait après lui et on jouait avec.
  if (!S.actif || S.modele !== modele || S.incarne) { g.userData.liberer?.(); return; }
  if (S.moi) { retirerBulle(S); scene.remove(S.moi); S.moi.userData.liberer?.(); }
  g.position.set(S.x, S.y, S.z); g.rotation.y = S.cap; g.visible = S.moi?.visible ?? true;
  S.moi = S.g = g; poserMonEtiquette(g); scene.add(g);
  if (!forcer) ligne('Nouvelle tenue !');
}
function quitter() {
  if (!S.actif) return;
  S.reprise = false; // pas avant que la prochaine entrée ait garé son monde (entrerSalon)
  quitterFavi(); // l'histoire s'arrête où elle en est (favi.js)
  lieuStats('carte');
  menu(false); if (document.pointerLockElement) document.exitPointerLock(); quitterGarage(); quitterMonde(); S.ami = null; S.balade = null; dehors(); sauverVie(); quitterCommerces(); quitterFauxFrere(); quitterChapitres(); quitterJournee(); quitterDeco(); quitterAlbum(); quitterTresor(); quitterVillage(); quitterJeuxVillage(); quitterVillageGens(); quitterVoleur(); quitterEpargne(); quitterAdji(); quitterCarteSalon(); retirerTabouret(); S.actif = false;
  for (const I of INTERIEURS.values()) if (I.etiquette) I.etiquette.visible = false; // « Chez toi »
  if (S.appel) { signalAppel('fin', S.appel.avec); finAppel(); } // on quitte la ville : l'appel s'arrête chez l'autre aussi
  S.canal?.quitter(); S.canal = null; $('#slEntrer').hidden = true;
  for (const A of S.autres.values()) oublier(A); S.autres.clear();
  if (S.moi) { retirerBulle(S); scene.remove(S.moi); S.moi.userData.liberer?.(); S.moi = S.g = null; }
  for (const A of S.autres.values()) vehiculeDe(A, null);
  $('#salonHud').hidden = true; $('#slMessages').replaceChildren(); S.touches.clear(); S.joy = null;
  document.getElementById('app').classList.remove('mode-salon');
  controls.enabled = true; controls.minDistance = S.minDist; camera.near = 2; camera.fov = 45; if (camera.view?.enabled) camera.clearViewOffset(); camera.updateProjectionMatrix();
  if (S.vueReelle && $('#togGoogle')?.getAttribute('aria-pressed') !== 'true') $('#togGoogle').click();
  startFlight(new THREE.Vector3(S.x, 0, S.z), 160, 1.05, S.cap + Math.PI, 1.6);
}
/** Inviter : le partage du téléphone, sinon le lien copié (pour le coller où l'on veut) et WhatsApp ouvert. */
// Le lien mène dans la même ville que soi — la ville publique aussi : avant, il menait à « la première ville
// libre », pas forcément la sienne — et il dit de qui il vient, pour arriver à côté de lui.
const lienSalon = () => { const q = new URLSearchParams({ salon: S.code }); if (S.R?.id) q.set('ami', S.R.id); if (S.nom) q.set('de', S.nom); return `${location.origin}${location.pathname}?${q}`; };
async function inviter() {
  const url = lienSalon(), texte = S.public ? 'Viens me retrouver à Cotonou, on se balade ensemble :' : `Viens dans ma ville à Cotonou, rien qu’entre nous (salon ${S.code}) :`;
  try { if (navigator.share) { await navigator.share({ title: 'Vivre à Cotonou', text: texte, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); ligne('Lien copié : tes amis arriveront juste à côté de toi.'); } catch { ligne(`Envoie ce lien à tes amis : ${url}`); }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texte} ${url}`)}`, '_blank', 'noopener');
}
async function copier() {
  const url = lienSalon();
  try { await navigator.clipboard.writeText(url); ligne('Lien copié : colle-le dans WhatsApp. Tes amis arriveront juste à côté de toi.'); } catch { ligne(`Envoie ce lien à tes amis : ${url}`); }
}
/**
 * « Garde ta partie » : sans compte, elle ne vit que dans ce navigateur. Ouverte depuis WhatsApp ou Facebook, elle
 * reste dans leur navigateur à eux, et on ne la retrouve pas en rouvrant le jeu dans Chrome ou Safari — la cause la
 * plus probable des « ma sauvegarde n'était plus là » (26/10). Une ligne à l'entrée, une fois par jour ; toujours
 * dans le navigateur d'une appli.
 */
async function conseilSauvegarde() {
  if (S.local) return;
  let c = null; try { c = await compte(); } catch { return; }
  if (!c?.anonyme || !S.actif) return;
  const integre = /\bwv\b|FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(navigator.userAgent);
  let vu = 0; try { vu = Number(localStorage.getItem('kutonu.conseil.compte')) || 0; } catch { /* navigation privée */ }
  if (!integre && Date.now() - vu < 864e5) return;
  try { localStorage.setItem('kutonu.conseil.compte', String(Date.now())); } catch { /* navigation privée */ }
  ligne(integre
    ? 'Tu joues dans le navigateur d’une appli (WhatsApp, Facebook…) : ta partie reste dans cette appli. Pour la garder partout, crée ton compte (Menu → « Mon compte »), ou ouvre kotonuvibes.com dans Chrome ou Safari.'
    : 'Ta partie est gardée dans ce navigateur. Pour la retrouver sur un autre téléphone, ou si tu changes de navigateur : Menu → « Mon compte ».');
}
/** Juste après avoir créé son salon : on y est seul, alors on invite tout de suite. */
function proposerInvitation() {
  choisir('Ta ville est prête : invite tes amis', [
    { texte: 'Envoyer le lien', sous: 'WhatsApp, SMS… Ils arriveront juste à côté de toi', f: inviter },
    { texte: 'Copier le lien', sous: `Ou donne-leur le code ${S.code}`, f: copier },
  ], { annuler: 'Plus tard' });
}

/**
 * Ce que les amis ont besoin de savoir en plus : « inv », la première minute, dit à celui dont on a suivi le lien
 * que c'est nous (il nous voit en vert et sait qu'on arrive) ; « po », tant qu'on est chez soi, l'endroit devant
 * sa porte — chez soi on est dans une pièce à part, loin en mer, et sans ça l'ami ne saurait pas où nous attendre.
 */
function etatAmis() {
  const e = {};
  if (S.inviteur && performance.now() - (S.entreeT || 0) < 60000) e.inv = S.inviteur;
  if (S.lieu?.prive) { const a = arriveeDehors(S.lieu); e.po = [r2(a.x), r2(a.z), r2(a.cap + Math.PI)]; }
  return e;
}

// ---------- À chaque image (avant controls.update, qui fait regarder la caméra vers la cible) ----------
const PRENOMS = { f: ['Akpénè', 'Fifamè', 'Sèna', 'Afi', 'Houéfa', 'Rosine', 'Nadège', 'Chancelle', 'Bénédicte', 'Gisèle'], h: ['Codjo', 'Kossi', 'Sèdjro', 'Rodrigue', 'Fiacre', 'Gildas', 'Romaric', 'Prince', 'Arnaud', 'Euloge'] };
const nomAuHasard = femme => { const l = PRENOMS[femme ? 'f' : 'h']; return l[Math.floor(Math.random() * l.length)]; };

// ---------- Prise en main du salon (la première fois) : se lever, marcher, la maison, la rue, « Ma vie » ----------
const GS = { vuCouche: false, marche: 0, px: null, pz: 0, activite: false, dehorsT: 0 };
let guideSalon = null;
const etapesSalon = () => [
  { id: 'lever', texte: () => coarse ? 'Tu te réveilles chez toi. Touche « Se lever ».' : 'Tu te réveilles chez toi. [E] pour te lever.', quand: () => !!S.couche, fait: () => GS.vuCouche && !S.couche },
  { id: 'marcher', texte: () => SAISIE.manette ? 'Le stick gauche pour marcher (poussé à fond, tu cours), le stick droit pour tourner la caméra.' : coarse ? 'Le joystick pour marcher, « Courir » pour courir.' : 'Flèches ou [Z] [Q] [S] [D] pour marcher, [Maj] pour courir. Glisse dans la ville pour tourner la caméra.', quand: () => !S.couche && !!S.lieu?.prive, fait: () => GS.marche > 2.5 },
  { id: 'maison', texte: 'Approche-toi de la douche, du fourneau ou de la table : le bouton vert fait le reste.', quand: () => !S.couche && !!S.lieu?.prive, fait: () => GS.activite || GS.dehorsT > 0 },
  { id: 'rue', texte: () => `Le rond à droite ouvre le menu${coarse && !SAISIE.manette ? '' : ' [Échap]'} : « Aller » choisit où aller (le chemin s’allume au sol), « Travailler » te trouve un métier.`, quand: () => !S.lieu && T.mode === 'pied', fait: () => !!T.zem || T.mode !== 'pied' || !!VIE.data?.metier },
  { id: 'vie', texte: 'En haut à gauche : ton argent et ta faim. Mange quand elle baisse — maquis, food court, ou chez toi.', quand: () => GS.dehorsT > 16 && !!VIE.data?.metier, fait: () => !!VIE.service, duree: 40 }, // se ferme quand on commence à travailler
];
function majGuideSalon(dt) {
  if (!guideSalon?.actif()) return;
  if (S.couche) GS.vuCouche = true;
  if (S.activite) GS.activite = true;
  if (!S.lieu) GS.dehorsT += dt;
  if (GS.px !== null && T.mode === 'pied') { const d = Math.hypot(S.x - GS.px, S.z - GS.pz); if (d < .8) GS.marche += d; } // les sauts (entrer, sortir, se lever) ne comptent pas
  GS.px = S.x; GS.pz = S.z;
  guideSalon.maj(dt);
}
/**
 * Le bandeau du haut — la barre du salon, l'argent, la mini-carte — ne fait pas la même hauteur partout : la
 * barre passe sur deux lignes dès que l'écran se resserre. Le guide, le chapitre et la carte se calaient sous une
 * hauteur écrite en dur (50, 56, 58, 84 px selon les endroits) et se retrouvaient dessus : sur un téléphone tout
 * se chevauchait, en portrait comme à l'horizontale (retours des testeurs du 24/10). On mesure donc deux hauteurs,
 * en deux temps pour qu'aucune ne se mesure à travers elle-même : --sl-barre, le bas de la seule barre du salon
 * (l'argent et la mini-carte s'y rangent dessous), puis --sl-bandeau, le bas de tout l'ensemble (le guide, la
 * rond du menu et ses fenêtres s'y rangent dessous).
 */
function mesurerBandeau() {
  if (bandeauVu) return;
  const els = ['.sl-haut', '.vie-hud:not(.ouvert)', '.mini-carte'].map(s => $(s)).filter(Boolean);
  if (!els.length) return;
  bandeauVu = true;
  const bas = liste => { let b = 0; for (const e of liste) { if (e.hidden || !e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.top < innerHeight * .35) b = Math.max(b, r.bottom); } return Math.round(b); };
  const poser = () => {
    const racine = document.documentElement, barre = $('.sl-haut');
    racine.style.setProperty('--sl-barre', `${barre ? bas([barre]) : 0}px`); // la barre du salon : elle ne dépend de rien
    racine.style.setProperty('--sl-bandeau', `${bas(els)}px`); // puis l'argent et la mini-carte, une fois rangés dessous
    const r = $('.sl-rail')?.getBoundingClientRect(); // les fenêtres des objectifs et des gestes s'ouvrent sous le rond du menu
    if (r?.height) racine.style.setProperty('--sl-pop', `${Math.round(r.bottom + 8)}px`);
  };
  const ro = new ResizeObserver(poser); for (const e of [...els, $('.sl-rail')].filter(Boolean)) ro.observe(e); // le rond du menu ne compte pas dans le bandeau, mais il fixe --sl-pop
  addEventListener('resize', poser); poser();
}
let bandeauVu = false;
/** Le clavier d'un téléphone monte par-dessus le bas de l'écran : la discussion se pose dessus (--clavier). */
function suivreClavier() {
  const vv = window.visualViewport; if (!vv) return;
  const poser = () => document.documentElement.style.setProperty('--clavier', `${Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop))}px`);
  vv.addEventListener('resize', poser); vv.addEventListener('scroll', poser); poser();
}

/**
 * Les véhicules que la circulation doit contourner sans les gérer (etat.js, E.garees), à 150 m du joueur : le sien quand il
 * est garé, le zém hélé qui vient ou attend, ceux des autres joueurs, garés ou au volant. Les voitures de la circulation
 * passaient au travers ; elles s'arrêtent maintenant derrière, puis les contournent (circulation.js).
 */
function majGarees() {
  const L = E.garees; L.length = 0;
  // Jusqu'à 320 m : la circulation roule jusqu'à 300 m du joueur (circulation.js, LOIN). À 150 m, une voiture garée plus
  // loin n'était plus un obstacle : la circulation lui passait au travers, et y restait encastrée quand on revenait.
  const mettre = V => { if (V?.g && V.g.visible !== false && V.D && (V.x - S.x) ** 2 + (V.z - S.z) ** 2 < 320 * 320) L.push({ x: V.x, z: V.z, cap: V.cap, hl: V.D.long / 2, hw: V.D.larg / 2 }); };
  if (T.mode !== 'conduit' && T.mode !== 'apprenti') mettre(T.veh); // au volant, c'est le joueur lui-même (E.joueur)
  if (T.mode !== 'passager') mettre(T.zem?.V);
  for (const A of S.autres.values()) { mettre(A.garee); if (A.g?.visible) mettre(A.veh); }
  for (const V of voituresDuVillage()) mettre(V); // les voitures des visiteurs du Village de l'innovation (village-gens.js)
}
/** L'appel du rond du menu s'arrête dès qu'on l'a ouvert une fois. */
function vuMenu() {
  $('#slMenuBtn')?.classList.remove('appel');
  try { localStorage.setItem('cotonou3d.vuMenu', '1'); } catch { /* navigation privée */ }
}

export function majSalon(dt) {
  if (!S.actif) { E.joueur = null; majAmbianceSalon(dt, null); return; }
  majGuideSalon(dt);
  const t = S.touches, j = S.joy, tir = tirEnCours(); // au stand du lance-pierre : on ne marche plus, la caméra vise les cibles
  const pad = S.pad && performance.now() - S.padT < 250 ? S.pad : null; // manette (voir manette.js), si elle vient de parler : débranchée ou menu ouvert, on n'avance plus
  const jc = j && T.mode === 'conduit' && !T.veh?.vol ? joyConduite(j) : null; // au doigt, sur la route : on pousse le rond vers où l'on veut aller
  const fige = S.menu || tir || faviBloque(); // une scène de l'histoire (favi.js) : on ne marche pas
  const av = fige ? 0 : THREE.MathUtils.clamp((t.has('avant') ? 1 : 0) - (t.has('arriere') ? 1 : 0) + (jc ? jc.av : j ? j.y : 0) + (pad ? -pad.ly + (T.mode === 'conduit' ? pad.rt - pad.lt : 0) : 0), -1, 1);
  const tour = fige ? 0 : THREE.MathUtils.clamp((t.has('gauche') ? 1 : 0) - (t.has('droite') ? 1 : 0) + (jc ? jc.tour : j ? -j.x : 0) - (pad ? pad.lx : 0), -1, 1);
  majVie(dt); majGarage(dt); majCommerces(dt); majChapitres(dt); majJournee(dt); majVisites(dt); majMonEtiquette(dt); majDeco(dt); majAlbum(dt); majTresor(dt); majVillage(dt); majVillageGens(dt); majVoleur(dt); majEpargne(dt); majAdji(dt); majCarteSalon(); majLancePierre(dt, S); majFauxFrere(dt, S);
  for (const A of S.autres.values()) { const G = A.garee; if (G?.g.visible && (G.x - S.x) ** 2 + (G.z - S.z) ** 2 < 1600) E.circulation.push({ px: G.x, pz: G.z, cap: G.cap, hl: G.D.long / 2, hw: G.D.larg / 2, v: 0, type: G.type }); } // vidée à chaque image (main.js)
  majGarees();
  majCourseVelo(dt, S); // la course à vélo de RideCorniche : ses cyclistes roulent, et deviennent des obstacles (course-velo.js)
  // Après un rechargement, la moto du patron revient dès qu'on est dehors et à pied (au réveil, en sortant de chez soi ;
  // tout de suite si l'on arrive dans la rue, à côté d'un ami) : jamais dans une pièce (testeur, 03/11).
  if (S.reprise && !S.lieu && T.mode === 'pied' && !T.trans) { S.reprise = false; reprendreJournee(); }
  let suivi = majTrajets(dt, av, tour); // en voiture, à moto, derrière un zém : c'est le véhicule qui bouge
  if (T.mode === 'ami') suivi = majAmi(); // derrière un ami : c'est lui qui conduit
  // La circulation s'arrête devant lui (trafic.js, circulation.js) ; dedans, elle l'ignore. Elle doit connaître sa taille :
  // au volant, ce n'est plus un piéton mais une voiture de 4,4 m, et les autres s'arrêtaient à son milieu, déjà dans sa carrosserie.
  if (S.saut && T.mode === 'pied' && !S.lieu && !S.gradin) placeLibre(); // on vient d'arriver (sorti de chez soi, téléporté…) ; pas assis sur un banc : le banc est un obstacle, on en était chassé
  const J = S.lieu ? null : suivi ?? S;
  if (J) {
    const Vj = T.mode === 'conduit' ? T.veh : T.mode === 'passager' ? T.zem?.V : T.mode === 'ami' ? S.autres.get(S.ami)?.veh : null;
    J.hl = Vj ? (Vj.D?.long ?? 2) / 2 : .3; J.hw = Vj ? (Vj.D?.larg ?? .8) / 2 : .3;
    J.enLair = (Vj?.alt || 0) > 2.5; // la Roadster en vol : la circulation passe dessous (circulation.js, trafic.js)
    // Depuis combien de temps pousse-t-on sans avancer ? Un testeur s'est retrouvé « coincé entre les voitures,
    // il ne pouvait même pas avancer, il a dû descendre et prendre un zém ». La circulation s'en sert pour
    // desserrer l'embouteillage devant lui (circulation.js).
    const avance = Math.hypot(J.x - (S.xAvant ?? J.x), J.z - (S.zAvant ?? J.z)) / Math.max(dt, .001);
    S.xAvant = J.x; S.zAvant = J.z;
    S.coince = Math.abs(av) > .2 && avance < .4 ? (S.coince || 0) + dt : 0;
    J.coince = S.coince;
  }
  E.joueur = J;
  if (!suivi && !majMaison(dt, av, tour)) { // chez soi, couché, sous la douche ou aux fourneaux : la maison place le personnage
    if (S.gradin && Math.abs(av) > .05) leverGradins(); // assis dans les gradins : avancer, c'est se lever
    if (S.gradin && Math.hypot(S.x - S.gradin.x, S.z - S.gradin.z) > 1.5) { S.gradin = null; if (!S.lieu) S.y = 0; } // parti autrement (« Aller à », zém…)
    // On va là où regarde la caméra, pas là où le personnage tourne le dos : pousser vers l'avant, c'est aller
    // vers le fond de l'écran, quel que soit l'angle de la caméra. Le personnage pivote vers sa direction, et
    // l'on retire le même angle à l'orbite pour que la caméra reste où elle est pendant qu'il tourne sous elle ;
    // elle revient d'elle-même dans son dos quelques instants plus tard (plus bas). En voiture ou à moto, rien
    // ne change : c'est majTrajets qui pilote, avec un guidon.
    const pousse = Math.min(1, Math.hypot(av, tour));
    if (pousse > .05) {
      const vise = S.cap + S.orbite + Math.atan2(tour, av);
      let ecart = vise - S.cap; ecart = Math.atan2(Math.sin(ecart), Math.cos(ecart));
      const pas = ecart * Math.min(1, dt * 9);
      S.cap += pas; S.orbite -= pas;
    }
    // Courir : Maj au clavier, le bouton « Courir » ou le joystick poussé jusqu'au bord sur téléphone, la manette à fond.
    // Dehors, au clavier, on court aussi quand on garde une flèche enfoncée plus d'une seconde : sur ordinateur, on ne
    // trouvait pas la touche Maj — « sur PC je ne peux pas courir, je ne peux que marcher » (27/10).
    // 04/12, « le personnage court trop lentement, c'est énervant, ça ne motive pas » : on marchait à 1,7 m/s (un pas de
    // promenade) et il fallait tenir une flèche 1,1 s, ou pousser le joystick tout au bord, pour courir à 5,2 m/s.
    // Maintenant : marche vive à 2,4 m/s, course à 7,2 m/s (un bon footing de jeu), dès 0,35 s au clavier et aux deux
    // tiers du joystick. Dans une pièce, on garde la marche (sauf Maj ou « Courir »).
    // S.marcher : l'histoire demande de marcher (le python sur les épaules, favi-ouidah.js) : pas de course automatique.
    const marcher = S.lieu || (S.marcher && faviActif());
    S.pousseT = !marcher && ['avant', 'arriere', 'gauche', 'droite'].some(k => t.has(k)) ? (S.pousseT || 0) + dt : 0;
    const court = t.has('court') || S.court || S.pousseT > .35 || (j && Math.hypot(j.x, j.y) > (marcher ? .95 : .68)) || (pad && (pad.court || Math.hypot(pad.lx, pad.ly) > (marcher ? .95 : .8)));
    const v = (court ? Math.max(pousse, .85) * 7.2 : pousse * 2.4) * vitesseFaim(); // trop faim : plus lent
    deplacer(S.x + Math.sin(S.cap) * v * dt, S.z + Math.cos(S.cap) * v * dt);
    const marche = Math.abs(v) > .05;
    if (marche || Math.abs(tour) > .05) { S.geste = 'idle'; S.gesteFin = 0; }
    if (S.tabouret && (S.lieu || (S.geste !== 'assis' && S.geste !== 'telephone') || Math.hypot(S.x - S.tabouret.x, S.z - S.tabouret.z) > .3)) retirerTabouret();
    else if (S.gesteFin && performance.now() > S.gesteFin) { S.geste = 'idle'; S.gesteFin = 0; }
    S.anim = marche ? (court && S.moi?.userData.peut?.('course') ? 'course' : 'marche') : S.geste;
    if (S.tel && !S.telFin && S.geste !== 'telephone' && !S.appel) rangerTelephone(); // on range le téléphone en se levant (pas pendant un appel)
    if (S.appel && S.appel.etat !== 'recu' && S.geste !== 'telephone') { if (S.geste === 'assis') prendreTelephone(); else if ((!S.tel || (S.tel.oreille && S.tel.oreille !== S.moi)) && T.mode === 'pied') telephoneEnMain(0); } // changé de tenue en plein appel : le nouveau corps reprend le téléphone // assis ou relevé pendant l'appel
    if (S.moi) { S.moi.visible = true; S.moi.position.set(S.x, S.y, S.z); S.moi.rotation.y = S.cap; S.moi.userData.allure?.(Math.abs(v)); S.moi.userData.jouer(S.anim); piedsNus(S.moi, !!S.lieu?.piedsNus); } // pieds nus dans la mosquée, même après un changement de tenue
  }
  // Caméra derrière soi (ou derrière le véhicule), à la distance et l'inclinaison choisies : glisser vers le haut ou
  // le bas, molette, touche V, stick droit de la manette. De très haut, on voit le quartier comme sur une carte.
  if (pad) S.tangage = THREE.MathUtils.clamp(S.tangage + pad.ry * 1.2 * dt, -.15, 1.48);
  const P = suivi || S, dist = suivi ? Math.max(S.dist, suivi.dist) : S.dist, inc = S.lieu ? Math.min(S.tangage, S.couche ? .9 : .35) : S.tangage; // dedans, à hauteur d'yeux ; couché, on regarde le lit d'en haut
  const hc = S.couche ? .6 : 1.55; // hauteur visée : la tête, ou le lit
  // Couché, on vise la tête sur l'oreiller (1,45 m des pieds) et non le milieu du lit : sur un téléphone en hauteur, elle sortait du cadre.
  const O = S.couche ? { x: S.couche.x - Math.sin(S.couche.a) * 1.45, y: P.y, z: S.couche.z - Math.cos(S.couche.a) * 1.45, cap: P.cap } : P;
  cible.set(O.x, O.y + hc, O.z);
  // Le combat du Favi (combat.js, S.viseCam) : la caméra regarde entre Koffi et l'ombre marquée. Centrée sur Koffi et
  // penchée vers lui, elle laissait les ombres à 15-30 m juste au-dessus du bord de l'écran (04/12).
  if (S.viseCam && !S.lieu && !suivi) { const dx = S.viseCam.x - O.x, dz = S.viseCam.z - O.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d * .45, 7) / d; cible.x += dx * k; cible.z += dz * k; cible.y -= .5; }
  // Glisser sur la ville (ou le stick droit) fait tourner la caméra autour de soi ou de son véhicule, sans les faire tourner :
  // on se regarde de face, de côté. Quand on avance, elle revient doucement derrière (pas pendant qu'on la tourne).
  if (pad && Math.abs(pad.rx) > .05) { S.orbite -= pad.rx * 2 * dt; S.orbiteT = performance.now(); }
  S.orbite = Math.atan2(Math.sin(S.orbite), Math.cos(S.orbite));
  const bouge = Math.abs(av) > .05 || Math.abs(tour) > .05 || (Math.abs(suivi?.v ?? T.veh?.v ?? 0) > 1 && T.mode !== 'pied');
  if (S.lieu) { // dans une pièce : on marche vers le fond de l'écran, la caméra n'a pas à revenir dans le dos ; à l'arrêt, elle glisse vers l'angle qui laisse le plus de recul
    if (!bouge && performance.now() - S.orbiteT > 1200) { const d = angleDedans(O, dist, inc); S.orbite += Math.atan2(Math.sin(d - S.orbite), Math.cos(d - S.orbite)) * (1 - Math.exp(-dt * 1.6)); }
  } else if (bouge && performance.now() - S.orbiteT > 1200) { const o = suivi?.orbite ?? 0; S.orbite = o + Math.atan2(Math.sin(S.orbite - o), Math.cos(S.orbite - o)) * Math.exp(-dt * 2.2); } // en avion, elle revient sur le côté (vol.js)
  const lacet = P.cap + S.orbite;
  voulue.set(O.x - Math.sin(lacet) * dist * Math.cos(inc), O.y + hc + dist * Math.sin(inc), O.z - Math.cos(lacet) * dist * Math.cos(inc));
  if (S.lieu) { // la caméra reste dans la pièce, sous le plafond, et ne passe pas au travers des cloisons
    const k = perche(S.lieu, cible, voulue);
    voulue.set(cible.x + (voulue.x - cible.x) * k, cible.y + (voulue.y - cible.y) * k, cible.z + (voulue.z - cible.z) * k);
    const [lx, lz] = limiter(S.lieu, voulue.x, voulue.z, MARGE_PIECE); voulue.set(lx, Math.min(voulue.y, plafondDe(S.lieu)), lz); // filet, si la cible elle-même touche une cloison
  }
  else if (!suivi?.libre && voulue.y - P.y < 14) { // dehors, au ras des toits : si un bâtiment se trouve entre le personnage et la caméra, elle s'approche (jamais dans un mur) ; pas en avion
    // Douze rayons et un pas de 58 cm à 7 m de recul : la caméra pouvait s'arrêter dans la façade, et comme le
    // plan rapproché est à 60 cm, on voyait l'intérieur du bâtiment (retour d'un testeur, 24/10). Vingt-quatre
    // rayons, la caméra testée comme une bulle de 55 cm (pas comme un point), et on recule de 50 cm en plus.
    const lg = Math.hypot(voulue.x - cible.x, voulue.z - cible.z), marge = lg > .5 ? .5 / lg : 0;
    let k = 1;
    for (let i = 1; i <= 24; i++) {
      const f = i / 24, px = cible.x + (voulue.x - cible.x) * f, pz = cible.z + (voulue.z - cible.z) * f;
      const dedans = dansBatiment(px, pz) || BULLE.some(([u, v]) => dansBatiment(px + u, pz + v)) || profondeurRue(px, pz, .55) > 0 || obstacleArene(px, pz, .55) > 0; // ni bâtiment, ni mur de parcelle ou portail, ni mur de l'arène
      if (dedans) { k = Math.max(.15, f - marge); break; }
    }
    // Le long d'un mur, le rayon y entrait et en sortait d'une image à l'autre : la caméra avançait et reculait sans cesse
    // (vidéo d'un testeur, 22/10). Elle se rapproche aussitôt (jamais dans le mur), mais ne recule que doucement.
    S.bras = k < S.bras ? k : S.bras + (k - S.bras) * (1 - Math.exp(-dt * 2.5));
    if (S.bras < .999) voulue.set(cible.x + (voulue.x - cible.x) * S.bras, cible.y + (voulue.y - cible.y) * S.bras + .4 * Math.min(1, (1 - S.bras) * 6), cible.z + (voulue.z - cible.z) * S.bras);
  } else S.bras = 1;
  if (S.saut || suivi?.libre) { camera.position.copy(voulue); S.saut = false; } else camera.position.lerp(voulue, 1 - Math.exp(-dt * (suivi ? 6.5 : 7))); // en avion (temps accéléré), la caméra reste collée derrière
  controls.target.copy(cible);
  if (suivi?.oeil) { camera.position.copy(suivi.oeil); controls.target.copy(suivi.vise); } // en avion, la vue du hublot
  if (tir) { cameraTir(controls); if (S.moi) S.moi.visible = false; } // à la place de ses yeux : on ne voit que le lance-pierre
  for (const b of [$('#slVue'), $('#slVue2')]) if (b && b.disabled !== !!S.lieu) { b.disabled = !!S.lieu; b.title = S.lieu ? 'La vue change une fois dehors' : 'Changer de vue (V)'; } // dedans, la caméra reste près de soi : le premier clic ne faisait rien
  const near = suivi?.near ?? (S.lieu || tir ? .3 : .6); if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); } // dehors : deux fois plus de précision de profondeur au loin
  // Dans une pièce, téléphone en hauteur : à 45°, l'image ne fait que 21° de large et le personnage la remplit ; les murs
  // empêchent de reculer, alors on ouvre l'angle (jusqu'à 70°, ~60° de large visés). Ordinateur, paysage : 45°, inchangé.
  const fov = tir ? fovTir() : suivi?.fov ? suivi.fov : S.lieu ? THREE.MathUtils.clamp(2 * Math.atan(Math.tan(Math.PI / 6) / camera.aspect) * 180 / Math.PI, 45, 70) : 45;
  if (Math.abs(camera.fov - fov) > .1) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // Téléphone en hauteur : le bas de l'écran est pris par le joystick, les boutons et le guide. On remonte l'image de 12 %
  // (le personnage passe au tiers supérieur) au lieu de le laisser au milieu, derrière la carte du guide.
  const haut = !tir && coarse && innerHeight > innerWidth * 1.2 && T.mode !== 'avion'; // en avion : l'avion au milieu, l'horizon au-dessus
  // setViewOffset fixe aussi camera.aspect (largeur / hauteur données) : avec (1, 1…), l'image devenait carrée, étirée deux fois en hauteur.
  if (haut !== !!camera.view?.enabled) { if (haut) camera.setViewOffset(camera.aspect, 1, 0, .12, camera.aspect, 1); else camera.clearViewOffset(); }
  majFavi(dt); // l'histoire du Favi : ses personnages, sa ligne, et la caméra de ses scènes (après celle du salon)
  majAmbianceSalon(dt, { x: P.x, z: P.z, dedans: !!S.lieu, public: !!S.lieu && !S.lieu.prive, clients: S.lieu ? 0 : genteCommerces(S.x, S.z) }); // les bruits de la ville (ambiance-salon.js)
  // Où il y a du monde, dans le menu « Aller à » : toutes les deux secondes, c'est bien assez.
  // Sa position aux autres, cinq fois par seconde (et au moins toutes les 2,5 s pour rester « présent »).
  S.envoi -= dt; S.depuis += dt;
  if (S.envoi <= 0 && S.canal) {
    S.envoi = ENVOI * (1 + S.autres.size / 30); // à trente en ville, 0,4 s : l'interpolation (kk) comble le reste
    const vh = T.mode === 'conduit' ? T.veh.type : T.mode === 'passager' ? 'zem' : T.mode === 'avion' ? 'avion' : T.mode === 'apprenti' ? 'tokpa' : ''; // le véhicule sous soi, pour les amis
    // Son véhicule garé : les autres le voient dans la rue et peuvent s'y installer (« un inconnu ne voit pas ma voiture »).
    const G = T.veh && T.mode !== 'conduit' && T.mode !== 'apprenti' && VEH_GARES.includes(T.veh.type) ? T.veh : null, ex = S.expulse && performance.now() < S.expulse.fin ? [S.expulse.u] : null;
    const e = { n: S.nom, m: S.modele, x: r2(S.x), z: r2(S.z), h: r2(S.cap), a: S.anim, i: S.lieu ? (S.lieu.prive ? `${S.lieu.id}~${S.R?.id || ''}` : S.lieu.id) : '', y: r2(S.y), vh, ...(vh === 'avion' ? etatVol() : {}), ...(T.mode === 'ami' ? { sur: S.ami } : {}), ...(T.mode === 'apprenti' ? { ap: 1 } : {}), ...(G ? { gv: [G.type, r2(G.x), r2(G.z), r2(G.cap)] } : {}), ...(T.veh?.peinture && !T.veh.travail ? { vc: T.veh.peinture } : {}), ...(ex ? { ex } : {}), ...(VIE.data ? { ti: rangDe(fortune()), sr: serieActuelle() } : {}), ...(S.tel ? { tl: 1 } : {}), ...(faviActif() ? { fv: 1 } : {}), ...etatAmis() }, k = JSON.stringify(e);
    if (k !== S.dernier || S.depuis > 2.5) { S.dernier = k; S.depuis = 0; S.canal.envoyer(e); }
  }
  // Les autres, lissés entre deux nouvelles.
  const kk = 1 - Math.exp(-dt * 8), now = performance.now();
  for (const A of S.autres.values()) {
    const e = A.etat; if (!e) continue;
    const enAvion = e.vh === 'avion' && !(e.i || S.lieu), ey = typeof e.y === 'number' ? e.y : 0;
    if (Math.hypot(e.x - A.x, e.z - A.z) > (enAvion ? 400 : 30)) { A.x = e.x; A.z = e.z; A.y = ey; } // il vient d'utiliser « Aller à »
    const dx = e.x - A.x, dz = e.z - A.z; A.x += dx * kk; A.z += dz * kk; A.y = (A.y ?? ey) + (ey - (A.y ?? ey)) * kk;
    A.vitesse = Math.hypot(dx * kk, dz * kk) / Math.max(dt, .001); // à l'arrêt, la position lissée rattrape la dernière reçue et la vitesse tombe à 0
    let da = (e.h || 0) - A.cap; da = Math.atan2(Math.sin(da), Math.cos(da)); A.cap += da * kk;
    // L'histoire du Favi se joue seul (03/12, « on se retrouve dans la même histoire mais de personnages différents ») :
    // dedans, on ne voit personne ; dehors, on ne voit pas ceux qui y sont (fv). Ni lui, ni son véhicule, ni sa voiture garée.
    if (faviActif() || e.fv) {
      if (A.avion) { retirerAvion(A.avion); A.avion = null; }
      vehiculeDe(A, null); vehiculeGareDe(A, null); if (A.g) A.g.visible = false; // vehiculeDe le rendrait visible : après
      if (A.bulle && now > A.bulleFin) retirerBulle(A);
      continue;
    }
    const pres = (A.x - S.x) ** 2 + (A.z - S.z) ** 2 < VU * VU;
    if (A.g) { A.g.visible = pres && (e.i || '') === (S.lieu?.id || '') && !enAvion; piedsNus(A.g, !!INTERIEURS.get(e.i)?.piedsNus); } // dans la même pièce (ou dehors) et assez près ; en avion, on voit l'avion ; pieds nus à la mosquée
    if (enAvion) { A.avion ??= creerAvion(); poserAvion(A.avion, A.x, A.y, A.z, A.cap, e.ta || 0, e.ro || 0); }
    else if (A.avion) { retirerAvion(A.avion); A.avion = null; }
    // Tous les véhicules, ceux qu'on achète aussi : un ami au volant de sa citadine ou de son Roadster marchait à vide
    // au milieu de la route chez les autres.
    const V = vehiculeDe(A, VEH_AMIS.includes(e.vh) && !(e.i || S.lieu) ? e.vh : null, PEIGNABLES.includes(e.vh) ? couleurValide(e.vc) : null); // sa peinture : pas sur le zém qu'il a hélé
    if (enAvion) { /* dans l'avion : on ne le voit pas */ }
    else if (V) { V.x = A.x; V.z = A.z; V.cap = A.cap; V.y = typeof e.y === 'number' ? e.y : 0; V.g.position.set(V.x, V.y, V.z); V.g.rotation.y = V.cap; if (e.ap) assoirApprenti(A.g, V); else asseoirSur(A.g, V, e.vh === 'zem'); } // l'ami apprenti : assis à la porte ouverte du tokpa-tokpa (metiers.js) ; au volant, on le voit à gauche, par les vitres
    else if (e.sur && A.g && !(e.i || S.lieu)) { // passager d'un ami : assis derrière lui, ou à sa place dans la voiture (on le voit par les vitres, testeur 04/11)
      const Vd = e.sur === S.R?.id ? T.veh : vehiculeAmi(S.autres.get(e.sur)); // dans sa voiture, qu'elle roule ou soit garée
      if (Vd) asseoirSur(A.g, Vd, placeAmi(e.sur, A.id)); else { A.g.position.set(A.x, ey, A.z); A.g.rotation.y = A.cap; }
    }
    else if (A.g) { A.g.userData.velo?.(null); A.g.position.set(A.x, typeof e.y === 'number' ? e.y : 0, A.z); A.g.rotation.y = A.cap; A.g.userData.allure?.(A.vitesse ?? 0); A.g.userData.jouer(Math.hypot(dx, dz) > .2 ? (e.a === 'course' && A.g.userData.peut?.('course') ? 'course' : 'marche') : ANIMS.has(e.a) ? e.a : 'idle'); } // l'ami qui court, court aussi chez soi
    const G = vehiculeGareDe(A, !S.lieu && Array.isArray(e.gv) && VEH_GARES.includes(e.gv[0]) && e.gv.slice(1, 4).every(Number.isFinite) ? e.gv : null, couleurValide(e.vc));
    if (G) {
      G.g.visible = (G.x - S.x) ** 2 + (G.z - S.z) ** 2 < VU * VU;
      if (!G.etiquette) { G.etiquette = etiquette(ETIQUETTE_GARE[G.type](A.nom)); G.etiquette.position.y = G.D.cache ? 2.2 : 1.7; G.g.add(G.etiquette); }
      G.etiquette.visible = Math.hypot(G.x - S.x, G.z - S.z) > 4.5; // tout près, elle couvrait le nom des gens
    }
    if (A.bulle && now > A.bulleFin) retirerBulle(A);
    telDe(A, e);
  }
  if (S.bulle && now > S.bulleFin) retirerBulle(S);
  // Les actions du moment : entrer, sortir, monter, descendre, faire le plein, commander… (jusqu'à trois boutons, touche E).
  S.devant = S.lieu || T.mode !== 'pied' ? null : porteProche(S.x, S.z);
  // La porte se voit de 7 m, le véhicule de 3 à 4,5 m : la moto du patron ou le zém hélé, arrêtés devant la maison,
  // faisaient rentrer chez soi avec [E] au lieu de monter dessus. Le plus proche des deux passe en premier.
  const entrer = S.devant ? [{ texte: S.devant.entrer || `Entrer dans ${S.devant.nom}`, f: () => dedans(S.devant) }] : [];
  const vehAvant = !!S.devant && [T.veh, T.zem?.phase === 'attend' ? T.zem.V : null].some(V => V && Math.hypot(V.x - S.x, V.z - S.z) < Math.hypot(S.devant.porte[0] - S.x, S.devant.porte[1] - S.z));
  S.actions = T.mode === 'ami' ? actionsAmi()
    : occupe() ? actionsMaison() // couché : se lever ; sous la douche, aux fourneaux : arrêter
    : S.gradin ? [{ texte: 'Se lever', f: leverGradins }, ...actionsAppel()]
    : tir ? actionsLancePierre(S, T)
    : [...(S.appel?.etat === 'recu' ? actionsAppel() : []), ...actionsFavi(), ...amisAuVolant(), ...(vehAvant ? [] : entrer), ...actionsAkpakpa(), ...actionsGarages(), ...(!S.lieu && T.mode === 'pied' && siegeGradins(S.x, S.z) ? [{ texte: 'S’asseoir dans les gradins', f: assoirGradins }] : []), ...actions(), ...actionsGarage(), ...actionsProprio(), ...(vehAvant ? entrer : []), ...actionsBalade(), ...actionsCaiCai(), ...actionsCourseVelo(S), ...actionsSalle(S, T), ...actionsLancePierre(S, T), ...actionsFauxFrere(S, T), ...actionsArcade(), ...actionsVillageGens(), ...actionsVoleur(), ...actionsCommerces(), ...actionsMaison(), ...(S.lieu && T.mode === 'pied' ? [{ texte: 'Sortir', f: () => dehors() }] : []), ...actionsGoDrive(), ...(S.appel && S.appel.etat !== 'recu' ? actionsAppel() : [])]; // l'action du lieu d'abord, « Sortir » en dernier
  // La touche de chaque bouton : celle de la manette si l'on joue avec (✕ □ ○ sur PlayStation, A X B sur Xbox), sinon E, R, F.
  // Une manette branchée mais posée affichait ses boutons même au clavier : c'est la dernière saisie qui compte (saisie.js).
  const touches = SAISIE.manette ? (SAISIE.ps ? ['✕', '□', '○'] : ['A', 'X', 'B']) : coarse ? null : ['E', 'R', 'F'];
  majTenu();
  ['#slEntrer', '#slAction2', '#slAction3'].forEach((sel, k) => { // trois au plus (apprenti à l'arrêt : encaisser, crier, donner le départ)
    const b = $(sel), a = S.actions[k], tenu = TENU.k === k && !TENU.fait ? Math.max(1, Math.ceil((TENU.duree - performance.now() + TENU.t0) / 1000)) : 0;
    const txt = !a ? '' : tenu ? `${a.texte.split(' · ')[0]} · encore ${tenu} s…` : `${a.texte}${touches ? ` (${touches[k]})` : ''}`;
    if (b && b.textContent !== txt) { b.textContent = txt; b.hidden = !txt; }
  });
}

// Dans une petite pièce, reculer derrière soi collait la caméra au dos (au réveil, on ne voyait que la couverture) :
// on cherche autour du personnage l'angle qui laisse le plus de recul, murs et cloisons compris. L'angle déjà choisi
// garde un avantage, pour que la caméra n'hésite pas entre deux coins.
/**
 * Quelle part de la perche caméra (de `c` vers `v`) tient dans la pièce : 1 si tout y tient. On rabattait la
 * caméra sur le bord (limiter) au lieu de la rapprocher : elle quittait l'axe du personnage et finissait plaquée
 * dans un angle, à 42 cm d'une cloison alors que son plan rapproché est à 30, et le mur occupait la moitié de
 * l'écran — « espace vide », « c'est bizarre et vilain » (deux testeurs, 24/10, au réveil dans la chambre).
 * Maintenant elle se rapproche en restant derrière lui, comme le fait déjà la caméra du dehors.
 */
// 60 cm de marge ne suffisaient pas : l'enduit à 60 cm d'un objectif grand angle remplit encore le tiers de
// l'écran. Et la caméra, calée juste sous le plafond, regardait la cloison de haut. On la garde à 2 m du sol.
const MARGE_PIECE = .95;
const plafondDe = I => S.y + Math.min(I.plafond ? I.plafond - .35 : 4, 2.05);
function perche(I, c, v) {
  const [px, pz] = I.centre;
  // Jusqu'où aller avant de sortir : les deux cloisons extérieures, les cloisons intérieures, puis le plafond.
  const borne = (a, b, h) => (Math.abs(b) <= h || b === a ? 1 : Math.max(0, ((b > 0 ? h : -h) - a) / (b - a)));
  // murEntre s'arrête au dernier échantillon avant la cloison, sans marge : la caméra finissait à 86 cm d'un
  // enduit, qui remplissait l'écran. On recule d'autant que pour les murs de la pièce.
  const lg = Math.hypot(v.x - c.x, v.z - c.z) || 1;
  let k = murEntre(I, c.x, c.z, v.x, v.z); if (k < 1) k = Math.max(0, k - MARGE_PIECE / lg);
  k = Math.min(k, borne(c.x - px, v.x - px, I.w / 2 - MARGE_PIECE), borne(c.z - pz, v.z - pz, I.d / 2 - MARGE_PIECE));
  const haut = plafondDe(I); if (v.y > haut && v.y !== c.y) k = Math.min(k, Math.max(0, (haut - c.y) / (v.y - c.y)));
  return THREE.MathUtils.clamp(k, .22, 1); // jamais dans la tête du personnage
}

function angleDedans(P, dist, inc) {
  const L = S.lieu; if (S.dedansL !== L) { S.dedansL = L; S.dedansD = 0; }
  const c = { x: P.x, y: P.y + 1.35, z: P.z }, v = { x: 0, y: P.y + 1.35 + dist * Math.sin(inc), z: 0 };
  const recul = d => { const l = P.cap + d; v.x = P.x - Math.sin(l) * dist * Math.cos(inc); v.z = P.z - Math.cos(l) * dist * Math.cos(inc); return dist * perche(L, c, v); };
  let best = S.dedansD, bs = recul(best) - .3 * Math.abs(best) + .4;
  for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const s = recul(d) - .3 * Math.abs(d); if (s > bs) { bs = s; best = d; } }
  return (S.dedansD = best);
}

// ---------- Menu : argent, logement, travail, commerces, inviter, quitter (bouton « Menu » ou Échap) ----------
// Demande du 21/10 : moins de choses à l'écran. Replié, le panneau du haut à gauche ne garde que l'argent, la faim,
// l'essence et la vitesse en conduisant, la mission, « Travailler » et « Menu » (le reste : CSS .vie-hud:not(.ouvert)).
// Depuis le 26/10, c'est aussi le seul menu du jeu : le rond à droite l'ouvre, et les actions de l'ancienne colonne
// d'icônes (objectifs, travailler, aller, gestes, m'habiller, vue) y sont des tuiles, en tête.
function menu(ouvrir) {
  const el = $('#vieHud'); if (!el || (ouvrir && el.hidden)) return;
  el.classList.toggle('ouvert', ouvrir); $('#vhVoile').hidden = !ouvrir; $('#slMenuBtn')?.setAttribute('aria-expanded', String(ouvrir));
  S.menu = ouvrir; if (ouvrir) { S.touches.clear(); majSon(); vuMenu(); }
}
// Son : le même interrupteur que le bouton Son de Zém Run (AUDIO.muet). La ville, les pièces et les voix s'y plient.
function majSon() {
  const b = $('#vhSon'); if (b) { b.textContent = AUDIO.muet ? 'Son : coupé' : 'Son : activé'; b.setAttribute('aria-pressed', String(!AUDIO.muet)); }
  $('#jhSon')?.setAttribute('aria-pressed', String(!AUDIO.muet));
}

// ---------- Avec un ami : il conduit sa moto ou sa voiture, on monte avec lui ----------
// Il s'arrête à côté de soi : « Monter derrière … » (une place sur la moto, trois dans la voiture). On est alors porté par
// son véhicule tel que ses messages le placent ; il voit son passager assis derrière lui. « Aller à » lui demande de
// nous emmener (son message a un bouton « Y aller » qui trace son GPS). Il descend, entre quelque part ou s'en va : on
// descend aussi. Dans la ville publique, c'est pareil avec quelqu'un qu'on vient de rencontrer.
// Son véhicule garé se voit aussi chez les autres (`gv`), et l'on peut s'y installer en l'attendant : quand il prend le
// volant, on part avec lui. Le propriétaire peut faire descendre qui il veut (`ex`) ; celui-là ne remonte pas avant 2 min.
const AMI_VEH = ['moto', 'voiture', 'taxi', 'citadine', 'bolide', 'roadster', 'jetour', 'berline', 'supercar', 'suv', 'pickup']; // ceux où l'on monte avec un ami
const VEH_AMIS = [...AMI_VEH, 'zem', 'tokpa', 'velo']; // ceux qu'on dessine sous un ami
const VEH_GARES = [...AMI_VEH, 'velo']; // ceux qu'on voit garés chez les autres
const ETIQUETTE_GARE = { moto: n => `Moto ${deNom(n)}`, voiture: n => `Voiture ${deNom(n)}`, taxi: n => `Taxi ${deNom(n)}`, citadine: n => `Citadine ${deNom(n)}`, bolide: n => `Bolide ${deNom(n)}`, roadster: n => `Roadster ${deNom(n)}`, jetour: n => `Jetour ${deNom(n)}`, berline: n => `Berline ${deNom(n)}`, supercar: n => `Supercar ${deNom(n)}`, suv: n => `SUV ${deNom(n)}`, pickup: n => `Pick-up ${deNom(n)}`, velo: n => `Vélo ${deNom(n)}` };
/** Le véhicule où l'on peut être avec A : celui qu'il conduit, sinon celui qu'il a garé. */
function vehiculeAmi(A) {
  const e = A?.etat; if (!e) return null;
  if (A.veh && AMI_VEH.includes(e.vh)) return e.i ? null : A.veh;
  return A.garee && AMI_VEH.includes(A.garee.type) ? A.garee : null;
}
function amisAuVolant() {
  if (S.lieu || T.mode !== 'pied' || T.trans) return [];
  const out = [], now = performance.now();
  for (const A of S.autres.values()) {
    const V = vehiculeAmi(A); if (!V || !A.nom || now < (A.refus || 0)) continue;
    const gare = V === A.garee;
    if (Math.hypot(V.x - S.x, V.z - S.z) > (V.D.cache ? 3.6 : 3) || (!gare && (A.vitesse ?? 0) > 1)) continue; // à côté, et arrêté
    const places = placesDe(V) - 1, pris = [...S.autres.values()].filter(B => B.etat?.sur === A.id).length; // quatre dans une voiture, un dans les coupés et sur une moto
    if (pris < places) out.push({ texte: V.D.cache ? `Monter dans la voiture ${deNom(A.nom)}` : gare ? `Monter sur la moto ${deNom(A.nom)}` : `Monter derrière ${A.nom}`, f: () => monterAmi(A) });
  }
  return out;
}
function monterAmi(A) {
  const V = vehiculeAmi(A); if (!V) return;
  const gare = V === A.garee, cote = V.D.cache ? 1.3 : .55, bx = V.x + Math.sin(V.cap + Math.PI / 2) * cote, bz = V.z + Math.cos(V.cap + Math.PI / 2) * cote;
  T.trans = { t: 0, duree: .8, de: [S.x, S.z], vers: [bx, bz], fin: () => {
    if (!S.autres.has(A.id)) return;
    T.mode = 'ami'; S.ami = A.id; son('bosse');
    ligne(gare ? `Tu t’installes ${V.D.cache ? `dans la voiture ${deNom(A.nom)}` : `sur la moto ${deNom(A.nom)}`}. Quand ${A.nom} prendra le volant, tu partiras avec ; « Descendre » pour sortir.`
      : `Tu montes ${V.D.cache ? `dans la voiture ${deNom(A.nom)}` : `derrière ${A.nom}`}. « Aller » lui demande de t’emmener ; « Descendre » quand il s’arrête.`);
  } };
}
function majAmi() {
  const A = S.autres.get(S.ami), e = A?.etat, V = vehiculeAmi(A);
  if (A && Array.isArray(e?.ex) && e.ex.includes(S.R?.id)) { A.refus = performance.now() + 120000; descendreAmi(`${A.nom} te fait descendre.`); return null; }
  if (!A || !e || !V) { descendreAmi(A ? `Fin du trajet avec ${A.nom} : tu descends.` : 'Ton ami a quitté le salon : tu descends.'); return null; }
  S.x = V.x; S.z = V.z; S.cap = V.cap; S.y = V.y; S.anim = 'assis';
  asseoirSur(S.moi, V, placeAmi(S.ami, S.R?.id));
  return { x: V.x, y: V.y, z: V.z, cap: V.cap, dist: V.D.cache ? 8 : 6, haut: V.D.cache ? 3.2 : 2.6 };
}
/**
 * La place d'un passager `qui` dans le véhicule de `chauffeur` : les passagers rangés par identifiant, le même ordre chez
 * tous les joueurs ; le premier à l'avant droite, les suivants à l'arrière (conduite.js, HABITACLES). Sur une moto, derrière.
 */
function placeAmi(chauffeur, qui) {
  const ids = [...S.autres.values()].filter(B => B.etat?.sur === chauffeur).map(B => B.id);
  if (T.mode === 'ami' && S.ami === chauffeur && S.R?.id) ids.push(S.R.id);
  ids.sort(); return 1 + Math.max(0, ids.indexOf(qui));
}
function actionsAmi() {
  const A = S.autres.get(S.ami), V = vehiculeAmi(A);
  return A && (V === A.garee || (A.vitesse ?? 0) < 1.5) ? [{ texte: 'Descendre', f: () => descendreAmi() }] : []; // on ne saute pas d'une moto qui roule
}
/** Le propriétaire : « Faire descendre … » celui qui s'est installé chez lui, à l'arrêt ou à côté de son véhicule garé. */
function actionsProprio() {
  const V = T.veh, moi = S.R?.id; if (!V || !moi || S.lieu || !(T.mode === 'conduit' ? Math.abs(V.v) < 1 : T.mode === 'pied' && Math.hypot(V.x - S.x, V.z - S.z) < 8)) return [];
  const B = [...S.autres.values()].find(A => A.etat?.sur === moi && A.nom); if (!B) return [];
  return [{ texte: `Faire descendre ${B.nom}`, f: () => { S.expulse = { u: B.id, fin: performance.now() + 8000 }; ligne(`Tu fais descendre ${B.nom}.`); } }];
}
function descendreAmi(message = '') {
  const A = S.autres.get(S.ami), V = vehiculeAmi(A) ?? A?.veh ?? A?.garee;
  T.mode = 'pied'; S.ami = null; S.y = 0; S.anim = 'idle'; S.moi?.userData.velo?.(null); // il quitte la pose assise de la voiture
  if (V) { const cote = V.D.cache ? 1.6 : 1; S.x = V.x + Math.sin(V.cap + Math.PI / 2) * cote; S.z = V.z + Math.cos(V.cap + Math.PI / 2) * cote; S.cap = V.cap; }
  if (S.moi) { S.moi.visible = true; S.moi.position.set(S.x, S.y, S.z); S.moi.rotation.y = S.cap; }
  if (message) ligne(message);
}

// ---------- Marcher sans traverser les murs ----------
// Dehors : bâtiments, murs de clôture, portails et maisons des parcelles (rue.js) ; dedans : murs de la pièce et
// meubles (comptoirs, tables, guichets). Contre un mur, on glisse le long au lieu de s'arrêter net ; si l'on s'y
// trouve déjà (arrivée par « Aller à »), on peut seulement en sortir.
// Dehors, aussi : l'épaisseur du corps contre les façades (huit points autour de lui), l'arène de Ouidah, la foule, les
// amis, le zém qui attend, les véhicules garés et les avions.
const ANNEAU = Array.from({ length: 8 }, (_, k) => [Math.sin(k * Math.PI / 4) * .3, Math.cos(k * Math.PI / 4) * .3]);
// La caméra n'est pas un point : on la teste comme une bulle d'un rayon un peu plus grand que son plan rapproché.
const BULLE = Array.from({ length: 8 }, (_, k) => [Math.sin(k * Math.PI / 4) * .55, Math.cos(k * Math.PI / 4) * .55]);
function boite(x, z, cx, cz, cap, hl, hw, r = .3) { const dx = x - cx, dz = z - cz, u = Math.abs(dx * Math.sin(cap) + dz * Math.cos(cap)), v = Math.abs(dx * Math.cos(cap) - dz * Math.sin(cap)); return u < hl + r && v < hw + r ? Math.min(hl + r - u, hw + r - v) : 0; }
function corps(x, z) {
  let p = Math.max(dansFoule(x, z), dansArbre(x, z), obstacleAvions(x, z), corpsCommerces(x, z), dansCirculation(x, z)); // + l'équipe et les clients des commerces, les zems et tokpas qui roulent
  for (const A of S.autres.values()) if (A.g?.visible) { const d = Math.hypot(x - A.g.position.x, z - A.g.position.z); if (d < .6) p = Math.max(p, .6 - d); }
  const zem = T.zem?.phase === 'attend' ? T.zem.V : null, garee = T.mode === 'pied' ? T.veh : null;
  for (const V of [zem, garee]) if (V?.g?.visible !== false && V) p = Math.max(p, boite(x, z, V.x, V.z, V.cap, (V.D?.long ?? 2) / 2, (V.D?.larg ?? .8) / 2));
  return p;
}
/**
 * On vient d'arriver quelque part (sorti de chez soi, téléporté, arrivé devant une porte) : si la place est prise — un
 * autre joueur, la foule, un véhicule —, on se pose juste à côté. Deux joueuses qui louent l'appartement de la Haie
 * Vive ont la même porte, et elles sortaient l'une dans l'autre (capture du 26/10).
 */
function placeLibre() {
  if (gene(S.x, S.z) <= 0) return;
  for (const r of [.8, 1.3, 1.9, 2.6]) for (let k = 0; k < 12; k++) {
    const a = S.cap + Math.PI / 2 + k * Math.PI / 6, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r;
    if (gene(x, z) <= 0 && Math.abs(hauteurSol(x, z) - S.y) < .45) { S.x = x; S.z = z; return; }
  }
}
function gene(x, z) {
  if (S.lieu) return profondeurInterieur(S.lieu, x, z);
  if (dansBatiment(x, z)) return 99;
  const bord = ANNEAU.reduce((n, [u, v]) => n + (dansBatiment(x + u, z + v) ? 1 : 0), 0) * .04; // le corps frôle une façade
  return Math.max(bord, profondeurRue(x, z), obstacleArene(x, z), corps(x, z), dansLEau(x, z)); // la mer, la lagune : 2,5 m dans les vagues, pas plus (11/11)
}
/** Dans les vagues ou au bord de la lagune, on s'enfonce un peu : jusqu'aux mollets, l'eau cache les pieds (eau.js). */
const solOuEau = (x, z) => hauteurSol(x, z) - Math.min(.3, Math.max(0, eauIci(x, z)) * .12);
// Dehors, des marches et des estrades (sols.js) : on monte une marche de 0,45 m au plus ; plus haut, c'est un mur.
// Contre un mur en biais, essayer seulement les deux axes ne suffisait pas, et le corps qui frôlait la façade ne pouvait
// que s'en écarter : on restait collé, comme devant un « mur invisible » (testeurs, 22/10). On essaie donc aussi le même
// pas tourné de 30°, 60° puis 80° (raccourci d'autant), et l'on peut longer un mur sans s'y enfoncer davantage.
const GLISSE = [.52, 1.05, 1.4].flatMap(a => [a, -a]).map(a => [Math.cos(a), Math.sin(a)]);
function deplacer(nx, nz) {
  const ici = gene(S.x, S.z), dx = nx - S.x, dz = nz - S.z;
  const essais = [[nx, nz], ...GLISSE.map(([c, s]) => [S.x + (dx * c - dz * s) * c, S.z + (dx * s + dz * c) * c]), [nx, S.z], [S.x, nz]];
  for (const [x, z] of essais) {
    const [cx, cz] = S.lieu ? limiter(S.lieu, x, z) : [x, z], p = gene(cx, cz);
    if (!S.lieu && solOuEau(cx, cz) - S.y > .45) continue;
    if (p === 0 || p < ici - 1e-4 || (p < 1 && p <= ici + 1e-4)) { S.x = cx; S.z = cz; if (!S.lieu) S.y = solOuEau(cx, cz); return; } // à 99, on est dans un bâtiment : on peut seulement en sortir
  }
}

// ---------- Vues : derrière soi, de haut, très haut (touche V, bouton « Vue », LB de la manette) ----------
const VUES = [['Derrière toi', 7, .4], ['De haut', 45, 1], ['Très haut', 140, 1.38], ['Du bas', 4.5, -.15]]; // du bas : en contre-plongée, la caméra à 50 cm du sol (demande des testeurs)
function changerVue() {
  if (S.lieu) { ligne('À l’intérieur, la caméra reste près de toi : la vue de haut revient dehors.'); return; }
  S.vue = (S.vue + 1) % VUES.length; const [, d, t] = VUES[S.vue];
  S.dist = S.lieu ? Math.min(d, 6) : d; S.tangage = t;
  const b = $('#slVue2'); if (b) b.title = `Voir ${VUES[(S.vue + 1) % VUES.length][0].toLowerCase()} (V)`; // ce que fera le prochain clic
}

// ---------- Manette : boutons ----------
/** Appelé par manette.js à chaque image quand le salon est ouvert et qu'aucune fenêtre n'attend un choix. */
export function manetteSalon(m) {
  S.pad = m; S.padT = performance.now();
  if (m.lb) changerVue();
  if (m.a) appuyer(0);
  if (m.x) appuyer(1);
  if (m.b) { if (T.mode === 'conduit') son('klaxon'); else appuyer(2); } // à pied : la 3e action
  if (TENU.k >= 0 && !m.tenus?.[TENU.k]) relacher(TENU.k); // A, X ou B relâché : appui court, ou rien si le vol est parti
  if (m.y) choisir('Gestes', [...GESTES.map(([id, nom]) => ({ texte: nom, f: () => geste(id) })), { texte: 'Prendre un zém', f: helerZem }, { texte: 'Travailler', f: menuTravail }, { texte: 'Mes commerces', f: listeCommerces }, { texte: 'M’habiller', f: () => ouvrirGarderobe(S.modele) }, { texte: 'Dire à tes amis…', sous: 'Une phrase toute faite dans la discussion', f: phrasesRapides }]);
  if (m.select) choisir(T.mode === 'conduit' ? 'GPS : où vas-tu ?' : 'Aller à…', tousLieux().map(L => ({ texte: L[1], f: () => aller(L[0]) })));
  // Start, le bouton ☰ de la manette : le menu, comme Échap et le rond à droite (les phrases passent sous Y).
  if (m.start) menu(!S.menu);
}
const phrasesRapides = () => choisir('Dire à tes amis', PHRASES.map(p => ({ texte: p, f: () => dire(p) })));
// L'aide écrite en bas de l'écran : celle du clavier, ou celle de la manette dès qu'on la prend en main.
const AIDE_MANETTE = { x: 'Manette : stick gauche pour marcher ou conduire · stick droit pour tourner et prendre de la hauteur · LB vue · RT/LT gaz et frein · A X B : les actions affichées sur les boutons (B klaxonne en roulant) · Y gestes et phrases · Select aller à · ☰ menu', p: 'Manette : stick gauche pour marcher ou conduire · stick droit pour tourner et prendre de la hauteur · L1 vue · R2/L2 gaz et frein · ✕ □ ○ : les actions affichées sur les boutons (○ klaxonne en roulant) · △ gestes et phrases · Create aller à · Options menu' };
let aideClavier = null;
function majAide() { const a = $('.sl-touches'); if (!a) return; aideClavier ??= a.textContent; a.textContent = SAISIE.manette ? AIDE_MANETTE[SAISIE.ps ? 'p' : 'x'] : aideClavier; }

// ---------- GoDrive : commander une moto ou une voiture depuis l'intérieur d'un lieu ----------
// « On peut commander voiture et moto dedans, l'entreprise s'appelle GoDrive » (Murielle, 23/11 ; une entreprise inventée).
// Comme une appli de VTC : on choisit moto ou voiture, puis où aller ; le prix est affiché (pas de marchandage) et se paie
// à l'arrivée. Le chauffeur vient quand on sort : il attend devant la porte du lieu (trajets.js, appelerZem).
const GODRIVE = { moto: { type: 'zem', k: 1, nom: 'Moto GoDrive', sous: 'Rapide, au prix du zém' }, voiture: { type: 'berline', k: 2.2, nom: 'Voiture GoDrive', sous: 'Climatisée : tu t’assois devant, à côté du chauffeur' } };
function actionsGoDrive() {
  if (T.mode !== 'pied' || !S.lieu?.porte || S.lieu.prive || T.zem || VIE.service) return [];
  return [{ texte: S.goDrive ? 'GoDrive : commande en cours' : 'Commander un GoDrive', f: commanderGoDrive }];
}
function commanderGoDrive() {
  if (S.goDrive) { choisir(`GoDrive · ${GODRIVE[S.goDrive.offre].nom} jusqu’à ${S.goDrive.nom}`, [{ texte: 'Annuler la commande', f: () => { S.goDrive = null; ligne('Commande GoDrive annulée.'); } }], { annuler: 'Garder' }); return; }
  chargerVrai('berline'); // le vrai modèle dès le menu : il arrivait encore en voiture dessinée (une boîte) devant la porte (24/11)
  choisir('GoDrive · moto ou voiture ?', Object.entries(GODRIVE).map(([offre, G]) => ({ texte: G.nom, sous: G.sous, f: () => destinationGoDrive(offre) })));
}
function destinationGoDrive(offre) {
  const I = S.lieu, a = I && arriveeDehors(I); if (!a) return;
  const proches = tousLieux().filter(L => { if (L[0] === 'station' || (L[6] && L[6] === I.id)) return false; const d = destination(L); return d && Math.hypot(d[0] - a.x, d[1] - a.z) < 15000; });
  choisir('GoDrive · où vas-tu ?', proches.map(L => ({ texte: L[1], f: () => { const d = destination(L); if (d) prixGoDrive(offre, d, L[1], a); } })));
}
function prixGoDrive(offre, d, nom, a) {
  const G = GODRIVE[offre], q = prixZem(a.x, a.z, a.cap, d[0], d[1]); if (!q) { ligne('GoDrive ne trouve pas de route jusque-là.'); return; }
  if (q.km < .15) { ligne('Tu y es déjà !'); return; }
  const prix = Math.ceil(q.prix * G.k / 50) * 50, argent = VIE.data?.argent ?? 0;
  choisir(`${G.nom} · ${nom} (${q.km.toFixed(1).replace('.', ',')} km)`, [
    { texte: `Commander · ${prix.toLocaleString('fr-FR')} F`, sous: argent < prix ? 'Tu n’as pas assez d’argent' : 'Tu paies à l’arrivée', desactive: argent < prix,
      f: () => { S.goDrive = { offre, d, nom, prix }; son('piece'); ligne(`Commande GoDrive envoyée : ${G.nom.toLowerCase()} jusqu’à ${nom}, ${prix.toLocaleString('fr-FR')} F. Sors : ton chauffeur arrive devant la porte.`); } },
  ]);
}
/** En sortant : la commande GoDrive part, le chauffeur vient devant la porte. */
function partirGoDrive() {
  const C = S.goDrive; if (!C || T.mode !== 'pied' || S.lieu) return; S.goDrive = null;
  // Il attend au bord de la rue la plus proche de la porte (jusqu'à 70 m : la porte de l'amphithéâtre du Centre EYA est au fond
  // du campus), pas derrière une clôture.
  const G = GODRIVE[C.offre]; appelerZem(C.d[0], C.d[1], C.nom, C.prix, { type: G.type, marque: 'GoDrive', ou: pointDeRoute(S.x, S.z, 0, 70) });
}

// ---------- Héler un zém : choisir où aller, négocier le prix ----------
function helerZem() {
  if (T.mode !== 'pied' || S.lieu) { ligne(S.lieu ? 'Sors d’abord pour héler un zém.' : 'Tu es déjà en route.'); return; }
  const proches = tousLieux().filter(L => { if (L[0] === 'station') return false; const d = destination(L); return d && Math.hypot(d[0] - S.x, d[1] - S.z) < 15000; }); // Ouidah ↔ Cotonou : 35 km, c'est l'avion
  // Un chemin est déjà tracé : c'est là qu'on veut aller, donc il passe en tête de la liste.
  const vise = T.gps && proches.find(L => { const d = destination(L); return d && Math.hypot(d[0] - T.gps.x, d[1] - T.gps.z) < 25; });
  if (vise) proches.splice(0, 0, ...proches.splice(proches.indexOf(vise), 1));
  choisir('Zém ! Où vas-tu ?', proches.map(L => ({ texte: L === vise ? `${L[1]} · ta destination` : L[1], f: () => { const d = destination(L); if (d) negocierZem(d, L[1]); } })));
}
/** Le prix du zém jusqu'à (d[0], d[1]), qu'on accepte ou qu'on marchande (« Prendre un zém », et la fiche de la grande carte). */
function negocierZem(d, nom) {
  if (T.mode !== 'pied' || S.lieu) { ligne(S.lieu ? 'Sors d’abord pour héler un zém.' : 'Tu es déjà en route.'); return; }
  const q = prixZem(S.x, S.z, S.cap, d[0], d[1]); if (!q) { ligne('Le zém ne connaît pas la route jusque-là.'); return; }
  if (q.km < .15) { ligne('Tu y es déjà !'); return; }
  let prix = q.prix; const argent = VIE.data?.argent ?? 0;
  const proposer = (txt, marchande) => choisir(`${txt} (${q.km.toFixed(1).replace('.', ',')} km)`, [
    { texte: `D’accord pour ${prix.toLocaleString('fr-FR')} F`, desactive: argent < prix, sous: argent < prix ? 'Tu n’as pas assez d’argent' : '', f: () => appelerZem(d[0], d[1], nom, prix) },
    ...(marchande ? [] : [{ texte: 'Marchander', sous: 'Il peut accepter… ou pas', f: () => { if (Math.random() < .55) { prix = Math.max(150, prix - (prix > 500 ? 100 : 50)); proposer(`« Bon, ${prix.toLocaleString('fr-FR')} F, c’est mon dernier prix. »`, true); } else proposer(`« Non non, ${prix.toLocaleString('fr-FR')} F, c’est le prix ! »`, true); } }]),
  ]);
  proposer(`« ${nom} ? Ça fait ${prix.toLocaleString('fr-FR')} F. »`, false);
}

// ---------- Interface ----------
// « Avec qui ? » : la ville publique, ou un salon rien qu'entre amis. Un seul bouton pour entrer, dont le texte
// dit ce qui va se passer. Avant, trois boutons de même poids (« Entrer en ville », « Entre amis seulement »,
// « Rejoindre mon ami ») et un champ de code toujours ouvert, pour un cas rare : on ne savait pas lequel prendre.
let avecQui = 'ville';
function choisirAvecQui(m) {
  avecQui = m === 'amis' ? 'amis' : 'ville';
  try { localStorage.setItem('cotonou3d.avecQui', avecQui); } catch { /* navigation privée */ }
  for (const b of document.querySelectorAll('#slAvec .sl-mode')) b.setAttribute('aria-checked', String(b.dataset.mode === avecQui));
  majFenetre();
}
function majFenetre() {
  const I = S.invitation;
  $('#salon').classList.toggle('invite', !!I);
  $('#slInvite').hidden = !I; $('#slAutre').hidden = !I; $('#slAiCode').hidden = !!I;
  if (I) {
    $('#slCodeBloc').hidden = true;
    const av = $('#slInviteAv'); av.textContent = (I.de || '?').slice(0, 1).toUpperCase();
    const pub = PUBLICS.includes(I.code);
    $('#slInviteTitre').textContent = `${I.de || 'Un ami'} t’invite ${pub ? 'en ville' : 'dans son salon'}`;
    $('#slInviteSous').textContent = pub ? 'Tu arriveras juste à côté, et vous vous baladez ensemble.' : 'Une ville rien qu’à vous. Tu arriveras juste à côté.';
  }
  // Venu par le QR code du Village : le même bandeau qu'une invitation, et l'on entre en ville (tous ensemble au Village).
  const village = !I && VENIR.village && VILLAGE_ACTIF && !S.villageArrive;
  $('#salon').classList.toggle('village', village);
  if (village) {
    $('#slInvite').hidden = false; $('#slInviteAv').textContent = '🎫';
    $('#slInviteTitre').textContent = 'Bienvenue au Village de l’innovation';
    $('#slInviteSous').textContent = 'Tu arrives à son entrée, devant le Palais des Congrès. Visite ses onze espaces pour remplir ton passeport.';
  }
  // Venu pour l'histoire du Favi (?favi, ou « Histoire » sur l'accueil, favi.js) : le même bandeau, et l'on entre dans l'histoire.
  const histoire = !I && !village && faviDemande();
  $('#salon').classList.toggle('histoire', histoire);
  if (histoire) {
    const B = faviBandeau(); // le chapitre 1, ou le 2 (lien ?favi=2, chapitre 1 fini)
    $('#slInvite').hidden = false; $('#slInviteAv').textContent = '📖';
    $('#slInviteTitre').textContent = B.titre; $('#slInviteSous').textContent = B.sous;
  }
  // 04/12, « comme c'est une histoire, pas besoin de mettre encore entrer dans la ville ou seul » : l'histoire se joue seul
  // (fv, majSalon) ; ni « Avec qui ? », ni le code d'ami, ni le titre et le texte de « Vivre à Cotonou ».
  for (const id of ['slAvec', 'slAiCode', 'slSur', 'slTitre']) { const el = $(`#${id}`); if (el) el.hidden = histoire; }
  const intro = document.querySelector('#salon .sl-intro'); if (intro) intro.hidden = histoire;
  if (histoire) $('#slCodeBloc').hidden = true;
  $('#slNom').placeholder = histoire ? 'Ton prénom' : 'Celui que les autres verront'; // dans l'histoire, personne ne te voit
  // Dans l'histoire, on joue Koffi (incarner) : à la place du choix femme / homme et des tenues, sa photo.
  $('#slGenre').hidden = $('#slAvatars').hidden = histoire; $('#slKoffi').hidden = !histoire;
  if (histoire && !$('#slKoffiImg').getAttribute('src')) $('#slKoffiImg').src = `${import.meta.env.BASE_URL}favi/portraits/koffi-pied.jpg`;
  $('#slCreerTxt').textContent = I ? `Rejoindre ${I.de || 'mon ami'}` : histoire ? 'Commencer l’histoire' : village && avecQui === 'ville' ? 'Entrer au Village' : avecQui === 'amis' ? 'Entrer et inviter mes amis' : 'Entrer en ville';
  const aide = I || histoire ? '' : avecQui === 'amis' ? 'Tu entres, puis tu envoies le lien sur WhatsApp. Personne d’autre ne peut entrer.' : 'Une fois en ville, « Inviter » envoie un lien à tes amis : ils arrivent juste à côté de toi.';
  $('#slAide').textContent = aide; $('#slAide').hidden = !aide;
}
/** Le gros bouton : suivre l'invitation, entrer en ville, ou créer son salon. */
function entrerChoisi() {
  if (S.invitation) return suivreInvitation(S.invitation);
  if (faviDemande()) return entrerVille(); // l'histoire : jamais un salon d'amis à créer
  return avecQui === 'amis' ? entrer(codeAleatoire(), { nouveau: true }) : entrerVille();
}
function ouvrir() {
  if (JEU.actif) return;
  if (S.actif) { $('#salonHud').hidden = false; return; }
  let p = {}; try { p = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch { /* rien */ }
  if (p.nom && !$('#slNom').value) $('#slNom').value = p.nom;
  // Ton personnage : une femme ou un homme, puis une tenue (les offertes, et celles déjà achetées à la boutique).
  S.modele = modeleActuel(p.modele) ?? (JEU.prog?.tenue ? `t:${JEU.prog.tenue}` : S.modele); // un ancien personnage passe à la tenue offerte de son genre
  let femme = estFemme(S.modele);
  const rendre = () => {
    choixGenre($('#slGenre'), femme, f => { femme = f; if (estFemme(S.modele) !== f) S.modele = TENUES.find(t => t.femme === f && !t.prix).modele; rendre(); });
    grilleTenues($('#slAvatars'), { femme, choisi: S.modele, seulementPossedees: true, choisir: t => { S.modele = t.modele; rendre(); } });
    // Le personnage (un fichier de 1 Mo) se télécharge pendant qu'on choisit son prénom, plus après « Entrer en
    // ville » : c'était la plus longue des attentes de l'entrée (« chargement très lent », un testeur, 26/10).
    if (S.modele.startsWith('t:')) chargerTenue(S.modele.slice(2));
  };
  rendre();
  let m = 'ville'; try { m = localStorage.getItem('cotonou3d.avecQui') || m; } catch { /* navigation privée */ }
  choisirAvecQui(m);
  statut(''); $('#salon').hidden = false;
  prechargerVie(S.local); // la connexion à Firebase commence pendant qu'on écrit son nom
}
export function initSalon(data) {
  surAnnonce(t => ligne(t)); // argent gagné ou dépensé, faim : dans le fil du salon
  S.dire = dire; initTrajets(data, { S, ligne, dedans, dehors, bulle, retirerBulle, aller });
  initFavi({ S, T, ligne, dedans, dehors, bulle, retirerBulle, gps, incarner, deplacer }); // l'histoire du Favi (favi.js) ; avant le clavier du salon, qu'elle passe devant pendant ses dialogues
  initMaison({ S, ligne, geste, guide: () => !!guideSalon?.actif(), habiller: () => ouvrirGarderobe(S.modele) }); // chez soi : se lever, se doucher, cuisiner, se changer à l'armoire (maison.js)
  initGarage({ S, ligne }); // le garage à côté de sa porte : sa voiture y dort (garage.js)
  initAkpakpa({ S, T, ligne, choisir }); // Super U, basket, hôtel (akpakpa.js)
  initGarages({ S, T, ligne, choisir }); // accidents, état du véhicule, mécaniciens (garages.js)
  initRecharge({ ligne, son }); // recharger son compte par Mobile Money (recharge.js)
  $('#vhRecharger')?.addEventListener('click', e => { e.stopPropagation(); proposerRecharge(); });
  suivreClavier();
  guideSalon = creerGuide({ cle: 'cotonou3d.guide', el: $('#slGuide'), titre: 'Prise en main', etapes: etapesSalon() });
  initCommerces({ S, T, ligne, choisir, allerVers }); // devenir patron (commerces.js)
  initLancePierre({ S, ligne, choisir }); // le stand de la plage de Fidjrossè (lancepierre.js)
  initCourseVelo({ S, ligne, choisir }); // les courses à vélo de RideCorniche (course-velo.js)
  initFauxFrere({ S, ligne, choisir, dehors, bulleDe: (u, t) => { const A = u === S.R?.id ? S : S.autres.get(u); if (A) bulle(A, t); } }); // le maquis de la plage (fauxfrere.js)
  initChapitres({ ligne, guide: () => !$('#slGuide').hidden }); // la prochaine étape, toujours affichée (chapitres.js)
  initJournee({ ligne }); // les missions du jour et le classement (journee.js, palmares.js)
  initDeco({ ligne }); surAllerChezMoi(() => aller('maison', false)); // meubler et décorer son logement (deco.js)
  // Où est le joueur dans la ville (à pied ou ce qui le porte) ; dans une salle, nulle part : l'album regarde alors la salle.
  const position = () => { const J = E.joueur; return J ? [J.x, J.z, J === S ? S.y : hauteurSol(J.x, J.z)] : null; }, libre = (x, z) => gene(x, z) <= 0;
  initAlbum({ ligne, position, salle: () => S.lieu?.id || '', libre }); // l'album de Cotonou (album.js)
  initTresor({ ligne, position, libre, aPied: () => T.mode === 'pied' && !S.lieu }); // le trésor de la semaine (tresor.js)
  initJeuxVillage({ ligne, position, aPied: () => T.mode === 'pied' && !S.lieu, envoyer: m => S.canal?.dire({ n: S.nom, txt: '🎮', ...m }), direATous: t => S.canal?.dire({ n: S.nom, txt: t }), moi: () => S.R?.id || S.canal?.id || '', nom: () => S.nom,
    autres: () => [...S.autres.values()].map(A => ({ id: A.id, nom: A.nom, e: A.etat })), annonce: (t, ms) => annonceVillage(t, ms),
    poser: (x, z, cap) => { if (S.lieu) dehors(false); retirerRuban(T.gps?.m); T.gps = null; S.x = x; S.z = z; S.y = 0; S.cap = cap; S.saut = true; S.geste = 'idle'; } }); // les jeux à deux du Village (village-jeux.js)
  initVillage({ ligne, position, dire: t => S.canal?.dire({ n: S.nom, txt: t }), aPied: () => T.mode === 'pied' && !S.lieu, autres: () => [...S.autres.values()].map(A => A.etat), aller: id => aller(id), nom: () => S.nom }); // le Village de l'innovation et son passeport (village.js)
  // Les exposants des stands et les voitures des visiteurs, qu'on peut voler (village-gens.js).
  // Les exposants des stands et les voitures garées qu'on peut voler (village-gens.js) : celles du Village, et des Roadster près
  // de cinq lieux de la ville ; et tout véhicule de la circulation arrêté devant soi (voleur.js).
  const ctxVol = { ligne, bulle: (q, t) => bulle(q, t), finBulle: q => retirerBulle(q), joueur: () => (S.actif ? { x: S.x, z: S.z, lieu: S.lieu, mode: T.mode } : null),
    aPied: () => T.mode === 'pied' && !S.lieu && !T.trans, vehicule: () => T.veh, voler: volerVehicule, lacher: lacherVehiculeVole };
  initVillageGens({ ...ctxVol, lieuxRoadster: () => ['haievive', 'amazone', 'fidjrosse', 'cite', 'ganhi'].map(id => { const L = LIEUX.find(l => l[0] === id); return L && destination(L); }).filter(Boolean) });
  initVoleur(ctxVol);
  initEpargne({ ligne }); // l'argent mis de côté (epargne.js)
  initAdji({ ligne, autres: () => [...S.autres.values()].map(A => ({ id: A.id, nom: A.nom })) }); // l'adji, contre un joueur de la ville ou l'ordinateur (adji.js)
  initCarteSalon({ S, T, tracer: tracerVers, moyens: moyensVers, effacer: () => { retirerRuban(T.gps?.m); T.gps = null; }, partager: partagerPosition, peutPartager: () => !!S.canal, lieux: () => [ // la mini-carte et la grande carte (carte-salon.js) : les lieux, sa maison, ses commerces
    ...LIEUX.filter(L => L[0] !== 'station').map(L => { const d = destination(L); return d && { id: L[0], nom: L[1], x: d[0], z: d[1], type: L[0] === 'maison' ? 'maison' : 'lieu' }; }).filter(Boolean),
    ...lieuxCommerces().map(c => ({ id: c.id, nom: c.nom, x: c.x, z: c.z, type: 'commerce' })),
  ] });
  if (import.meta.env.DEV) window.__salon = { S, T, VIE, LIEUX, surRoute, profondeurRue, dansBatiment, profondeurInterieur, obstaclesPres, porter, destination, menuAller, garerSonVehicule, aller, dehors, gene }; // pour les tests (console, scripts)
  S.local = new URLSearchParams(location.search).has('salon-local');
  prechargerVignettes(); // la fenêtre « Vivre à Cotonou » les montre tout de suite
  // L'appli fermée, le téléphone verrouillé : sur iPhone, rien ne prévient la page qu'on la quitte. On enregistre dès
  // qu'elle passe en arrière-plan ; la faim, l'essence et les commerces attendaient jusqu'à 30 s.
  const enArriere = () => { if (S.actif) { sauverVie(); sauverCommerces(); } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enArriere(); });
  window.addEventListener('pagehide', enArriere);
  $('#btnSalon')?.addEventListener('click', () => { demanderFavi(false); ouvrir(); }); $('#btnVivre')?.addEventListener('click', () => { demanderFavi(false); ouvrir(); }); // « Vivre à Cotonou » : la vie, pas l'histoire
  $('#slFermer')?.addEventListener('click', () => { $('#salon').hidden = true; demanderFavi(false); });
  $('#slCreer')?.addEventListener('click', entrerChoisi);
  for (const b of document.querySelectorAll('#slAvec .sl-mode')) b.addEventListener('click', () => choisirAvecQui(b.dataset.mode));
  $('#slAiCode')?.addEventListener('click', e => {
    const bloc = $('#slCodeBloc'), ouvert = bloc.hidden; bloc.hidden = !ouvert; e.currentTarget.setAttribute('aria-expanded', String(ouvert));
    if (ouvert) $('#slCode').focus();
  });
  $('#slAutre')?.addEventListener('click', () => { S.invitation = null; statut(''); majFenetre(); });
  const parCode = () => { const c = nettoyer($('#slCode').value, 6).toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) return statut('Le code du salon fait 6 caractères (lettres et chiffres).', 'mal'); entrer(c); };
  $('#slRejoindre')?.addEventListener('click', parCode);
  $('#slCode')?.addEventListener('keydown', e => { if (e.key === 'Enter') parCode(); });
  $('#slNom')?.addEventListener('keydown', e => { if (e.key === 'Enter') (!$('#slCodeBloc').hidden && $('#slCode').value ? parCode() : entrerChoisi()); });
  $('#slNom')?.addEventListener('input', e => e.target.setCustomValidity(''));
  $('#slVue2')?.addEventListener('click', changerVue);
  $('#slAllerBtn')?.addEventListener('click', menuAller);
  $('#slMenuBtn')?.addEventListener('click', () => menu(!S.menu)); // le rond à droite : le menu, et ses tuiles (objectifs, travailler, aller, gestes, m’habiller, vue)
  ['#slEntrer', '#slAction2', '#slAction3'].forEach((sel, k) => {
    const b = $(sel); if (!b) return;
    b.addEventListener('click', () => cliquer(k));
    // Le bouton est capturé tant qu'on le tient : son texte qui compte les secondes change sa largeur, et le pointeur
    // « sortait » du bouton sans qu'on bouge — l'appui partait en bond au lieu du vol.
    b.addEventListener('pointerdown', e => { if (!S.actions?.[k]?.tenir) return; try { b.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } appuyer(k); });
    for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => relacher(k));
    b.addEventListener('contextmenu', e => { if (S.actions?.[k]?.tenir) e.preventDefault(); }); // l'appui long du doigt n'ouvre pas le menu du navigateur
  });
  $('#vhTravail')?.addEventListener('click', menuTravail); $('#slTravail')?.addEventListener('click', menuTravail);
  $('#vhReprendre')?.addEventListener('click', () => menu(false)); $('#vhVoile')?.addEventListener('click', () => menu(false));
  $('#vhSon')?.addEventListener('click', () => { AUDIO.muet = !AUDIO.muet; if (AUDIO.muet) { taire(); moteurMaj(0, false); } else audioCtx(); majSon(); });
  // Inviter et Quitter ne sont plus que dans le menu : la barre du haut ne dit plus que combien on est en ville (11/11).
  $('#vhInviter')?.addEventListener('click', () => { menu(false); inviter(); });
  $('#vhQuitter')?.addEventListener('click', () => { menu(false); choisir('Quitter la partie ?', [{ texte: 'Quitter', sous: 'Ton argent, ton logement et ta journée de travail sont gardés.', f: quitter }], { annuler: 'Rester' }); });
  $('#vieHud')?.addEventListener('click', e => { if (S.menu && e.target.closest('.vh-boutons button:not(.vh-menu), .vh-tuile')) menu(false); }); // une tuile, Commerces, Louer, Pause… : la fenêtre qui s'ouvre passe devant
  $('#vhPause')?.addEventListener('click', basculerPause);
  $('#vhFinir')?.addEventListener('click', () => choisir('Finir ta journée ?', [{ texte: 'Oui, j’arrête pour aujourd’hui', f: finirJournee }], { annuler: 'Non, je continue' }));
  $('#slHabiller')?.addEventListener('click', () => ouvrirGarderobe(S.modele));
  initGarderobe({ porter, ligne });
  $('#vhLouer')?.addEventListener('click', () => louerMoto().then(ok => { if (ok) { T.auGarage = false; garerSonVehicule(); ligne('Ta moto louée t’attend à côté : approche-toi et « Monter sur ta moto ».'); } }));
  // S'acheter une voiture : elle reste à soi, contrairement à la moto qu'on loue à la journée.
  // Les voitures s'ouvrent au chapitre 2 (vie.js, ouvertAu), dès le premier jour pour le « Fils à papa » : on les voit dès le début, c'est un but.
  $('#vhAcheter')?.addEventListener('click', () => {
    const a = VIE.data?.vehicule && !vehiculeLoue(VIE.data) ? VIE.data.vehicule : ''; // la voiture qu'on a déjà, remplacée par la nouvelle
    if (a && T.mode !== 'pied') { ligne('Descends d’abord de ta voiture pour en changer.'); return; }
    choisir(a ? 'Quelle voiture ? Elle remplace la tienne' : 'Quelle voiture ?', A_VENDRE.map(V => ({
      texte: `${V.nom} · ${V.prix.toLocaleString('fr-FR')} F`, sous: V.id === a ? 'C’est déjà la tienne' : !ouvertAu(1) ? 'S’ouvre au chapitre 2' : (VIE.data?.argent ?? 0) < V.prix ? `Il te manque ${(V.prix - (VIE.data?.argent ?? 0)).toLocaleString('fr-FR')} F : recharger ton compte` : V.sous,
      desactive: V.id === a || !ouvertAu(1),
      f: () => { // sans l'argent : recharger son compte par Mobile Money, puis l'achat se fait tout seul (recharge.js)
        const acheter = () => acheterVehicule(V.id).then(ok => { if (ok) { if (a) reprendreVehicule(); T.auGarage = false; garerSonVehicule(); ligne(`${V.nom} achetée ! Elle t’attend à côté : approche-toi et monte dedans.`); } });
        const manque = V.prix - (VIE.data?.argent ?? 0); if (manque > 0) proposerRecharge({ manque, pour: `la ${V.nom}`, puis: acheter }); else acheter();
      },
    })));
  });
  // Peindre sa voiture (« je dois pouvoir changer la couleur de ma voiture », Murielle, 28/10) : elle change tout de
  // suite, garée ou en roulant, et les autres la voient dans la même couleur.
  $('#vhPeindre')?.addEventListener('click', () => {
    const type = VIE.data?.vehicule; if (!PEIGNABLES.includes(type)) return;
    const a = peintureDe(type), nom = type === 'moto' ? 'Ta moto' : 'Ta voiture', prix = PRIX_PEINTURE.toLocaleString('fr-FR');
    const peindre = P => { peindreSonVehicule(type, P.c); son('piece'); ligne(P.c ? `${nom} est maintenant ${P.nom.toLowerCase()}. Tout le monde la voit comme ça.` : `${nom} a retrouvé sa couleur d’origine.`); };
    choisir(`De quelle couleur peindre ${nom.toLowerCase()} ? ${prix} F la peinture`, PEINTURES.map(P => ({
      texte: P.nom, couleur: P.c || '#a32b26', sous: P.c === a ? 'Sa couleur' : P.c ? `${prix} F` : 'Gratuit', desactive: P.c === a,
      // 5 000 F la couleur (Murielle, 28/10) ; revenir à celle d'origine est gratuit. Sans l'argent : recharger son compte.
      f: () => {
        if (!P.c) { peindre(P); return; }
        const payer = () => depenser(PRIX_PEINTURE, `peinture ${P.nom.toLowerCase()}`).then(ok => { if (ok) peindre(P); });
        const manque = PRIX_PEINTURE - (VIE.data?.argent ?? 0); if (manque > 0) proposerRecharge({ manque, pour: 'la peinture', puis: payer }); else payer();
      },
    })), { annuler: 'Garder sa couleur' });
  });
  // Louer un logement : on choisit lequel visiter, on y va (à pied, téléporté, en zém ou au volant), on visite, et « Louer »
  // se fait sur place (maison.js). Le logement qu'on a déjà n'est pas proposé.
  $('#vhLogements')?.addEventListener('click', () => {
    const v = VIE.data; if (!v) return;
    choisir('Quel logement visiter ?', A_LOUER.map(id => ({
      texte: `${LOGEMENTS[id].nom} · ${LOGEMENTS[id].loyer.toLocaleString('fr-FR')} F par jour`,
      sous: v.logement === id ? 'C’est déjà chez toi' : 'Tu vas le visiter, puis tu le loues sur place si tu veux',
      desactive: v.logement === id,
      f: () => { S.visite = id; aller(`lg:${id}`, false); },
    })), { annuler: 'Pas maintenant' });
  });
  const app = document.getElementById('app');
  // Sur un écran étroit, une seule fenêtre à la fois : les gestes et les objectifs s'ouvrent par-dessus la discussion.
  const etroit = () => matchMedia('(max-width: 720px)').matches;
  // La discussion : une bulle en bas à gauche, le fil s'ouvre au-dessus. Ouverte d'emblée sur un ordinateur (la
  // place est là, et c'est par là que le jeu parle), repliée sur un téléphone. Retenu d'une partie à l'autre.
  const chat = ouvert => {
    $('#slChat').classList.toggle('ouvert', ouvert); $('#slChatBtn')?.setAttribute('aria-expanded', String(ouvert));
    if (!ouvert && $('#slStickers')) { $('#slStickers').hidden = true; $('#slStickersBtn').setAttribute('aria-expanded', 'false'); }
    try { localStorage.setItem('cotonou3d.chat', ouvert ? '1' : '0'); } catch { /* navigation privée */ }
    if (ouvert) { $('#slActions').classList.remove('ouvert'); $('#slGestesBtn')?.setAttribute('aria-expanded', 'false'); S.nonLus = 0; $('#slNonLus').hidden = true; $('#slMessages').scrollTop = 1e6; }
  };
  S.ouvrirChat = () => chat(true);
  let chatVoulu = !coarse; // au doigt, l'écran est trop petit pour laisser le fil ouvert : il reste derrière sa bulle
  try { const m = localStorage.getItem('cotonou3d.chat'); if (m !== null) chatVoulu = m === '1'; } catch { /* navigation privée */ }
  chat(chatVoulu);
  $('#slChatBtn')?.addEventListener('click', () => chat(!$('#slChat').classList.contains('ouvert')));
  $('#slChatFermer')?.addEventListener('click', () => chat(false));
  // Les objectifs : la fenêtre des chapitres s'ouvre depuis son icône, et la pastille s'allume à chaque nouvelle étape.
  const objectifs = ouvert => {
    app.classList.toggle('obj-ouvert', ouvert); $('#slObjectifs')?.setAttribute('aria-expanded', String(ouvert));
    try { localStorage.setItem('cotonou3d.objectifs', ouvert ? '1' : '0'); } catch { /* navigation privée */ }
    if (ouvert) { for (const pt of [$('#slObjPoint'), $('#slObjPoint2')]) if (pt) pt.hidden = true; $('#slActions').classList.remove('ouvert'); $('#slGestesBtn')?.setAttribute('aria-expanded', 'false'); etroit() && chat(false); }
    afficherChapitres(); // sans attendre le prochain tour de boucle
  };
  try { objectifs(localStorage.getItem('cotonou3d.objectifs') === '1'); } catch { /* navigation privée */ }
  $('#slObjectifs')?.addEventListener('click', () => objectifs(!app.classList.contains('obj-ouvert')));
  // Le rond du menu. « Tu pourrais faire clignoter l'icône » (un testeur, 24/10, pour les gestes, qui sont maintenant
  // dans le menu) : il bat doucement tant qu'on ne l'a pas ouvert une fois.
  try { if (!localStorage.getItem('cotonou3d.vuMenu')) $('#slMenuBtn')?.classList.add('appel'); } catch { /* navigation privée */ }
  // Les gestes : la tuile du menu ouvre leur fenêtre, qui reste ouverte pour en enchaîner plusieurs ; sa croix (B) la ferme.
  const gestes = ouvert => {
    $('#slActions').classList.toggle('ouvert', ouvert); $('#slGestesBtn')?.setAttribute('aria-expanded', String(ouvert));
    if (ouvert) { objectifs(false); etroit() && chat(false); }
  };
  $('#slGestesBtn')?.addEventListener('click', () => gestes(!$('#slActions').classList.contains('ouvert')));
  $('#slGestesFermer')?.addEventListener('click', () => gestes(false));
  document.addEventListener('saisie', majAide); majAide(); // l'aide du bas : clavier ou manette
  // Le message parti, le clavier revient au jeu : le champ gardait la main, et les flèches déplaçaient le curseur au lieu de
  // la moto — « la moto ne bouge pas », écrit justement dans la discussion (deux joueurs, 03/11). Sur téléphone, le clavier
  // se referme et rend le joystick qu'il recouvrait. Échap fait de même (plus bas, dans le clavier du salon).
  $('#slForm')?.addEventListener('submit', e => { e.preventDefault(); dire($('#slTexte').value); $('#slTexte').value = ''; $('#slTexte').blur(); });
  const tiroir = $('#slStickers'), btSt = $('#slStickersBtn'), montrerStickers = v => { tiroir.hidden = !v; btSt.setAttribute('aria-expanded', String(v)); };
  if (tiroir && btSt) {
    for (const s of STICKERS) { const b = document.createElement('button'); b.type = 'button'; b.title = s.t; b.append(elementSticker(s)); b.addEventListener('click', () => { dire(texteSticker(s), s.id); montrerStickers(false); b.blur(); }); tiroir.append(b); } // sans rendre la main au champ : au doigt, le clavier s'ouvrirait
    btSt.addEventListener('click', () => montrerStickers(tiroir.hidden));
  }
  const ph = $('#slPhrases'); if (ph) for (const p of PHRASES) { const b = document.createElement('button'); b.type = 'button'; b.textContent = p; b.addEventListener('click', () => dire(p)); ph.append(b); }
  const ge = $('#slGestes'); if (ge) for (const [i, [id, nom]] of GESTES.entries()) { const b = document.createElement('button'); b.type = 'button'; b.textContent = coarse ? nom : `${i + 1} · ${nom}`; b.addEventListener('click', () => geste(id)); ge.append(b); } // au clavier, le chiffre du geste est écrit sur le bouton
  // Clavier : capté avant les raccourcis de l'exploration (qui écoutent window), sauf quand on écrit.
  window.addEventListener('keydown', e => {
    if (!S.actif) return;
    const champ = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (champ) { if (e.key === 'Escape') e.target.blur(); e.stopPropagation(); return; }
    if (e.key === 'Escape' && (document.pointerLockElement || performance.now() - (S.verrouT || 0) < 300)) { document.exitPointerLock?.(); e.preventDefault(); e.stopPropagation(); return; } // Échap libère d'abord la souris
    // Échap ferme la fenêtre du dessus par son propre bouton, dans l'ordre que suit déjà le bouton B de la manette ; le menu
    // ne s'ouvre que si rien n'est ouvert. Avant, quatre fenêtres seulement étaient reconnues : sur la garde-robe, la boutique
    // de mode ou la fiche d'un métier, Échap ouvrait le menu par-dessus (testeur, 03/11). La fiche (adji, épargne…) et la
    // grande carte ont leur propre Échap, qui passe avant celui-ci. Les objectifs se replient ; la table du Faux Frère se
    // réduit, sans quitter la partie.
    if (e.key === 'Escape') {
      if (!fermerFenetreDuDessus()) {
        const ff = $('.ff-panneau');
        if (document.getElementById('app').classList.contains('obj-ouvert')) $('#slObjectifs')?.click();
        else if (ff && !ff.hidden && !ff.classList.contains('reduit')) ff.querySelector('.ff-reduire')?.click();
        else menu(true);
      }
      e.preventDefault(); e.stopPropagation(); return;
    }
    if (e.key === 'Enter') { if (document.pointerLockElement) document.exitPointerLock(); S.ouvrirChat?.(); $('#slTexte').focus(); e.preventDefault(); e.stopPropagation(); return; }
    const g = /^(Digit|Numpad)([1-5])$/.exec(e.code); // 1 à 5 : les gestes, comme les boutons (touches physiques : pareil en AZERTY)
    if (g) { if (!e.repeat) geste(GESTES[+g[2] - 1][0]); e.preventDefault(); e.stopPropagation(); return; }
    const k = CLAVIER[e.code]; if (k === 'carte') { if (!e.repeat) basculerCarte(); e.preventDefault(); e.stopPropagation(); return; }
    if (k === 'vue') { if (!e.repeat) changerVue(); e.preventDefault(); e.stopPropagation(); }
    else if (ACTION_DE[k] !== undefined) { if (!e.repeat) appuyer(ACTION_DE[k]); e.preventDefault(); e.stopPropagation(); } // E, R, F : tenues, pour les propulseurs
    else if (k) { S.touches.add(k); e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.addEventListener('keyup', e => { const k = CLAVIER[e.code]; if (ACTION_DE[k] !== undefined) relacher(ACTION_DE[k]); if (k) S.touches.delete(k); }, true);
  window.addEventListener('blur', () => S.touches.clear());
  // Glisser sur la ville pour tourner, molette pour s'approcher ou s'éloigner.
  canvas.addEventListener('pointerdown', e => { if (S.actif && !tirEnCours()) S.glisse = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  window.addEventListener('pointermove', e => { if (S.glisse && e.pointerId === S.glisse.id) { S.orbite -= (e.clientX - S.glisse.x) * .006; S.orbiteT = performance.now(); S.tangage = THREE.MathUtils.clamp(S.tangage + (e.clientY - S.glisse.y) * .005, -.15, 1.48); S.glisse.x = e.clientX; S.glisse.y = e.clientY; } }); // vers le bas : on prend de la hauteur
  window.addEventListener('pointerup', e => { if (S.glisse?.id === e.pointerId) S.glisse = null; });
  // Un clic dans la ville verrouillait le pointeur : la souris dirigeait la caméra sans tenir de bouton, comme
  // dans un jeu installé. Mais le curseur disparaissait au premier clic, le navigateur affichait son bandeau
  // « pour afficher le curseur, appuyez sur Échap », et l'on ne savait plus cliquer sur les boutons —
  // « la souris disparaît lorsque tu bouges », « le dispositif pour bouger la caméra est à revoir » (deux
  // testeurs, 24/10). On garde le glisser, juste au-dessus : on tient le bouton pour tourner, et le curseur
  // reste là. Le code du pointeur verrouillé reste, au cas où le navigateur le prenne autrement.
  document.addEventListener('mousemove', e => {
    if (!S.actif || document.pointerLockElement !== canvas) return;
    S.orbite -= e.movementX * .0032; S.tangage = THREE.MathUtils.clamp(S.tangage + e.movementY * .0028, -.15, 1.48); S.orbiteT = performance.now();
  });
  document.addEventListener('pointerlockchange', () => { S.verrouT = performance.now(); });
  // Une fenêtre qui s'ouvre (choix, menu, garde-robe, carte, fiche) rend la souris : il faut pouvoir cliquer dedans.
  const rendreSouris = () => { if (document.pointerLockElement === canvas) document.exitPointerLock(); };
  const veille = new MutationObserver(() => { if (['#choix', '#garderobe', '#vieFiche', '#carteGrande', '#vieTirage'].some(s => $(s) && !$(s).hidden) || S.menu) rendreSouris(); });
  for (const s of ['#choix', '#garderobe', '#vieFiche', '#carteGrande', '#vieTirage', '#vieHud']) if ($(s)) veille.observe($(s), { attributes: true, attributeFilter: ['hidden', 'class'] });
  canvas.addEventListener('wheel', e => { if (!S.actif || tirEnCours()) return; S.dist = THREE.MathUtils.clamp(S.dist * (1 + Math.sign(e.deltaY) * .12), 2.5, S.lieu ? 6 : 150); e.preventDefault(); }, { passive: false });
  $('#slCourir')?.addEventListener('click', e => { S.court = !S.court; e.currentTarget.setAttribute('aria-pressed', String(S.court)); }); // téléphone : courir sans pousser le joystick jusqu'au bord
  // Manette tactile : un rond qu'on pousse avec le pouce.
  const joy = $('#slJoy');
  if (joy) {
    const pousser = e => { const r = joy.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } S.joy = { x, y: -y }; joy.style.setProperty('--jx', `${x * 34}px`); joy.style.setProperty('--jy', `${y * 34}px`); };
    joy.addEventListener('pointerdown', e => { joy.setPointerCapture(e.pointerId); pousser(e); e.stopPropagation(); });
    joy.addEventListener('pointermove', e => { if (joy.hasPointerCapture(e.pointerId)) pousser(e); });
    const lacher = () => { S.joy = null; joy.style.setProperty('--jx', '0px'); joy.style.setProperty('--jy', '0px'); };
    joy.addEventListener('pointerup', lacher); joy.addEventListener('pointercancel', lacher);
  }
  // Lien d'invitation (?salon=CODE&ami=…&de=Aïcha) : la fenêtre s'ouvre sur « Aïcha t'invite », une fois la ville
  // prête ; il ne reste qu'à choisir son personnage. Les anciens liens (le code seul) marchent toujours.
  const q = new URLSearchParams(location.search), code = q.get('salon');
  // Le QR code du stand au Village de l'innovation (?village) : la fenêtre s'ouvre dès la ville prête, et la maquette du
  // Village se télécharge pendant qu'on choisit son prénom.
  // Le bouton « Le Village de l'innovation » de l'accueil, ou son étiquette au-dessus de la ville (village.js).
  document.addEventListener('kv:village', () => {
    if (S.actif) { aller('village'); return; }
    VENIR.village = true; S.villageArrive = false; prechargerVillage(); ouvrir(); choisirAvecQui('ville');
  });
  // L'histoire du Favi (favi.js) : « Histoire » sur l'accueil, ou ?favi dans l'adresse ; la fenêtre s'ouvre sur son bandeau.
  // Déjà en ville, l'icône « Histoire » de la barre de droite ouvre son panneau (favi.js).
  document.addEventListener('kv:favi', () => { if (S.actif) return; demanderFavi(true); ouvrir(); choisirAvecQui('ville'); });
  if (faviDemande() && !code && !VENIR.village) {
    const t = setInterval(() => {
      if (!document.querySelector('#loader.done')) return;
      if (document.getElementById('app')?.classList.contains('mode-accueil')) document.querySelector('#acPasser')?.click();
      clearInterval(t); ouvrir(); choisirAvecQui('ville'); if (!coarse) $('#slNom').focus();
    }, 300);
  }
  if (VENIR.village && VILLAGE_ACTIF && !code) {
    prechargerVillage();
    choisirAvecQui('ville');
    const t = setInterval(() => {
      if (!document.querySelector('#loader.done')) return;
      if (document.getElementById('app')?.classList.contains('mode-accueil')) document.querySelector('#acPasser')?.click();
      clearInterval(t); ouvrir(); choisirAvecQui('ville'); if (!coarse) $('#slNom').focus();
    }, 300);
  }
  if (code && /^[A-Za-z2-9]{6}$/.test(code)) {
    const ami = q.get('ami') || '';
    S.invitation = { code: code.toUpperCase(), ami: /^[\w-]{6,64}$/.test(ami) ? ami : '', de: nettoyer(q.get('de'), 16) };
    const t = setInterval(() => {
      if (!document.querySelector('#loader.done')) return;
      if (document.getElementById('app')?.classList.contains('mode-accueil')) document.querySelector('#acPasser')?.click();
      clearInterval(t); ouvrir(); if (!coarse) $('#slNom').focus(); // au doigt, le clavier cacherait l'invitation
    }, 300);
  }
}
