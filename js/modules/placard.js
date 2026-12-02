// =====================================================
// Module Placard : seulement les basiques, trois états
//   1. le tiroir « placard »
//   2. changer l'état d'un article (et le lien avec les courses)
//   3. la vue cuisine : les quatre rangements, puis les étagères
//   4. la vue liste
//   5. modifier : renommer, retirer, ajouter un article ou un rangement
//   6. les plats prêts au congélateur
//   7. ce que les autres modules demandent au placard
// =====================================================

// ---------- 1. Le tiroir « placard » ----------
// rangements : [{ id, nom, couleur, icone }]
// articles   : [{ id, nom, rangementId, forme ("bocal" | "boite" | "bouteille"), etat ("la" | "bientot" | "plus") }]
// plats      : [{ id, nom, portions, date }]   les plats prêts au congélateur
// vue        : "cuisine" | "liste"

const ETATS_PLACARD = [
  ["la", "Il y en a"],
  ["bientot", "Bientôt fini"],
  ["plus", "Plus là"],
];
const REMPLISSAGE = { la: 92, bientot: 30, plus: 0 };

const PLACARD_DE_DEPART = {
  epicerie: {
    nom: "Placard épicerie",
    couleur: "#D98B6A",
    icone: "archive",
    articles: [
      ["Huile d'olive", "bouteille"], ["Sel", "bocal"], ["Poivre", "bocal"], ["Sucre", "bocal"], ["Farine", "boite"],
      ["Riz", "bocal"], ["Pâtes", "bocal"], ["Orzo", "bocal"], ["Nouilles", "boite"], ["Chapelure", "boite"],
      ["Sauce soja", "bouteille"], ["Miel", "bocal"], ["Moutarde", "bocal"], ["Ketchup", "bouteille"],
      ["Concentré de tomate", "boite"], ["Tomates concassées", "boite"], ["Lait de coco", "boite"],
      ["Bouillon", "boite"], ["Thon en boîte", "boite"], ["Paprika", "bocal"], ["Cumin", "bocal"],
      ["Curry", "bocal"], ["Herbes italiennes", "bocal"], ["Ail", "bocal"], ["Oignons", "bocal"],
      // Ajoutés en V43 : le petit-déjeuner et les basiques de cuisine
      ["Café", "bocal"], ["Thé", "boite"], ["Chocolat en poudre", "boite"], ["Lait", "bouteille"],
      ["Céréales", "boite"], ["Flocons d'avoine", "boite"], ["Confiture", "bocal"], ["Biscuits", "boite"],
      ["Huile neutre", "bouteille"], ["Vinaigre", "bouteille"], ["Levure", "boite"], ["Maïzena", "boite"],
      ["Maïs en boîte", "boite"],
    ],
  },
  frigo: {
    nom: "Frigo",
    couleur: "#A9C8D8",
    icone: "refrigerator",
    articles: [
      ["Beurre", "boite"], ["Œufs", "boite"], ["Lait végétal", "bouteille"], ["Crème légère", "bouteille"],
      ["Fromage râpé", "boite"], ["Parmesan", "boite"], ["Yaourts", "boite"], ["Jambon", "boite"],
    ],
  },
  congel: {
    nom: "Congélateur",
    couleur: "#BFD6E2",
    icone: "snowflake",
    articles: [["Petits pois", "boite"], ["Haricots verts", "boite"], ["Légumes surgelés", "boite"]],
  },
  entretien: {
    nom: "Placard entretien",
    couleur: "#9DBB9F",
    icone: "spray-can",
    articles: [
      ["Liquide vaisselle", "bouteille"], ["Lessive", "bouteille"], ["Papier toilette", "boite"],
      ["Sacs poubelle", "boite"], ["Éponges", "boite"], ["Essuie-tout", "boite"],
      ["Produit multi-usage", "bouteille"], ["Javel", "bouteille"], ["Nettoyant WC", "bouteille"],
      ["Papier aluminium", "boite"], ["Film alimentaire", "boite"], ["Papier cuisson", "boite"],
      ["Sacs congélation", "boite"],
    ],
  },
  sdb: {
    nom: "Salle de bain",
    couleur: "#D7B8D6",
    icone: "bath",
    articles: [
      ["Gel douche", "bouteille"], ["Shampoing", "bouteille"], ["Après-shampoing", "bouteille"],
      ["Savon pour les mains", "bouteille"], ["Dentifrice", "boite"], ["Brosses à dents", "boite"],
      ["Déodorant", "bouteille"], ["Crème hydratante", "bocal"], ["Coton-tiges", "boite"],
      ["Cotons démaquillants", "boite"], ["Mouchoirs", "boite"], ["Rasoirs", "boite"],
      ["Protections hygiéniques", "boite"],
    ],
  },
};

// Le rayon Animaux : il apparaît quand ta petite famille a des animaux (famille.js)
const RANGEMENT_ANIMAUX = { nom: "Animaux", couleur: "#E8C66A", icone: "paw-print" };
const BASES_ANIMAUX = {
  chat: [["Croquettes chat", "boite"], ["Pâtée chat", "boite"], ["Litière", "boite"], ["Friandises chat", "bocal"]],
  chien: [["Croquettes chien", "boite"], ["Pâtée chien", "boite"], ["Friandises chien", "bocal"], ["Sacs à crottes", "boite"]],
  rongeur: [["Granulés rongeur", "boite"], ["Foin", "boite"], ["Litière rongeur", "boite"]],
  oiseau: [["Graines pour oiseaux", "bocal"]],
  poisson: [["Nourriture poissons", "boite"]],
  autre: [["Nourriture animaux", "boite"]],
};

// Les bases de la toute première version (V41) : déjà « vues », même si tu en as retiré
const BASES_V41 = { epicerie: 25, frigo: 7, congel: 3, entretien: 6 };

let placard = charger("placard", null);
let nouvellesBases = 0;
if (!placard) {
  placard = { rangements: [], articles: [], plats: [], vue: "cuisine", basesVues: [] };
} else if (!placard.basesVues) {
  // Un placard de la V41 : ses bases de départ comptent comme vues
  placard.basesVues = [];
  Object.entries(BASES_V41).forEach(([id, combien]) => {
    placard.basesVues.push(`rangement:${id}`);
    PLACARD_DE_DEPART[id].articles.slice(0, combien).forEach(([nom]) => placard.basesVues.push(`${id}:${nom}`));
  });
}

// Ajouter une base pas encore vue (jamais une base que tu as retirée)
function ajouterBase(rangementId, rangementModele, nom, forme) {
  const cle = `${rangementId}:${nom}`;
  if (placard.basesVues.includes(cle)) return;
  placard.basesVues.push(cle);
  if (!placard.rangements.some((r) => r.id === rangementId)) {
    if (placard.basesVues.includes(`rangement:${rangementId}`)) return; // rangement retiré : on respecte
    placard.basesVues.push(`rangement:${rangementId}`);
    placard.rangements.push({ id: rangementId, ...rangementModele });
  }
  if (placard.articles.some((a) => a.rangementId === rangementId && a.nom.toLowerCase() === nom.toLowerCase())) return;
  placard.articles.push({ id: `${rangementId}-${nouvelId()}-${placard.articles.length}`, nom, rangementId, forme, etat: "la" });
  nouvellesBases++;
}

Object.entries(PLACARD_DE_DEPART).forEach(([id, r]) =>
  r.articles.forEach(([nom, forme]) => ajouterBase(id, { nom: r.nom, couleur: r.couleur, icone: r.icone }, nom, forme)),
);

// Les animaux de ta petite famille ont leur rayon
function mettreAJourPlacardFamille() {
  if (typeof especesDeLaFamille !== "function") return;
  const avant = nouvellesBases;
  especesDeLaFamille().forEach((espece) =>
    (BASES_ANIMAUX[espece] || BASES_ANIMAUX.autre).forEach(([nom, forme]) => ajouterBase("animaux", RANGEMENT_ANIMAUX, nom, forme)),
  );
  if (nouvellesBases > avant) {
    sauvegarderPlacard();
    if (typeof afficherPlacard === "function" && document.getElementById("contenu-placard")) afficherPlacard();
  }
}

sauvegarder("placard", placard);

function sauvegarderPlacard() {
  sauvegarder("placard", placard);
}

function rangementDe(id) {
  return placard.rangements.find((r) => r.id === id) || null;
}

function aRacheter(rangementId) {
  return placard.articles.filter((a) => (!rangementId || a.rangementId === rangementId) && a.etat !== "la");
}

// ---------- 2. Changer l'état d'un article ----------
// Bientôt fini ou Plus là → il part dans les courses ; Il y en a → il en sort (s'il n'est pas déjà pris)

function changerEtatPlacard(article, etat) {
  article.etat = etat;
  noterDepuisQuand(article);
  if (moduleActif("courses")) {
    const dansCourses = courses.articles.find((a) => a.placardId === article.id && !a.coche);
    if (etat === "la") {
      if (dansCourses) courses.articles = courses.articles.filter((a) => a !== dansCourses);
    } else if (!dansCourses) {
      // Peut-être qu'un repas l'a déjà mis dans la liste : on le relie simplement
      const memeNom = courses.articles.find((a) => !a.coche && cleIngredient(a.nom) === cleIngredient(article.nom));
      if (memeNom) {
        memeNom.placardId = article.id;
      } else {
        courses.articles.push({
          id: nouvelId(),
          nom: article.nom,
          quantite: "",
          unite: "",
          rayonId: devinerRayon(article.nom),
          coche: false,
          source: "placard",
          placardId: article.id,
          pour: ["le placard"],
        });
      }
    }
    sauvegarderCourses();
    afficherCourses();
  }
  sauvegarderPlacard();
  afficherPlacard();
}

// Toucher un pot : Il y en a → Bientôt fini → Plus là → Il y en a
function etatSuivant(etat) {
  return { la: "bientot", bientot: "plus", plus: "la" }[etat];
}

// Appelé par les Courses quand on coche un article : ce qui est acheté repasse à « Il y en a »
function quandArticleAchete(articleCourses) {
  if (!articleCourses.coche) return;
  const article = placard.articles.find(
    (a) => a.id === articleCourses.placardId || cleIngredient(a.nom) === cleIngredient(articleCourses.nom),
  );
  if (article && article.etat !== "la") {
    article.etat = "la";
    noterDepuisQuand(article);
    sauvegarderPlacard();
    afficherPlacard();
  }
}

// Filet de sécurité : à chaque affichage du placard, ce qui est coché dans les courses repasse à « Il y en a »
function synchroniserAvecCourses() {
  if (typeof courses === "undefined" || !moduleActif("courses")) return false;
  let change = false;
  placard.articles.forEach((article) => {
    if (article.etat === "la") return;
    const achete = courses.articles.some(
      (c) => c.coche && (c.placardId === article.id || cleIngredient(c.nom) === cleIngredient(article.nom)),
    );
    if (achete) {
      article.etat = "la";
      noterDepuisQuand(article);
      change = true;
    }
  });
  if (change) sauvegarderPlacard();
  return change;
}

// ---------- 3. La vue cuisine ----------

let rangementOuvert = null;
let modePlacardModifier = false;

document.querySelectorAll("[data-vue-placard]").forEach((bouton) =>
  bouton.addEventListener("click", () => {
    placard.vue = bouton.dataset.vuePlacard;
    rangementOuvert = null;
    sauvegarderPlacard();
    afficherPlacard();
  }),
);

document.getElementById("modifier-placard").addEventListener("click", () => {
  modePlacardModifier = !modePlacardModifier;
  afficherPlacard();
});

// La couleur de ce qu'il y a dans le pot (café brun, thé vert…), sinon une nuance douce
const COULEURS_CONTENU = [
  [/caf[eé]|chocolat|cacao|sauce soja|vinaigre balsamique/i, "#9c6b4e"],
  [/th[eé]|herbes|basilic|persil|matcha|petits pois|haricots/i, "#a8d5b5"],
  [/riz|farine|sucre|sel|lait|levure|maïzena|cr[eè]me|yaourt/i, "#fbf1dc"],
  [/p[aâ]tes|orzo|nouilles|chapelure|c[eé]r[eé]ales|flocons|biscuits|miel|ma[iï]s|beurre|fromage|parmesan|huile/i, "#f2d38b"],
  [/curry|paprika|cumin|moutarde|curcuma/i, "#e7b24a"],
  [/lentilles|tomate|ketchup|confiture|jambon|piment/i, "#f2a98e"],
];
function couleurDuContenu(article, rangement) {
  const trouve = COULEURS_CONTENU.find(([motif]) => motif.test(article.nom));
  return trouve ? trouve[1] : rangement.couleur;
}

// Les étagères du placard épicerie se rangent d'elles-mêmes : sucré, salé, épices, conserves…
const ETAGERES_DEVINEES = [
  ["Le petit-déjeuner et le sucré", /caf[eé]|th[eé]|chocolat|sucre|miel|confiture|biscuits|c[eé]r[eé]ales|flocons|lait\b|levure|maïzena|farine/i],
  ["Les féculents", /riz|p[aâ]tes|orzo|nouilles|chapelure|semoule|quinoa|lentilles|pois chiches/i],
  ["Les épices", /sel|poivre|paprika|cumin|curry|herbes|ail|oignons|curcuma|cannelle/i],
  ["Les conserves", /tomates|concentr[eé]|thon|ma[iï]s|lait de coco|bouillon|bo[iî]te/i],
  ["Les sauces et les huiles", /huile|vinaigre|sauce|moutarde|ketchup|mayonnaise/i],
];
function etagereDe(article) {
  if (article.etagere) return article.etagere;
  // Les conserves d'abord : « lait de coco » n'est pas du lait du petit-déjeuner
  const trouve = [ETAGERES_DEVINEES[3], ...ETAGERES_DEVINEES].find(([, motif]) => motif.test(article.nom));
  return trouve ? trouve[0] : "Le reste";
}

function creerPot(article, rangement) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.classList.add("pot", `pot-${article.forme || "bocal"}`, `pot-etat-${article.etat}`);
  bouton.style.setProperty("--couleur-pot", couleurDuContenu(article, rangement));
  bouton.style.setProperty("--remplissage", `${REMPLISSAGE[article.etat]}%`);
  const etat = ETATS_PLACARD.find(([code]) => code === article.etat)[1];
  bouton.setAttribute("aria-label", `${article.nom} : ${etat}. Toucher pour changer.`);
  const forme = document.createElement("span");
  forme.classList.add("pot-forme");
  const contenu = document.createElement("span");
  contenu.classList.add("pot-contenu");
  forme.appendChild(contenu);
  const nom = document.createElement("span");
  nom.classList.add("pot-nom");
  nom.textContent = article.nom;
  const texteEtat = document.createElement("span");
  texteEtat.classList.add("pot-etat");
  texteEtat.textContent = etat;
  bouton.append(forme, nom, texteEtat);
  bouton.addEventListener("click", () => changerEtatPlacard(article, etatSuivant(article.etat)));
  return bouton;
}

function afficherRangements(zone) {
  const grille = document.createElement("div");
  grille.classList.add("grille-rangements");
  placard.rangements.forEach((r) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("rangement");
    bouton.style.setProperty("--couleur-rangement", r.couleur);
    const porte = document.createElement("span");
    porte.classList.add("rangement-porte");
    porte.appendChild(creerIcone(r.icone || "archive"));
    const poignee = document.createElement("span");
    poignee.classList.add("rangement-poignee");
    porte.appendChild(poignee);
    const nom = document.createElement("span");
    nom.classList.add("rangement-nom");
    nom.textContent = r.nom;
    const manque = aRacheter(r.id).length;
    const detail = document.createElement("span");
    detail.classList.add("rangement-detail");
    const point = document.createElement("span");
    point.classList.add("point-etat");
    point.classList.toggle("point-manque", manque > 0);
    detail.append(point, manque ? `${manque} à racheter` : "Tout est là");
    bouton.append(porte, nom, detail);
    bouton.addEventListener("click", () => {
      rangementOuvert = r.id;
      afficherPlacard();
    });
    grille.appendChild(bouton);
  });
  zone.appendChild(grille);
  if (modePlacardModifier) zone.appendChild(creerFormRangement());
}

function creerOngletsRangements(zone, rangement) {
  const onglets = document.createElement("div");
  onglets.classList.add("onglets-placard");
  placard.rangements.forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("onglet-placard");
    b.classList.toggle("choisi", r.id === rangement.id);
    b.setAttribute("aria-pressed", r.id === rangement.id);
    b.style.setProperty("--couleur-rangement", r.couleur);
    b.append(majuscule(r.nom.replace(/^Placard\s+/i, "")));
    const manque = aRacheter(r.id).length;
    if (manque) {
      const point = document.createElement("span");
      point.classList.add("point-onglet-placard");
      point.setAttribute("aria-label", `${manque} à racheter`);
      b.appendChild(point);
    }
    b.addEventListener("click", () => {
      rangementOuvert = r.id;
      afficherPlacard();
    });
    onglets.appendChild(b);
  });
  zone.appendChild(onglets);
}

function afficherEtageres(zone, rangement) {
  creerOngletsRangements(zone, rangement);
  const articles = placard.articles.filter((a) => a.rangementId === rangement.id);

  // « Presque fini » : ce qui manque ici, et le chemin vers les courses
  const manque = articles.filter((a) => a.etat !== "la");
  if (manque.length && !modePlacardModifier) {
    const bandeau = document.createElement("div");
    bandeau.classList.add("bandeau-presque-fini");
    const texte = document.createElement("span");
    const fort = document.createElement("strong");
    fort.textContent = "Presque fini : ";
    texte.append(fort, manque.map((a) => a.nom.toLowerCase()).slice(0, 4).join(", ") + (manque.length > 4 ? "…" : ""));
    bandeau.appendChild(texte);
    if (typeof moduleActif !== "function" || moduleActif("courses")) {
      const aller = document.createElement("button");
      aller.type = "button";
      aller.classList.add("lien");
      aller.textContent = "Aux courses ›";
      aller.addEventListener("click", () => afficherEcran("courses"));
      bandeau.appendChild(aller);
    }
    zone.appendChild(bandeau);
  }

  const meuble = document.createElement("div");
  meuble.classList.add("etageres");
  meuble.style.setProperty("--couleur-rangement", rangement.couleur);
  if (articles.length === 0) meuble.appendChild(creerMessageVide("Rien ici pour l'instant."));
  if (modePlacardModifier) {
    articles.forEach((a) => meuble.appendChild(creerLigneModifier(a)));
  } else {
    // Les étagères (devinées pour l'épicerie), puis une rangée toutes les 4 étiquettes
    const groupes = {};
    articles.forEach((a) => (groupes[etagereDe(a)] = groupes[etagereDe(a)] || []).push(a));
    const noms = Object.keys(groupes);
    const avecTitres = noms.length > 1;
    [...ETAGERES_DEVINEES.map(([n]) => n), "Le reste", ...noms].filter((n, i, t) => groupes[n] && t.indexOf(n) === i).forEach((nom) => {
      if (avecTitres) {
        const t = document.createElement("p");
        t.classList.add("titre-etagere");
        t.textContent = nom;
        meuble.appendChild(t);
      }
      const liste = groupes[nom];
      for (let i = 0; i < liste.length; i += 4) {
        const etagere = document.createElement("div");
        etagere.classList.add("etagere");
        liste.slice(i, i + 4).forEach((a) => etagere.appendChild(creerPot(a, rangement)));
        meuble.appendChild(etagere);
      }
    });
  }
  zone.appendChild(meuble);
  if (!modePlacardModifier) {
    const aide = document.createElement("p");
    aide.classList.add("sous-titre", "petit", "aide-placard");
    aide.textContent = "Touche un pot pour dire où tu en es. Ce qui manque part tout seul dans les courses.";
    zone.appendChild(aide);
  } else {
    zone.appendChild(creerFormArticle(rangement.id));
    zone.appendChild(creerModifierRangement(rangement));
    zone.appendChild(creerFormRangement());
  }
  if (rangement.id === "congel" || /cong[eé]l/i.test(rangement.nom)) zone.appendChild(creerPlatsPrets());
}

// ---------- 4. La vue liste ----------

function creerChoixEtat(article) {
  const zone = document.createElement("div");
  zone.classList.add("choix-etat");
  ETATS_PLACARD.forEach(([code, texte]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add(`choix-etat-${code}`);
    bouton.classList.toggle("choisi", article.etat === code);
    bouton.textContent = texte;
    bouton.addEventListener("click", () => changerEtatPlacard(article, code));
    zone.appendChild(bouton);
  });
  return zone;
}

function afficherListePlacard(zone) {
  placard.rangements.forEach((r) => {
    const section = document.createElement("details");
    section.classList.add("chapitre-carnet");
    section.open = true;
    const titre = document.createElement("summary");
    const nom = document.createElement("span");
    nom.textContent = r.nom;
    const nombre = document.createElement("span");
    nombre.classList.add("chapitre-nombre");
    const manque = aRacheter(r.id).length;
    nombre.textContent = manque ? `${manque} à racheter` : "tout est là";
    titre.append(nom, nombre);
    const carte = document.createElement("div");
    carte.classList.add("carte");
    placard.articles
      .filter((a) => a.rangementId === r.id)
      .forEach((a) => {
        if (modePlacardModifier) {
          carte.appendChild(creerLigneModifier(a));
          return;
        }
        const ligne = document.createElement("div");
        ligne.classList.add("ligne-placard");
        const texte = document.createElement("span");
        texte.textContent = a.nom;
        ligne.append(texte, creerChoixEtat(a));
        carte.appendChild(ligne);
      });
    if (modePlacardModifier) carte.appendChild(creerFormArticle(r.id));
    section.append(titre, carte);
    if (r.id === "congel" || /cong[eé]l/i.test(r.nom)) section.appendChild(creerPlatsPrets());
    zone.appendChild(section);
  });
  if (modePlacardModifier) zone.appendChild(creerFormRangement());
}

// ---------- 5. Modifier ----------

// Une ligne pour renommer (et retirer) un article
function creerLigneModifier(article) {
  const ligne = document.createElement("div");
  ligne.classList.add("ligne-modifier-placard");
  const champ = document.createElement("input");
  champ.type = "text";
  champ.classList.add("champ-note");
  champ.value = article.nom;
  champ.maxLength = 40;
  champ.setAttribute("aria-label", "Nom de l'article");
  champ.addEventListener("change", () => {
    article.nom = champ.value.trim() || article.nom;
    sauvegarderPlacard();
  });
  const forme = document.createElement("select");
  forme.classList.add("champ-note");
  forme.setAttribute("aria-label", "Forme");
  [["bocal", "Bocal"], ["boite", "Boîte"], ["bouteille", "Bouteille"]].forEach(([code, texte]) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = texte;
    forme.appendChild(option);
  });
  forme.value = article.forme || "bocal";
  forme.addEventListener("change", () => {
    article.forme = forme.value;
    sauvegarderPlacard();
  });
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("bouton-supprimer");
  retirer.setAttribute("aria-label", `Retirer ${article.nom}`);
  retirer.appendChild(creerIcone("x"));
  retirer.addEventListener("click", () =>
    agirAvecAnnuler({
      tiroir: placard,
      message: `« ${article.nom} » retiré du placard`,
      action: () => {
        placard.articles = placard.articles.filter((a) => a.id !== article.id);
      },
      apres: () => {
        sauvegarderPlacard();
        afficherPlacard();
      },
    }),
  );
  ligne.append(champ, forme, retirer);
  return ligne;
}

function creerFormArticle(rangementId) {
  const form = document.createElement("form");
  form.classList.add("form-article-ligne", "form-placard");
  const champ = document.createElement("input");
  champ.type = "text";
  champ.classList.add("champ-note");
  champ.placeholder = "Ajouter un article";
  champ.maxLength = 40;
  champ.required = true;
  const bouton = document.createElement("button");
  bouton.type = "submit";
  bouton.classList.add("bouton-rond", "bouton-rond-plein");
  bouton.setAttribute("aria-label", "Ajouter");
  bouton.appendChild(creerIcone("plus"));
  form.append(champ, bouton);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nom = champ.value.trim();
    if (!nom) return;
    placard.articles.push({ id: String(nouvelId()), nom: majuscule(nom), rangementId, forme: "bocal", etat: "la" });
    sauvegarderPlacard();
    afficherPlacard();
    montrerPetitMessage("Ajouté au placard 🌱");
  });
  return form;
}

const COULEURS_RANGEMENT = ["#D98B6A", "#A9C8D8", "#BFD6E2", "#9DBB9F", "#E8C66A", "#D7B8D6", "#E6A9A0"];

function creerModifierRangement(rangement) {
  const zone = document.createElement("div");
  zone.classList.add("modifier-rangement");
  const etiquette = document.createElement("p");
  etiquette.classList.add("etiquette");
  etiquette.textContent = "Ce rangement";
  const nom = document.createElement("input");
  nom.type = "text";
  nom.classList.add("champ-note");
  nom.value = rangement.nom;
  nom.maxLength = 30;
  nom.setAttribute("aria-label", "Nom du rangement");
  nom.addEventListener("change", () => {
    rangement.nom = nom.value.trim() || rangement.nom;
    sauvegarderPlacard();
    afficherPlacard();
  });
  const couleurs = document.createElement("div");
  couleurs.classList.add("couleurs-rangement");
  COULEURS_RANGEMENT.forEach((couleur) => {
    const pastille = document.createElement("button");
    pastille.type = "button";
    pastille.classList.add("pastille-couleur");
    pastille.classList.toggle("choisie", rangement.couleur === couleur);
    pastille.style.background = couleur;
    pastille.setAttribute("aria-label", "Choisir cette couleur");
    pastille.addEventListener("click", () => {
      rangement.couleur = couleur;
      sauvegarderPlacard();
      afficherPlacard();
    });
    couleurs.appendChild(pastille);
  });
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("lien", "lien-vider-repas");
  retirer.textContent = "Retirer ce rangement et ce qu'il contient";
  retirer.addEventListener("click", () => {
    rangementOuvert = null;
    agirAvecAnnuler({
      tiroir: placard,
      message: `« ${rangement.nom} » retiré`,
      action: () => {
        placard.rangements = placard.rangements.filter((r) => r.id !== rangement.id);
        placard.articles = placard.articles.filter((a) => a.rangementId !== rangement.id);
      },
      apres: () => {
        sauvegarderPlacard();
        afficherPlacard();
      },
    });
  });
  zone.append(etiquette, nom, couleurs, retirer);
  return zone;
}

function creerFormRangement() {
  const form = document.createElement("form");
  form.classList.add("form-article-ligne", "form-placard");
  const champ = document.createElement("input");
  champ.type = "text";
  champ.classList.add("champ-note");
  champ.placeholder = "Nouveau rangement (ex. Cellier)";
  champ.maxLength = 30;
  champ.required = true;
  const bouton = document.createElement("button");
  bouton.type = "submit";
  bouton.classList.add("bouton-rond", "bouton-rond-plein");
  bouton.setAttribute("aria-label", "Ajouter un rangement");
  bouton.appendChild(creerIcone("plus"));
  form.append(champ, bouton);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nom = champ.value.trim();
    if (!nom) return;
    placard.rangements.push({
      id: String(nouvelId()),
      nom: majuscule(nom),
      couleur: COULEURS_RANGEMENT[placard.rangements.length % COULEURS_RANGEMENT.length],
      icone: "archive",
    });
    sauvegarderPlacard();
    afficherPlacard();
  });
  return form;
}

// ---------- 6. Les plats prêts au congélateur ----------

function creerPlatsPrets() {
  const bloc = document.createElement("section");
  bloc.classList.add("carte", "plats-prets");
  const titre = document.createElement("h3");
  titre.textContent = "Plats prêts";
  bloc.appendChild(titre);
  if (placard.plats.length === 0) {
    const vide = document.createElement("p");
    vide.classList.add("sous-titre", "petit");
    vide.textContent = "Quand tu congèles des portions d'avance, note-les ici : elles te seront proposées dans les repas.";
    bloc.appendChild(vide);
  }
  placard.plats.forEach((plat) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-placard");
    const texte = document.createElement("span");
    texte.classList.add("plat-pret-texte");
    const nom = document.createElement("strong");
    nom.textContent = plat.nom;
    const detail = document.createElement("span");
    detail.classList.add("sous-titre", "petit");
    detail.textContent = `${plat.portions} portion${plat.portions > 1 ? "s" : ""} · depuis le ${formaterDate(plat.date, false)}`;
    texte.append(nom, detail);
    const sortir = document.createElement("button");
    sortir.type = "button";
    sortir.classList.add("bouton-demain");
    sortir.textContent = "Sortir 1";
    sortir.addEventListener("click", () => sortirUnePortion(plat));
    ligne.append(texte, sortir);
    bloc.appendChild(ligne);
  });
  const form = document.createElement("form");
  form.classList.add("form-plat-pret");
  const nom = document.createElement("input");
  nom.type = "text";
  nom.classList.add("champ-note");
  nom.placeholder = "Ex. : lentilles aux saucisses";
  nom.maxLength = 60;
  nom.required = true;
  const portions = document.createElement("input");
  portions.type = "number";
  portions.inputMode = "numeric";
  portions.min = "1";
  portions.value = "2";
  portions.classList.add("champ-note", "champ-court");
  portions.setAttribute("aria-label", "Portions");
  const ajouter = document.createElement("button");
  ajouter.type = "submit";
  ajouter.classList.add("bouton-rond", "bouton-rond-plein");
  ajouter.setAttribute("aria-label", "Ajouter ce plat");
  ajouter.appendChild(creerIcone("plus"));
  form.append(nom, portions, ajouter);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!nom.value.trim()) return;
    placard.plats.push({
      id: String(nouvelId()),
      nom: majuscule(nom.value.trim()),
      portions: Math.max(1, Number(portions.value) || 1),
      date: aujourdhuiEnTexte(),
    });
    sauvegarderPlacard();
    afficherPlacard();
    montrerPetitMessage("Rangé au congélateur ❄");
  });
  bloc.appendChild(form);
  return bloc;
}

function sortirUnePortion(plat) {
  agirAvecAnnuler({
    tiroir: placard,
    message: plat.portions > 1 ? `Une portion sortie, il en reste ${plat.portions - 1}` : `Dernière portion de « ${plat.nom} » sortie`,
    action: () => {
      const p = placard.plats.find((x) => x.id === plat.id);
      p.portions -= 1;
      if (p.portions <= 0) placard.plats = placard.plats.filter((x) => x.id !== plat.id);
    },
    apres: () => {
      sauvegarderPlacard();
      afficherPlacard();
    },
  });
}

// ---------- 7. Ce que les autres modules demandent au placard ----------

// Un ingrédient de recette bien au placard (« Il y en a ») : on ne l'ajoute pas aux courses.
// « Bientôt fini » ou « Plus là » : le plat en a besoin, il remonte dans les courses urgentes.
function auPlacard(nomIngredient) {
  if (!moduleActif("placard")) return false;
  const cle = cleIngredient(nomIngredient);
  return placard.articles.some((a) => {
    if (a.etat !== "la") return false;
    const sienne = cleIngredient(a.nom);
    return sienne === cle || cle.startsWith(`${sienne} `);
  });
}

// ---------- Tout afficher ----------

function afficherPlacard() {
  synchroniserAvecCourses();
  const zone = document.getElementById("contenu-placard");
  zone.replaceChildren();
  const oublies = proposerDeRetirer();
  if (oublies) zone.appendChild(oublies);
  document.querySelectorAll("[data-vue-placard]").forEach((b) => b.classList.toggle("choisie", b.dataset.vuePlacard === placard.vue));
  const bouton = document.getElementById("modifier-placard");
  bouton.textContent = modePlacardModifier ? "Terminé" : "Modifier";
  const total = aRacheter().length;
  const resume = total ? `${total} chose${total > 1 ? "s" : ""} à racheter` : "Tout est là 🌱";
  document.getElementById("placard-resume").textContent = resume;
  document.getElementById("foyer-placard-resume").textContent = total ? resume : "Ce qu'il y a, ce qui manque";
  const rangement = (rangementOuvert && rangementDe(rangementOuvert)) || placard.rangements[0];
  document.querySelector(".legende-placard")?.toggleAttribute("hidden", placard.vue !== "liste");
  if (placard.vue === "liste") afficherListePlacard(zone);
  else if (rangement) afficherEtageres(zone, rangement);
  else afficherRangements(zone);
}

// ---------- 8. Le placard qui suit ta vraie vie ----------
// a) Depuis quand un article manque : s'il n'est pas racheté depuis longtemps,
//    on propose (gentiment) de ne plus le suivre.
// b) Après les courses : ce que tu as acheté et qui n'est pas suivi, tu peux l'ajouter.

const JOURS_AVANT_DE_PROPOSER = 60;

function noterDepuisQuand(article) {
  if (article.etat === "la") delete article.manqueDepuis;
  else if (!article.manqueDepuis) article.manqueDepuis = aujourdhuiEnTexte();
}
// Les articles qui manquaient déjà avant la v70 : on commence à compter aujourd'hui
placard.articles.forEach((a) => a.etat !== "la" && !a.manqueDepuis && (a.manqueDepuis = aujourdhuiEnTexte()));

function articlesOublies() {
  const limite = ajouterJours(aujourdhuiEnTexte(), -JOURS_AVANT_DE_PROPOSER);
  return placard.articles.filter((a) => a.etat !== "la" && a.manqueDepuis && a.manqueDepuis <= limite);
}

function proposerDeRetirer() {
  const oublies = articlesOublies().slice(0, 3);
  if (!oublies.length || modePlacardModifier) return null;
  const carte = document.createElement("div");
  carte.classList.add("carte", "carte-oublies");
  const titre = document.createElement("p");
  titre.innerHTML = "<strong>Ça fait un moment…</strong>";
  const texte = document.createElement("p");
  texte.classList.add("sous-titre", "petit");
  texte.textContent = "Ces articles ne sont plus là depuis plus de deux mois. Tu veux toujours les suivre ?";
  carte.append(titre, texte);
  oublies.forEach((article) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-oubli");
    const nom = document.createElement("span");
    nom.textContent = article.nom;
    const garder = document.createElement("button");
    garder.type = "button";
    garder.classList.add("lien", "lien-petit");
    garder.textContent = "Je le garde";
    garder.addEventListener("click", () => {
      article.manqueDepuis = aujourdhuiEnTexte(); // on en reparle dans deux mois
      sauvegarderPlacard();
      afficherPlacard();
    });
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("bouton-demain", "bouton-petit");
    retirer.textContent = "Ne plus suivre";
    retirer.addEventListener("click", () =>
      agirAvecAnnuler({
        tiroir: placard,
        message: `${article.nom} n'est plus suivi`,
        action: () => {
          placard.articles = placard.articles.filter((a) => a.id !== article.id);
          // et il quitte la liste de courses s'il n'y était que pour le placard
          if (typeof courses !== "undefined") {
            courses.articles = courses.articles.filter((c) => !(c.placardId === article.id && c.source === "placard" && !c.coche));
            sauvegarderCourses();
          }
        },
        apres: () => {
          sauvegarderPlacard();
          afficherPlacard();
          if (typeof afficherCourses === "function") afficherCourses();
        },
      }),
    );
    ligne.append(nom, garder, retirer);
    carte.appendChild(ligne);
  });
  return carte;
}

// Le rangement le plus probable, d'après le rayon des courses
function rangementPourLeRayon(nomRayon) {
  const choix =
    { "Frais & crèmerie": "frigo", Surgelés: "congel", Entretien: "entretien", Hygiène: "entretien" }[nomRayon] || "epicerie";
  return (rangementDe(choix) || placard.rangements[0]).id;
}

// Appelé par « J'ai fini mes courses » (courses.js) avec ce qui était dans le panier
function proposerAuPlacard(achetes) {
  const zone = document.getElementById("fin-courses-placard");
  if (!zone || !moduleActif("placard")) return;
  const nouveaux = achetes.filter(
    (c) => !placard.articles.some((a) => a.id === c.placardId || cleIngredient(a.nom) === cleIngredient(c.nom)),
  );
  // un même nom une seule fois
  const vus = new Set();
  const liste = nouveaux.filter((c) => !vus.has(cleIngredient(c.nom)) && vus.add(cleIngredient(c.nom)));
  if (!liste.length) {
    zone.hidden = true;
    return;
  }
  const cases = document.getElementById("liste-fin-courses-placard");
  cases.replaceChildren();
  liste.forEach((c) => {
    const ligne = document.createElement("label");
    ligne.classList.add("reglage-case", "ligne-suivre");
    const caseACocher = document.createElement("input");
    caseACocher.type = "checkbox";
    caseACocher.value = c.nom;
    caseACocher.dataset.rangement = rangementPourLeRayon(rayonDe(c.rayonId).nom);
    ligne.append(caseACocher, majuscule(c.nom));
    cases.appendChild(ligne);
  });
  zone.hidden = false;
}

document.getElementById("fin-courses-placard-non").addEventListener("click", () => {
  document.getElementById("fin-courses-placard").hidden = true;
});
document.getElementById("fin-courses-placard-oui").addEventListener("click", () => {
  const coches = [...document.querySelectorAll("#liste-fin-courses-placard input:checked")];
  coches.forEach((c) =>
    placard.articles.push({ id: String(nouvelId()), nom: majuscule(c.value), rangementId: c.dataset.rangement, forme: "bocal", etat: "la" }),
  );
  document.getElementById("fin-courses-placard").hidden = true;
  if (!coches.length) return;
  sauvegarderPlacard();
  afficherPlacard();
  montrerPetitMessage(coches.length > 1 ? `${coches.length} articles suivis au placard 🌱` : "Suivi au placard 🌱");
});

mettreAJourPlacardFamille();
afficherPlacard();
// Une petite nouvelle pour les placards déjà installés (pas au tout premier lancement)
if (nouvellesBases > 0 && placard.articles.length > nouvellesBases) {
  window.addEventListener("load", () => montrerPetitMessage(`${nouvellesBases} nouveaux basiques dans ton placard 🌱`));
}
