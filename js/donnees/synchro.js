// =====================================================
// La synchro : les mêmes données sur tous tes appareils, et avec ton foyer
//   1. le compte Supabase (e-mail + mot de passe)
//   2. où vit chaque tiroir : à moi (table « tiroirs ») ou au foyer (« tiroirs_foyer »)
//   3. la fusion : deux changements en même temps ne s'écrasent pas
//   4. ce qui change ici part (quelques secondes après)
//   5. ce qui change ailleurs revient (à l'ouverture, au retour, et en direct)
//   6. le premier lien d'un appareil : on choisit quelles données garder
//   7. la carte « Mon compte » des réglages
// Le foyer lui-même (créer, rejoindre, choisir ce qu'on partage) : foyer.js
// Les photos voyagent à part : photos-synchro.js (Supabase Storage).
// =====================================================

// Les tiroirs propres à un appareil (pas synchronisés)
const TIROIRS_DE_L_APPAREIL = ["nouveautes"];
const tiroirsSynchro = () => TIROIRS_A_SAUVEGARDER.filter((cle) => !TIROIRS_DE_L_APPAREIL.includes(cle));
// Ce qui PEUT être partagé avec le foyer (au choix dans « Mon foyer »)
const TIROIRS_PARTAGEABLES = ["courses", "repas", "placard", "maison", "budget"];

// Le carnet de la synchro (gardé à part, jamais envoyé)
// serveur : { cle: date du serveur déjà vue (ms) } · sale : { cle: date du changement ici (ms) }
// portee : { cle: "perso" | "foyer:<id>" } là où le tiroir a été synchronisé la dernière fois
// foyer : { id, nom, code, partages, membres } (copie locale, pour savoir où envoyer)
const etatSynchro = Object.assign({ serveur: {}, majTexte: {}, sale: {}, portee: {}, derniere: null, lie: null, foyer: null }, JSON.parse(localStorage.getItem("synchro") || "{}"));
function ecrireEtatSynchro() {
  localStorage.setItem("synchro", JSON.stringify(etatSynchro));
}
// (avant le foyer, tout ce qui était synchronisé l'était dans « tiroirs »)
if (etatSynchro.lie && !Object.keys(etatSynchro.portee).length) Object.keys(etatSynchro.serveur).forEach((cle) => (etatSynchro.portee[cle] = "perso"));

let clientSupabase = null;
let utilisateur = null;
let envoiPrevu = null;
let envoiEnCours = false;
let receptionEnCours = false;
let erreurSynchro = "";
let canalDirect = null;
const ouvertureDeLaPage = Date.now();

function synchroBranchee() {
  return typeof SUPABASE_URL === "string" && SUPABASE_URL && SUPABASE_CLE;
}

if (synchroBranchee() && window.supabase && supabase.createClient) {
  clientSupabase = supabase.createClient(SUPABASE_URL, SUPABASE_CLE, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "astaree-compte" },
  });
}

function nomAppareil() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "téléphone Android";
  if (/iPhone|iPad/i.test(ua)) return "iPhone";
  if (/Windows/i.test(ua)) return "PC Windows";
  if (/Mac/i.test(ua)) return "Mac";
  return "navigateur";
}

const estLie = () => utilisateur && etatSynchro.lie === utilisateur.id;

// ---------- 2. Où vit chaque tiroir ----------

function porteeDe(cle) {
  const f = etatSynchro.foyer;
  return f && f.id && (f.partages || []).includes(cle) ? `foyer:${f.id}` : "perso";
}

// Lire ou écrire une liste de tiroirs, au bon endroit
function requeteListe(portee, colonnes, cles) {
  let q = portee === "perso" ? clientSupabase.from("tiroirs").select(colonnes) : clientSupabase.from("tiroirs_foyer").select(colonnes).eq("foyer_id", portee.slice(6));
  if (cles) q = q.in("cle", cles);
  return q;
}
// Écrire UN tiroir, seulement s'il n'a pas changé là-bas depuis la dernière fois (sinon : conflit)
// « attendu » : la date exacte de la version qu'on connaît (rien = le tiroir n'existe pas encore là-bas)
async function ecrireUnTiroir(portee, ligne, attendu) {
  const table = portee === "perso" ? "tiroirs" : "tiroirs_foyer";
  const ou = portee === "perso" ? { user_id: utilisateur.id } : { foyer_id: portee.slice(6) };
  const complet = { ...ligne, ...ou, ...(portee === "perso" ? {} : { par: utilisateur.id }) };
  if (attendu) {
    let q = clientSupabase.from(table).update({ donnees: ligne.donnees, maj: ligne.maj, appareil: ligne.appareil, ...(portee === "perso" ? {} : { par: utilisateur.id }) });
    Object.entries(ou).forEach(([k, v]) => (q = q.eq(k, v)));
    const { data, error } = await q.eq("cle", ligne.cle).eq("maj", attendu).select("cle,maj");
    if (error) throw error;
    return data && data.length ? data[0] : null;
  }
  const { data, error } = await clientSupabase.from(table).insert(complet).select("cle,maj");
  if (error) {
    if (/duplicate|unique|23505|conflict/i.test(`${error.message} ${error.code || ""}`)) return null;
    throw error;
  }
  return data && data.length ? data[0] : null;
}

// ---------- 3. La fusion ----------
// On garde (dans l'appareil) la dernière version partagée de chaque tiroir : la « base ».
// Si ici ET ailleurs ont changé depuis, on fusionne : chaque changement est gardé.
// (Les listes d'éléments avec un « id » se fusionnent élément par élément.)

const baseSynchro = (() => {
  let ouverture = null;
  const db = () =>
    (ouverture =
      ouverture ||
      new Promise((ok, ko) => {
        const demande = indexedDB.open("astaree-synchro", 1);
        demande.onupgradeneeded = () => demande.result.createObjectStore("bases");
        demande.onsuccess = () => ok(demande.result);
        demande.onerror = () => ko(demande.error);
      }));
  const faire = (mode, action) =>
    db().then(
      (base) =>
        new Promise((ok, ko) => {
          const t = base.transaction("bases", mode);
          const r = action(t.objectStore("bases"));
          t.oncomplete = () => ok(r && r.result);
          t.onerror = () => ko(t.error);
        }),
    );
  return {
    lire: (cle) => faire("readonly", (s) => s.get(cle)).catch(() => undefined),
    ecrire: (cle, valeur) => faire("readwrite", (s) => s.put(valeur, cle)).catch(() => {}),
  };
})();

const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const estObjet = (x) => x && typeof x === "object" && !Array.isArray(x);
const listeAvecIds = (...listes) => listes.every((l) => Array.isArray(l) && l.every((x) => estObjet(x) && "id" in x));

function fusionner(base, ici, labas) {
  if (pareil(ici, labas)) return ici;
  if (ici === undefined) return pareil(labas, base) ? undefined : labas; // retiré ici
  if (labas === undefined) return pareil(ici, base) ? undefined : ici; // retiré là-bas
  if (pareil(ici, base)) return labas;
  if (pareil(labas, base)) return ici;
  // Les deux ont changé
  if (listeAvecIds(ici, labas) && (base === undefined || listeAvecIds(base))) {
    const b = new Map((base || []).map((x) => [String(x.id), x]));
    const i = new Map(ici.map((x) => [String(x.id), x]));
    const l = new Map(labas.map((x) => [String(x.id), x]));
    const ordre = [...new Set([...labas.map((x) => String(x.id)), ...ici.map((x) => String(x.id))])];
    return ordre.map((id) => fusionner(b.get(id), i.get(id), l.get(id))).filter((x) => x !== undefined);
  }
  if (Array.isArray(ici) && Array.isArray(labas) && [...ici, ...labas].every((x) => typeof x !== "object")) {
    const avant = Array.isArray(base) ? base : [];
    const retiresIci = avant.filter((x) => !ici.includes(x));
    const ajoutesIci = ici.filter((x) => !avant.includes(x));
    return [...new Set([...labas.filter((x) => !retiresIci.includes(x)), ...ajoutesIci])];
  }
  if (estObjet(ici) && estObjet(labas)) {
    const resultat = {};
    const b = estObjet(base) ? base : {};
    new Set([...Object.keys(labas), ...Object.keys(ici)]).forEach((k) => {
      const v = fusionner(b[k], ici[k], labas[k]);
      if (v !== undefined) resultat[k] = v;
    });
    return resultat;
  }
  return ici; // une même valeur changée des deux côtés : la mienne (la plus récente)
}

// ---------- 4. Ce qui change ici ----------

function noterChangementSynchro(cle) {
  if (!tiroirsSynchro().includes(cle)) return;
  etatSynchro.sale[cle] = Date.now();
  ecrireEtatSynchro();
  if (estLie()) programmerEnvoi();
}

function programmerEnvoi(delai = 2000) {
  clearTimeout(envoiPrevu);
  envoiPrevu = setTimeout(envoyerChangements, delai);
}

// Pose un tiroir reçu sans le marquer « changé ici »
function poserTiroir(cle, donnees) {
  localStorage.setItem(cle, JSON.stringify(donnees));
}

async function envoyerChangements() {
  if (!clientSupabase || !estLie() || envoiEnCours) return;
  const cles = Object.keys(etatSynchro.sale).filter((cle) => localStorage.getItem(cle) !== null);
  Object.keys(etatSynchro.sale).filter((cle) => !cles.includes(cle)).forEach((cle) => delete etatSynchro.sale[cle]);
  if (!cles.length) return;
  if (!navigator.onLine) return afficherEtatCompte();
  envoiEnCours = true;
  const poses = [];
  let aRecevoir = false;
  try {
    const parPortee = {};
    cles.forEach((cle) => (parPortee[porteeDe(cle)] = parPortee[porteeDe(cle)] || []).push(cle));
    for (const [portee, liste] of Object.entries(parPortee)) {
      // Changé ailleurs entre-temps ? On fusionne avant d'envoyer
      const { data: surLeCompte, error: e1 } = await requeteListe(portee, "cle,maj", liste);
      if (e1) throw e1;
      const changesAilleurs = (surLeCompte || []).filter((l) => etatSynchro.portee[l.cle] === portee && Date.parse(l.maj) > (etatSynchro.serveur[l.cle] || 0)).map((l) => l.cle);
      // Déjà là-bas mais jamais reçu ici (ex. le foyer l'avait avant moi) : la réception s'en charge d'abord
      const pasEncoreRecus = (surLeCompte || []).filter((l) => etatSynchro.portee[l.cle] !== portee && portee !== "perso").map((l) => l.cle);
      if (pasEncoreRecus.length) {
        pasEncoreRecus.forEach((cle) => liste.splice(liste.indexOf(cle), 1));
        aRecevoir = true;
      }
      if (!liste.length) continue;
      const deLaBas = {};
      if (changesAilleurs.length) {
        const { data, error } = await requeteListe(portee, "cle,maj,donnees", changesAilleurs);
        if (error) throw error;
        (data || []).forEach((l) => (deLaBas[l.cle] = l));
      }
      for (const cle of liste) {
        const envoye = etatSynchro.sale[cle];
        let donnees = JSON.parse(localStorage.getItem(cle));
        if (cle in deLaBas) {
          donnees = fusionner(await baseSynchro.lire(`${portee}:${cle}`), donnees, deLaBas[cle].donnees);
          poserTiroir(cle, donnees);
          poses.push(cle);
          etatSynchro.majTexte[cle] = deLaBas[cle].maj;
        }
        const connu = etatSynchro.portee[cle] === portee ? etatSynchro.majTexte[cle] : null;
        const ligne = { cle, donnees, maj: new Date().toISOString(), appareil: nomAppareil() };
        const ecrit = await ecrireUnTiroir(portee, ligne, connu);
        if (!ecrit) {
          // Quelqu'un a écrit juste avant nous : on reçoit sa version, on fusionne, et on renvoie
          aRecevoir = true;
          continue;
        }
        etatSynchro.serveur[cle] = Date.parse(ecrit.maj);
        etatSynchro.majTexte[cle] = ecrit.maj;
        etatSynchro.portee[cle] = portee;
        await baseSynchro.ecrire(`${portee}:${cle}`, donnees);
        // Pas touché pendant l'envoi : c'est à jour
        if (etatSynchro.sale[cle] === envoye) delete etatSynchro.sale[cle];
      }
    }
    etatSynchro.derniere = Date.now();
    erreurSynchro = "";
    ecrireEtatSynchro();
  } catch (e) {
    erreurSynchro = "L'envoi n'a pas marché, je réessaie bientôt.";
  }
  envoiEnCours = false;
  afficherEtatCompte();
  if (poses.length) rafraichirApresReception(poses);
  if (aRecevoir) return recevoirChangements();
  if (Object.keys(etatSynchro.sale).length && !erreurSynchro) programmerEnvoi();
}

// ---------- 5. Ce qui revient d'ailleurs ----------

// Une copie de ce qu'on remplace, au cas où (gardée sur l'appareil)
function garderCopie(cle) {
  const texte = localStorage.getItem(cle);
  if (texte === null) return;
  try {
    const copies = JSON.parse(localStorage.getItem("synchro-copies") || "{}");
    copies[cle] = { date: Date.now(), donnees: JSON.parse(texte) };
    localStorage.setItem("synchro-copies", JSON.stringify(copies));
  } catch (e) {
    // pas de place : tant pis pour la copie
  }
}

async function recevoirChangements() {
  if (!clientSupabase || !estLie() || receptionEnCours || !navigator.onLine) return;
  receptionEnCours = true;
  const poses = [];
  try {
    if (typeof chargerMonFoyer === "function") await chargerMonFoyer();
    // Un tiroir qui n'est plus partagé (ou plus du tout de foyer) : la version d'ici repart dans « tiroirs »
    tiroirsSynchro().forEach((cle) => {
      const avant = etatSynchro.portee[cle];
      if (avant && avant !== "perso" && porteeDe(cle) === "perso" && localStorage.getItem(cle) !== null) {
        etatSynchro.portee[cle] = "perso";
        etatSynchro.serveur[cle] = 0;
        etatSynchro.sale[cle] = Date.now();
      }
    });
    const portees = ["perso", ...(etatSynchro.foyer && etatSynchro.foyer.id ? [`foyer:${etatSynchro.foyer.id}`] : [])];
    for (const portee of portees) {
      const { data: liste, error } = await requeteListe(portee, "cle,maj");
      if (error) throw error;
      (liste || []).forEach((l) => {
        if (etatSynchro.portee[l.cle] === portee && Date.parse(l.maj) === etatSynchro.serveur[l.cle]) etatSynchro.majTexte[l.cle] = l.maj;
      });
      const nouveaux = (liste || [])
        .filter((l) => tiroirsSynchro().includes(l.cle) && porteeDe(l.cle) === portee)
        .filter((l) => !(portee === "perso" && etatSynchro.sale[l.cle] && etatSynchro.serveur[l.cle] === 0))
        .filter((l) => etatSynchro.portee[l.cle] !== portee || Date.parse(l.maj) > (etatSynchro.serveur[l.cle] || 0))
        .map((l) => l.cle);
      if (!nouveaux.length) continue;
      const { data, error: e2 } = await requeteListe(portee, "cle,maj,donnees", nouveaux);
      if (e2) throw e2;
      for (const ligne of data || []) {
        const ici = etatSynchro.sale[ligne.cle];
        const memePortee = etatSynchro.portee[ligne.cle] === portee;
        let donnees = ligne.donnees;
        if (ici && memePortee && localStorage.getItem(ligne.cle) !== null) {
          // Changé ici aussi : on fusionne (et l'envoi suivra)
          donnees = fusionner(await baseSynchro.lire(`${portee}:${ligne.cle}`), JSON.parse(localStorage.getItem(ligne.cle)), ligne.donnees);
        } else {
          if (!memePortee) garderCopie(ligne.cle); // arrivé dans le foyer : la version d'avant est gardée en copie
          delete etatSynchro.sale[ligne.cle];
        }
        poserTiroir(ligne.cle, donnees);
        await baseSynchro.ecrire(`${portee}:${ligne.cle}`, ligne.donnees);
        etatSynchro.serveur[ligne.cle] = Date.parse(ligne.maj);
        etatSynchro.majTexte[ligne.cle] = ligne.maj;
        etatSynchro.portee[ligne.cle] = portee;
        poses.push(ligne.cle);
      }
    }
    // Partagé, mais le foyer ne l'a pas encore : c'est moi qui l'apporte
    tiroirsSynchro().forEach((cle) => {
      if (porteeDe(cle) !== "perso" && etatSynchro.portee[cle] !== porteeDe(cle) && localStorage.getItem(cle) !== null) etatSynchro.sale[cle] = etatSynchro.sale[cle] || Date.now();
    });
    etatSynchro.derniere = Date.now();
    erreurSynchro = "";
    ecrireEtatSynchro();
  } catch (e) {
    erreurSynchro = "Je n'arrive pas à joindre ton compte pour l'instant.";
  }
  receptionEnCours = false;
  afficherEtatCompte();
  if (poses.length) rafraichirApresReception(poses);
  envoyerChangements();
}

// Redessiner sans recharger quand on sait faire (courses, repas…), sinon proposer « Actualiser »
const RAFRAICHIR_SUR_PLACE = {
  courses: ["courses", ["afficherCourses"]],
  repas: ["repas", ["afficherRepas", "afficherCarteRepas"]],
  placard: ["placard", ["afficherPlacard"]],
  maison: ["maison", ["afficherMaison", "afficherCarteMaison"]],
  budget: ["budget", ["afficherBudget"]],
  notes: ["carnetNotes", ["afficherNotes"]],
};

function rafraichirApresReception(cles) {
  let aRecharger = false;
  cles.forEach((cle) => {
    const regle = RAFRAICHIR_SUR_PLACE[cle];
    if (!regle) return (aRecharger = true);
    try {
      const donnees = JSON.parse(localStorage.getItem(cle));
      // Les modules gardent leur objet : on le vide et on le remplit (même objet, nouvelles données)
      new Function("d", `Object.keys(${regle[0]}).forEach((k) => delete ${regle[0]}[k]); Object.assign(${regle[0]}, d);`)(donnees);
      regle[1].forEach((nom) => typeof window[nom] === "function" && window[nom]());
    } catch (e) {
      aRecharger = true;
    }
  });
  if (aRecharger) proposerActualiser();
}

// Les autres modules ont lu leurs tiroirs au démarrage : pour voir les nouveautés, on recharge.
// Juste après l'ouverture, on le fait tout seul ; sinon on le propose (pour ne rien couper).
function proposerActualiser() {
  if (Date.now() - ouvertureDeLaPage < 6000 || document.hidden) {
    location.reload();
    return;
  }
  let bandeau = document.getElementById("bandeau-synchro");
  if (!bandeau) {
    bandeau = document.createElement("div");
    bandeau.id = "bandeau-synchro";
    bandeau.setAttribute("role", "status");
    const texte = document.createElement("span");
    texte.textContent = "Des nouveautés de ton autre appareil ✦";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("bouton", "bouton-petit");
    bouton.textContent = "Actualiser";
    bouton.addEventListener("click", () => location.reload());
    bandeau.append(texte, bouton);
    document.body.appendChild(bandeau);
  }
  bandeau.hidden = false;
}

// En direct : Supabase nous prévient dès qu'un tiroir change (ici ou dans le foyer)
function brancherDirect() {
  if (!clientSupabase || !estLie() || typeof clientSupabase.channel !== "function") return;
  if (canalDirect) clientSupabase.removeChannel(canalDirect);
  let attente = null;
  const quandCaChange = (charge) => {
    const ligne = charge && charge.new;
    if (ligne && ligne.appareil === nomAppareil() && (ligne.par === undefined || ligne.par === utilisateur.id) && Date.parse(ligne.maj) <= (etatSynchro.serveur[ligne.cle] || 0)) return;
    clearTimeout(attente);
    attente = setTimeout(recevoirChangements, 400);
  };
  canalDirect = clientSupabase.channel(`astaree-${utilisateur.id}`);
  canalDirect.on("postgres_changes", { event: "*", schema: "public", table: "tiroirs", filter: `user_id=eq.${utilisateur.id}` }, quandCaChange);
  if (etatSynchro.foyer && etatSynchro.foyer.id) {
    canalDirect.on("postgres_changes", { event: "*", schema: "public", table: "tiroirs_foyer", filter: `foyer_id=eq.${etatSynchro.foyer.id}` }, quandCaChange);
  }
  canalDirect.subscribe();
}

// ---------- 6. Le premier lien d'un appareil ----------

// Cet appareil a-t-il de vraies données (pas seulement les réglages de départ) ?
function appareilADesDonnees() {
  const n = (x) => (Array.isArray(x) ? x.length : 0);
  return (
    (typeof agenda !== "undefined" && agenda && n(agenda.elements) > 0) ||
    (typeof journal !== "undefined" && journal && n(journal.entrees) > 0) ||
    (typeof budget !== "undefined" && budget && n(budget.depenses) > 0) ||
    (typeof carnetNotes !== "undefined" && n(carnetNotes.notes) > 0) ||
    (typeof livres !== "undefined" && livres && n(livres.liste) > 0) ||
    (typeof repas !== "undefined" && repas && repas.jours && Object.keys(repas.jours).length > 0) ||
    (typeof courses !== "undefined" && courses && n(courses.articles) > 0) ||
    (typeof maison !== "undefined" && maison && maison.installee === true) ||
    (typeof sante !== "undefined" && sante && n(sante.suivis) > 0)
  );
}

async function lierCetAppareil() {
  if (typeof chargerMonFoyer === "function") await chargerMonFoyer();
  const { data: liste, error } = await clientSupabase.from("tiroirs").select("cle,maj");
  if (error) {
    erreurSynchro = "Je n'arrive pas à lire ton compte. As-tu bien lancé le SQL dans Supabase ?";
    afficherEtatCompte();
    return;
  }
  const compteVide = !(liste || []).length;
  const appareilVide = !appareilADesDonnees();
  // Ni l'un ni l'autre n'a de données : on attend l'appareil qui en a (rien n'est envoyé d'ici)
  if (compteVide && appareilVide) {
    erreurSynchro = "";
    afficherEtatCompte();
    montrerPetitMessage("Ton compte est encore vide : connecte-toi d'abord sur l'appareil qui a tes données 🌱");
    return;
  }
  if (compteVide) return envoyerToutCetAppareil();
  if (appareilVide) return prendreToutLeCompte();
  // Des données des deux côtés : c'est toi qui choisis
  const contenu = document.createElement("div");
  contenu.classList.add("choix-premier-lien");
  const p = document.createElement("p");
  p.textContent = "Ton compte a déjà des données, et cet appareil aussi. Lesquelles garder ?";
  const compte = creerBoutonLivre("Celles de mon compte", true, () => {
    fermerFeuilleLivre();
    prendreToutLeCompte();
  });
  const ici = creerBoutonLivre("Celles de cet appareil", false, () => {
    fermerFeuilleLivre();
    envoyerToutCetAppareil();
  });
  const note = document.createElement("p");
  note.classList.add("sous-titre", "petit");
  note.textContent = "Ce qui est remplacé est gardé en copie sur cet appareil. Une sauvegarde avant, c'est encore plus tranquille.";
  contenu.append(p, compte, ici, note);
  if (typeof ecranBienvenue !== "undefined" && !ecranBienvenue.hidden) {
    ecranBienvenue.hidden = true;
    document.body.classList.remove("en-bienvenue");
  }
  ouvrirFeuilleLivre("Quelles données garder ?", contenu);
}

function envoyerToutCetAppareil() {
  etatSynchro.lie = utilisateur.id;
  // Les tiroirs du foyer qui existent déjà là-bas ne sont pas écrasés : ils arrivent ici
  tiroirsSynchro().forEach((cle) => {
    if (localStorage.getItem(cle) === null) return;
    if (porteeDe(cle) !== "perso") return;
    etatSynchro.sale[cle] = Date.now();
  });
  ecrireEtatSynchro();
  montrerPetitMessage("J'envoie tes données dans ton compte ✦");
  envoyerChangements().then(recevoirChangements);
  brancherDirect();
  if (typeof programmerEnvoiPhotos === "function") programmerEnvoiPhotos(4000);
}

async function prendreToutLeCompte() {
  const { data, error } = await clientSupabase.from("tiroirs").select("cle,maj,donnees");
  if (error) {
    erreurSynchro = "Je n'arrive pas à lire ton compte pour l'instant.";
    return afficherEtatCompte();
  }
  // Une sauvegarde complète d'avant, gardée sur l'appareil
  if (appareilADesDonnees() && typeof preparerSauvegarde === "function") {
    try {
      localStorage.setItem("synchro-avant", JSON.stringify(preparerSauvegarde()));
    } catch (e) {
      // pas de place
    }
  }
  etatSynchro.lie = utilisateur.id;
  etatSynchro.sale = {};
  etatSynchro.serveur = {};
  etatSynchro.majTexte = {};
  etatSynchro.portee = {};
  for (const ligne of data || []) {
    if (!tiroirsSynchro().includes(ligne.cle) || porteeDe(ligne.cle) !== "perso") continue;
    poserTiroir(ligne.cle, ligne.donnees);
    etatSynchro.serveur[ligne.cle] = Date.parse(ligne.maj);
    etatSynchro.majTexte[ligne.cle] = ligne.maj;
    etatSynchro.portee[ligne.cle] = "perso";
    await baseSynchro.ecrire(`perso:${ligne.cle}`, ligne.donnees);
  }
  etatSynchro.derniere = Date.now();
  ecrireEtatSynchro();
  // Les tiroirs du foyer suivent à la prochaine ouverture (juste après le rechargement)
  location.reload();
}

// ---------- 1. Le compte ----------

async function demarrerSynchro() {
  if (!clientSupabase) return afficherEtatCompte();
  const { data } = await clientSupabase.auth.getSession();
  utilisateur = data && data.session ? data.session.user : null;
  afficherEtatCompte();
  if (!utilisateur) return;
  if (estLie()) {
    await recevoirChangements();
    brancherDirect();
    if (typeof programmerEnvoiPhotos === "function") programmerEnvoiPhotos(1500);
  } else lierCetAppareil();
}

if (clientSupabase) {
  clientSupabase.auth.onAuthStateChange((evenement, session) => {
    if (evenement === "PASSWORD_RECOVERY") setTimeout(demanderNouveauMotDePasse, 300);
    if (evenement === "SIGNED_OUT") utilisateur = null;
    if (session && session.user) utilisateur = session.user;
    afficherEtatCompte();
  });
  // Au retour dans l'appli : on regarde ce qui a changé ailleurs, et on envoie ce qui attend
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") recevoirChangements();
    else envoyerChangements();
  });
  window.addEventListener("online", () => {
    envoyerChangements();
    recevoirChangements();
  });
  setInterval(() => Object.keys(etatSynchro.sale).length && envoyerChangements(), 60000);
}

async function seConnecter(email, motDePasse) {
  const { data, error } = await clientSupabase.auth.signInWithPassword({ email, password: motDePasse });
  if (error) return montrerPetitMessage(/invalid/i.test(error.message) ? "E-mail ou mot de passe pas reconnu" : /confirm/i.test(error.message) ? "Confirme d'abord ton adresse (regarde tes mails)" : "La connexion n'a pas marché, réessaie");
  utilisateur = data.user;
  afficherEtatCompte();
  lierCetAppareil();
}

async function creerCompte(email, motDePasse) {
  if (motDePasse.length < 8) return montrerPetitMessage("Choisis un mot de passe d'au moins 8 caractères");
  const { data, error } = await clientSupabase.auth.signUp({ email, password: motDePasse, options: { emailRedirectTo: location.origin + location.pathname } });
  if (error) return montrerPetitMessage(/registered|exists/i.test(error.message) ? "Ce compte existe déjà : connecte-toi" : "La création n'a pas marché, réessaie");
  if (data.session) {
    utilisateur = data.user;
    afficherEtatCompte();
    lierCetAppareil();
  } else {
    montrerPetitMessage("Regarde tes mails pour confirmer ton adresse, puis connecte-toi ici 💌");
  }
}

async function motDePasseOublie(email) {
  if (!email) return montrerPetitMessage("Écris ton e-mail d'abord");
  await clientSupabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  montrerPetitMessage("Si ce compte existe, un mail t'attend pour changer ton mot de passe 💌");
}

function demanderNouveauMotDePasse() {
  ouvrirEdition({
    titre: "Ton nouveau mot de passe",
    champs: [{ cle: "mot", nom: "Nouveau mot de passe (8 caractères ou plus)", type: "password", valeur: "" }],
    enregistrer: async (v) => {
      if (!v.mot || v.mot.length < 8) return montrerPetitMessage("Au moins 8 caractères");
      const { error } = await clientSupabase.auth.updateUser({ password: v.mot });
      montrerPetitMessage(error ? "Ça n'a pas marché, redemande un mail" : "Mot de passe changé ✦");
    },
  });
}

async function seDeconnecter() {
  await envoyerChangements();
  if (canalDirect) clientSupabase.removeChannel(canalDirect);
  canalDirect = null;
  await clientSupabase.auth.signOut();
  utilisateur = null;
  etatSynchro.lie = null;
  etatSynchro.foyer = null;
  ecrireEtatSynchro();
  afficherEtatCompte();
  montrerPetitMessage("Déconnectée. Tes données restent sur cet appareil.");
}

// ---------- 7. La carte « Mon compte » ----------

function texteIlYa(ms) {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.round(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  return `il y a ${Math.round(heures / 24)} j`;
}

function afficherEtatCompte() {
  if (typeof afficherSynchroPC === "function") afficherSynchroPC();
  if (typeof afficherMonFoyer === "function") afficherMonFoyer();
  ["zone-compte", "zone-compte-bienvenue"].forEach((id) => {
    const zone = document.getElementById(id);
    if (zone) dessinerCompte(zone);
  });
}

function dessinerCompte(zone) {
  zone.replaceChildren();
  const p = (texte, ...classes) => {
    const el = document.createElement("p");
    el.classList.add(...classes);
    el.textContent = texte;
    zone.appendChild(el);
    return el;
  };

  if (!synchroBranchee()) {
    p("La synchro n'est pas encore branchée sur cette version : tes données restent sur cet appareil.", "sous-titre", "petit");
    return;
  }
  if (!clientSupabase) {
    p("Pas de réseau pour l'instant : la connexion reviendra toute seule.", "sous-titre", "petit");
    return;
  }

  if (!utilisateur) {
    p("Connecte-toi pour retrouver les mêmes données sur ton téléphone et ton ordinateur.", "sous-titre", "petit");
    const form = document.createElement("form");
    form.classList.add("form-compte");
    const email = document.createElement("input");
    email.type = "email";
    email.required = true;
    email.autocomplete = "username";
    email.placeholder = "Ton e-mail";
    email.classList.add("champ-note");
    email.setAttribute("aria-label", "E-mail");
    const mot = document.createElement("input");
    mot.type = "password";
    mot.required = true;
    mot.autocomplete = "current-password";
    mot.placeholder = "Ton mot de passe";
    mot.classList.add("champ-note");
    mot.setAttribute("aria-label", "Mot de passe");
    const connecter = document.createElement("button");
    connecter.type = "submit";
    connecter.classList.add("bouton", "bouton-large");
    connecter.textContent = "Me connecter";
    const creer = document.createElement("button");
    creer.type = "button";
    creer.classList.add("bouton-ajout");
    creer.textContent = "Créer mon compte";
    creer.addEventListener("click", () => form.reportValidity() && creerCompte(email.value.trim(), mot.value));
    const oublie = document.createElement("button");
    oublie.type = "button";
    oublie.classList.add("lien", "petit");
    oublie.textContent = "Mot de passe oublié ?";
    oublie.addEventListener("click", () => motDePasseOublie(email.value.trim()));
    form.append(email, mot, connecter, creer, oublie);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      seConnecter(email.value.trim(), mot.value);
    });
    zone.appendChild(form);
    return;
  }

  const qui = p("", "compte-qui");
  qui.append(creerIcone("cloud"), `Connectée : ${utilisateur.email}`);
  const enAttente = Object.keys(etatSynchro.sale).length;
  let etat;
  if (!estLie()) etat = "Il reste à choisir quelles données garder.";
  else if (erreurSynchro) etat = erreurSynchro;
  else if (!navigator.onLine && enAttente) etat = `${enAttente} changement${enAttente > 1 ? "s" : ""} en attente du réseau`;
  else if (enAttente || envoiEnCours) etat = "J'envoie tes derniers changements…";
  else etat = etatSynchro.derniere ? `Tout est à jour · ${texteIlYa(etatSynchro.derniere)}` : "Tout est à jour";
  p(etat, "sous-titre", "etat-compte");

  const synchro = document.createElement("button");
  synchro.type = "button";
  synchro.classList.add("bouton-ajout");
  synchro.append(creerIcone("refresh-cw"), estLie() ? "Synchroniser maintenant" : "Choisir quelles données garder");
  synchro.addEventListener("click", () => {
    if (!estLie()) return lierCetAppareil();
    envoyerChangements().then(recevoirChangements);
  });
  zone.appendChild(synchro);
  if (estLie() && typeof creerReglagePhotos === "function") zone.appendChild(creerReglagePhotos());
  const sortir = document.createElement("button");
  sortir.type = "button";
  sortir.classList.add("lien", "petit");
  sortir.textContent = "Me déconnecter";
  sortir.addEventListener("click", seDeconnecter);
  zone.appendChild(sortir);
  if (window.lucide) lucide.createIcons();
}

demarrerSynchro();

// La bienvenue (déjà affichée) peut maintenant proposer « J'ai déjà un compte »
if (typeof afficherBienvenue === "function" && typeof ecranBienvenue !== "undefined" && !ecranBienvenue.hidden) afficherBienvenue();
