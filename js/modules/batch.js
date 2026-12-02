// =====================================================
// Batch cooking : cuisiner d'avance, pas à pas
//   1. choisir 2 ou 3 recettes qui se gardent (et le nombre de parts)
//   2. ce qu'il faut : ce qui est au placard (en vert), le reste part aux courses
//   3. cuisiner : une seule session, les recettes mélangées dans le bon ordre
//      (tout préparer d'abord, lancer le plus long, le reste pendant la cuisson)
//   4. ranger : au frigo (proposé dans le planning) ou au congélateur (avec la date)
// La session en cours est gardée dans repas.batch : on peut fermer l'appli et reprendre.
// =====================================================

const ecranBatch = document.getElementById("mode-batch");
const ETAPES_BATCH = ["choisir", "courses", "cuisiner", "ranger"];
let rechercheBatch = "";

// Les plats qui se gardent bien (une idée pour commencer, tout reste possible)
const SE_GARDENT = /curry|chili|lasagne|bolo|soupe|velouté|dahl|dal\b|ragoût|gratin|boulette|hachis|tajine|mijot|sauce|lentille|blanquette|bourguignon|colombo|cari|rougail|parmentier|cake|quiche|pois chiche|haricot|pot-au-feu|potée|couscous|riz cantonais|cannelloni|moussaka|ratatouille/i;
const MOTS_PREPARER = /\b(coupe|couper|coupez|émince|émincer|éminces|épluche|éplucher|épluchez|râpe|râper|râpez|hache|hacher|hachez|lave|laver|rince|rincer|découpe|détaille|tranche|trancher|cisèle|ciseler|presse|zeste|égoutte|égoutter|pèle|peler|dénoyaute|écrase|écraser)\b/i;
const MOTS_A_COUPER = /(émincé|en dés|coupé|haché|râpé|en rondelles|en lamelles|ciselé|pelé|épluché|en morceaux|en cubes|en julienne|écrasé|en tranches|en bâtonnets|en fines)/i;
const MOTS_CUIRE = /(cuire|cuis|cuisson|four|enfourne|mijot|bouill|saisi|saisir|revenir|rôti|dore|dorer|poêle|fondre|frire|grille|vapeur|chauffe|réchauffe)/i;

function batchEnCours() {
  return repas.batch || null;
}

function sauvegarderBatch() {
  sauvegarderRepas();
}

function ouvrirBatch() {
  if (!repas.batch) repas.batch = { etape: "choisir", choix: [], faits: [], congel: {}, envoye: false, debut: aujourdhuiEnTexte() };
  ecranBatch.hidden = false;
  document.body.classList.add("en-cuisine");
  if (typeof garderEcranAllume === "function") garderEcranAllume();
  afficherBatch();
}

function fermerBatch() {
  ecranBatch.hidden = true;
  document.body.classList.remove("en-cuisine");
  // Une session à peine commencée (rien de choisi) : on ne la garde pas
  if (repas.batch && repas.batch.choix.length === 0) delete repas.batch;
  sauvegarderBatch();
  afficherBoutonsBatch();
}

document.getElementById("fermer-batch").addEventListener("click", fermerBatch);
document.querySelectorAll("[data-ouvrir-batch]").forEach((b) => b.addEventListener("click", ouvrirBatch));

function afficherBoutonsBatch() {
  const enCours = batchEnCours() && batchEnCours().choix.length;
  document.querySelectorAll("[data-ouvrir-batch] .batch-detail").forEach((s) => {
    s.textContent = enCours ? "Reprendre ma session en cours" : "Cuisiner d'avance 2 ou 3 plats, pas à pas";
  });
}

function allerEtapeBatch(etape) {
  repas.batch.etape = etape;
  sauvegarderBatch();
  afficherBatch();
  ecranBatch.scrollTo(0, 0);
}

// Les recettes choisies, avec leur facteur (parts voulues / parts de la recette)
function recettesDuBatch() {
  return repas.batch.choix
    .map((c) => ({ ...c, recette: recetteDe(c.recetteId) }))
    .filter((c) => c.recette)
    .map((c) => ({ ...c, facteur: c.parts / (c.recette.portions || c.parts) }));
}

function tempsEstime() {
  const temps = recettesDuBatch()
    .map((c) => c.recette.temps || 30)
    .sort((a, b) => b - a);
  if (!temps.length) return 0;
  // Le plus long en entier, les autres se glissent en partie pendant les cuissons
  return Math.round((temps[0] + temps.slice(1).reduce((s, t) => s + t * 0.6, 0)) / 5) * 5;
}

// ---------- L'en-tête : le fil des 4 étapes ----------

function afficherBatch() {
  const fil = document.getElementById("batch-fil");
  fil.replaceChildren();
  const index = ETAPES_BATCH.indexOf(repas.batch.etape);
  ETAPES_BATCH.forEach((_, i) => {
    const point = document.createElement("span");
    point.classList.add("fil-point");
    point.classList.toggle("fil-fait", i < index);
    point.classList.toggle("fil-actuel", i === index);
    fil.appendChild(point);
  });
  const zone = document.getElementById("batch-contenu");
  zone.replaceChildren();
  const bas = document.getElementById("batch-bas");
  bas.replaceChildren();
  document.getElementById("batch-minuteurs").hidden = repas.batch.etape !== "cuisiner" || !minuteurs.length;
  ({ choisir: afficherChoixBatch, courses: afficherCoursesBatch, cuisiner: afficherCuisineBatch, ranger: afficherRangerBatch })[repas.batch.etape](zone, bas);
}

function boutonBas(texte, quandOnTouche, principal) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.classList.add(principal ? "bouton" : "bouton-demain");
  bouton.textContent = texte;
  bouton.addEventListener("click", quandOnTouche);
  document.getElementById("batch-bas").appendChild(bouton);
  return bouton;
}

// ---------- 1. Choisir ----------

function afficherChoixBatch(zone) {
  const titre = document.createElement("h2");
  titre.textContent = "Qu'est-ce qu'on prépare ?";
  const aide = document.createElement("p");
  aide.classList.add("sous-titre");
  aide.textContent = "2 ou 3 recettes qui se gardent, c'est l'idéal. Choisis le nombre de parts pour chacune.";
  zone.append(titre, aide);

  // Les recettes choisies
  const choisies = recettesDuBatch();
  if (choisies.length) {
    const parts = choisies.reduce((t, c) => t + c.parts, 0);
    const repasN = Math.floor(parts / (repas.reglages.personnes || 2));
    const resume = document.createElement("div");
    resume.classList.add("resume-batch");
    [["clock", `≈ ${texteDuree(tempsEstime())} en tout`], ["utensils", `${parts} parts`], ["calendar-heart", `${repasN} repas`]].forEach(([icone, texte]) => {
      const p = document.createElement("span");
      p.classList.add("pastille-resume-batch");
      p.append(creerIcone(icone), texte);
      resume.appendChild(p);
    });
    zone.appendChild(resume);
    const carte = document.createElement("div");
    carte.classList.add("carte", "batch-choisies");
    choisies.forEach((c, n) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-reglage", "ligne-recette-batch", `recette-batch-${n % 4}`);
      const vignette = document.createElement("span");
      vignette.classList.add("vignette-batch");
      vignette.textContent = c.recette.nom.trim().charAt(0).toUpperCase();
      ligne.appendChild(vignette);
      const nom = document.createElement("span");
      nom.classList.add("ligne-tache-texte");
      const fort = document.createElement("strong");
      fort.textContent = c.recette.nom;
      nom.appendChild(fort);
      const compteur = document.createElement("span");
      compteur.classList.add("fiche-portions");
      const valeur = document.createElement("span");
      valeur.textContent = `${c.parts} parts`;
      const moins = document.createElement("button");
      moins.type = "button";
      moins.classList.add("fiche-plus-moins");
      moins.textContent = "−";
      moins.setAttribute("aria-label", `Une part de moins pour ${c.recette.nom}`);
      moins.addEventListener("click", () => {
        const choix = repas.batch.choix.find((x) => x.recetteId === c.recetteId);
        choix.parts = Math.max(1, choix.parts - 1);
        sauvegarderBatch();
        afficherBatch();
      });
      const plus = document.createElement("button");
      plus.type = "button";
      plus.classList.add("fiche-plus-moins");
      plus.textContent = "+";
      plus.setAttribute("aria-label", `Une part de plus pour ${c.recette.nom}`);
      plus.addEventListener("click", () => {
        const choix = repas.batch.choix.find((x) => x.recetteId === c.recetteId);
        choix.parts = Math.min(40, choix.parts + 1);
        sauvegarderBatch();
        afficherBatch();
      });
      compteur.append(moins, valeur, plus);
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", `Retirer ${c.recette.nom}`);
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () => {
        repas.batch.choix = repas.batch.choix.filter((x) => x.recetteId !== c.recetteId);
        sauvegarderBatch();
        afficherBatch();
      });
      nom.appendChild(compteur);
      ligne.append(nom, retirer);
      carte.appendChild(ligne);
    });
    zone.appendChild(carte);
  }

  // Chercher dans le carnet
  const champ = document.createElement("input");
  champ.type = "search";
  champ.classList.add("champ-note");
  champ.placeholder = "Chercher une recette";
  champ.value = rechercheBatch;
  const resultats = document.createElement("div");
  resultats.classList.add("carte", "batch-resultats");
  const remplir = () => {
    resultats.replaceChildren();
    const texte = rechercheBatch.trim().toLowerCase();
    const dejaPrises = repas.batch.choix.map((c) => c.recetteId);
    let liste = repas.recettes.filter((r) => !dejaPrises.includes(r.id) && r.categorie !== "Dessert" && r.categorie !== "Petit-déjeuner");
    if (texte) liste = liste.filter((r) => `${r.nom} ${r.ingredients}`.toLowerCase().includes(texte));
    else liste = liste.filter((r) => SE_GARDENT.test(r.nom) || (r.etiquettes || []).some((e) => /batch|congel/i.test(e)));
    const etiquette = document.createElement("p");
    etiquette.classList.add("etiquette");
    etiquette.textContent = texte ? `${liste.length} recette${liste.length > 1 ? "s" : ""}` : "Se gardent bien";
    resultats.appendChild(etiquette);
    liste.slice(0, 15).forEach((r) => {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.classList.add("ligne-resultat-batch");
      const nom = document.createElement("span");
      nom.textContent = r.nom;
      const detail = document.createElement("span");
      detail.classList.add("sous-titre", "petit");
      detail.textContent = `${r.temps ? `${r.temps} min · ` : ""}${r.portions || "?"} parts`;
      bouton.append(creerIcone("plus"), nom, detail);
      bouton.addEventListener("click", () => {
        repas.batch.choix.push({ recetteId: r.id, parts: Math.max(4, r.portions || 4) });
        rechercheBatch = "";
        sauvegarderBatch();
        afficherBatch();
      });
      resultats.appendChild(bouton);
    });
    if (!liste.length) {
      const rien = document.createElement("p");
      rien.classList.add("sous-titre", "petit");
      rien.textContent = texte ? "Rien trouvé. Essaie un autre mot." : "Cherche une recette par son nom ou un ingrédient.";
      resultats.appendChild(rien);
    }
  };
  champ.addEventListener("input", () => {
    rechercheBatch = champ.value;
    remplir();
  });
  remplir();
  zone.append(champ, resultats);

  const suivant = boutonBas("Suivant : ce qu'il faut", () => allerEtapeBatch("courses"), true);
  suivant.disabled = choisies.length === 0;
}

// ---------- 2. Ce qu'il faut ----------

// Tous les ingrédients, additionnés (mêmes noms, mêmes unités)
function ingredientsDuBatch() {
  const total = new Map();
  recettesDuBatch().forEach((c) => {
    lignes(c.recette.ingredients).forEach((ligne) =>
      lireLigne(ligne).forEach((ing) => {
        const cle = cleIngredient(ing.nom);
        const mesure = ing.quantite !== null ? versBase(ing.quantite * c.facteur, ing.unite) : null;
        const existant = total.get(cle);
        if (!existant) total.set(cle, { nom: ing.nom, mesure: mesure ? { ...mesure } : null, recettes: [c.recette.nom] });
        else {
          if (mesure && existant.mesure && existant.mesure.base === mesure.base) existant.mesure.valeur += mesure.valeur;
          else if (mesure && !existant.mesure) existant.mesure = { ...mesure };
          if (!existant.recettes.includes(c.recette.nom)) existant.recettes.push(c.recette.nom);
        }
      }),
    );
  });
  return [...total.values()].map((x) => ({
    ...x,
    auPlacard: typeof auPlacard === "function" && auPlacard(x.nom),
    texte: x.mesure ? `${x.nom} · ${texteMesureBatch(x.mesure)}` : x.nom,
  }));
}

// « 4 gousses », « 2 boîtes », « 300 g » (et rien pour les pièces : « Oignon · 4 »)
function texteMesureBatch(mesure) {
  const { quantite, unite } = ecrireMesure(mesure.valeur, mesure.base);
  if (unite === "pièce") return quantite;
  const nombre = lireNombre(quantite);
  const pluriel = nombre > 1 && !["g", "kg", "ml", "l", "cl"].includes(unite) && !unite.endsWith("s") && !unite.includes(".");
  return `${quantite} ${unite}${pluriel ? "s" : ""}`;
}

function retirerBatchDesCourses() {
  courses.articles.forEach((article) => {
    if (article.coche || !article.apports) return;
    const avant = article.apports.length;
    article.apports = article.apports.filter((x) => !x.repas.startsWith("batch|"));
    if (article.apports.length !== avant) recalculerArticle(article);
  });
  courses.articles = courses.articles.filter((a) => a.coche || !a.apports || a.apports.length > 0 || a.quantiteManuelle || a.source !== "repas");
}

function envoyerBatchAuxCourses() {
  retirerBatchDesCourses(); // pas de doublon si on renvoie
  let ajoutes = 0;
  recettesDuBatch().forEach((c) => {
    lignes(c.recette.ingredients).forEach((ligne) =>
      lireLigne(ligne).forEach((ing) => {
        if (typeof auPlacard === "function" && auPlacard(ing.nom)) return;
        ajouterIngredientAuxCourses(ing, c.facteur, `batch|${c.recetteId}`);
        ajoutes++;
      }),
    );
  });
  repas.batch.envoye = true;
  sauvegarderCourses();
  sauvegarderBatch();
  if (typeof afficherCourses === "function") afficherCourses();
  return ajoutes;
}

function afficherCoursesBatch(zone) {
  const titre = document.createElement("h2");
  titre.textContent = "Ce qu'il faut";
  zone.appendChild(titre);
  const ingredients = ingredientsDuBatch();
  const manquent = ingredients.filter((i) => !i.auPlacard);
  const la = ingredients.filter((i) => i.auPlacard);
  const aide = document.createElement("p");
  aide.classList.add("sous-titre");
  aide.textContent = la.length ? `${la.length} déjà au placard (en vert), ${manquent.length} à prévoir.` : `${manquent.length} ingrédients pour tout préparer.`;
  zone.appendChild(aide);
  // Une pastille de couleur par recette
  const noms = recettesDuBatch().map((c) => c.recette.nom);
  const legende = document.createElement("div");
  legende.classList.add("legende-batch");
  recettesDuBatch().forEach((c, n) => {
    const p = document.createElement("span");
    p.classList.add("pastille-recette-batch", `recette-batch-${n % 4}`);
    p.textContent = c.recette.nom.split(/[,(]/)[0].trim();
    legende.appendChild(p);
  });
  zone.appendChild(legende);
  [["Déjà au placard", la, "panier-placard"], ["À prendre", manquent, "panier-prendre"]].forEach(([nom, liste, classe]) => {
    if (!liste.length) return;
    const carte = document.createElement("div");
    carte.classList.add("carte", "batch-ingredients", classe);
    const titre = document.createElement("p");
    titre.classList.add("etiquette");
    titre.textContent = `${nom} · ${liste.length}`;
    carte.appendChild(titre);
    liste.forEach((i) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-ingredient-batch");
      ligne.classList.toggle("au-placard-batch", i.auPlacard);
      ligne.appendChild(creerIcone(i.auPlacard ? "check" : "circle"));
      const texte = document.createElement("span");
      texte.textContent = i.texte;
      ligne.appendChild(texte);
      const points = document.createElement("span");
      points.classList.add("points-recettes-batch");
      i.recettes.forEach((r) => {
        const point = document.createElement("i");
        point.classList.add(`recette-batch-${noms.indexOf(r) % 4}`);
        point.title = r;
        points.appendChild(point);
      });
      ligne.appendChild(points);
      carte.appendChild(ligne);
    });
    zone.appendChild(carte);
  });

  if (moduleActif("courses") && manquent.length) {
    const envoyer = document.createElement("button");
    envoyer.type = "button";
    envoyer.classList.add("bouton", "bouton-large");
    envoyer.append(creerIcone("shopping-basket"), repas.batch.envoye ? "Remettre à jour les courses" : `Envoyer ${manquent.length > 1 ? `les ${manquent.length}` : "le reste"} aux courses`);
    envoyer.addEventListener("click", () => {
      const n = envoyerBatchAuxCourses();
      montrerPetitMessage(`${n} ingrédient${n > 1 ? "s" : ""} dans les courses 🌱`);
      afficherBatch();
    });
    zone.appendChild(envoyer);
    if (repas.batch.envoye) {
      const deja = document.createElement("p");
      deja.classList.add("sous-titre", "petit");
      deja.textContent = "C'est dans ta liste, marqué « Batch ».";
      zone.appendChild(deja);
    }
  }
  boutonBas("Retour", () => allerEtapeBatch("choisir"));
  boutonBas("On cuisine !", () => allerEtapeBatch("cuisiner"), true);
}

// ---------- 3. Cuisiner : une seule session ----------

function etapesDuBatch() {
  const recettes = recettesDuBatch().sort((a, b) => (b.recette.temps || 30) - (a.recette.temps || 30));
  const preparer = [];
  const suites = recettes.map((c, n) => {
    const reste = [];
    // Ce qui se coupe se lit souvent dans les ingrédients : « 2 oignons émincés », « 3 carottes en dés »
    const aCouper = lignes(c.recette.ingredients)
      .filter((l) => MOTS_A_COUPER.test(l) && !/(bœuf|boeuf|viande|porc|veau|poulet|steak)s? haché/i.test(l))
      .map((l) => ligneAdaptee(l, c.facteur));
    preparer.push({
      cle: `${c.recetteId}-prep`,
      recette: c.recette,
      numero: n,
      texte: aCouper.length ? `Préparer : ${aCouper.join(" ; ")}` : "Sortir et peser les ingrédients, laver les légumes",
    });
    lignes(c.recette.etapes).forEach((texte, i) => {
      const etape = { cle: `${c.recetteId}-${i}`, recette: c.recette, numero: n, texte: ligneAdaptee(texte, c.facteur) };
      // Tant que la recette n'a pas commencé à cuire, ce qui se prépare passe en premier
      if (!reste.length && MOTS_PREPARER.test(texte) && !MOTS_CUIRE.test(texte)) preparer.push(etape);
      else reste.push(etape);
    });
    return reste;
  });
  // Puis la cuisson : on commence par le plus long, et on alterne
  const cuisson = [];
  while (suites.some((s) => s.length)) suites.forEach((s) => s.length && cuisson.push(s.shift()));
  return { preparer, cuisson };
}

function creerEtapeBatch(etape) {
  const fait = repas.batch.faits.includes(etape.cle);
  const carte = document.createElement("div");
  carte.classList.add("etape-batch", `recette-batch-${etape.numero % 4}`);
  carte.classList.toggle("etape-faite", fait);
  const coche = document.createElement("button");
  coche.type = "button";
  coche.classList.add("bouton-fait-maison");
  coche.classList.toggle("deja-fait", fait);
  coche.setAttribute("aria-label", fait ? "Pas encore fait" : "C'est fait");
  coche.appendChild(creerIcone("check"));
  coche.addEventListener("click", () => {
    repas.batch.faits = fait ? repas.batch.faits.filter((x) => x !== etape.cle) : [...repas.batch.faits, etape.cle];
    sauvegarderBatch();
    afficherBatch();
  });
  const texte = document.createElement("div");
  texte.classList.add("ligne-tache-texte");
  const quelle = document.createElement("span");
  quelle.classList.add("etiquette-recette-batch");
  quelle.textContent = etape.recette.nom.split(/[,(]/)[0].trim();
  const consigne = document.createElement("p");
  consigne.textContent = etape.texte;
  texte.append(quelle, consigne);
  dureesDe(etape.texte).forEach((minutes) => {
    const minuteur = document.createElement("button");
    minuteur.type = "button";
    minuteur.classList.add("pastille-temps");
    minuteur.append(creerIcone("timer"), texteDuree(minutes));
    minuteur.addEventListener("click", () => {
      lancerMinuteur(minutes, quelle.textContent);
      afficherBatch();
    });
    texte.appendChild(minuteur);
  });
  carte.append(coche, texte);
  return carte;
}

function afficherCuisineBatch(zone) {
  const { preparer, cuisson } = etapesDuBatch();
  const toutes = [...preparer, ...cuisson];
  const faites = toutes.filter((e) => repas.batch.faits.includes(e.cle)).length;
  const titre = document.createElement("h2");
  titre.textContent = "On cuisine";
  const avance = document.createElement("p");
  avance.classList.add("sous-titre");
  avance.textContent = `${faites} étape${faites > 1 ? "s" : ""} sur ${toutes.length}. Coche au fur et à mesure.`;
  zone.append(titre, avance, creerFriseBatch(faites / Math.max(1, toutes.length)));
  [
    ["D'abord, tout préparer", "Couper, éplucher, râper… pour toutes les recettes.", preparer],
    ["Puis la cuisson", "Le plus long d'abord ; le reste se prépare pendant que ça cuit.", cuisson],
  ].forEach(([nom, aide, liste]) => {
    if (!liste.length) return;
    const h3 = document.createElement("p");
    h3.classList.add("etiquette", "etiquette-espacee");
    h3.textContent = nom;
    const petit = document.createElement("p");
    petit.classList.add("sous-titre", "petit");
    petit.textContent = aide;
    zone.append(h3, petit);
    liste.forEach((e) => zone.appendChild(creerEtapeBatch(e)));
  });
  boutonBas("Retour", () => allerEtapeBatch("courses"));
  boutonBas(faites === toutes.length ? "Tout est prêt : on range" : "J'ai fini : on range", () => allerEtapeBatch("ranger"), true);
}

// La frise du temps : qui cuit quand (une estimation, pour voir que tout se chevauche)
function creerFriseBatch(avancee) {
  const recettes = recettesDuBatch().map((c, n) => ({ ...c, n })).sort((a, b) => (b.recette.temps || 30) - (a.recette.temps || 30));
  const preparer = 10 + 5 * recettes.length;
  let debut = preparer;
  const barres = recettes.map((c, i) => {
    const cuisson = Math.max(10, (c.recette.temps || 30) - 10);
    const b = { nom: c.recette.nom.split(/[,(]/)[0].trim(), n: c.n, debut, duree: cuisson };
    debut += i === 0 ? cuisson * 0.25 : cuisson * 0.6; // les suivants se glissent pendant la cuisson du plus long
    return b;
  });
  const total = Math.max(...barres.map((b) => b.debut + b.duree), preparer);
  const frise = document.createElement("div");
  frise.classList.add("frise-batch");
  frise.setAttribute("aria-label", `Environ ${texteDuree(total)} en tout`);
  const rangee = (texte, debutMin, duree, classe) => {
    const ligne = document.createElement("div");
    ligne.classList.add("rangee-frise");
    const barre = document.createElement("span");
    barre.classList.add("barre-frise", classe);
    barre.style.left = `${(debutMin / total) * 100}%`;
    barre.style.width = `${(duree / total) * 100}%`;
    barre.textContent = texte;
    ligne.appendChild(barre);
    frise.appendChild(ligne);
  };
  rangee("Tout préparer", 0, preparer, "barre-preparer");
  barres.forEach((b) => rangee(`${b.nom} · ${texteDuree(b.duree)}`, b.debut, b.duree, `recette-batch-${b.n % 4}`));
  const maintenant = document.createElement("span");
  maintenant.classList.add("maintenant-frise");
  maintenant.style.left = `${Math.min(100, avancee * 100)}%`;
  frise.appendChild(maintenant);
  const axe = document.createElement("div");
  axe.classList.add("axe-frise");
  [0, 0.25, 0.5, 0.75, 1].forEach((x) => {
    const t = document.createElement("span");
    t.textContent = x === 0 ? "0" : texteDuree(Math.round((total * x) / 5) * 5);
    axe.appendChild(t);
  });
  frise.appendChild(axe);
  return frise;
}

// ---------- 4. Ranger ----------

function afficherRangerBatch(zone) {
  const titre = document.createElement("h2");
  titre.textContent = "On range";
  const aide = document.createElement("p");
  aide.classList.add("sous-titre");
  aide.textContent = "Ce qui va au frigo sera proposé en premier dans le planning. Le congélateur garde la date.";
  zone.append(titre, aide);
  const personnes = repas.reglages.personnes || 2;
  recettesDuBatch().forEach((c) => {
    if (repas.batch.congel[c.recetteId] === undefined) repas.batch.congel[c.recetteId] = Math.max(0, c.parts - personnes); // un repas au frigo, le reste au congélateur
    const auCongel = Math.min(c.parts, repas.batch.congel[c.recetteId]);
    const carte = document.createElement("div");
    carte.classList.add("carte", "ranger-batch");
    const nom = document.createElement("h3");
    nom.textContent = c.recette.nom;
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-reglage");
    const frigo = document.createElement("span");
    frigo.append(creerIcone("refrigerator"), `Au frigo : ${c.parts - auCongel}`);
    frigo.classList.add("ligne-maison-type");
    const compteur = document.createElement("span");
    compteur.classList.add("fiche-portions");
    const valeur = document.createElement("span");
    valeur.append(creerIcone("snowflake"), ` ${auCongel}`);
    [["−", -1], ["+", 1]].forEach(([signe, pas], i) => {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.classList.add("fiche-plus-moins");
      bouton.textContent = signe;
      bouton.setAttribute("aria-label", `${pas > 0 ? "Une part de plus" : "Une part de moins"} au congélateur`);
      bouton.addEventListener("click", () => {
        repas.batch.congel[c.recetteId] = Math.max(0, Math.min(c.parts, auCongel + pas));
        sauvegarderBatch();
        afficherBatch();
      });
      if (i === 0) compteur.append(bouton, valeur);
      else compteur.appendChild(bouton);
    });
    ligne.append(frigo, compteur);
    carte.append(nom, ligne);
    zone.appendChild(carte);
  });
  // Les bocaux : ce qui part au frigo, ce qui part au congélateur
  const bocaux = document.createElement("div");
  bocaux.classList.add("bocaux-batch");
  const jusqua = texteEnDate(ajouterJours(aujourdhuiEnTexte(), 3)).toLocaleDateString("fr-FR", { weekday: "long" });
  recettesDuBatch().forEach((c, n) => {
    const auCongel = Math.min(c.parts, repas.batch.congel[c.recetteId] || 0);
    [[c.parts - auCongel, "frigo", `jusqu'à ${jusqua}`], [auCongel, "congélateur", "avec la date"]].forEach(([nb, ou, quand]) => {
      if (!nb) return;
      const bocal = document.createElement("div");
      bocal.classList.add("bocal-batch", `recette-batch-${n % 4}`, ou === "frigo" ? "au-frigo" : "au-congel");
      const verre = document.createElement("span");
      verre.classList.add("verre-batch");
      const nombre = document.createElement("strong");
      nombre.textContent = `×${nb}`;
      verre.appendChild(nombre);
      if (ou !== "frigo") verre.appendChild(creerIcone("snowflake"));
      const nom = document.createElement("b");
      nom.textContent = c.recette.nom.split(/[,(]/)[0].trim();
      const detail = document.createElement("span");
      detail.textContent = `${ou} · ${quand}`;
      bocal.append(verre, nom, detail);
      bocaux.appendChild(bocal);
    });
  });
  zone.insertBefore(bocaux, zone.querySelector(".ranger-batch"));

  if (!moduleActif("placard")) {
    const note = document.createElement("p");
    note.classList.add("sous-titre", "petit");
    note.textContent = "Le placard est rangé (désactivé) : les parts du congélateur ne seront pas notées.";
    zone.appendChild(note);
  }
  boutonBas("Retour", () => allerEtapeBatch("cuisiner"));
  boutonBas("C'est rangé ✦", terminerBatch, true);
}

function terminerBatch() {
  const aujourdhui = aujourdhuiEnTexte();
  let total = 0;
  recettesDuBatch().forEach((c) => {
    const auCongel = Math.min(c.parts, repas.batch.congel[c.recetteId] || 0);
    const auFrigo = c.parts - auCongel;
    total += c.parts;
    if (auCongel > 0 && typeof placard !== "undefined" && moduleActif("placard")) {
      placard.plats.push({ id: nouvelId(), nom: c.recette.nom.split(/[,(]/)[0].trim(), portions: auCongel, date: aujourdhui, recetteId: c.recetteId });
    }
    if (auFrigo > 0) repas.prets.push({ id: nouvelId(), recetteId: c.recetteId, nom: c.recette.nom.split(/[,(]/)[0].trim(), portions: auFrigo, date: aujourdhui });
    const recette = recetteDe(c.recetteId);
    recette.derniere = aujourdhui;
  });
  delete repas.batch;
  sauvegarderRepas();
  if (typeof sauvegarderPlacard === "function") sauvegarderPlacard();
  if (typeof afficherPlacard === "function") afficherPlacard();
  fermerBatch();
  afficherSemaineRepas();
  montrerPetitMessage(`Bravo : ${total} parts d'avance 🌸`);
}

afficherBoutonsBatch();
