// =====================================================
// Les réglages rangés, et « Mon petit coin »
//   1. Les réglages : 7 familles repliées (avec leur tuile et un résumé),
//      et une recherche en haut. Les cartes ne changent pas : on les range.
//   2. Mon petit coin : un tap sur ton astre ouvre une petite bulle avec
//      ce qu'on touche souvent (journée difficile, mode calme, ton ciel…).
//   Chargé juste avant ciel.js (qui range les écrans en ciel + feuille).
// =====================================================

// ---------- 1. Les familles de réglages ----------

// [code de la tuile, titre, résumé, cartes rangées dedans]
const FAMILLES_REGLAGES = [
  ["moi", "Moi", "Prénom, famille, mon astre, mes ciels", ["carte-profil", "carte-famille", "carte-apparence"]],
  ["accueil", "Mon accueil", "Les cartes, le ciel et la lune, la roue du +", ["carte-accueil-cartes", "carte-ciel-accueil", "carte-orbite"]],
  ["foyer", "Mes modules", "Ce qui s'affiche dans l'appli", ["carte-modules"]],
  ["agenda", "Agenda", "Catégories, jours fériés, résumé du jour", ["carte-reglages-agenda"]],
  ["repas", "Repas & courses", "Moments des repas, batch, rayons", ["carte-reglages-repas", "carte-rayons"]],
  ["budget", "Budget & envies", "Organisation du budget, envies", ["carte-reglages", "carte-reglages-envies"]],
  ["journal", "Journal, loisirs & livres", "Mon journal, mon atelier, mes livres, mes voyages", ["carte-reglages-journal", "carte-reglages-atelier", "carte-reglages-livres", "carte-reglages-voyage", "carte-reglages-bingo"]],
];

const ecranReglages = document.getElementById("reglages");

// Les réglages du ciel quittent « Apparence » pour « Le ciel et la lune »
(function rangerLeCiel() {
  const carteCiel = document.getElementById("carte-ciel-accueil");
  const cielHeure = document.getElementById("reglage-ciel-heure");
  const hemisphere = document.getElementById("reglage-hemisphere");
  if (!carteCiel) return;
  [cielHeure, hemisphere].forEach((champ) => {
    const ligne = champ && champ.closest("label");
    if (ligne) carteCiel.appendChild(ligne);
  });
})();

// La liste des cartes de l'accueil quitte sa feuille pour les réglages
(function rangerLesCartes() {
  const carte = document.getElementById("carte-accueil-cartes");
  const liste = document.getElementById("liste-cartes-accueil");
  if (carte && liste) carte.appendChild(liste);
  if (typeof afficherListeCartesAccueil === "function") afficherListeCartesAccueil();
})();

function creerFamille([tuile, titre, resume, idsCartes]) {
  const famille = document.createElement("details");
  famille.classList.add("carte", "famille-reglages");
  famille.dataset.famille = tuile;
  const entete = document.createElement("summary");
  entete.classList.add("famille-entete");
  const icone = typeof dessinerIconePage === "function" ? dessinerIconePage(tuile, 44) : null;
  if (icone) entete.appendChild(icone);
  const texte = document.createElement("span");
  texte.classList.add("famille-texte");
  const nom = document.createElement("strong");
  nom.textContent = titre;
  const petit = document.createElement("span");
  petit.textContent = resume;
  texte.append(nom, petit);
  entete.append(texte, creerIcone("chevron-down"));
  famille.appendChild(entete);

  const cartes = idsCartes.map((id) => document.getElementById(id)).filter(Boolean);
  cartes.forEach((carte) => {
    carte.classList.add("dans-famille");
    famille.appendChild(carte);
    // Une carte ouverte d'ailleurs (un lien « … dans les réglages ») ouvre sa famille
    if (carte.tagName === "DETAILS") {
      carte.addEventListener("toggle", () => {
        if (carte.open) famille.open = true;
      });
    }
  });
  // Une famille d'une seule carte : on l'ouvre directement, pas de double clic
  famille.addEventListener("toggle", () => {
    const repliables = cartes.filter((c) => c.tagName === "DETAILS" && !c.hidden);
    if (famille.open && repliables.length === 1) repliables[0].open = true;
  });
  // Dans une famille : ouvrir une carte range les autres (sauf pendant une recherche)
  cartes.forEach((carte) => {
    if (carte.tagName !== "DETAILS") return;
    carte.addEventListener("toggle", () => {
      if (!carte.open || rechercheEnCours()) return;
      cartes.forEach((autre) => {
        if (autre !== carte && autre.tagName === "DETAILS") autre.open = false;
      });
    });
  });
  return famille;
}

// La recherche, en haut des réglages
const zoneRecherche = document.createElement("label");
zoneRecherche.classList.add("recherche-reglages");
zoneRecherche.appendChild(creerIcone("search"));
const champRecherche = document.createElement("input");
champRecherche.type = "search";
champRecherche.placeholder = "Chercher un réglage…";
champRecherche.setAttribute("aria-label", "Chercher un réglage");
zoneRecherche.appendChild(champRecherche);

const famillesReglages = FAMILLES_REGLAGES.map(creerFamille);

function rechercheEnCours() {
  return champRecherche.value.trim() !== "";
}

// Ouvrir une famille range les autres (sauf pendant une recherche),
// et la famille ouverte remonte en haut de l'écran pour qu'on la voie bien
famillesReglages.forEach((famille) => {
  famille.addEventListener("toggle", () => {
    if (!famille.open || rechercheEnCours()) return;
    famillesReglages.forEach((autre) => {
      if (autre !== famille) autre.open = false;
    });
    requestAnimationFrame(() => {
      const haut = famille.getBoundingClientRect().top;
      if (haut < 0 || haut > window.innerHeight * 0.6) {
        famille.scrollIntoView({ behavior: document.documentElement.hasAttribute("data-calme") ? "auto" : "smooth", block: "start" });
      }
    });
  });
});
(function rangerLesReglages() {
  const titre = ecranReglages.querySelector("h1");
  titre.after(zoneRecherche);
  // Les familles juste après la recherche ; le reste (Quoi de neuf, Mes données) en dessous
  zoneRecherche.after(...famillesReglages);
})();

// « été » → « ete » : on cherche sans les accents ni les majuscules
function sansAccents(texte) {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

champRecherche.addEventListener("input", () => {
  const cherche = sansAccents(champRecherche.value.trim());
  famillesReglages.forEach((famille) => {
    const cartes = [...famille.querySelectorAll(":scope > .dans-famille")];
    if (!cherche) {
      famille.hidden = false;
      cartes.forEach((c) => c.classList.remove("cachee-recherche"));
      return;
    }
    const nomFamille = sansAccents(famille.querySelector(".famille-entete").textContent);
    let trouve = false;
    cartes.forEach((carte) => {
      const ok = nomFamille.includes(cherche) || sansAccents(carte.textContent).includes(cherche);
      carte.classList.toggle("cachee-recherche", !ok);
      if (ok) {
        trouve = true;
        if (carte.tagName === "DETAILS" && !nomFamille.includes(cherche)) carte.open = true;
      }
    });
    famille.hidden = !trouve;
    if (trouve) famille.open = true;
  });
});

// ---------- 2. Mon petit coin (sous ton astre) ----------

const CIELS = [
  ["", "Clair"],
  ["aube", "Aube"],
  ["printemps", "Printemps"],
  ["crepuscule", "Crépuscule"],
  ["nuit", "Nuit douce"],
];

const voileCoin = document.createElement("div");
voileCoin.classList.add("voile-coin");
voileCoin.hidden = true;
const petitCoin = document.createElement("div");
petitCoin.classList.add("petit-coin");
petitCoin.setAttribute("role", "dialog");
petitCoin.setAttribute("aria-label", "Mon petit coin");
petitCoin.hidden = true;
document.body.append(voileCoin, petitCoin);

function ligneDuCoin(icone, couleur, titre, detail, droite, quandOnTouche) {
  const ligne = document.createElement(quandOnTouche ? "button" : "div");
  if (quandOnTouche) {
    ligne.type = "button";
    ligne.addEventListener("click", quandOnTouche);
  }
  ligne.classList.add("ligne-coin");
  const bulle = document.createElement("span");
  bulle.classList.add("ligne-coin-icone");
  bulle.style.background = couleur;
  bulle.appendChild(typeof icone === "string" ? creerIcone(icone) : icone);
  const texte = document.createElement("span");
  texte.classList.add("ligne-coin-texte");
  const nom = document.createElement("strong");
  nom.textContent = titre;
  texte.appendChild(nom);
  if (detail) {
    const petit = document.createElement("span");
    petit.textContent = detail;
    texte.appendChild(petit);
  }
  ligne.append(bulle, texte);
  if (droite) ligne.appendChild(droite);
  return ligne;
}

function afficherPetitCoin() {
  petitCoin.replaceChildren();
  const pointe = document.createElement("span");
  pointe.classList.add("petit-coin-pointe");

  // Ton astre
  const haut = document.createElement("div");
  haut.classList.add("petit-coin-haut");
  const [, nomAstre] = astreDe(apparence.astre);
  const texteHaut = document.createElement("span");
  const titre = document.createElement("strong");
  titre.textContent = "Mon petit coin";
  const changer = document.createElement("button");
  changer.type = "button";
  changer.classList.add("lien");
  changer.textContent = "changer d'astre";
  changer.addEventListener("click", () => {
    fermerPetitCoin();
    ouvrirChoixAstre(); // ciel.js
  });
  const sous = document.createElement("span");
  sous.classList.add("petit-coin-sous");
  sous.append(`${nomAstre} · `, changer);
  texteHaut.append(titre, sous);
  haut.append(dessinerAstre(apparence.astre, 52), texteHaut);
  petitCoin.append(pointe, haut);

  // Journée difficile (si le coin douceur est allumé)
  if (typeof journeeDifficile === "function" && moduleActif("soin")) {
    const active = journeeDifficile();
    petitCoin.appendChild(
      ligneDuCoin("heart", "#FBE3EA", "Journée difficile", active ? "En douceur aujourd'hui" : "L'appli se fait toute petite", creerIcone("chevron-right"), () => {
        fermerPetitCoin();
        document.getElementById("ouvrir-journee").click(); // soin.js
      }),
    );
  }

  // Mode calme : un interrupteur
  const calme = document.createElement("input");
  calme.type = "checkbox";
  calme.classList.add("interrupteur");
  calme.checked = Boolean(apparence.calme);
  calme.setAttribute("aria-label", "Mode calme");
  calme.addEventListener("change", () => {
    const caseReglages = document.getElementById("reglage-calme");
    caseReglages.checked = calme.checked;
    caseReglages.dispatchEvent(new Event("change")); // moi.js enregistre
  });
  const ligneCalme = ligneDuCoin("sunset", "#E6EEFB", "Mode calme", "Moins d'animations", calme);
  ligneCalme.addEventListener("click", (e) => {
    if (e.target !== calme) calme.click();
  });
  petitCoin.appendChild(ligneCalme);

  // Ton ciel : les 5 pastilles
  const etiquette = document.createElement("p");
  etiquette.classList.add("petit-coin-etiquette");
  etiquette.textContent = "Mon ciel";
  const ciels = document.createElement("div");
  ciels.classList.add("petit-coin-ciels");
  CIELS.forEach(([code, nom]) => {
    const pastille = document.createElement("button");
    pastille.type = "button";
    pastille.classList.add("pastille-ciel-ronde", `ciel-${code || "clair"}`);
    pastille.classList.toggle("choisi", (apparence.theme || "") === code);
    pastille.setAttribute("aria-label", nom);
    pastille.setAttribute("aria-pressed", (apparence.theme || "") === code);
    pastille.addEventListener("click", () => {
      const radio = document.querySelector(`input[name="theme"][value="${code}"]`);
      if (radio) radio.click(); // moi.js applique et enregistre
      afficherPetitCoin();
    });
    ciels.appendChild(pastille);
  });
  petitCoin.append(etiquette, ciels);

  // Quoi de neuf, et tous les réglages
  const version = document.createElement("span");
  version.classList.add("petit-coin-version");
  version.textContent = `V${VERSION_ACTUELLE}`; // nouveautes.js
  petitCoin.appendChild(
    ligneDuCoin("sparkles", "#FDEFD9", "Quoi de neuf", "", version, () => {
      fermerPetitCoin();
      document.getElementById("voir-nouveautes").click();
    }),
  );
  const tuileReglages = typeof dessinerIconePage === "function" ? dessinerIconePage("reglages", 40) : "settings";
  petitCoin.appendChild(
    ligneDuCoin(tuileReglages, "transparent", "Tous les réglages", "", creerIcone("chevron-right"), () => {
      fermerPetitCoin();
      afficherEcran("reglages");
      window.scrollTo(0, 0);
    }),
  );
}

function ouvrirPetitCoin(bouton) {
  afficherPetitCoin();
  // Juste sous l'astre qu'on a touché
  const place = bouton.getBoundingClientRect();
  petitCoin.style.top = `${Math.round(place.bottom + 12)}px`;
  petitCoin.style.right = `${Math.round(window.innerWidth - place.right - 4)}px`;
  petitCoin.hidden = false;
  voileCoin.hidden = false;
  if (window.lucide) lucide.createIcons();
  petitCoin.querySelector("button, input").focus({ preventScroll: true });
}

function fermerPetitCoin() {
  petitCoin.hidden = true;
  voileCoin.hidden = true;
}

voileCoin.addEventListener("click", fermerPetitCoin);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !petitCoin.hidden) fermerPetitCoin();
});
