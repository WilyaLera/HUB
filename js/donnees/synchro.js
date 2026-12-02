// =====================================================
// La synchro : les mêmes données sur le téléphone et l'ordinateur
//   1. le compte Supabase (e-mail + mot de passe)
//   2. ce qui a changé ici part au compte (quelques secondes après)
//   3. ce qui a changé ailleurs revient ici (à l'ouverture, au retour dans l'appli)
//   4. le premier lien d'un appareil : on choisit quelles données garder
//   5. la carte « Mon compte » des réglages
//
// Chaque tiroir (agenda, repas, livres…) est une ligne de la table « tiroirs ».
// Les règles de Supabase font que chaque personne ne voit QUE ses lignes.
// Les photos restent sur chaque appareil pour l'instant.
// =====================================================

// Les tiroirs propres à un appareil (pas synchronisés)
const TIROIRS_DE_L_APPAREIL = ["nouveautes"];
const tiroirsSynchro = () => TIROIRS_A_SAUVEGARDER.filter((cle) => !TIROIRS_DE_L_APPAREIL.includes(cle));

// Le carnet de la synchro (gardé à part, jamais envoyé)
// serveur : { cle: date du serveur déjà vue (ms) } · sale : { cle: date du changement ici (ms) }
const etatSynchro = Object.assign({ serveur: {}, sale: {}, derniere: null, lie: null }, JSON.parse(localStorage.getItem("synchro") || "{}"));
function ecrireEtatSynchro() {
  localStorage.setItem("synchro", JSON.stringify(etatSynchro));
}

let clientSupabase = null;
let utilisateur = null;
let envoiPrevu = null;
let envoiEnCours = false;
let receptionEnCours = false;
let erreurSynchro = "";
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

// ---------- 2. Ce qui change ici ----------

function noterChangementSynchro(cle) {
  if (!tiroirsSynchro().includes(cle)) return;
  etatSynchro.sale[cle] = Date.now();
  ecrireEtatSynchro();
  if (utilisateur && etatSynchro.lie === utilisateur.id) programmerEnvoi();
}

function programmerEnvoi(delai = 2500) {
  clearTimeout(envoiPrevu);
  envoiPrevu = setTimeout(envoyerChangements, delai);
}

async function envoyerChangements() {
  if (!clientSupabase || !utilisateur || etatSynchro.lie !== utilisateur.id || envoiEnCours) return;
  const cles = Object.keys(etatSynchro.sale);
  if (!cles.length) return;
  if (!navigator.onLine) return afficherEtatCompte();
  envoiEnCours = true;
  // Changé ailleurs plus récemment ? On ne l'écrase pas : la réception s'en occupe
  let plusRecents = [];
  try {
    const { data: surLeCompte } = await clientSupabase.from("tiroirs").select("cle,maj").in("cle", cles);
    plusRecents = (surLeCompte || []).filter((l) => Date.parse(l.maj) > (etatSynchro.serveur[l.cle] || 0) && Date.parse(l.maj) > etatSynchro.sale[l.cle]).map((l) => l.cle);
  } catch (e) {
    // pas grave : on tente l'envoi
  }
  const envoyes = {};
  const lignes = cles
    .filter((cle) => localStorage.getItem(cle) !== null && !plusRecents.includes(cle))
    .map((cle) => {
      envoyes[cle] = etatSynchro.sale[cle];
      return { user_id: utilisateur.id, cle, donnees: JSON.parse(localStorage.getItem(cle)), maj: new Date(etatSynchro.sale[cle]).toISOString(), appareil: nomAppareil() };
    });
  try {
    const { data, error } = await clientSupabase.from("tiroirs").upsert(lignes, { onConflict: "user_id,cle" }).select("cle,maj");
    if (error) throw error;
    (data || []).forEach((ligne) => {
      etatSynchro.serveur[ligne.cle] = Date.parse(ligne.maj);
      // Pas touché pendant l'envoi : c'est à jour
      if (etatSynchro.sale[ligne.cle] === envoyes[ligne.cle]) delete etatSynchro.sale[ligne.cle];
    });
    cles.filter((cle) => localStorage.getItem(cle) === null).forEach((cle) => delete etatSynchro.sale[cle]);
    etatSynchro.derniere = Date.now();
    erreurSynchro = "";
    ecrireEtatSynchro();
  } catch (e) {
    erreurSynchro = "L'envoi n'a pas marché, je réessaie bientôt.";
  }
  envoiEnCours = false;
  afficherEtatCompte();
  if (plusRecents.length) return recevoirChangements();
  if (Object.keys(etatSynchro.sale).some((cle) => !envoyes[cle] || etatSynchro.sale[cle] !== envoyes[cle])) programmerEnvoi();
}

// ---------- 3. Ce qui revient d'ailleurs ----------

// Pose un tiroir reçu sans le marquer « changé ici »
function poserTiroir(cle, donnees) {
  localStorage.setItem(cle, JSON.stringify(donnees));
}

// Une copie de ce qu'on remplace, au cas où (gardée sur l'appareil)
function garderCopie(cle) {
  const texte = localStorage.getItem(cle);
  if (texte === null) return;
  const copies = JSON.parse(localStorage.getItem("synchro-copies") || "{}");
  copies[cle] = { date: Date.now(), donnees: JSON.parse(texte) };
  localStorage.setItem("synchro-copies", JSON.stringify(copies));
}

async function recevoirChangements() {
  if (!clientSupabase || !utilisateur || etatSynchro.lie !== utilisateur.id || receptionEnCours || !navigator.onLine) return;
  receptionEnCours = true;
  let poses = 0;
  try {
    const { data: liste, error } = await clientSupabase.from("tiroirs").select("cle,maj");
    if (error) throw error;
    const nouveaux = (liste || []).filter((l) => tiroirsSynchro().includes(l.cle) && Date.parse(l.maj) > (etatSynchro.serveur[l.cle] || 0)).map((l) => l.cle);
    if (nouveaux.length) {
      const { data, error: e2 } = await clientSupabase.from("tiroirs").select("cle,maj,donnees").in("cle", nouveaux);
      if (e2) throw e2;
      (data || []).forEach((ligne) => {
        const quand = Date.parse(ligne.maj);
        const ici = etatSynchro.sale[ligne.cle];
        if (ici && ici > quand) return; // changé ici plus récemment : c'est ici qui gagne (l'envoi suit)
        const avant = localStorage.getItem(ligne.cle) || "";
        if (ici || JSON.stringify(ligne.donnees).length < avant.length / 2) garderCopie(ligne.cle); // une copie de la version d'ici, au cas où
        poserTiroir(ligne.cle, ligne.donnees);
        delete etatSynchro.sale[ligne.cle];
        etatSynchro.serveur[ligne.cle] = quand;
        poses++;
      });
    }
    etatSynchro.derniere = Date.now();
    erreurSynchro = "";
    ecrireEtatSynchro();
  } catch (e) {
    erreurSynchro = "Je n'arrive pas à joindre ton compte pour l'instant.";
  }
  receptionEnCours = false;
  afficherEtatCompte();
  if (poses) proposerActualiser();
  envoyerChangements();
}

// Les modules ont lu leurs tiroirs au démarrage : pour voir les nouveautés, on recharge.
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

// ---------- 4. Le premier lien d'un appareil ----------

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
  tiroirsSynchro().forEach((cle) => localStorage.getItem(cle) !== null && (etatSynchro.sale[cle] = Date.now()));
  ecrireEtatSynchro();
  montrerPetitMessage("J'envoie tes données dans ton compte ✦");
  envoyerChangements();
}

async function prendreToutLeCompte() {
  const { data, error } = await clientSupabase.from("tiroirs").select("cle,maj,donnees");
  if (error) {
    erreurSynchro = "Je n'arrive pas à lire ton compte pour l'instant.";
    return afficherEtatCompte();
  }
  // Une sauvegarde complète d'avant, gardée sur l'appareil
  if (appareilADesDonnees() && typeof preparerSauvegarde === "function") localStorage.setItem("synchro-avant", JSON.stringify(preparerSauvegarde()));
  etatSynchro.lie = utilisateur.id;
  etatSynchro.sale = {};
  etatSynchro.serveur = {};
  (data || []).forEach((ligne) => {
    if (!tiroirsSynchro().includes(ligne.cle)) return;
    poserTiroir(ligne.cle, ligne.donnees);
    etatSynchro.serveur[ligne.cle] = Date.parse(ligne.maj);
  });
  etatSynchro.derniere = Date.now();
  ecrireEtatSynchro();
  location.reload();
}

// ---------- 1. Le compte ----------

async function demarrerSynchro() {
  if (!clientSupabase) return afficherEtatCompte();
  const { data } = await clientSupabase.auth.getSession();
  utilisateur = data && data.session ? data.session.user : null;
  afficherEtatCompte();
  if (!utilisateur) return;
  if (etatSynchro.lie === utilisateur.id) recevoirChangements();
  else lierCetAppareil();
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
  await clientSupabase.auth.signOut();
  utilisateur = null;
  etatSynchro.lie = null;
  ecrireEtatSynchro();
  afficherEtatCompte();
  montrerPetitMessage("Déconnectée. Tes données restent sur cet appareil.");
}

// ---------- 5. La carte « Mon compte » ----------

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
  if (etatSynchro.lie !== utilisateur.id) etat = "Il reste à choisir quelles données garder.";
  else if (erreurSynchro) etat = erreurSynchro;
  else if (!navigator.onLine && enAttente) etat = `${enAttente} changement${enAttente > 1 ? "s" : ""} en attente du réseau`;
  else if (enAttente || envoiEnCours) etat = "J'envoie tes derniers changements…";
  else etat = etatSynchro.derniere ? `Tout est à jour · ${texteIlYa(etatSynchro.derniere)}` : "Tout est à jour";
  p(etat, "sous-titre", "etat-compte");

  const synchro = document.createElement("button");
  synchro.type = "button";
  synchro.classList.add("bouton-ajout");
  synchro.append(creerIcone("refresh-cw"), etatSynchro.lie === utilisateur.id ? "Synchroniser maintenant" : "Choisir quelles données garder");
  synchro.addEventListener("click", () => {
    if (etatSynchro.lie !== utilisateur.id) return lierCetAppareil();
    envoyerChangements().then(recevoirChangements);
  });
  zone.appendChild(synchro);
  p("Les photos restent sur chaque appareil pour l'instant.", "sous-titre", "petit");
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
