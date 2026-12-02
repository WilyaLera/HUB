// =====================================================
// Imprimer la semaine des repas
//   Une petite feuille propose : le menu (pour le frigo), les recettes de la
//   semaine, et la liste de courses qui va avec (sans ce qui est déjà au placard).
//   Le menu sort en A4 paysage ; les recettes et les courses en A4 portrait.
//   Rien n'est modifié dans l'appli : on calcule, on imprime, c'est tout.
// =====================================================

const feuilleImpression = document.getElementById("feuille-impression");
const choixImpression = {
  menu: document.getElementById("imprimer-menu"),
  recettes: document.getElementById("imprimer-recettes"),
  courses: document.getElementById("imprimer-courses"),
  enPlus: document.getElementById("imprimer-liste-en-plus"),
};

// Ce qu'on a coché la dernière fois (on le retrouve la fois suivante)
if (!repas.reglages.impression) repas.reglages.impression = { menu: true, recettes: true, courses: true, enPlus: false };

// ---------- Les repas cuisinés de la semaine ----------

// [{ date, moment, leRepas, recette, portions }] : les plats à cuisiner (pas les restes, pas le resto)
function platsDeLaSemaine() {
  const plats = [];
  joursDeLaSemaine(lundiRepas).forEach((date) => {
    momentsDu(date).forEach((moment) => {
      const leRepas = repasDu(date, moment);
      const recette = leRepas && leRepas.type === "cuisine" && !leRepas.fait ? recetteDe(leRepas.recetteId) : null;
      if (recette) plats.push({ date, moment, leRepas, recette, portions: portionsDu(leRepas, date, moment) });
    });
  });
  return plats;
}

function quandEstCe(plat) {
  return `${texteJourCourt(plat.date)}${plat.moment !== "soir" ? ` ${nomDuMoment(plat.moment)}` : ""}`;
}

// ---------- 1. Le menu (une page paysage, pour le frigo) ----------
// Un petit ciel en bandeau, puis 7 cartes-jours ; les moments sont alignés d'une carte à l'autre.

const DESSINS_MOMENTS = {
  // une tasse, un soleil, une lune
  matin: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3c-1 1.2 1 2 0 3.5M12.5 3c-1 1.2 1 2 0 3.5"/>',
  midi: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  soir: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
};

function dessinMoment(moment) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("menu-moment-dessin");
  svg.innerHTML = DESSINS_MOMENTS[moment] || "";
  return svg;
}

function etoileImpression(classe) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("menu-etoile", classe);
  svg.innerHTML = '<path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/>';
  return svg;
}

function imprimerMenu(zone) {
  const page = document.createElement("section");
  page.classList.add("page-impression", "page-paysage", "menu-frigo");
  const jours = joursDeLaSemaine(lundiRepas);
  const moments = MOMENTS_REPAS.map(([code]) => code).filter((m) => jours.some((d) => momentsDu(d).includes(m)));

  // Le bandeau : un petit ciel, le titre, ton logo
  const bandeau = document.createElement("header");
  bandeau.classList.add("menu-bandeau");
  ["e1", "e2", "e3", "e4", "e5"].forEach((c) => bandeau.appendChild(etoileImpression(c)));
  const titres = document.createElement("div");
  const titre = document.createElement("h1");
  titre.textContent = "Le menu de la semaine";
  const sousTitre = document.createElement("p");
  sousTitre.textContent = texteSemaine(lundiRepas).replace(/^Du /, "Du ");
  titres.append(titre, sousTitre);
  const logo = document.createElement("img");
  logo.src = "image/logo-astaree.png";
  logo.alt = "";
  logo.classList.add("menu-logo");
  bandeau.append(titres, logo);
  page.appendChild(bandeau);

  // La grille : une colonne par jour, une ligne par moment (tout reste aligné)
  const grille = document.createElement("div");
  grille.classList.add("menu-grille");
  grille.style.gridTemplateRows = `auto repeat(${moments.length}, 1fr)`;
  const aujourdhui = aujourdhuiEnTexte();
  jours.forEach((date, colonne) => {
    const d = texteEnDate(date);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const tete = document.createElement("div");
    tete.classList.add("menu-jour");
    tete.classList.toggle("menu-weekend", weekend);
    tete.style.gridColumn = colonne + 1;
    const nomJour = document.createElement("strong");
    nomJour.textContent = majuscule(d.toLocaleDateString("fr-FR", { weekday: "long" }));
    const numero = document.createElement("span");
    numero.textContent = d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
    tete.append(nomJour, numero);
    if (date === aujourdhui) tete.classList.add("menu-aujourdhui");
    grille.appendChild(tete);

    moments.forEach((moment, ligne) => {
      const caseRepas = document.createElement("div");
      caseRepas.classList.add("menu-case");
      caseRepas.classList.toggle("menu-weekend", weekend);
      caseRepas.style.gridColumn = colonne + 1;
      caseRepas.style.gridRow = ligne + 2;
      const etiquette = document.createElement("span");
      etiquette.classList.add("menu-moment", `menu-${moment}`);
      etiquette.append(dessinMoment(moment), majuscule(nomDuMoment(moment)));
      caseRepas.appendChild(etiquette);
      const leRepas = repasDu(date, moment);
      if (!momentsDu(date).includes(moment)) {
        caseRepas.classList.add("menu-pas-prevu");
      } else if (repasVide(leRepas)) {
        const vide = document.createElement("span");
        vide.classList.add("menu-libre");
        vide.textContent = "à décider";
        caseRepas.appendChild(vide);
      } else {
        const plat = document.createElement("p");
        plat.classList.add("menu-plat");
        plat.textContent = nomDuRepas(leRepas);
        caseRepas.appendChild(plat);
        const petits = [];
        if (leRepas.gamelle) petits.push("+ gamelle");
        if (leRepas.platPretId || leRepas.sortirLaVeille) petits.push("du congélateur");
        petits.forEach((texte) => {
          const pastille = document.createElement("span");
          pastille.classList.add("menu-pastille");
          pastille.textContent = texte;
          caseRepas.appendChild(pastille);
        });
      }
      grille.appendChild(caseRepas);
    });
  });
  page.appendChild(grille);

  // En bas : ce qu'il faut sortir du congélateur la veille, et un mot doux
  const aSortir = [];
  jours.forEach((date) =>
    moments.forEach((m) => {
      const r = repasDu(date, m);
      if (r && r.platPretId) aSortir.push(`${texteJourCourt(ajouterJours(date, -1))} soir : ${nomDuRepas(r)}`);
    }),
  );
  const pied = document.createElement("footer");
  pied.classList.add("menu-pied");
  const rappel = document.createElement("p");
  rappel.classList.add("menu-rappel");
  if (aSortir.length) rappel.textContent = `À sortir du congélateur la veille · ${aSortir.join(" · ")}`;
  const motDoux = document.createElement("p");
  motDoux.classList.add("menu-mot-doux");
  motDoux.append(etoileImpression("e-pied"), "Bon appétit sous les étoiles");
  pied.append(rappel, motDoux);
  page.appendChild(pied);
  zone.appendChild(page);
}

// ---------- 2. Les recettes (une par bloc, en portrait) ----------

function imprimerRecettes(zone, plats) {
  // Une recette cuisinée deux fois : un seul bloc, avec les deux jours
  const parRecette = new Map();
  plats.forEach((plat) => {
    if (!parRecette.has(plat.recette.id)) parRecette.set(plat.recette.id, []);
    parRecette.get(plat.recette.id).push(plat);
  });
  const page = document.createElement("section");
  page.classList.add("page-impression", "page-portrait");
  const titre = document.createElement("h1");
  titre.textContent = `Les recettes · ${texteSemaine(lundiRepas).replace(/^Du /, "du ")}`;
  page.appendChild(titre);

  parRecette.forEach((liste) => {
    const r = liste[0].recette;
    const portions = liste[0].portions;
    const facteur = portions / (r.portions || portions);
    const bloc = document.createElement("article");
    bloc.classList.add("recette-impression");
    const nom = document.createElement("h2");
    nom.textContent = r.nom;
    const infos = document.createElement("p");
    infos.classList.add("recette-impression-infos");
    infos.textContent = [
      liste.map((p) => `${quandEstCe(p)} (${p.portions} portion${p.portions > 1 ? "s" : ""})`).join(" · "),
      r.temps ? `${r.temps} min` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    bloc.append(nom, infos);

    const colonnes = document.createElement("div");
    colonnes.classList.add("recette-impression-colonnes");
    const ingredients = document.createElement("div");
    const titreI = document.createElement("h3");
    titreI.textContent = `Ingrédients (${portions} portion${portions > 1 ? "s" : ""})`;
    const ul = document.createElement("ul");
    lignes(r.ingredients).forEach((l) => {
      const li = document.createElement("li");
      li.textContent = ligneAdaptee(l, facteur);
      const lus = lireLigne(l);
      if (typeof auPlacard === "function" && lus.length && lus.every((x) => auPlacard(x.nom))) {
        li.classList.add("au-placard");
        li.textContent += " ✓";
      }
      ul.appendChild(li);
    });
    ingredients.append(titreI, ul);
    if (r.notes) {
      const notes = document.createElement("p");
      notes.classList.add("recette-impression-notes");
      notes.textContent = r.notes;
      ingredients.appendChild(notes);
    }
    const etapes = document.createElement("div");
    const titreE = document.createElement("h3");
    titreE.textContent = "Préparation";
    const ol = document.createElement("ol");
    lignes(r.etapes).forEach((l) => {
      const li = document.createElement("li");
      li.textContent = l;
      ol.appendChild(li);
    });
    etapes.append(titreE, ol);
    colonnes.append(ingredients, etapes);
    bloc.appendChild(colonnes);
    page.appendChild(bloc);
  });
  zone.appendChild(page);
}

// ---------- 3. Les courses de la semaine (sans le placard) ----------

// Les ingrédients de tous les plats, additionnés, et ceux déjà au placard à part
function coursesDeLaSemaine(plats) {
  const articles = new Map(); // clé « ingrédient|unité » → { nom, valeur, base, pour:Set, rayonId }
  const auPlacardDeja = new Set();
  plats.forEach((plat) => {
    const facteur = plat.portions / (plat.recette.portions || plat.portions);
    const platCourt = plat.recette.nom.split(/[,(]/)[0].trim();
    lignes(plat.recette.ingredients).forEach((ligne) => {
      lireLigne(ligne).forEach((ingredient) => {
        if (typeof auPlacard === "function" && auPlacard(ingredient.nom)) {
          auPlacardDeja.add(ingredient.nom);
          return;
        }
        const mesure = ingredient.quantite !== null ? versBase(ingredient.quantite * facteur, ingredient.unite) : null;
        const cle = cleIngredient(ingredient.nom);
        if (!articles.has(cle)) {
          articles.set(cle, { nom: ingredient.nom, mesures: new Map(), pour: new Set(), rayonId: devinerRayon(ingredient.nom) });
        }
        const article = articles.get(cle);
        if (mesure) article.mesures.set(mesure.base, (article.mesures.get(mesure.base) || 0) + mesure.valeur);
        article.pour.add(`${texteJourCourt(plat.date)} · ${platCourt}`);
      });
    });
  });
  return { articles: [...articles.values()], auPlacardDeja: [...auPlacardDeja] };
}

function caseAcocherImpression(texte, detail) {
  const li = document.createElement("li");
  const caseVide = document.createElement("span");
  caseVide.classList.add("case-impression");
  caseVide.setAttribute("aria-hidden", "true");
  const nom = document.createElement("span");
  nom.textContent = texte;
  li.append(caseVide, nom);
  if (detail) {
    const petit = document.createElement("small");
    petit.textContent = detail;
    li.appendChild(petit);
  }
  return li;
}

function imprimerCourses(zone, plats, avecLaListe) {
  const page = document.createElement("section");
  page.classList.add("page-impression", "page-portrait", "courses-impression");
  const titre = document.createElement("h1");
  titre.textContent = `Les courses · ${texteSemaine(lundiRepas).replace(/^Du /, "du ")}`;
  page.appendChild(titre);

  const { articles, auPlacardDeja } = coursesDeLaSemaine(plats);
  // Les articles notés à la main, pas encore pris (si on les veut aussi)
  const enPlus = avecLaListe ? courses.articles.filter((a) => !a.coche && !(a.apports && a.apports.length)) : [];

  // Rangé par rayon, dans l'ordre de ton magasin
  const colonnes = document.createElement("div");
  colonnes.classList.add("courses-impression-colonnes");
  courses.rayons.forEach((rayon) => {
    const duRayon = articles.filter((a) => a.rayonId === rayon.id);
    const notes = enPlus.filter((a) => (a.rayonId || devinerRayon(a.nom)) === rayon.id);
    if (!duRayon.length && !notes.length) return;
    const bloc = document.createElement("div");
    bloc.classList.add("rayon-impression");
    const nom = document.createElement("h3");
    nom.textContent = rayon.nom;
    const ul = document.createElement("ul");
    duRayon
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"))
      .forEach((a) => {
        const morceaux = [...a.mesures].filter(([, v]) => v > 0).map(([base, v]) => {
          const q = ecrireMesure(v, base);
          return `${q.quantite}${q.unite && q.unite !== "pièce" ? ` ${q.unite}` : ""}`;
        });
        const texteQuantite = morceaux.length ? ` · ${morceaux.join(" + ")}` : "";
        ul.appendChild(caseAcocherImpression(`${a.nom}${texteQuantite}`, [...a.pour].join(", ")));
      });
    notes.forEach((a) => {
      const quantite = a.quantite ? ` · ${a.quantite}${a.unite && a.unite !== "pièce" ? ` ${a.unite}` : ""}` : "";
      ul.appendChild(caseAcocherImpression(`${a.nom}${quantite}`, "sur ta liste"));
    });
    bloc.append(nom, ul);
    colonnes.appendChild(bloc);
  });
  if (!colonnes.children.length) {
    const rien = document.createElement("p");
    rien.textContent = "Rien à acheter pour ces repas : tout est déjà au placard 🌟";
    page.appendChild(rien);
  } else page.appendChild(colonnes);

  if (auPlacardDeja.length) {
    const placardNote = document.createElement("p");
    placardNote.classList.add("impression-placard");
    placardNote.textContent = `Déjà au placard (pas sur la liste) : ${auPlacardDeja.sort((a, b) => a.localeCompare(b, "fr")).join(", ")}`;
    page.appendChild(placardNote);
  }
  zone.appendChild(page);
}

// ---------- La feuille de choix ----------

function ouvrirFeuilleImpression() {
  const plats = platsDeLaSemaine();
  const reglage = repas.reglages.impression;
  Object.entries(choixImpression).forEach(([cle, caseACocher]) => (caseACocher.checked = Boolean(reglage[cle])));
  document.getElementById("impression-semaine").textContent = `${texteSemaine(lundiRepas)} · ${plats.length} plat${plats.length > 1 ? "s" : ""} à cuisiner`;
  const nbRecettes = new Set(plats.map((p) => p.recette.id)).size;
  document.getElementById("detail-imprimer-recettes").textContent = nbRecettes
    ? `${nbRecettes} recette${nbRecettes > 1 ? "s" : ""}, pour le bon nombre de portions`
    : "Pas de plat à cuisiner cette semaine";
  const { articles, auPlacardDeja } = coursesDeLaSemaine(plats);
  document.getElementById("detail-imprimer-courses").textContent = articles.length
    ? `${articles.length} article${articles.length > 1 ? "s" : ""} par rayon${auPlacardDeja.length ? ` (${auPlacardDeja.length} déjà au placard)` : ""}`
    : "Rien à acheter pour ces repas";
  mettreAJourChoixImpression();
  feuilleImpression.hidden = false;
  voile.hidden = false;
}

function fermerFeuilleImpression() {
  feuilleImpression.hidden = true;
  voile.hidden = true;
}

// « + ma liste » n'a de sens qu'avec les courses ; et il faut au moins une chose à imprimer
function mettreAJourChoixImpression() {
  const ligneEnPlus = choixImpression.enPlus.closest("label");
  ligneEnPlus.classList.toggle("desactivee", !choixImpression.courses.checked);
  choixImpression.enPlus.disabled = !choixImpression.courses.checked;
  const auMoinsUn = choixImpression.menu.checked || choixImpression.recettes.checked || (choixImpression.courses.checked && moduleActif("courses"));
  document.getElementById("lancer-impression").disabled = !auMoinsUn;
}
Object.values(choixImpression).forEach((c) => c.addEventListener("change", mettreAJourChoixImpression));

function lancerImpression() {
  const choix = {
    menu: choixImpression.menu.checked,
    recettes: choixImpression.recettes.checked,
    courses: choixImpression.courses.checked && moduleActif("courses"),
    enPlus: choixImpression.enPlus.checked,
  };
  repas.reglages.impression = choix;
  sauvegarderRepas();
  const zone = document.getElementById("impression");
  zone.replaceChildren();
  const plats = platsDeLaSemaine();
  if (choix.menu) imprimerMenu(zone);
  if (choix.recettes && plats.length) imprimerRecettes(zone, plats);
  if (choix.courses) imprimerCourses(zone, plats, choix.enPlus);
  fermerFeuilleImpression();
  document.body.classList.add("en-impression");
  // Le temps que la page se dessine, puis la fenêtre d'impression du téléphone ou de l'ordinateur
  setTimeout(() => window.print(), 150);
}

// (gardé pour les autres modules qui imprimaient juste le menu)
function preparerImpressionRepas() {
  const zone = document.getElementById("impression");
  zone.replaceChildren();
  imprimerMenu(zone);
}

document.getElementById("imprimer-repas").addEventListener("click", ouvrirFeuilleImpression);
document.getElementById("fermer-impression").addEventListener("click", fermerFeuilleImpression);
document.getElementById("lancer-impression").addEventListener("click", lancerImpression);
voile.addEventListener("click", () => {
  if (!feuilleImpression.hidden) fermerFeuilleImpression();
});
window.addEventListener("afterprint", () => document.body.classList.remove("en-impression"));
