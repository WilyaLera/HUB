// =====================================================
// Mes livres : le cœur du module
//   1. le tiroir « livres » et les textes (rassemblés pour la future version anglaise)
//   2. les petits outils (couverture, étoiles, durée de lecture…)
//   3. la page « Mes livres »
//   4. les listes (toute ma pile, en pause, lus, abandonnés)
//   5. la feuille commune
//   6. Mon marque-page (la progression, et les jours oubliés)
//   7. Fini ! · En pause · Abandonné
//   8. les réglages
//   L'ajout d'un livre : livres-ajout.js · les fiches : livres-fiche.js
// =====================================================

// ---------- 1. Le tiroir « livres » ----------
// liste : [{
//   id, titre, auteur, couvertureId (photo rangée), couvertureUrl (en secours),
//   format : "papier" | "numerique" | "audio",
//   suivi  : "jailu" | "pages" | "pourcent" | "chapitres" | "minutes",
//   total, actuel,
//   statut : "pile" | "encours" | "pause" | "lu" | "abandon",
//   pileMois : "AAAA-MM" ou "", ajoute : "AAAA-MM-JJ",
//   langue, genres: [], saga: { nom, tome } ou null, isbn, editeur, parution, resume, origine,
//   lectures : [{ debut, fin, pauses: [{ debut, fin }], abandonPage }],
//   jours : ["AAAA-MM-JJ"] (les jours lus, gardés pour le récap de l'année),
//   etapes : [{ date, valeur }] (l'historique de la progression),
//   fiche : { … voir livres-fiche.js }
// }]
// reglages : { style: "carnet" | "epure", manuscrit: true }
let livres = charger("livres", { liste: [], reglages: {} });
if (!Array.isArray(livres.liste)) livres.liste = [];
if (!livres.reglages) livres.reglages = {};
if (!livres.reglages.style) livres.reglages.style = "carnet";
if (typeof livres.reglages.manuscrit !== "boolean") livres.reglages.manuscrit = true;
if (!livres.reglages.jeuEpingle) livres.reglages.jeuEpingle = "bingo"; // le jeu dans « En cours » : bingo | roulette | aucun
if (!livres.reglages.vueBiblio) livres.reglages.vueBiblio = "grille"; // la bibliothèque en couvertures ou en liste

function sauvegarderLivres() {
  sauvegarder("livres", livres);
}

// Tous les textes du module au même endroit : la version anglaise n'aura qu'à traduire ce bloc
const TL = {
  formats: { papier: "Papier", numerique: "Liseuse", audio: "Audiobook" },
  categories: { roman: "Roman", manga: "Manga", bd: "BD & comics" },
  categoriesPluriel: { roman: "Romans", manga: "Mangas", bd: "BD & comics" },
  suivis: { jailu: "Juste « j'ai lu »", pages: "Pages", pourcent: "%", chapitres: "Chapitres", minutes: "Minutes" },
  unites: { pages: "page", pourcent: "%", chapitres: "chapitre", minutes: "minute" },
  statuts: { pile: "Dans ma pile", encours: "En cours", pause: "En pause", lu: "Lu", abandon: "Abandonné", preco: "Précommandé" },
  marquePage: "Mon marque-page",
  fini: "Fini ✦",
  enCeMoment: "En ce moment",
  rienEnCours: "Aucun livre en cours. Choisis-en un dans ta pile, ou ajoutes-en un.",
  pileDuMois: (mois) => `Ma pile de ${mois}`,
  joursLecture: "Mes jours de lecture",
  noteOk: "C'est noté ✦",
  quelsJours: (n, depuis) => `${n} depuis ${depuis}. Tu as lu quels jours ?`,
  jeNeSaisPlus: "Je ne sais plus",
  aujourdhui: "Aujourd'hui",
};

// ---------- 2. Les petits outils ----------

function trouverLivre(id) {
  return livres.liste.find((l) => l.id === id);
}

function nouveauLivre(infos = {}) {
  return {
    id: nouvelId(),
    titre: "",
    auteur: "",
    couvertureId: "",
    couvertureUrl: "",
    format: "papier",
    suivi: "pages",
    total: 0,
    actuel: 0,
    statut: "pile",
    pileMois: "",
    ajoute: aujourdhuiEnTexte(),
    langue: "",
    genres: [],
    saga: null,
    isbn: "",
    editeur: "",
    parution: "",
    resume: "",
    origine: "",
    lectures: [],
    jours: [],
    etapes: [],
    fiche: {},
    ...infos,
  };
}

// Roman (par défaut), manga ou BD & comics
const categorieLivre = (livre) => (livre && TL.categories[livre.categorie] ? livre.categorie : "roman");

// Le tome d'après, quand il n'est pas encore là : même saga, mêmes infos, dans la pile
function ajouterTomeSuivant(livre) {
  const n = Math.floor(numeroTome(livre.saga.tome)) + 1;
  const ancien = texteTome(livre.saga.tome);
  const re = new RegExp(`(\\D|^)${ancien.replace(/[.,]/g, "[.,]")}(?!.*\\d)`);
  const titre = re.test(livre.titre) ? livre.titre.replace(re, `$1${n}`) : `${livre.saga.nom}, tome ${n}`;
  const nouveau = nouveauLivre({
    titre,
    auteur: livre.auteur,
    categorie: livre.categorie,
    format: livre.format,
    formats: [livre.format || "papier"],
    langue: livre.langue,
    editeur: livre.editeur,
    genres: [...(livre.genres || [])],
    saga: { nom: livre.saga.nom, tome: String(n) },
  });
  livres.liste.push(nouveau);
  sauvegarderLivres();
  montrerPetitMessage(`Tome ${n} ajouté à ta pile ✦`);
  ouvrirFicheLecture(nouveau.id);
}

// Les tomes peuvent être des demis : 0.5, 1.5 (« 1,5 » marche aussi)
function numeroTome(t) {
  const n = parseFloat(String(t ?? "").replace(",", "."));
  return isNaN(n) ? 0 : n;
}
function texteTome(t) {
  return t === undefined || t === null || t === "" ? "?" : String(t).replace(".", ",");
}

// Une durée écrite librement : « 9h30 », « 9 h 30 », « 9:30 », « 9,5 » (heures), « 570 min »
function lireDuree(texte) {
  const t = String(texte || "").trim().toLowerCase().replace(",", ".");
  if (!t) return 0;
  let m = t.match(/^(\d+(?:\.\d+)?)\s*(?:h|:)\s*(\d{1,2})?\s*(?:min|mn|m)?$/);
  if (m) return Math.round(Number(m[1]) * 60 + Number(m[2] || 0));
  m = t.match(/^(\d+)\s*(?:min|mn|m)$/);
  if (m) return Number(m[1]);
  m = t.match(/^(\d+(?:\.\d+)?)$/);
  if (m) return Math.round(Number(m[1]) * 60);
  return 0;
}

// Un livre peut exister en plusieurs formats, avec ses pages, ses chapitres et sa durée
function totauxDe(livre) {
  if (!livre.totaux) {
    livre.totaux = {};
    const unite = { pages: "pages", chapitres: "chapitres", minutes: "minutes", pourcent: "pages" }[livre.suivi];
    if (livre.total && unite) livre.totaux[unite] = livre.total;
  }
  if (!Array.isArray(livre.formats) || !livre.formats.length) livre.formats = [livre.format || "papier"];
  if (!livre.formats.includes(livre.format)) livre.formats.push(livre.format);
  return livre.totaux;
}
function totalPour(livre, suivi) {
  const t = totauxDe(livre);
  if (suivi === "pourcent") return t.pages || t.chapitres || t.minutes || livre.total || 0;
  return { pages: t.pages, chapitres: t.chapitres, minutes: t.minutes }[suivi] || 0;
}
// Le total utilisé pour la progression suit le type de suivi choisi
function majTotalLivre(livre) {
  if (livre.suivi === "jailu") return;
  const t = totalPour(livre, livre.suivi);
  if (t) livre.total = t;
}
// Le total tapé (ajout d'un livre) est rangé dans le bon tiroir : pages, chapitres ou durée
function rangerTotalLivre(livre) {
  const t = totauxDe(livre);
  const unite = { pages: "pages", chapitres: "chapitres", minutes: "minutes" }[livre.suivi];
  if (livre.total && unite) t[unite] = livre.total;
}
// Les façons de suivre ce livre, selon tous ses formats
function suivisDuLivre(livre) {
  const formats = totauxDe(livre) && livre.formats;
  const liste = ["jailu"];
  if (formats.some((f) => f !== "audio")) liste.push("pages");
  if (formats.includes("audio")) liste.push("minutes");
  liste.push("pourcent", "chapitres");
  return liste;
}

// 570 → « 9h30 » (pour remplir un champ)
function dureeCourte(minutes) {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`;
}

// Relire un livre : une nouvelle lecture, dans le format de son choix
function relireLivre(livre) {
  totauxDe(livre);
  const lancer = (format) => {
    agirAvecAnnuler({
      tiroir: livres,
      message: `${livre.titre} : bonne relecture ✦`,
      action: () => {
        livre.format = format;
        if (!livre.formats.includes(format)) livre.formats.push(format);
        if (!suivisDuLivre(livre).includes(livre.suivi)) livre.suivi = format === "audio" ? "minutes" : "pages";
        if (format === "audio" && livre.suivi === "pages") livre.suivi = "minutes";
        if (format !== "audio" && livre.suivi === "minutes") livre.suivi = "pages";
        majTotalLivre(livre);
        livre.actuel = 0;
        livre.chapitreEcoute = "";
        commencerLivre(livre);
        const l = livre.lectures[livre.lectures.length - 1];
        if (l) l.relecture = true;
      },
      apres: rafraichirLivres,
    });
  };
  ouvrirEdition({
    titre: "Je le relis",
    champs: [{ cle: "format", nom: "Cette fois, en…", type: "select", valeur: livre.format, options: Object.entries(TL.formats) }],
    enregistrer: (v) => lancer(v.format || livre.format),
  });
}

function moisEnCours() {
  return aujourdhuiEnTexte().slice(0, 7);
}

function nomDuMois(aaaamm) {
  return texteEnDate(`${aaaamm}-01`).toLocaleDateString("fr-FR", { month: "long" });
}

function lectureEnCours(livre) {
  return livre.lectures.length ? livre.lectures[livre.lectures.length - 1] : null;
}

// Commencer une lecture (ou une relecture)
function commencerLivre(livre) {
  const derniere = lectureEnCours(livre);
  if (!derniere || derniere.fin) livre.lectures.push({ debut: aujourdhuiEnTexte(), fin: "", pauses: [], format: livre.format });
  livre.statut = "encours";
  if (livre.actuel >= livre.total && livre.total) {
    livre.actuel = 0;
    livre.chapitreEcoute = "";
  }
}

// Combien de jours de lecture, pauses retirées
function dureeLecture(lecture) {
  if (!lecture || !lecture.debut) return 0;
  const fin = lecture.fin || aujourdhuiEnTexte();
  let jours = Math.round((texteEnDate(fin) - texteEnDate(lecture.debut)) / UN_JOUR) + 1;
  (lecture.pauses || []).forEach((p) => {
    const finPause = p.fin || aujourdhuiEnTexte();
    jours -= Math.max(0, Math.round((texteEnDate(finPause) - texteEnDate(p.debut)) / UN_JOUR));
  });
  return Math.max(1, jours);
}

function nombreDeLectures(livre) {
  return livre.lectures.filter((l) => l.fin && !l.abandonPage).length;
}

// La progression en % (pour la barre)
function pourcentLivre(livre) {
  if (livre.suivi === "jailu") return 0;
  if (livre.suivi === "pourcent") return Math.min(100, livre.actuel || 0);
  if (!livre.total) return 0;
  return Math.min(100, Math.round(((livre.actuel || 0) / livre.total) * 100));
}

function texteMinutes(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}` : `${m} min`;
}

function texteProgression(livre) {
  const a = livre.actuel || 0;
  switch (livre.suivi) {
    case "jailu":
      return `${livre.jours.length} jour${livre.jours.length > 1 ? "s" : ""} de lecture`;
    case "pourcent":
      return livre.chapitreEcoute && livre.format === "audio" ? `${a} % · ${livre.chapitreEcoute}` : `${a} %`;
    case "chapitres":
      return livre.total ? `chap. ${a} / ${livre.total}` : `chap. ${a}`;
    case "minutes": {
      const temps = livre.total ? `${texteMinutes(a)} / ${texteMinutes(livre.total)}` : texteMinutes(a);
      return livre.chapitreEcoute ? `${temps} · ${livre.chapitreEcoute}` : temps;
    }
    default:
      return livre.total ? `p. ${a} / ${livre.total}` : `p. ${a}`;
  }
}

// Les suivis possibles selon le format
function suivisPourFormat(format) {
  return format === "audio" ? ["jailu", "minutes", "pourcent", "chapitres"] : ["jailu", "pages", "pourcent", "chapitres"];
}

// Une couverture : la photo rangée, l'image de la base en secours, sinon un joli dégradé avec le titre
const DEGRADES_COUVERTURE = [
  ["#3b3378", "#9b8fe0"],
  ["#5a2f2f", "#d98c6a"],
  ["#2f4a5a", "#8fb7d9"],
  ["#3f5a3f", "#9fd0a8"],
  ["#4a3b2f", "#e0b46a"],
  ["#5a2f4a", "#e0a0c0"],
];

function creerCouverture(livre, taille = "moyenne") {
  const couv = document.createElement("span");
  couv.classList.add("couverture-livre", `couverture-${taille}`);
  const n = [...(livre.titre || "?")].reduce((s, c) => s + c.charCodeAt(0), 0) % DEGRADES_COUVERTURE.length;
  const [c1, c2] = DEGRADES_COUVERTURE[n];
  couv.style.setProperty("--couv-1", c1);
  couv.style.setProperty("--couv-2", c2);
  if (livre.couvertureId || livre.couvertureUrl) {
    const img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    // La couverture en ligne d'abord (la même sur tous tes appareils) ;
    // la copie rangée dans l'appareil sert de secours (hors ligne, lien cassé)
    if (livre.couvertureUrl) {
      img.src = livre.couvertureUrl;
      img.addEventListener("error", () => {
        if (livre.couvertureId && typeof afficherPhoto === "function" && !img.dataset.secours) {
          img.dataset.secours = "1";
          afficherPhoto(img, livre.couvertureId);
        } else img.remove();
      });
    } else {
      // Une couverture prise en photo : seulement dans l'appareil (pour l'instant)
      if (typeof afficherPhoto === "function") afficherPhoto(img, livre.couvertureId);
      img.addEventListener("error", () => img.remove());
    }
    couv.appendChild(img);
  }
  const titre = document.createElement("span");
  titre.classList.add("couverture-titre");
  titre.textContent = livre.titre;
  couv.prepend(titre);
  return couv;
}

// Les étoiles : à afficher, ou à toucher (une touche = une étoile, une 2e touche = une demi)
// Les étoiles : la moitié gauche d'une étoile = une demi, la moitié droite = une entière.
// Toucher la note déjà choisie l'enlève.
function creerEtoilesLivre(valeur, quandOnChange, taille = 24) {
  const zone = document.createElement("span");
  zone.classList.add("etoiles-livre");
  zone.style.setProperty("--taille-etoile", `${taille}px`);
  zone.setAttribute("aria-label", `${String(valeur || 0).replace(".", ",")} étoile${valeur > 1 ? "s" : ""} sur 5`);
  const forme = '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/>';
  for (let i = 0; i < 5; i++) {
    const etoile = document.createElement(quandOnChange ? "span" : "span");
    const remplissage = valeur >= i + 1 ? "pleine" : valeur >= i + 0.5 ? "demi" : "vide";
    etoile.classList.add("etoile-livre", remplissage);
    etoile.innerHTML = `<svg class="etoile-fond" viewBox="0 0 24 24" aria-hidden="true">${forme}</svg><span class="etoile-remplie"><svg viewBox="0 0 24 24" aria-hidden="true">${forme}</svg></span>`;
    if (quandOnChange) {
      etoile.classList.add("etoile-a-toucher");
      [[i + 0.5, "gauche"], [i + 1, "droite"]].forEach(([note, cote]) => {
        const moitie = document.createElement("button");
        moitie.type = "button";
        moitie.classList.add("moitie-etoile", cote);
        moitie.setAttribute("aria-label", `${String(note).replace(".", ",")} étoile${note > 1 ? "s" : ""}`);
        moitie.addEventListener("click", () => quandOnChange(valeur === note ? 0 : note));
        etoile.appendChild(moitie);
      });
    }
    zone.appendChild(etoile);
  }
  return zone;
}

function creerPastilleChoix(texte, choisie, quandOnTouche) {
  const b = document.createElement("button");
  b.type = "button";
  b.classList.add("pastille-temps");
  b.classList.toggle("choisie", !!choisie);
  b.setAttribute("aria-pressed", !!choisie);
  b.textContent = texte;
  b.addEventListener("click", quandOnTouche);
  return b;
}

function creerBoutonLivre(texte, plein, quandOnTouche) {
  const b = document.createElement("button");
  b.type = "button";
  b.classList.add(plein ? "bouton" : "bouton-doux");
  b.textContent = texte;
  b.addEventListener("click", quandOnTouche);
  return b;
}

function titreSectionLivres(texte, droite) {
  const div = document.createElement("div");
  div.classList.add("titre-section-atelier");
  const h = document.createElement("h2");
  h.textContent = texte;
  div.appendChild(h);
  if (droite) div.appendChild(droite);
  return div;
}

function lienSection(texte, quandOnTouche) {
  const b = document.createElement("button");
  b.type = "button";
  b.classList.add("lien", "lien-section-livres");
  b.textContent = texte;
  b.addEventListener("click", quandOnTouche);
  return b;
}

// Tous les jours lus, tous livres confondus
function tousLesJoursLus() {
  const jours = new Set();
  livres.liste.forEach((l) => l.jours.forEach((j) => jours.add(j)));
  return jours;
}

function noterJourLu(livre, date) {
  if (!livre.jours.includes(date)) livre.jours.push(date);
  livre.jours.sort();
}

// ---------- 3. La page « Mes livres » ----------

let moisCalendrierLivres = moisEnCours();

// Quatre onglets : En cours (le quotidien), Bibliothèque (retrouver), Jeux, Mon année (livres-espace.js)
const ONGLETS_LIVRES = [
  ["encours", "En cours"],
  ["biblio", "Bibliothèque"],
  ["jeux", "Jeux"],
  ["annee", "Mon année"],
];
let ongletLivres = "encours";

function afficherLivres() {
  const page = document.getElementById("livres-page");
  if (!page) return;
  afficherResumeLivres();
  if (typeof afficherCarteLivresAccueil === "function") afficherCarteLivresAccueil();
  page.replaceChildren();
  const annee = aujourdhuiEnTexte().slice(0, 4);
  const lusAnnee = livres.liste.filter((l) => l.lectures.some((x) => x.fin && !x.abandonPage && x.fin.startsWith(annee)));
  const joursAnnee = [...tousLesJoursLus()].filter((j) => j.startsWith(annee)).length;
  document.getElementById("livres-resume").textContent = livres.liste.length
    ? `${annee} · ${lusAnnee.length} lu${lusAnnee.length > 1 ? "s" : ""} · ${joursAnnee} jour${joursAnnee > 1 ? "s" : ""} de lecture`
    : "Ta pile, tes lectures, tes jours lus";

  if (!livres.liste.length) {
    page.appendChild(
      creerPageVide({
        titre: "Ta bibliothèque t'attend",
        texte: "Ajoute le livre que tu lis en ce moment, ou ceux qui attendent dans ta pile.",
        action: ["Ajouter un livre", () => ouvrirAjoutLivre()],
      }),
    );
    const importer = lienSection("ou importer depuis Bookmory / Goodreads", () => ouvrirImportLivres());
    importer.classList.add("centre");
    page.appendChild(importer);
    return;
  }

  // Les onglets
  const onglets = document.createElement("div");
  onglets.classList.add("onglets-livres");
  onglets.setAttribute("role", "tablist");
  ONGLETS_LIVRES.forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.classList.add("onglet-livres");
    b.dataset.ongletLivres = code;
    b.classList.toggle("choisi", code === ongletLivres);
    b.setAttribute("aria-selected", code === ongletLivres);
    b.textContent = nom;
    b.addEventListener("click", () => {
      ongletLivres = code;
      afficherLivres();
    });
    onglets.appendChild(b);
  });
  page.appendChild(onglets);

  const contenu = document.createElement("div");
  contenu.classList.add("contenu-onglet-livres");
  page.appendChild(contenu);
  ({ encours: afficherOngletEnCours, biblio: afficherOngletBibliotheque, jeux: afficherOngletJeux, annee: afficherOngletAnnee })[ongletLivres](contenu);
  if (window.lucide) lucide.createIcons();
}

// La rangée de la pile du mois (couvertures, ＋, et la roulette si on veut)
function creerRangeePileMois(avecRoulette) {
  const mois = moisEnCours();
  const pile = livres.liste.filter((l) => l.statut === "pile");
  const pileMois = pile.filter((l) => l.pileMois === mois);
  const rangee = document.createElement("div");
  rangee.classList.add("rangee-pile");
  pileMois.forEach((livre) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton-couverture");
    b.setAttribute("aria-label", livre.titre);
    b.appendChild(creerCouverture(livre, "petite"));
    b.addEventListener("click", () => ouvrirLivreDeLaPile(livre.id));
    rangee.appendChild(b);
  });
  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.classList.add("ajout-pile");
  ajouter.setAttribute("aria-label", "Ajouter à la pile du mois");
  ajouter.appendChild(creerIcone("plus"));
  ajouter.addEventListener("click", () => choisirPourLaPileDuMois());
  rangee.appendChild(ajouter);
  if (avecRoulette && pile.length) {
    const roulette = document.createElement("button");
    roulette.type = "button";
    roulette.classList.add("bouton", "bouton-roulette");
    roulette.append(creerIcone("dices"), "Roulette");
    roulette.addEventListener("click", () => ouvrirRoulette());
    rangee.appendChild(roulette);
  }
  return rangee;
}

let rechercheBibliotheque = "";

function simplifierTexteLivre(texte) {
  return (texte || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

// Les couvertures que l'export n'avait pas : on les cherche une par une dans la base de livres
let couverturesEnCours = null; // { total, faits, trouves, arret }
function creerCarteCouvertures(sansCouverture) {
  const carte = document.createElement("article");
  carte.classList.add("carte", "carte-couvertures");
  const texte = document.createElement("p");
  if (couverturesEnCours) {
    texte.textContent = `Je cherche les couvertures… ${couverturesEnCours.faits} / ${couverturesEnCours.total} (${couverturesEnCours.trouves} trouvées)`;
    carte.append(texte, creerBoutonLivre("Arrêter", false, () => (couverturesEnCours.arret = true)));
  } else {
    texte.textContent = `${sansCouverture.length} livre${sansCouverture.length > 1 ? "s" : ""} sans couverture. Je peux les chercher pour toi (avec du réseau, ça prend une minute ou deux).`;
    carte.append(texte, creerBoutonLivre("Chercher les couvertures ✦", true, () => chercherLesCouvertures()));
  }
  return carte;
}

async function chercherLesCouvertures() {
  const aChercher = livres.liste.filter((l) => !l.couvertureId && !l.couvertureUrl && !l.couvertureCherchee);
  couverturesEnCours = { total: aChercher.length, faits: 0, trouves: 0, arret: false };
  afficherLivres();
  for (const livre of aChercher) {
    if (couverturesEnCours.arret) break;
    try {
      const requete = livre.isbn ? `isbn:${livre.isbn}` : `intitle:${livre.titre} ${livre.auteur ? `inauthor:${livre.auteur.split(",")[0]}` : ""}`;
      let resultats = await chercherLivres(requete);
      if (!resultats.some((r) => r.couvertureUrl) && livre.isbn) resultats = await chercherLivres(`${livre.titre} ${livre.auteur.split(",")[0]}`);
      const avecImage = resultats.find((r) => r.couvertureUrl);
      if (avecImage) {
        livre.couvertureUrl = avecImage.couvertureUrl;
        if (!livre.total && avecImage.pages && livre.suivi === "pages") livre.total = avecImage.pages;
        if (!livre.resume && avecImage.resume) livre.resume = avecImage.resume;
        couverturesEnCours.trouves++;
        await rangerCouverture(livre, true);
      }
      livre.couvertureCherchee = true;
    } catch (e) {
      // pas de réseau : on s'arrête là, on pourra reprendre
      couverturesEnCours.arret = true;
    }
    couverturesEnCours.faits++;
    if (couverturesEnCours.faits % 5 === 0) {
      sauvegarderLivres();
      afficherLivres();
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  const bilan = couverturesEnCours;
  couverturesEnCours = null;
  sauvegarderLivres();
  afficherLivres();
  montrerPetitMessage(`${bilan.trouves} couverture${bilan.trouves > 1 ? "s" : ""} trouvée${bilan.trouves > 1 ? "s" : ""} ✦`);
}

function creerCarteEnCours(livre) {
  const carte = document.createElement("article");
  carte.classList.add("carte", "carte-livre-en-cours");
  if (livre.format === "papier") {
    const ruban = document.createElement("span");
    ruban.classList.add("ruban-livre");
    carte.appendChild(ruban);
  }
  const haut = document.createElement("button");
  haut.type = "button";
  haut.classList.add("carte-livre-haut");
  haut.addEventListener("click", () => ouvrirFicheLecture(livre.id));
  haut.appendChild(creerCouverture(livre, "petite"));
  const texte = document.createElement("span");
  texte.classList.add("carte-livre-texte");
  const format = document.createElement("span");
  format.classList.add("format-livre");
  format.append(creerIcone(livre.format === "audio" ? "headphones" : livre.format === "numerique" ? "tablet" : "book-open"), TL.formats[livre.format].toUpperCase());
  const titre = document.createElement("strong");
  titre.textContent = livre.titre;
  const auteur = document.createElement("span");
  auteur.classList.add("sous-titre", "petit");
  auteur.textContent = livre.saga && livre.saga.nom ? `${livre.saga.nom} · tome ${texteTome(livre.saga.tome)}` : livre.auteur;
  texte.append(format, titre, auteur);
  if (livre.suivi !== "jailu") {
    const barre = document.createElement("span");
    barre.classList.add("barre-livre");
    const remplie = document.createElement("span");
    remplie.style.width = `${pourcentLivre(livre)}%`;
    barre.appendChild(remplie);
    const ligne = document.createElement("span");
    ligne.classList.add("ligne-progression-livre");
    const t = document.createElement("strong");
    t.textContent = texteProgression(livre);
    ligne.append(barre, t);
    texte.appendChild(ligne);
  } else {
    const t = document.createElement("span");
    t.classList.add("sous-titre", "petit");
    t.textContent = texteProgression(livre);
    texte.appendChild(t);
  }
  haut.appendChild(texte);
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-livre");
  boutons.append(
    creerBoutonLivre(TL.marquePage, true, () => ouvrirMarquePage(livre.id)),
    creerBoutonLivre(TL.fini, false, () => terminerLivre(livre.id)),
  );
  carte.append(haut, boutons);
  return carte;
}

// Le calendrier du mois : chaque jour lu devient une étoile
function creerCalendrierLecture() {
  const carte = document.createElement("article");
  carte.classList.add("carte", "calendrier-lecture");
  const entete = document.createElement("div");
  entete.classList.add("entete-calendrier-lecture");
  const precedent = document.createElement("button");
  precedent.type = "button";
  precedent.classList.add("bouton-rond");
  precedent.setAttribute("aria-label", "Mois précédent");
  precedent.appendChild(creerIcone("chevron-left"));
  const suivant = document.createElement("button");
  suivant.type = "button";
  suivant.classList.add("bouton-rond");
  suivant.setAttribute("aria-label", "Mois suivant");
  suivant.appendChild(creerIcone("chevron-right"));
  const nom = document.createElement("strong");
  const d = texteEnDate(`${moisCalendrierLivres}-01`);
  nom.textContent = majuscule(d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  const changerMois = (delta) => {
    const x = texteEnDate(`${moisCalendrierLivres}-01`);
    x.setMonth(x.getMonth() + delta);
    moisCalendrierLivres = dateEnTexte(x).slice(0, 7);
    carte.replaceWith(creerCalendrierLecture());
  };
  precedent.addEventListener("click", () => changerMois(-1));
  suivant.addEventListener("click", () => changerMois(1));
  suivant.disabled = moisCalendrierLivres >= moisEnCours();
  entete.append(precedent, nom, suivant);

  const grille = document.createElement("div");
  grille.classList.add("grille-lecture");
  ["L", "M", "M", "J", "V", "S", "D"].forEach((j) => {
    const s = document.createElement("span");
    s.classList.add("jour-semaine-lecture");
    s.textContent = j;
    grille.appendChild(s);
  });
  const decalage = (d.getDay() + 6) % 7;
  for (let i = 0; i < decalage; i++) grille.appendChild(document.createElement("span"));
  const lus = tousLesJoursLus();
  const auj = aujourdhuiEnTexte();
  const nbJours = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  let total = 0;
  for (let n = 1; n <= nbJours; n++) {
    const date = `${moisCalendrierLivres}-${String(n).padStart(2, "0")}`;
    const cellule = document.createElement("span");
    cellule.classList.add("jour-lecture");
    if (lus.has(date)) {
      total++;
      cellule.classList.add("lu");
      cellule.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>`;
      cellule.setAttribute("aria-label", `${n} : jour de lecture`);
    } else {
      cellule.textContent = n;
    }
    if (date === auj) cellule.classList.add("aujourdhui");
    grille.appendChild(cellule);
  }
  const bas = document.createElement("p");
  bas.classList.add("sous-titre", "petit");
  bas.textContent = total ? `${total} jour${total > 1 ? "s" : ""} de lecture ce mois-ci ✦` : "Chaque jour lu devient une étoile.";
  carte.append(entete, grille, bas);
  return carte;
}

// Le résumé dans « Moi »
function afficherResumeLivres() {
  const resume = document.getElementById("moi-livres-resume");
  if (!resume) return;
  const enCours = livres.liste.filter((l) => l.statut === "encours");
  if (enCours.length) resume.textContent = `En ce moment : ${enCours.map((l) => l.titre).join(" · ")}`;
  else if (livres.liste.length) resume.textContent = "Rien en cours : ta pile t'attend";
  else resume.textContent = "Ta pile, tes lectures, tes jours lus";
}

// ---------- 4. Les listes ----------

let listeLivresOuverte = "pile";

function ouvrirListeLivres(code) {
  listeLivresOuverte = code;
  afficherListeLivres();
  afficherEcran("livres-liste");
}

function afficherListeLivres() {
  const zone = document.getElementById("livres-liste-contenu");
  zone.replaceChildren();
  const section = document.getElementById("livres-liste");
  section.classList.toggle("liste-cimetiere", listeLivresOuverte === "abandon" && livres.reglages.cimetiere);
  const speciales = {
    sagas: ["Sagas en cours", afficherListeSagas],
    collections: ["Mes collections", afficherListeCollections],
    bingo: [`Bingo ${typeof anneeBingo === "function" ? anneeBingo() : ""}`, afficherBingo],
  };
  if (listeLivresOuverte === "abandon" && livres.reglages.cimetiere) speciales.abandon = ["Le cimetière des abandons", afficherCimetiere];
  if (speciales[listeLivresOuverte]) {
    document.getElementById("livres-liste-titre").textContent = speciales[listeLivresOuverte][0];
    document.getElementById("livres-liste-resume").textContent = "";
    speciales[listeLivresOuverte][1](zone);
    if (listeLivresOuverte === "abandon") {
      const n = livres.liste.filter((l) => l.statut === "abandon").length;
      document.getElementById("livres-liste-resume").textContent = `${n} livre${n > 1 ? "s" : ""} en paix`;
    }
    if (window.lucide) lucide.createIcons();
    return;
  }
  if (listeLivresOuverte.startsWith("collection:")) {
    const id = listeLivresOuverte.split(":")[1];
    const c = [...COLLECTIONS_AUTO, ...livres.collections].find((x) => x.id === id);
    document.getElementById("livres-liste-titre").textContent = c ? c.nom : "Collection";
    const liste = livresDeLaCollection(id);
    document.getElementById("livres-liste-resume").textContent = `${liste.length} livre${liste.length > 1 ? "s" : ""}`;
    if (c && !c.auto) {
      const actions = document.createElement("div");
      actions.classList.add("boutons-livre");
      actions.append(
        creerBoutonLivre("Renommer", false, () =>
          ouvrirEdition({ titre: "Renommer la collection", champs: [{ cle: "nom", nom: "Son nom", valeur: c.nom }], enregistrer: (v) => { if (v.nom) c.nom = v.nom; rafraichirLivres(); } }),
        ),
        creerBoutonLivre("Retirer", false, () => {
          agirAvecAnnuler({ tiroir: livres, message: `${c.nom} est retirée`, action: () => (livres.collections = livres.collections.filter((x) => x.id !== c.id)), apres: () => { sauvegarderLivres(); ouvrirListeLivres("collections"); } });
        }),
      );
      zone.appendChild(actions);
    }
    if (!liste.length) zone.appendChild(carteVideLivres(c && c.auto ? "Elle se remplit toute seule depuis tes fiches lecture." : "Ajoute des livres depuis leur fiche ⓘ."));
    liste.forEach((livre) => zone.appendChild(creerLigneLivre(livre)));
    if (window.lucide) lucide.createIcons();
    return;
  }
  const titres = { pile: "Toute ma pile", pause: "En pause", lus: "Mes livres lus", abandon: "Laissés de côté", preco: "Précommandés" };
  const statut = { pile: "pile", pause: "pause", lus: "lu", abandon: "abandon", preco: "preco" }[listeLivresOuverte];
  document.getElementById("livres-liste-titre").textContent = titres[listeLivresOuverte];
  let liste = livres.liste.filter((l) => l.statut === statut);
  if (listeLivresOuverte === "preco") liste.sort((a, b) => (a.dateSortie || "9").localeCompare(b.dateSortie || "9"));
  if (listeLivresOuverte === "lus") liste.sort((a, b) => (lectureEnCours(b)?.fin || "").localeCompare(lectureEnCours(a)?.fin || ""));
  if (listeLivresOuverte === "pile") {
    const mois = moisEnCours();
    liste.sort((a, b) => (b.pileMois === mois) - (a.pileMois === mois) || a.ajoute.localeCompare(b.ajoute));
  }
  const textes = {
    pile: `${liste.length} livre${liste.length > 1 ? "s" : ""} qui t'attendent`,
    pause: "Les jours de pause ne comptent pas dans la durée de lecture.",
    lus: `${liste.length} livre${liste.length > 1 ? "s" : ""} lu${liste.length > 1 ? "s" : ""}`,
    abandon: "Tous les livres ne sont pas faits pour être finis ♡",
    preco: "Ils passent tout seuls dans ta pile le jour de leur sortie.",
  };
  document.getElementById("livres-liste-resume").textContent = textes[listeLivresOuverte];
  if (listeLivresOuverte === "pile") {
    const ajouter = creerBoutonLivre("＋ Un livre", true, () => ouvrirAjoutLivre({ statut: "pile" }));
    ajouter.classList.add("bouton-ajout-liste-livres");
    zone.appendChild(ajouter);
  }
  if (!liste.length) {
    const vide = document.createElement("article");
    vide.classList.add("carte");
    vide.appendChild(creerMessageVide("Rien ici pour l'instant."));
    zone.appendChild(vide);
    return;
  }
  liste.forEach((livre) => zone.appendChild(creerLigneLivre(livre)));
  if (window.lucide) lucide.createIcons();
}

function creerLigneLivre(livre) {
  const mois = moisEnCours();
  const statut = livre.statut;
  const ligne = document.createElement("article");
  ligne.classList.add("carte", "ligne-livre");
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.classList.add("ligne-livre-ouvrir");
  bouton.appendChild(creerCouverture(livre, "mini"));
  const texte = document.createElement("span");
  texte.classList.add("carte-livre-texte");
  const titre = document.createElement("strong");
  titre.textContent = livre.titre;
  const detail = document.createElement("span");
  detail.classList.add("sous-titre", "petit");
  const lecture = lectureEnCours(livre);
  const morceaux = [livre.auteur, livre.format !== "papier" ? TL.formats[livre.format] : ""];
  if (livre.saga && livre.saga.nom) morceaux.push(`${livre.saga.nom} ${livre.saga.tome || ""}`.trim());
  if (statut === "pause" && lecture && lecture.pauses.length) {
    const p = lecture.pauses[lecture.pauses.length - 1];
    const n = Math.round((texteEnDate(aujourdhuiEnTexte()) - texteEnDate(p.debut)) / UN_JOUR);
    morceaux.push(`en pause depuis ${n} j · ${texteProgression(livre)}`);
  }
  if (statut === "lu" && lecture && lecture.fin) morceaux.push(`fini le ${formaterDate(lecture.fin, true)}`);
  if (statut === "abandon" && lecture && lecture.abandonPage && lecture.abandonPage !== "?") morceaux.push(`laissé p. ${lecture.abandonPage}`);
  if (statut === "preco") morceaux.push(livre.dateSortie ? `sort le ${formaterDate(livre.dateSortie, false)}${livre.lieuCommande ? ` · ${livre.lieuCommande}` : ""}` : "date de sortie à préciser");
  detail.textContent = morceaux.filter(Boolean).join(" · ");
  texte.append(titre, detail);
  if (statut === "lu" && livre.fiche && livre.fiche.etoiles) texte.appendChild(creerEtoilesLivre(livre.fiche.etoiles, null, 14));
  if (statut === "pile" && livre.pileMois === mois) {
    const p = document.createElement("span");
    p.classList.add("pastille-pile-mois");
    p.textContent = `pile de ${nomDuMois(mois)}`;
    texte.appendChild(p);
  }
  bouton.appendChild(texte);
  bouton.addEventListener("click", () => (statut === "pile" ? ouvrirLivreDeLaPile(livre.id) : statut === "abandon" && livres.reglages.cimetiere ? ouvrirCiGit(livre.id) : ouvrirFicheLecture(livre.id)));
  ligne.appendChild(bouton);
  if (statut === "pause") ligne.appendChild(creerBoutonLivre("Reprendre", true, () => reprendreLivre(livre.id)));
  if (statut === "abandon") ligne.appendChild(creerBoutonLivre("Le reprendre", false, () => reprendreLivre(livre.id)));
  return ligne;
}

// ---------- 5. La feuille commune ----------

const feuilleLivre = document.getElementById("feuille-livre");

function ouvrirFeuilleLivre(titre, contenu, classe = "") {
  document.getElementById("feuille-livre-titre").textContent = titre;
  const zone = document.getElementById("feuille-livre-contenu");
  zone.replaceChildren(...[].concat(contenu));
  feuilleLivre.className = `feuille feuille-haute feuille-livre ${classe}`.trim();
  feuilleLivre.hidden = false;
  voile.hidden = false;
  if (window.lucide) lucide.createIcons();
}

function fermerFeuilleLivre() {
  feuilleLivre.hidden = true;
  if (typeof arreterScan === "function") arreterScan();
  if (!document.querySelector(".feuille:not([hidden])")) voile.hidden = true;
}

document.getElementById("fermer-feuille-livre").addEventListener("click", fermerFeuilleLivre);
voile.addEventListener("click", () => {
  if (!feuilleLivre.hidden) fermerFeuilleLivre();
});

function rafraichirLivres() {
  sauvegarderLivres();
  afficherLivres();
  if (document.getElementById("livres-liste").classList.contains("actif")) afficherListeLivres();
  if (document.getElementById("livre").classList.contains("actif") && typeof afficherFicheLecture === "function") afficherFicheLecture();
}

// Un livre de la pile : le commencer, le mettre dans la pile du mois, voir sa fiche
function ouvrirLivreDeLaPile(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  const mois = moisEnCours();
  const haut = document.createElement("div");
  haut.classList.add("entete-marque-page");
  haut.appendChild(creerCouverture(livre, "moyenne"));
  const nom = document.createElement("p");
  nom.classList.add("titre-auteur-livre");
  nom.innerHTML = "";
  const b = document.createElement("strong");
  b.textContent = livre.titre;
  nom.append(b, livre.auteur ? ` · ${livre.auteur}` : "");
  haut.appendChild(nom);
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-feuille-livre");
  const dansMois = livre.pileMois === mois;
  boutons.append(
    creerBoutonLivre("Je le commence ✦", true, () => {
      commencerLivre(livre);
      fermerFeuilleLivre();
      rafraichirLivres();
      montrerPetitMessage("Bonne lecture ✦");
    }),
    creerBoutonLivre(dansMois ? `Retirer de la pile de ${nomDuMois(mois)}` : `Dans ma pile de ${nomDuMois(mois)}`, false, () => {
      livre.pileMois = dansMois ? "" : mois;
      fermerFeuilleLivre();
      rafraichirLivres();
    }),
    creerBoutonLivre("Voir sa fiche", false, () => {
      fermerFeuilleLivre();
      ouvrirFicheLecture(livre.id);
    }),
  );
  ouvrirFeuilleLivre("Dans ma pile", [haut, boutons]);
}

// Le petit + de la pile du mois : choisir dans toute la pile
function choisirPourLaPileDuMois() {
  const mois = moisEnCours();
  const pile = livres.liste.filter((l) => l.statut === "pile" && l.pileMois !== mois);
  const zone = document.createElement("div");
  zone.classList.add("choix-pile-mois");
  if (!pile.length) {
    zone.appendChild(creerMessageVide("Toute ta pile est déjà dans la pile du mois. Ajoute un nouveau livre ?"));
  }
  pile.forEach((livre) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("ligne-livre-ouvrir");
    b.appendChild(creerCouverture(livre, "mini"));
    const t = document.createElement("span");
    t.classList.add("carte-livre-texte");
    const s = document.createElement("strong");
    s.textContent = livre.titre;
    const a = document.createElement("span");
    a.classList.add("sous-titre", "petit");
    a.textContent = livre.auteur;
    t.append(s, a);
    b.appendChild(t);
    b.addEventListener("click", () => {
      livre.pileMois = mois;
      fermerFeuilleLivre();
      rafraichirLivres();
      montrerPetitMessage(`Dans ta pile de ${nomDuMois(mois)} ✦`);
    });
    zone.appendChild(b);
  });
  const nouveau = creerBoutonLivre("＋ Un nouveau livre", true, () => ouvrirAjoutLivre({ statut: "pile", pileMois: mois }));
  ouvrirFeuilleLivre(`Ma pile de ${nomDuMois(mois)}`, [zone, nouveau]);
}

// ---------- 6. Mon marque-page ----------

function ouvrirMarquePage(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  const etat = { suivi: livre.suivi, valeur: livre.actuel || 0, jours: new Set([aujourdhuiEnTexte()]), chapitre: livre.chapitreEcoute || "" };
  const contenu = document.createElement("div");
  contenu.classList.add("marque-page");

  const dessiner = () => {
    contenu.replaceChildren();
    const haut = document.createElement("div");
    haut.classList.add("entete-marque-page");
    haut.appendChild(creerCouverture(livre, "moyenne"));
    const nom = document.createElement("p");
    nom.classList.add("titre-auteur-livre");
    const b = document.createElement("strong");
    b.textContent = livre.titre;
    nom.append(b, livre.auteur ? ` · ${livre.auteur}` : "");
    haut.appendChild(nom);
    contenu.appendChild(haut);

    // Le type de suivi (on peut en changer à tout moment)
    const choix = document.createElement("div");
    choix.classList.add("choix", "choix-centre");
    suivisDuLivre(livre).forEach((code) => {
      choix.appendChild(
        creerPastilleChoix(code === "jailu" ? "J'ai lu" : TL.suivis[code], etat.suivi === code, () => {
          if (etat.suivi === code) return;
          // On garde où on en est : 50 % des pages → 50 % de la durée
          const surCombien = (c) => (c === "pourcent" ? 100 : c === "jailu" ? 0 : totalPour(livre, c));
          const avant = surCombien(etat.suivi);
          const apres = surCombien(code);
          if (avant && apres) etat.valeur = Math.round((etat.valeur / avant) * apres);
          etat.suivi = code;
          dessiner();
        }),
      );
    });
    contenu.appendChild(choix);

    if (etat.suivi !== "jailu") {
      const compteur = document.createElement("div");
      compteur.classList.add("compteur-marque-page");
      const pas = etat.suivi === "minutes" ? 10 : etat.suivi === "pourcent" ? 5 : 1;
      const moins = document.createElement("button");
      moins.type = "button";
      moins.classList.add("bouton-rond", "bouton-compteur");
      moins.setAttribute("aria-label", "Moins");
      moins.textContent = "−";
      const plus = moins.cloneNode(false);
      plus.setAttribute("aria-label", "Plus");
      plus.textContent = "+";
      const centre = document.createElement("label");
      centre.classList.add("centre-compteur");
      const unite = document.createElement("span");
      unite.classList.add("etiquette");
      unite.textContent = { pages: "PAGE", pourcent: "POURCENT", chapitres: "CHAPITRE", minutes: "MINUTES ÉCOUTÉES" }[etat.suivi];
      const champ = document.createElement("input");
      champ.type = "number";
      champ.inputMode = "numeric";
      champ.min = "0";
      champ.classList.add("champ-compteur");
      champ.value = etat.valeur;
      champ.addEventListener("input", () => {
        etat.valeur = Math.max(0, Number(champ.value) || 0);
        dessinerJours();
      });
      const detail = document.createElement("span");
      detail.classList.add("sous-titre", "petit");
      const total = etat.suivi === "pourcent" ? 100 : totalPour(livre, etat.suivi);
      detail.textContent = [total && etat.suivi !== "pourcent" ? `sur ${etat.suivi === "minutes" ? texteMinutes(total) : total}` : "", `avant : ${livre.actuel || 0}`].filter(Boolean).join(" · ");
      centre.append(unite, champ, detail);
      moins.addEventListener("click", () => {
        etat.valeur = Math.max(0, etat.valeur - pas);
        champ.value = etat.valeur;
        dessinerJours();
      });
      plus.addEventListener("click", () => {
        etat.valeur += pas;
        if (etat.suivi === "pourcent") etat.valeur = Math.min(100, etat.valeur);
        champ.value = etat.valeur;
        dessinerJours();
      });
      compteur.append(moins, centre, plus);
      contenu.appendChild(compteur);
      // En audio : le nom du chapitre, en plus du temps (retour du 8 déc.)
      if (etat.suivi === "minutes" || (livre.format === "audio" && etat.suivi === "pourcent")) {
        const ligneChap = document.createElement("label");
        ligneChap.classList.add("chapitre-audio");
        const etiquetteChap = document.createElement("span");
        etiquetteChap.classList.add("etiquette");
        etiquetteChap.textContent = "CHAPITRE EN COURS (FACULTATIF)";
        const champChap = document.createElement("input");
        champChap.type = "text";
        champChap.classList.add("champ-note");
        champChap.maxLength = 80;
        champChap.placeholder = "Chap. 12 · Le bal, Partie 2…";
        champChap.value = etat.chapitre;
        champChap.addEventListener("input", () => (etat.chapitre = champChap.value.trim()));
        ligneChap.append(etiquetteChap, champChap);
        contenu.appendChild(ligneChap);
      }
      if (etat.suivi === "minutes" && !totalPour(livre, "minutes")) {
        const p = document.createElement("p");
        p.classList.add("sous-titre", "petit", "centre");
        p.textContent = "Astuce : indique la durée totale dans l'onglet « Le livre » pour voir ta progression.";
        contenu.appendChild(p);
      }
    }

    // Les jours oubliés
    const zoneJours = document.createElement("div");
    zoneJours.classList.add("zone-jours-oublies");
    contenu.appendChild(zoneJours);
    const dessinerJours = () => {
      zoneJours.replaceChildren();
      const derniers = livre.jours.filter((j) => j < aujourdhuiEnTexte());
      const dernier = derniers.length ? derniers[derniers.length - 1] : (lectureEnCours(livre) || {}).debut;
      const auj = aujourdhuiEnTexte();
      const oublies = [];
      if (dernier && dernier < auj) {
        let j = ajouterJours(dernier, 1);
        while (j < auj && oublies.length < 14) {
          if (!livre.jours.includes(j)) oublies.push(j);
          j = ajouterJours(j, 1);
        }
      }
      if (!oublies.length) return;
      const progres = etat.suivi !== "jailu" ? etat.valeur - (livre.actuel || 0) : 0;
      const unite = { pages: "pages", pourcent: "%", chapitres: "chapitres", minutes: "minutes" }[etat.suivi];
      const carte = document.createElement("div");
      carte.classList.add("carte-jours-oublies");
      const texte = document.createElement("p");
      const depuis = texteEnDate(dernier).toLocaleDateString("fr-FR", { weekday: "long" });
      texte.textContent = progres > 0 ? TL.quelsJours(`${progres}${unite === "%" ? " %" : ` ${unite}`}`, depuis) : `Depuis ${depuis}, tu as lu d'autres jours ?`;
      const puces = document.createElement("div");
      puces.classList.add("choix");
      oublies.forEach((date) => {
        const d = texteEnDate(date);
        const nomJour = `${majuscule(d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""))} ${d.getDate()}`;
        puces.appendChild(
          creerPastilleChoix(nomJour, etat.jours.has(date), () => {
            if (etat.jours.has(date)) etat.jours.delete(date);
            else etat.jours.add(date);
            dessinerJours();
          }),
        );
      });
      puces.appendChild(
        creerPastilleChoix(TL.aujourdhui, etat.jours.has(auj), () => {
          if (etat.jours.has(auj)) etat.jours.delete(auj);
          else etat.jours.add(auj);
          dessinerJours();
        }),
      );
      const plusTard = document.createElement("button");
      plusTard.type = "button";
      plusTard.classList.add("lien", "petit");
      plusTard.textContent = `« ${TL.jeNeSaisPlus} » : seul aujourd'hui compte, sans souci.`;
      plusTard.addEventListener("click", () => {
        etat.jours = new Set([auj]);
        dessinerJours();
      });
      carte.append(texte, puces, plusTard);
      zoneJours.appendChild(carte);
    };
    dessinerJours();

    const ok = creerBoutonLivre(etat.suivi === "jailu" ? "J'ai lu ✦" : TL.noteOk, true, () => enregistrerMarquePage(livre, etat));
    ok.classList.add("bouton-large");
    contenu.appendChild(ok);
    const liens = document.createElement("div");
    liens.classList.add("liens-marque-page");
    [
      ["Fini ✦", () => terminerLivre(livre.id, etat)],
      ["Je le mets en pause", () => mettreEnPause(livre.id)],
      ["Je le laisse de côté", () => abandonnerLivre(livre.id, etat)],
    ].forEach(([texte, action], i) => {
      if (i) liens.append(" · ");
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("lien");
      b.textContent = texte;
      b.addEventListener("click", action);
      liens.appendChild(b);
    });
    contenu.appendChild(liens);
  };
  dessiner();
  ouvrirFeuilleLivre(TL.marquePage, contenu, "feuille-marque-page");
}

function enregistrerMarquePage(livre, etat, sansMessage) {
  livre.suivi = etat.suivi;
  majTotalLivre(livre);
  if (etat.suivi !== "jailu") {
    livre.actuel = etat.valeur;
    if (etat.chapitre !== undefined) livre.chapitreEcoute = etat.chapitre;
    const etape = { date: aujourdhuiEnTexte(), valeur: etat.valeur, suivi: etat.suivi };
    if (livre.chapitreEcoute) etape.chapitre = livre.chapitreEcoute;
    livre.etapes.push(etape);
  }
  etat.jours.forEach((j) => noterJourLu(livre, j));
  if (livre.statut !== "encours") commencerLivre(livre);
  fermerFeuilleLivre();
  rafraichirLivres();
  // Arrivé au bout ? On propose de le finir
  const auBout = (etat.suivi === "pourcent" && etat.valeur >= 100) || (etat.suivi !== "pourcent" && etat.suivi !== "jailu" && livre.total && etat.valeur >= livre.total);
  if (auBout) terminerLivre(livre.id);
  else if (!sansMessage) montrerPetitMessage(etat.jours.size > 1 ? `${etat.jours.size} jours de lecture notés ✦` : "C'est noté ✦");
}

// ---------- 7. Fini ! · En pause · Abandonné ----------

function terminerLivre(id, etat) {
  const livre = trouverLivre(id);
  if (!livre) return;
  if (etat) {
    // depuis le marque-page : on garde ce qui a été noté
    livre.suivi = etat.suivi;
    etat.jours.forEach((j) => noterJourLu(livre, j));
  }
  const copie = JSON.stringify(livres);
  if (!lectureEnCours(livre) || lectureEnCours(livre).fin) commencerLivre(livre);
  const lecture = lectureEnCours(livre);
  lecture.fin = aujourdhuiEnTexte();
  (lecture.pauses || []).forEach((p) => p.fin || (p.fin = lecture.fin));
  noterJourLu(livre, lecture.fin);
  livre.statut = "lu";
  if (livre.pileMois === moisEnCours()) livre.etaitPileMois = true;
  livre.pileMois = "";
  if (livre.suivi === "pourcent") livre.actuel = 100;
  else if (livre.total) livre.actuel = livre.total;
  if (!livre.fiche) livre.fiche = {};
  rafraichirLivres();

  const contenu = document.createElement("div");
  contenu.classList.add("feuille-fini");
  const haut = document.createElement("div");
  haut.classList.add("entete-fini");
  haut.appendChild(creerCouverture(livre, "moyenne"));
  const texte = document.createElement("div");
  const titre = document.createElement("p");
  titre.classList.add("titre-fini");
  titre.textContent = "Fini ! ✦";
  const detail = document.createElement("p");
  detail.classList.add("sous-titre", "petit");
  const duree = dureeLecture(lecture);
  detail.textContent = `${livre.titre} · ${duree} jour${duree > 1 ? "s" : ""}${(lecture.pauses || []).length ? " (hors pause)" : ""}`;
  const zoneEtoiles = document.createElement("div");
  const dessinerEtoiles = () => {
    zoneEtoiles.replaceChildren(
      creerEtoilesLivre(livre.fiche.etoiles || 0, (v) => {
        livre.fiche.etoiles = v;
        sauvegarderLivres();
        dessinerEtoiles();
      }, 30),
    );
  };
  dessinerEtoiles();
  texte.append(titre, detail, zoneEtoiles);
  haut.appendChild(texte);
  contenu.appendChild(haut);

  // La suite de la saga
  const suite = tomeSuivant(livre);
  if (suite) {
    const carte = document.createElement("div");
    carte.classList.add("carte-suite-saga");
    const etiquette = document.createElement("p");
    etiquette.classList.add("etiquette");
    etiquette.textContent = `La suite · ${livre.saga.nom}`;
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-suite-saga");
    ligne.appendChild(creerCouverture(suite, "mini"));
    const t = document.createElement("span");
    const s = document.createElement("strong");
    s.textContent = suite.titre;
    t.append(s, `, tome ${texteTome(suite.saga.tome)}`);
    const sous = document.createElement("span");
    sous.classList.add("sous-titre", "petit");
    sous.textContent = suite.statut === "pile" ? "Il est dans ta pile" : TL.statuts[suite.statut];
    t.append(document.createElement("br"), sous);
    ligne.appendChild(t);
    if (suite.statut === "pile") {
      ligne.appendChild(
        creerBoutonLivre("Le commencer", true, () => {
          commencerLivre(suite);
          fermerFeuilleLivre();
          rafraichirLivres();
          montrerPetitMessage("Bonne lecture ✦");
        }),
      );
    }
    carte.append(etiquette, ligne);
    contenu.appendChild(carte);
  } else if (livre.saga && livre.saga.nom) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit");
    p.textContent = `Le tome ${Math.floor(numeroTome(livre.saga.tome)) + 1} de ${livre.saga.nom} n'est pas encore dans ta pile.`;
    const ajouter = creerBoutonLivre("L'ajouter à ma pile", false, () =>
      ouvrirAjoutLivre({ statut: "pile", recherche: `${livre.saga.nom} ${(numeroTome(livre.saga.tome) || 0) + 1} ${livre.auteur}`.trim() }),
    );
    contenu.append(p, ajouter);
  }

  // Une case du bingo (une seule par livre)
  const cases = typeof casesPourLeLivre === "function" ? casesPourLeLivre(livre) : [];
  if (cases.length) {
    const carte = document.createElement("div");
    carte.classList.add("carte-suite-saga", "carte-bingo-fini");
    const etiquette = document.createElement("p");
    etiquette.classList.add("etiquette");
    etiquette.textContent = "Une case du bingo ? (une par bingo)";
    const choix = document.createElement("div");
    choix.classList.add("choix");
    const plusieurs = new Set(cases.map((c) => c.cle)).size > 1;
    const dessinerCases = () => {
      choix.replaceChildren();
      cases.forEach(({ texte: defi, i, cle, nomBingo }) => {
        const g = grilleBingo(cle);
        choix.appendChild(
          creerPastilleChoix(plusieurs ? `${defi} · ${nomBingo}` : defi, g.coches[i] === livre.id, () => {
            const dejaLa = g.coches[i] === livre.id;
            Object.keys(g.coches).forEach((k) => g.coches[k] === livre.id && delete g.coches[k]);
            if (!dejaLa) g.coches[i] = livre.id;
            sauvegarderLivres();
            dessinerCases();
            if (!dejaLa && lignesBingo(g).length) montrerPetitMessage("Bingo ✦");
          }),
        );
      });
    };
    dessinerCases();
    carte.append(etiquette, choix);
    contenu.appendChild(carte);
  }

  const boutons = document.createElement("div");
  boutons.classList.add("boutons-livre");
  boutons.append(
    creerBoutonLivre("Plus tard", false, fermerFeuilleLivre),
    creerBoutonLivre("Remplir ma fiche", true, () => {
      fermerFeuilleLivre();
      ouvrirFicheLecture(livre.id, "avis");
    }),
  );
  const annuler = document.createElement("button");
  annuler.type = "button";
  annuler.classList.add("lien", "petit", "centre");
  annuler.textContent = "Oups, pas encore fini";
  annuler.addEventListener("click", () => {
    remettreCommeAvant(livres, copie);
    fermerFeuilleLivre();
    rafraichirLivres();
    const revenu = trouverLivre(id);
    if (revenu) corrigerTotalLivre(revenu);
  });
  contenu.append(boutons, annuler);
  ouvrirFeuilleLivre("", contenu, "feuille-livre-fini");
}

// Le tome suivant d'une saga, s'il est dans la bibliothèque
function tomeSuivant(livre) {
  if (!livre.saga || !livre.saga.nom) return null;
  const tome = numeroTome(livre.saga.tome);
  return livres.liste.filter((l) => l !== livre && l.saga && l.saga.nom === livre.saga.nom && numeroTome(l.saga.tome) > tome).sort((a, b) => numeroTome(a.saga.tome) - numeroTome(b.saga.tome))[0] || null;
}

// Changer d'avis : ranger le livre sur une autre étagère, sans le supprimer
function changerEtagere(livre) {
  ouvrirEdition({
    titre: "Changer d'étagère",
    champs: [{ cle: "statut", nom: `${livre.titre} va dans…`, type: "select", valeur: livre.statut, options: Object.entries(TL.statuts) }],
    enregistrer: (v) => {
      const statut = v.statut;
      if (!statut || statut === livre.statut) return;
      if (statut === "encours") return livre.statut === "pause" || livre.statut === "abandon" ? reprendreLivre(livre.id) : (commencerLivre(livre), rafraichirLivres(), montrerPetitMessage("Bonne lecture ✦"));
      if (statut === "pause") return mettreEnPause(livre.id);
      if (statut === "abandon") return abandonnerLivre(livre.id);
      if (statut === "lu") return terminerLivre(livre.id);
      // Retour dans la pile (ou en précommande) : la lecture tout juste commencée s'efface
      agirAvecAnnuler({
        tiroir: livres,
        message: statut === "pile" ? `${livre.titre} retourne dans ta pile ♡` : `${livre.titre} : ${TL.statuts[statut].toLowerCase()}`,
        action: () => {
          const lecture = lectureEnCours(livre);
          if (lecture && !lecture.fin) livre.lectures.pop();
          if (livre.statut !== "lu") {
            livre.actuel = 0;
            livre.chapitreEcoute = "";
          }
          livre.statut = statut;
          fermerFeuilleLivre();
        },
        apres: rafraichirLivres,
      });
    },
  });
}

function mettreEnPause(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  agirAvecAnnuler({
    tiroir: livres,
    message: `${livre.titre} est en pause. Il t'attend ♡`,
    action: () => {
      if (!lectureEnCours(livre) || lectureEnCours(livre).fin) commencerLivre(livre);
      const lecture = lectureEnCours(livre);
      lecture.pauses.push({ debut: aujourdhuiEnTexte(), fin: "" });
      livre.statut = "pause";
      fermerFeuilleLivre();
    },
    apres: rafraichirLivres,
  });
}

// Le total était faux (23 chapitres au lieu de 33…) : on le corrige, sans finir le livre
function corrigerTotalLivre(livre) {
  const unite = { pages: "pages", chapitres: "chapitres", minutes: "minutes" }[livre.suivi];
  if (!unite) return;
  const noms = { pages: "Combien de pages en tout ?", chapitres: "Combien de chapitres en tout ?", minutes: "Combien de minutes en tout ?" };
  ouvrirEdition({
    titre: "Pas encore fini",
    champs: [{ cle: "total", nom: noms[unite], type: "number", valeur: livre.total || "" }],
    enregistrer: (v) => {
      const total = Number(v.total);
      if (!total) return;
      totauxDe(livre)[unite] = total;
      livre.total = total;
      if (livre.actuel > total) livre.actuel = total;
      sauvegarderLivres();
      rafraichirLivres();
      montrerPetitMessage(`C'est corrigé : ${total} ${unite} ✦`);
    },
  });
}

// Un livre marqué « Lu » par erreur : il revient dans les lectures en cours
function remettreEnCoursLivre(livre) {
  agirAvecAnnuler({
    tiroir: livres,
    message: `${livre.titre} est de retour dans tes lectures`,
    action: () => {
      const lecture = lectureEnCours(livre);
      if (lecture && lecture.fin) lecture.fin = "";
      else commencerLivre(livre);
      livre.statut = "encours";
      // on repart du dernier marque-page noté avant la fin automatique
      const etapes = (livre.etapes || []).filter((e) => e.suivi === livre.suivi);
      if (etapes.length) livre.actuel = etapes[etapes.length - 1].valeur;
    },
    apres: rafraichirLivres,
  });
  corrigerTotalLivre(trouverLivre(livre.id) || livre);
}

function reprendreLivre(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  const lecture = lectureEnCours(livre);
  if (livre.statut === "pause" && lecture) {
    const pause = lecture.pauses[lecture.pauses.length - 1];
    if (pause && !pause.fin) pause.fin = aujourdhuiEnTexte();
    livre.statut = "encours";
  } else {
    if (lecture && lecture.abandonPage) delete lecture.abandonPage;
    commencerLivre(livre);
  }
  rafraichirLivres();
  montrerPetitMessage("De retour dans tes lectures ✦");
}

function abandonnerLivre(id, etat) {
  const livre = trouverLivre(id);
  if (!livre) return;
  agirAvecAnnuler({
    tiroir: livres,
    message: `${livre.titre} repose en paix ♡`,
    action: () => {
      if (etat && etat.suivi !== "jailu") livre.actuel = etat.valeur;
      if (!lectureEnCours(livre) || lectureEnCours(livre).fin) commencerLivre(livre);
      const lecture = lectureEnCours(livre);
      lecture.fin = aujourdhuiEnTexte();
      lecture.abandonPage = livre.suivi === "pages" ? livre.actuel || "?" : texteProgression(livre);
      livre.statut = "abandon";
      fermerFeuilleLivre();
    },
    apres: rafraichirLivres,
  });
  if (livres.reglages.cimetiere && typeof ouvrirCiGit === "function") setTimeout(() => ouvrirCiGit(livre.id), 300);
}

// ---------- 8. Les réglages ----------

document.querySelectorAll('input[name="style-fiches"]').forEach((radio) => {
  radio.checked = radio.value === livres.reglages.style;
  radio.addEventListener("change", () => {
    livres.reglages.style = radio.value;
    sauvegarderLivres();
    if (typeof afficherFicheLecture === "function" && document.getElementById("livre").classList.contains("actif")) afficherFicheLecture();
  });
});
[["reglage-livres-cimetiere", "cimetiere"], ["reglage-livres-bingo", "bingo"]].forEach(([id, cle]) => {
  const champ = document.getElementById(id);
  if (!champ) return;
  champ.checked = livres.reglages[cle] !== false;
  champ.addEventListener("change", () => {
    livres.reglages[cle] = champ.checked;
    sauvegarderLivres();
    afficherLivres();
  });
});
document.querySelectorAll('input[name="jeu-epingle"]').forEach((radio) => {
  radio.checked = radio.value === livres.reglages.jeuEpingle;
  radio.addEventListener("change", () => {
    livres.reglages.jeuEpingle = radio.value;
    sauvegarderLivres();
    afficherLivres();
  });
});
const reglageManuscrit = document.getElementById("reglage-livres-manuscrit");
if (reglageManuscrit) {
  reglageManuscrit.checked = livres.reglages.manuscrit;
  reglageManuscrit.addEventListener("change", () => {
    livres.reglages.manuscrit = reglageManuscrit.checked;
    sauvegarderLivres();
  });
}

afficherResumeLivres();
