// =====================================================
// Mes livres : les quatre onglets de la page, et la carte de l'accueil
//   1. En cours : mes lectures du moment, ma pile du mois, un jeu épinglé
//   2. Bibliothèque : la recherche, les listes en pastilles, les filtres,
//      les couvertures rangées par mois (ou en liste)
//   3. Jeux : roulette, bingo, cimetière
//   4. Mon année : mes chiffres, les livres par mois, mes genres, mes jours lus
//   5. La carte « Mes livres » de l'accueil
// =====================================================

// ---------- 1. En cours ----------

function afficherOngletEnCours(zone) {
  const sansCouverture = livres.liste.filter((l) => !l.couvertureId && !l.couvertureUrl && !l.couvertureCherchee);
  if (sansCouverture.length >= 3 || couverturesEnCours) zone.appendChild(creerCarteCouvertures(sansCouverture));

  zone.appendChild(titreSectionLivres(TL.enCeMoment, lienSection("＋ Un livre", () => ouvrirAjoutLivre())));
  const enCours = livres.liste.filter((l) => l.statut === "encours");
  if (!enCours.length) zone.appendChild(carteVideLivres(TL.rienEnCours));
  enCours.forEach((livre) => zone.appendChild(creerCarteEnCours(livre)));

  const pile = livres.liste.filter((l) => l.statut === "pile");
  zone.appendChild(titreSectionLivres(TL.pileDuMois(nomDuMois(moisEnCours())), lienSection(`toute ma pile (${pile.length}) ›`, () => ouvrirListeBiblio("pile"))));
  const jeu = jeuEpingle();
  zone.appendChild(creerRangeePileMois(jeu !== "roulette"));

  if (jeu === "bingo") zone.appendChild(creerCarteBingoEpingle());
  if (jeu === "roulette") zone.appendChild(creerCarteJeu("dices", "La roulette", pile.length ? `Tirer mon prochain livre dans ma pile (${pile.length})` : "Ta pile est vide pour l'instant", "jeu-roulette", () => ouvrirRoulette()));
}

// Le jeu épinglé : celui des réglages, s'il est possible
function jeuEpingle() {
  const choix = livres.reglages.jeuEpingle;
  if (choix === "aucun") return "";
  if (choix === "bingo" && livres.reglages.bingo !== false && typeof grilleBingo === "function") return "bingo";
  return livres.liste.some((l) => l.statut === "pile") ? "roulette" : "";
}

// Une carte de jeu : une icône, un titre, une ligne, et on y va
function creerCarteJeu(icone, titre, texte, classe, quandOnTouche) {
  const b = document.createElement("button");
  b.type = "button";
  b.classList.add("carte-jeu-livres", classe);
  const pastille = document.createElement("span");
  pastille.classList.add("icone-jeu-livres");
  pastille.appendChild(creerIcone(icone));
  const t = document.createElement("span");
  t.classList.add("texte-jeu-livres");
  const fort = document.createElement("strong");
  fort.textContent = titre;
  const sous = document.createElement("span");
  sous.classList.add("sous-titre", "petit");
  sous.textContent = texte;
  t.append(fort, sous);
  b.append(pastille, t, creerIcone("chevron-right"));
  b.addEventListener("click", quandOnTouche);
  return b;
}

// Le bingo épinglé : la grille en petit, et la case que mon livre en cours pourrait cocher
function creerCarteBingoEpingle() {
  const g = grilleBingo(anneeBingo());
  const nb = Object.keys(g.coches).length;
  const lignes = lignesBingo(g);
  // La case que mes lectures en cours pourraient cocher
  let suggestion = null;
  livres.liste
    .filter((l) => l.statut === "encours")
    .some((l) => {
      const cases = casesPourLeLivre(l, anneeBingo());
      if (cases.length) suggestion = { livre: l, ...cases[0] };
      return !!suggestion;
    });
  // La ligne la plus proche d'être finie
  const coche = (i) => i === 12 || g.coches[i] !== undefined;
  const toutes = [];
  for (let r = 0; r < 5; r++) toutes.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
  for (let c = 0; c < 5; c++) toutes.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
  toutes.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  const manque = Math.min(...toutes.map((l) => l.filter((i) => !coche(i)).length).filter((n) => n > 0), 99);

  const b = document.createElement("button");
  b.type = "button";
  b.classList.add("carte-jeu-livres", "jeu-bingo", "bingo-epingle");
  const grille = document.createElement("span");
  grille.classList.add("mini-bingo");
  grille.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 25; i++) {
    const c = document.createElement("span");
    if (i === 12) c.classList.add("libre");
    else if (g.coches[i] !== undefined) c.classList.add("cochee");
    if (suggestion && suggestion.i === i) c.classList.add("prochaine");
    grille.appendChild(c);
  }
  const t = document.createElement("span");
  t.classList.add("texte-jeu-livres");
  const etiquette = document.createElement("span");
  etiquette.classList.add("etiquette-jeu-livres");
  etiquette.textContent = `Bingo ${anneeBingo()} · ${nb} / 24`;
  const fort = document.createElement("strong");
  fort.textContent =
    manque === 1 ? (lignes.length ? "Plus qu'une case pour une nouvelle ligne !" : "Plus qu'une case pour ta 1re ligne !")
    : lignes.length ? `${lignes.length} ligne${lignes.length > 1 ? "s" : ""} ✦`
    : nb ? `${nb} case${nb > 1 ? "s" : ""} cochée${nb > 1 ? "s" : ""}` : "Ta grille t'attend";
  const sous = document.createElement("span");
  sous.classList.add("sous-titre", "petit");
  sous.textContent = suggestion ? `« ${suggestion.texte} » : ${suggestion.livre.titre} pourra la cocher ✦` : "Touche pour voir ta grille";
  t.append(etiquette, fort, sous);
  b.append(grille, t, creerIcone("chevron-right"));
  b.addEventListener("click", () => {
    bingoOuvert = "";
    ouvrirListeLivres("bingo");
  });
  return b;
}

// ---------- 2. Bibliothèque ----------

let listeBiblio = "lus";
const filtresBiblio = { annee: "", format: "", etoiles: "", categorie: "", genre: "", auteur: "", langue: "", trope: "", tri: "" };

function ouvrirListeBiblio(code) {
  ongletLivres = "biblio";
  listeBiblio = code;
  rechercheBibliotheque = "";
  afficherLivres();
  window.scrollTo(0, 0);
}

function afficherOngletBibliotheque(zone) {
  const compte = (s) => livres.liste.filter((l) => l.statut === s).length;
  const cimetiere = livres.reglages.cimetiere !== false;
  const listes = [
    ["lus", "Lus", compte("lu")],
    ["pile", "Ma pile", compte("pile")],
    ["pause", "En pause", compte("pause")],
    ["sagas", "Sagas", typeof sagasEnCours === "function" ? sagasEnCours().length : 0],
    ["collections", "Collections", null],
    ["abandon", cimetiere ? "Cimetière" : "Laissés de côté", compte("abandon")],
    ...(compte("preco") ? [["preco", "Précommandés", compte("preco")]] : []),
  ];

  // La recherche : seuls les résultats se redessinent, le champ garde la main
  const champ = document.createElement("input");
  champ.type = "search";
  champ.classList.add("champ-note", "recherche-biblio");
  champ.placeholder = "Titre, auteur·ice, saga…";
  champ.setAttribute("aria-label", "Chercher dans ma bibliothèque");
  champ.value = rechercheBibliotheque;
  zone.appendChild(champ);

  const haut = document.createElement("div");
  haut.classList.add("haut-biblio");
  const pastilles = document.createElement("div");
  pastilles.classList.add("defile-biblio", "pastilles-biblio");
  listes.forEach(([code, nom, n]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("pastille-bibliotheque");
    b.classList.toggle("choisie", code === listeBiblio);
    b.setAttribute("aria-pressed", code === listeBiblio);
    b.dataset.listeBiblio = code;
    b.append(nom);
    if (n) {
      const nombre = document.createElement("span");
      nombre.classList.add("nombre-bibliotheque");
      nombre.textContent = n;
      b.appendChild(nombre);
    }
    b.addEventListener("click", () => {
      // Le cimetière garde sa page de nuit
      if (code === "abandon" && cimetiere) return ouvrirListeLivres("abandon");
      listeBiblio = code;
      afficherLivres();
    });
    pastilles.appendChild(b);
  });
  haut.appendChild(pastilles);
  // Un filtre change : on redessine les filtres (pour « Effacer ») et les livres, en gardant la ligne là où elle défilait
  let filtres = null;
  const quandFiltreChange = () => {
    const defile = filtres ? filtres.scrollLeft : 0;
    const nouveaux = creerFiltresBiblio(quandFiltreChange);
    if (filtres && nouveaux) {
      filtres.replaceWith(nouveaux);
      nouveaux.scrollLeft = defile;
    }
    filtres = nouveaux;
    dessinerVue();
    if (window.lucide) lucide.createIcons();
  };
  filtres = creerFiltresBiblio(quandFiltreChange);
  if (filtres) haut.appendChild(filtres);
  zone.appendChild(haut);

  const vue = document.createElement("div");
  vue.classList.add("vue-biblio");
  zone.appendChild(vue);

  const dessinerVue = () => {
    vue.replaceChildren();
    const texte = simplifierTexteLivre(rechercheBibliotheque);
    haut.hidden = texte.length >= 2;
    if (texte.length >= 2) {
      const trouves = livres.liste.filter((l) => simplifierTexteLivre(`${l.titre} ${l.auteur} ${l.saga ? l.saga.nom : ""}`).includes(texte));
      const p = document.createElement("p");
      p.classList.add("sous-titre", "petit");
      p.textContent = trouves.length ? `${trouves.length} livre${trouves.length > 1 ? "s" : ""} trouvé${trouves.length > 1 ? "s" : ""}` : "";
      vue.appendChild(p);
      if (!trouves.length) {
        const vide = carteVideLivres("Pas dans ta bibliothèque.");
        vide.appendChild(creerBoutonLivre("L'ajouter", true, () => ouvrirAjoutLivre()));
        vue.appendChild(vide);
      }
      vue.appendChild(creerVueLivres(trouves));
    } else {
      dessinerListeBiblio(vue);
    }
    if (window.lucide) lucide.createIcons();
  };
  champ.addEventListener("input", () => {
    rechercheBibliotheque = champ.value;
    dessinerVue();
  });
  dessinerVue();
}

// Les livres d'une liste, filtres appliqués
function livresDeLaListeBiblio() {
  const statut = { lus: "lu", pile: "pile", pause: "pause", abandon: "abandon", preco: "preco" }[listeBiblio];
  let liste = livres.liste.filter((l) => l.statut === statut);
  const fin = (l) => (lectureEnCours(l) && lectureEnCours(l).fin) || "";
  if (filtresBiblio.format) liste = liste.filter((l) => l.format === filtresBiblio.format || (l.formats || []).includes(filtresBiblio.format));
  const memeTexte = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
  if (filtresBiblio.genre) liste = liste.filter((l) => (l.genres || []).some((g) => memeTexte(g, filtresBiblio.genre)));
  if (filtresBiblio.auteur) liste = liste.filter((l) => String(l.auteur || "").split(",").some((a) => memeTexte(a, filtresBiblio.auteur)));
  if (filtresBiblio.langue) liste = liste.filter((l) => memeTexte(l.langue, filtresBiblio.langue));
  if (filtresBiblio.trope) liste = liste.filter((l) => l.fiche && (l.fiche.tropes || []).some((t) => memeTexte(t, filtresBiblio.trope)));
  if (filtresBiblio.categorie) liste = liste.filter((l) => categorieLivre(l) === filtresBiblio.categorie);
  if (filtresBiblio.annee && (listeBiblio === "lus" || listeBiblio === "abandon")) liste = liste.filter((l) => fin(l).startsWith(filtresBiblio.annee));
  if (filtresBiblio.etoiles && listeBiblio === "lus") {
    const min = Number(filtresBiblio.etoiles);
    liste = liste.filter((l) => (l.fiche && l.fiche.etoiles ? l.fiche.etoiles : 0) >= min && (min < 5 || l.fiche.etoiles === 5));
  }
  if (listeBiblio === "lus" || listeBiblio === "abandon") liste.sort((a, b) => fin(b).localeCompare(fin(a)));
  if (listeBiblio === "preco") liste.sort((a, b) => (a.dateSortie || "9").localeCompare(b.dateSortie || "9"));
  if (listeBiblio === "pile") {
    const mois = moisEnCours();
    liste.sort((a, b) => (b.pileMois === mois) - (a.pileMois === mois) || a.ajoute.localeCompare(b.ajoute));
  }
  // Trier autrement, si on veut
  const tri = filtresBiblio.tri;
  const etoiles = (l) => (l.fiche && l.fiche.etoiles) || 0;
  const pages = (l) => (l.totaux && l.totaux.pages) || (l.suivi === "pages" ? l.total : 0) || 0;
  if (tri === "titre") liste.sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
  if (tri === "auteur") liste.sort((a, b) => String(a.auteur || "~").localeCompare(String(b.auteur || "~"), "fr") || a.titre.localeCompare(b.titre, "fr"));
  if (tri === "etoiles") liste.sort((a, b) => etoiles(b) - etoiles(a));
  if (tri === "pages-") liste.sort((a, b) => (pages(a) || 99999) - (pages(b) || 99999));
  if (tri === "pages+") liste.sort((a, b) => pages(b) - pages(a));
  if (tri === "ajout") liste.sort((a, b) => String(b.ajoute || "").localeCompare(String(a.ajoute || "")));
  return liste;
}

// Les filtres (année, format, étoiles) et grille / liste, sur une ligne qui défile
function creerFiltresBiblio(quandCaChange) {
  if (!["lus", "pile", "pause", "abandon", "preco"].includes(listeBiblio)) return null;
  const ligne = document.createElement("div");
  ligne.classList.add("defile-biblio", "filtres-biblio");
  const menu = (cle, nom, options) => {
    const select = document.createElement("select");
    select.classList.add("filtre-biblio");
    select.classList.toggle("actif", !!filtresBiblio[cle]);
    select.setAttribute("aria-label", nom);
    options.forEach(([v, t]) => {
      const o = document.createElement("option");
      o.value = v;
      o.textContent = t;
      o.selected = filtresBiblio[cle] === v;
      select.appendChild(o);
    });
    select.addEventListener("change", () => {
      filtresBiblio[cle] = select.value;
      select.classList.toggle("actif", !!select.value);
      quandCaChange();
    });
    ligne.appendChild(select);
  };
  if (listeBiblio === "lus" || listeBiblio === "abandon") {
    const annees = [...new Set(livres.liste.filter((l) => l.statut === (listeBiblio === "lus" ? "lu" : "abandon")).map((l) => ((lectureEnCours(l) && lectureEnCours(l).fin) || "").slice(0, 4)).filter(Boolean))].sort().reverse();
    menu("annee", "Année", [["", "Toutes les années"], ...annees.map((a) => [a, a])]);
  }
  // Les valeurs proposées viennent de tes livres de cette liste (les plus fréquentes d'abord)
  const statut = { lus: "lu", pile: "pile", pause: "pause", abandon: "abandon", preco: "preco" }[listeBiblio];
  const ceuxLa = livres.liste.filter((l) => l.statut === statut);
  const valeurs = (extraire) => {
    const compte = new Map();
    ceuxLa.forEach((l) =>
      extraire(l).forEach((v) => {
        const t = String(v || "").trim();
        if (!t) return;
        const cle = t.toLowerCase();
        const deja = compte.get(cle) || { nom: t.charAt(0).toUpperCase() + t.slice(1), n: 0 };
        deja.n += 1;
        compte.set(cle, deja);
      }),
    );
    return [...compte.values()].sort((a, b) => b.n - a.n || a.nom.localeCompare(b.nom, "fr")).map((x) => [x.nom, `${x.nom} (${x.n})`]);
  };
  menu("categorie", "Catégorie", [["", "Romans, mangas, BD"], ...Object.entries(TL.categoriesPluriel)]);
  const genres = valeurs((l) => l.genres || []);
  if (genres.length) menu("genre", "Genre", [["", "Tous les genres"], ...genres]);
  const tropes = valeurs((l) => (l.fiche && l.fiche.tropes) || []);
  if (tropes.length) menu("trope", "Trope", [["", "Tous les tropes"], ...tropes]);
  const auteurs = valeurs((l) => String(l.auteur || "").split(","));
  if (auteurs.length > 1) menu("auteur", "Auteur·ice", [["", "Tous les auteur·ices"], ...auteurs]);
  if (listeBiblio === "lus") menu("etoiles", "Étoiles", [["", "Toutes les étoiles"], ["5", "5 étoiles"], ["4", "4 et plus"], ["3", "3 et plus"]]);
  menu("format", "Format", [["", "Tous les formats"], ...Object.entries(TL.formats)]);
  const langues = valeurs((l) => [l.langue]);
  if (langues.length > 1) menu("langue", "Langue", [["", "Toutes les langues"], ...langues]);
  menu("tri", "Trier", [["", listeBiblio === "lus" ? "Trier : plus récents" : "Trier : par défaut"], ["titre", "Trier : titre A→Z"], ["auteur", "Trier : auteur·ice"], ...(listeBiblio === "lus" ? [["etoiles", "Trier : étoiles"]] : []), ["pages-", "Trier : les plus courts"], ["pages+", "Trier : les plus longs"], ["ajout", "Trier : derniers ajoutés"]]);
  // Effacer d'un coup
  if (["annee", "categorie", "genre", "trope", "auteur", "etoiles", "format", "langue"].some((k) => filtresBiblio[k])) {
    const effacer = document.createElement("button");
    effacer.type = "button";
    effacer.classList.add("effacer-filtres-biblio");
    effacer.textContent = "✕ Effacer les filtres";
    effacer.addEventListener("click", () => {
      Object.keys(filtresBiblio).forEach((k) => k !== "tri" && (filtresBiblio[k] = ""));
      quandCaChange();
    });
    ligne.insertBefore(effacer, ligne.firstChild);
  }

  const vues = document.createElement("span");
  vues.classList.add("choix-vue-biblio");
  [["grille", "layout-grid", "En couvertures"], ["liste", "list", "En liste"]].forEach(([code, icone, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton-vue-biblio");
    b.classList.toggle("choisi", livres.reglages.vueBiblio === code);
    b.setAttribute("aria-label", nom);
    b.setAttribute("aria-pressed", livres.reglages.vueBiblio === code);
    b.appendChild(creerIcone(icone));
    b.addEventListener("click", () => {
      livres.reglages.vueBiblio = code;
      sauvegarderLivres();
      afficherLivres();
    });
    vues.appendChild(b);
  });
  ligne.appendChild(vues);
  return ligne;
}

function dessinerListeBiblio(vue) {
  if (listeBiblio === "sagas") return afficherListeSagas(vue);
  if (listeBiblio === "collections") return afficherListeCollections(vue);
  const liste = livresDeLaListeBiblio();
  const resume = document.createElement("p");
  resume.classList.add("sous-titre", "petit", "resume-biblio");
  resume.textContent = {
    lus: `${liste.length} livre${liste.length > 1 ? "s" : ""} lu${liste.length > 1 ? "s" : ""}`,
    pile: `${liste.length} livre${liste.length > 1 ? "s" : ""} qui t'attendent`,
    pause: "Les jours de pause ne comptent pas dans la durée de lecture.",
    abandon: "Tous les livres ne sont pas faits pour être finis ♡",
    preco: "Ils passent tout seuls dans ta pile le jour de leur sortie.",
  }[listeBiblio];
  vue.appendChild(resume);
  if (listeBiblio === "pile" || listeBiblio === "lus") {
    const ajouter = creerBoutonLivre(listeBiblio === "lus" ? "＋ Un livre déjà lu" : "＋ Un livre", true, () => ouvrirAjoutLivre({ statut: listeBiblio === "lus" ? "lu" : "pile" }));
    ajouter.classList.add("bouton-ajout-liste-livres");
    vue.appendChild(ajouter);
  }
  if (!liste.length) {
    vue.appendChild(carteVideLivres(Object.values(filtresBiblio).some(Boolean) ? "Aucun livre avec ces filtres." : "Rien ici pour l'instant."));
    return;
  }
  // Des groupes : par mois pour les lus, la pile du mois d'abord pour la pile
  const groupes = [];
  const fin = (l) => (lectureEnCours(l) && lectureEnCours(l).fin) || "";
  if (listeBiblio === "lus" || listeBiblio === "abandon") {
    liste.forEach((l) => {
      const cle = fin(l).slice(0, 7);
      let g = groupes.find((x) => x.cle === cle);
      if (!g) groupes.push((g = { cle, nom: cle ? majuscule(texteEnDate(`${cle}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })) : "Date inconnue", livres: [] }));
      g.livres.push(l);
    });
  } else if (listeBiblio === "pile") {
    const mois = moisEnCours();
    const duMois = liste.filter((l) => l.pileMois === mois);
    if (duMois.length) groupes.push({ nom: TL.pileDuMois(nomDuMois(mois)), livres: duMois });
    const reste = liste.filter((l) => l.pileMois !== mois);
    if (reste.length) groupes.push({ nom: duMois.length ? "Le reste de ma pile" : "", livres: reste });
  } else {
    groupes.push({ nom: "", livres: liste });
  }
  groupes.forEach((g) => {
    if (g.nom) {
      const t = document.createElement("p");
      t.classList.add("titre-groupe-biblio");
      t.textContent = `${g.nom} · ${g.livres.length} livre${g.livres.length > 1 ? "s" : ""}`;
      vue.appendChild(t);
    }
    vue.appendChild(creerVueLivres(g.livres));
  });
}

// Des livres en couvertures (ou en liste, selon le choix)
function creerVueLivres(liste) {
  if (livres.reglages.vueBiblio === "liste") {
    const zone = document.createElement("div");
    zone.classList.add("liste-biblio");
    liste.forEach((l) => zone.appendChild(creerLigneLivre(l)));
    return zone;
  }
  const grille = document.createElement("div");
  grille.classList.add("grille-livres");
  liste.forEach((livre) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("livre-grille");
    b.setAttribute("aria-label", `${livre.titre}${livre.auteur ? `, ${livre.auteur}` : ""}`);
    b.appendChild(creerCouverture(livre, "grille"));
    if (livre.statut === "lu" && livre.fiche && livre.fiche.etoiles) b.appendChild(creerEtoilesLivre(livre.fiche.etoiles, null, 12));
    else {
      const detail = {
        pause: texteProgression(livre),
        encours: texteProgression(livre),
        preco: livre.dateSortie ? `sort le ${formaterDate(livre.dateSortie, false)}` : "",
        pile: livre.pileMois === moisEnCours() ? "pile du mois" : "",
      }[livre.statut];
      if (detail) {
        const p = document.createElement("span");
        p.classList.add("detail-livre-grille");
        p.textContent = detail;
        b.appendChild(p);
      }
    }
    b.addEventListener("click", () => ouvrirLivre(livre));
    grille.appendChild(b);
  });
  return grille;
}

// Ouvrir un livre, où qu'il soit
function ouvrirLivre(livre) {
  if (livre.statut === "pile") return ouvrirLivreDeLaPile(livre.id);
  if (livre.statut === "abandon" && livres.reglages.cimetiere !== false) return ouvrirCiGit(livre.id);
  ouvrirFicheLecture(livre.id);
}

// ---------- 3. Jeux ----------

function afficherOngletJeux(zone) {
  const pile = livres.liste.filter((l) => l.statut === "pile").length;
  zone.appendChild(creerCarteJeu("dices", "La roulette", pile ? `Tirer mon prochain livre dans ma pile (${pile})` : "Ta pile est vide pour l'instant", "jeu-roulette", () => ouvrirRoulette()));
  if (livres.reglages.bingo !== false && typeof grilleBingo === "function") zone.appendChild(creerCarteBingoEpingle());
  if (livres.reglages.cimetiere !== false) {
    const n = livres.liste.filter((l) => l.statut === "abandon").length;
    zone.appendChild(creerCarteJeu("ghost", "Le cimetière", n ? `${n} livre${n > 1 ? "s" : ""} en paix` : "Personne ici, pour l'instant", "jeu-cimetiere", () => ouvrirListeLivres("abandon")));
  }
  const p = document.createElement("p");
  p.classList.add("sous-titre", "petit", "centre");
  p.textContent = "Le bingo et le cimetière s'activent dans les réglages.";
  zone.appendChild(p);
}

// ---------- 4. Mon année ----------

let anneeLivres = aujourdhuiEnTexte().slice(0, 4);

function afficherOngletAnnee(zone) {
  const annee = anneeLivres;
  const annees = new Set([aujourdhuiEnTexte().slice(0, 4)]);
  livres.liste.forEach((l) => {
    l.lectures.forEach((x) => x.fin && annees.add(x.fin.slice(0, 4)));
    l.jours.forEach((j) => annees.add(j.slice(0, 4)));
  });
  const liste = [...annees].sort();

  // ‹ 2026 ›
  const entete = document.createElement("div");
  entete.classList.add("entete-annee-livres");
  const fleche = (sens, nom, icone) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton-rond");
    b.setAttribute("aria-label", nom);
    b.appendChild(creerIcone(icone));
    const i = liste.indexOf(annee) + sens;
    b.disabled = i < 0 || i >= liste.length;
    b.addEventListener("click", () => {
      anneeLivres = liste[i];
      moisCalendrierLivres = anneeLivres === aujourdhuiEnTexte().slice(0, 4) ? moisEnCours() : `${anneeLivres}-12`;
      afficherLivres();
    });
    return b;
  };
  const titre = document.createElement("h2");
  titre.textContent = annee;
  entete.append(fleche(-1, "Année précédente", "chevron-left"), titre, fleche(1, "Année suivante", "chevron-right"));
  zone.appendChild(entete);

  // Les lectures finies cette année
  const finies = [];
  livres.liste.forEach((l) => l.lectures.forEach((x) => x.fin && !x.abandonPage && x.fin.startsWith(annee) && finies.push({ livre: l, lecture: x })));
  const lusUniques = new Set(finies.map((f) => f.livre.id));
  const jours = [...tousLesJoursLus()].filter((j) => j.startsWith(annee)).length;
  const pages = finies.reduce((s, f) => s + (f.livre.format !== "audio" && f.livre.suivi === "pages" ? Number(f.livre.total) || 0 : 0), 0);
  const minutes = finies.reduce((s, f) => s + (f.livre.format === "audio" && f.livre.suivi === "minutes" ? Number(f.livre.total) || 0 : 0), 0);
  const abandons = livres.liste.filter((l) => l.lectures.some((x) => x.fin && x.abandonPage && x.fin.startsWith(annee))).length;

  const chiffres = document.createElement("div");
  chiffres.classList.add("chiffres-annee");
  [
    [lusUniques.size, lusUniques.size > 1 ? "livres lus" : "livre lu", "sauge"],
    [jours, jours > 1 ? "jours de lecture" : "jour de lecture", "lavande"],
    [pages.toLocaleString("fr-FR"), "pages", "miel"],
    [minutes ? `${Math.round(minutes / 60)} h` : "0 h", "d'audiobook", "pervenche"],
  ].forEach(([n, t, c]) => {
    const tuile = document.createElement("div");
    tuile.classList.add("chiffre-annee", `chiffre-${c}`);
    const fort = document.createElement("strong");
    fort.textContent = n;
    const s = document.createElement("span");
    s.textContent = t;
    tuile.append(fort, s);
    chiffres.appendChild(tuile);
  });
  zone.appendChild(chiffres);
  if (abandons) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit", "centre");
    p.textContent = `et ${abandons} laissé${abandons > 1 ? "s" : ""} de côté, sans regret ♡`;
    zone.appendChild(p);
  }

  // Les livres finis par mois
  const parMois = Array(12).fill(0);
  finies.forEach((f) => parMois[Number(f.lecture.fin.slice(5, 7)) - 1]++);
  const max = Math.max(1, ...parMois);
  const carteMois = document.createElement("article");
  carteMois.classList.add("carte", "carte-mois-livres");
  const e1 = document.createElement("p");
  e1.classList.add("etiquette");
  e1.textContent = "Livres finis par mois";
  const barres = document.createElement("div");
  barres.classList.add("barres-mois-livres");
  const moisActuel = aujourdhuiEnTexte().slice(0, 7);
  parMois.forEach((n, i) => {
    const col = document.createElement("div");
    col.classList.add("colonne-mois-livres");
    const barre = document.createElement("span");
    barre.classList.add("barre-mois-livres");
    barre.classList.toggle("actuel", `${annee}-${String(i + 1).padStart(2, "0")}` === moisActuel);
    barre.style.height = `${(n / max) * 100}%`;
    barre.title = `${n}`;
    const nombre = document.createElement("span");
    nombre.classList.add("nombre-mois-livres");
    nombre.textContent = n || "";
    const lettre = document.createElement("span");
    lettre.classList.add("lettre-mois-livres");
    lettre.textContent = "JFMAMJJASOND"[i];
    col.append(nombre, barre, lettre);
    barres.appendChild(col);
  });
  carteMois.append(e1, barres);
  zone.appendChild(carteMois);

  // Mes genres
  const genres = {};
  finies.forEach((f) => (f.livre.genres || []).forEach((g) => (genres[g] = (genres[g] || 0) + 1)));
  const top = Object.entries(genres).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length) {
    const carte = document.createElement("article");
    carte.classList.add("carte", "carte-genres-livres");
    const e = document.createElement("p");
    e.classList.add("etiquette");
    e.textContent = "Mes genres";
    carte.appendChild(e);
    top.forEach(([g, n]) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-genre-livres");
      const nom = document.createElement("span");
      nom.textContent = g;
      const jauge = document.createElement("span");
      jauge.classList.add("jauge-genre-livres");
      const rempli = document.createElement("span");
      rempli.style.width = `${(n / top[0][1]) * 100}%`;
      jauge.appendChild(rempli);
      const fort = document.createElement("strong");
      fort.textContent = n;
      ligne.append(nom, jauge, fort);
      carte.appendChild(ligne);
    });
    zone.appendChild(carte);
  }

  // Mes coups de cœur (sinon, les mieux notés)
  const vus = [...lusUniques].map((id) => trouverLivre(id)).filter(Boolean);
  let coeurs = vus.filter((l) => l.fiche && l.fiche.coeur);
  if (!coeurs.length) coeurs = vus.filter((l) => l.fiche && l.fiche.etoiles >= 4.5);
  if (coeurs.length) {
    zone.appendChild(titreSectionLivres(coeurs.some((l) => l.fiche.coeur) ? "Mes coups de cœur" : "Mes mieux notés"));
    const rangee = document.createElement("div");
    rangee.classList.add("rangee-pile", "rangee-coeurs");
    coeurs.slice(0, 12).forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("bouton-couverture");
      b.setAttribute("aria-label", l.titre);
      b.appendChild(creerCouverture(l, "petite"));
      b.addEventListener("click", () => ouvrirFicheLecture(l.id));
      rangee.appendChild(b);
    });
    zone.appendChild(rangee);
  }

  // Mes jours de lecture
  zone.appendChild(titreSectionLivres(TL.joursLecture));
  zone.appendChild(creerCalendrierLecture());
}

// ---------- 5. La carte de l'accueil ----------

function afficherCarteLivresAccueil() {
  const carte = document.querySelector('[data-carte="livres"]');
  const zone = document.getElementById("accueil-livres");
  if (!carte || !zone) return;
  zone.replaceChildren();
  const enCours = livres.liste.filter((l) => l.statut === "encours");
  carte.dataset.vide = livres.liste.length ? "false" : "true";
  if (!enCours.length) {
    const p = document.createElement("p");
    p.classList.add("sous-titre");
    p.textContent = "Rien en cours. Ta pile t'attend ♡";
    const b = creerBoutonLivre("Choisir mon prochain livre", false, () => {
      ongletLivres = "encours";
      afficherEcran("livres");
    });
    b.classList.add("bouton-petit");
    zone.append(p, b);
  }
  enCours.slice(0, 3).forEach((livre) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-livre-accueil");
    const ouvrir = document.createElement("button");
    ouvrir.type = "button";
    ouvrir.classList.add("ouvrir-livre-accueil");
    ouvrir.appendChild(creerCouverture(livre, "mini"));
    const texte = document.createElement("span");
    texte.classList.add("carte-livre-texte");
    const t = document.createElement("strong");
    t.textContent = livre.titre;
    const p = document.createElement("span");
    p.classList.add("sous-titre", "petit");
    p.textContent = texteProgression(livre);
    texte.append(t, p);
    if (livre.suivi !== "jailu") {
      const barre = document.createElement("span");
      barre.classList.add("barre-livre");
      const remplie = document.createElement("span");
      remplie.style.width = `${pourcentLivre(livre)}%`;
      barre.appendChild(remplie);
      texte.appendChild(barre);
    }
    ouvrir.appendChild(texte);
    ouvrir.addEventListener("click", () => ouvrirFicheLecture(livre.id));
    const marque = creerBoutonLivre(TL.marquePage, true, () => ouvrirMarquePage(livre.id));
    marque.classList.add("bouton-petit");
    ligne.append(ouvrir, marque);
    zone.appendChild(ligne);
  });
  if (window.lucide) lucide.createIcons();
  if (typeof placerCartesAccueil === "function") placerCartesAccueil();
}

afficherCarteLivresAccueil();
