// =====================================================
// Mes livres : les deux fiches
//   1. la fiche lecture (mes souvenirs) : en-tête léger, saga, blocs à remplir
//      par défaut l'essentiel et le détail ; ambiance, moments, souvenirs en option
//      style Carnet ou Épuré (Réglages), mes mots en écriture manuscrite
//   2. la fiche du livre ⓘ : tout sur le livre, et l'historique de mes lectures
// =====================================================

// fiche : {
//   etoiles, coeur, avis, conseil ("oui"|"bof"|"non"), relire ("oui"|"peutetre"|"non"),
//   aime: [], moins: [], seconds: [], citations: [{ texte, page }],
//   blocs: { ambiance, moments, souvenirs } (les blocs en option ajoutés),
//   humeurs: [], rythme, tropes: [], pleurer, spoiler, photos: [], musique, ouQuand
// }

let livreOuvert = null;

const HUMEURS_LIVRE = ["cosy", "sombre", "drôle", "émouvant", "angoissant", "romantique", "épique", "doux"];
const RYTHMES_LIVRE = [["lent", "Lent"], ["moyen", "Moyen"], ["rapide", "Rapide"]];
const ORIGINES_LIVRE = [["", "—"], ["moi", "À moi"], ["kindle", "Liseuse"], ["audio", "Appli audiobook"], ["emprunte", "Emprunté"], ["offert", "Offert"], ["biblio", "Bibliothèque"]];

function ficheDe(livre) {
  if (!livre.fiche) livre.fiche = {};
  const f = livre.fiche;
  ["aime", "moins", "seconds", "citations", "humeurs", "tropes", "photos"].forEach((cle) => Array.isArray(f[cle]) || (f[cle] = []));
  if (!f.blocs) f.blocs = {};
  return f;
}

// La fiche du livre a trois onglets : Le livre (par défaut), Mon avis, Mes lectures
let ongletFiche = "livre";

function ouvrirFicheLecture(id, onglet = "livre") {
  livreOuvert = id;
  ongletFiche = onglet;
  afficherFicheLecture();
  afficherEcran("livre");
}

// Sauvegarder pendant qu'on écrit, sans redessiner (pour garder le curseur)
let minuteurFiche = null;
function sauvegarderFicheBientot() {
  clearTimeout(minuteurFiche);
  minuteurFiche = setTimeout(() => {
    sauvegarderLivres();
    afficherLivres();
  }, 400);
}

// ---------- 1. La fiche : la couverture, puis trois onglets ----------

function afficherFicheLecture() {
  const livre = trouverLivre(livreOuvert);
  const zone = document.getElementById("livre-fiche");
  if (!zone) return;
  zone.replaceChildren();
  if (!livre) return;
  document.getElementById("livre-titre").textContent = livre.titre;
  document.getElementById("livre-sous-titre").textContent = [livre.auteur, livre.saga && livre.saga.nom ? `${livre.saga.nom}, tome ${texteTome(livre.saga.tome)}` : ""].filter(Boolean).join(" · ");
  // Le style Carnet ne s'applique qu'à mes mots (l'onglet Mon avis)
  const avis = ongletFiche === "avis";
  zone.classList.toggle("fiche-carnet", avis && livres.reglages.style === "carnet");
  zone.classList.toggle("fiche-epure", avis && livres.reglages.style !== "carnet");
  zone.classList.toggle("fiche-manuscrite", avis && livres.reglages.manuscrit);

  // La couverture en grand (la toucher pour la changer), le format, les étoiles
  const hero = document.createElement("div");
  hero.classList.add("hero-fiche-livre");
  const photo = document.createElement("label");
  photo.classList.add("choix-couverture");
  photo.setAttribute("aria-label", "Changer la couverture");
  const entree = document.createElement("input");
  entree.type = "file";
  entree.accept = "image/*";
  entree.hidden = true;
  entree.addEventListener("change", async () => {
    const fichier = entree.files[0];
    if (!fichier) return;
    try {
      livre.couvertureId = await enregistrerPhoto(fichier);
      livre.couvertureUrl = "";
      rafraichirLivres();
    } catch (e) {
      montrerPetitMessage("Cette image n'a pas pu être lue");
    }
  });
  photo.append(entree, creerCouverture(livre, "fiche"));
  const ligne = document.createElement("div");
  ligne.classList.add("ligne-hero-fiche");
  const format = document.createElement("span");
  format.classList.add("pastille-info-livre");
  totauxDe(livre);
  format.textContent = [categorieLivre(livre) !== "roman" ? TL.categories[categorieLivre(livre)] : "", livre.formats.map((f) => TL.formats[f]).join(" + "), texteTotalLivre(livre)].filter(Boolean).join(" · ");
  ligne.appendChild(format);
  const f = ficheDe(livre);
  if (f.etoiles) ligne.appendChild(creerEtoilesLivre(f.etoiles, null, 16));
  const lectures = nombreDeLectures(livre);
  if (lectures > 1) {
    const n = document.createElement("span");
    n.classList.add("pastille-info-livre");
    n.textContent = `lu ${lectures} fois`;
    ligne.appendChild(n);
  }
  if (livre.statut === "lu") {
    const relire = document.createElement("button");
    relire.type = "button";
    relire.classList.add("pastille-info-livre", "bouton-relire");
    relire.innerHTML = '<i data-lucide="rotate-ccw"></i> Je le relis';
    relire.addEventListener("click", () => relireLivre(livre));
    ligne.appendChild(relire);
    // Marqué « Lu » par erreur (un total faux…) : on le remet en cours
    const pasFini = document.createElement("button");
    pasFini.type = "button";
    pasFini.classList.add("pastille-info-livre", "bouton-relire", "pas-encore-fini");
    pasFini.innerHTML = '<i data-lucide="undo-2"></i> Pas encore fini';
    pasFini.addEventListener("click", () => remettreEnCoursLivre(livre));
    ligne.appendChild(pasFini);
  }
  hero.append(photo, ligne);
  zone.appendChild(hero);

  // Où j'en suis (si pas encore lu)
  if (livre.statut !== "lu") zone.appendChild(creerEtatLecture(livre));

  // Les onglets
  const onglets = document.createElement("div");
  onglets.classList.add("onglets-livres", "onglets-fiche");
  onglets.setAttribute("role", "tablist");
  [["livre", "Le livre"], ["avis", "Mon avis"], ["lectures", "Mes lectures"]].forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.classList.add("onglet-livres");
    b.dataset.ongletFiche = code;
    b.classList.toggle("choisi", code === ongletFiche);
    b.setAttribute("aria-selected", code === ongletFiche);
    b.textContent = nom;
    b.addEventListener("click", () => {
      ongletFiche = code;
      afficherFicheLecture();
    });
    onglets.appendChild(b);
  });
  zone.appendChild(onglets);

  if (ongletFiche === "avis") remplirOngletAvis(zone, livre);
  else if (ongletFiche === "lectures") remplirOngletLectures(zone, livre);
  else remplirOngletLivre(zone, livre);
  if (window.lucide) lucide.createIcons();
}

// « 498 p. · 42 chap. · 9 h 30 » : tout ce qu'on sait du livre
function texteTotalLivre(livre) {
  const t = totauxDe(livre);
  return [t.pages ? `${t.pages} p.` : "", t.chapitres ? `${t.chapitres} chap.` : "", t.minutes ? texteMinutes(t.minutes) : ""].filter(Boolean).join(" · ");
}

// ---------- Mon avis ----------

function remplirOngletAvis(zone, livre) {
  const f = ficheDe(livre);
  const ligneEtoiles = document.createElement("div");
  ligneEtoiles.classList.add("ligne-etoiles-fiche");
  const dessinerEtoiles = () => {
    ligneEtoiles.replaceChildren();
    ligneEtoiles.appendChild(
      creerEtoilesLivre(f.etoiles || 0, (v) => {
        f.etoiles = v;
        sauvegarderLivres();
        dessinerEtoiles();
      }, 30),
    );
    const coeur = document.createElement("button");
    coeur.type = "button";
    coeur.classList.add("coeur-livre");
    coeur.classList.toggle("choisi", !!f.coeur);
    coeur.setAttribute("aria-pressed", !!f.coeur);
    coeur.append(creerIcone("heart"), "coup de cœur");
    coeur.addEventListener("click", () => {
      f.coeur = !f.coeur;
      sauvegarderLivres();
      dessinerEtoiles();
    });
    ligneEtoiles.appendChild(coeur);
    if (window.lucide) lucide.createIcons();
  };
  dessinerEtoiles();
  zone.appendChild(ligneEtoiles);
  const astuce = document.createElement("p");
  astuce.classList.add("sous-titre", "petit", "astuce-etoiles");
  astuce.textContent = "Une demi-étoile ? Touche la moitié gauche de l'étoile.";
  zone.appendChild(astuce);

  zone.appendChild(creerBlocFiche("Mon avis", "pencil", "lavande", creerTexteFiche(f, "avis", "Ce que j'en ai pensé…", 3)));

  const duo = document.createElement("div");
  duo.classList.add("duo-blocs");
  duo.append(
    creerBlocFiche("J'ai aimé", "heart", "rose", creerListeFiche(livre, "aime", "Un truc aimé…")),
    creerBlocFiche("Moins aimé", "x", "peche", creerListeFiche(livre, "moins", "Un bémol…")),
  );
  zone.appendChild(duo);
  zone.appendChild(creerBlocFiche("Second rôle préféré", "user", "sauge", creerListeFiche(livre, "seconds", "Un personnage…")));
  zone.appendChild(creerBlocFiche("Mes citations", "quote", "pervenche", creerCitations(livre)));

  // Les blocs en option
  if (f.blocs.ambiance) zone.appendChild(creerBlocOption(livre, "ambiance", "L'ambiance", "sparkles", "or", creerAmbiance(livre)));
  if (f.blocs.moments) zone.appendChild(creerBlocOption(livre, "moments", "Les moments", "drama", "rose", creerMoments(livre)));
  if (f.blocs.souvenirs) zone.appendChild(creerBlocOption(livre, "souvenirs", "Mes souvenirs", "camera", "lavande", creerSouvenirs(livre)));
  const options = [["ambiance", "ambiance"], ["moments", "moments"], ["souvenirs", "souvenirs"]].filter(([code]) => !f.blocs[code]);
  if (options.length) {
    const ajout = document.createElement("div");
    ajout.classList.add("choix", "ajout-blocs");
    options.forEach(([code, nom]) => {
      const b = creerPastilleChoix(`＋ ${nom}`, false, () => {
        f.blocs[code] = true;
        sauvegarderLivres();
        afficherFicheLecture();
      });
      ajout.appendChild(b);
    });
    zone.appendChild(ajout);
  }

  // Je le conseille ? · Je le relirais ?
  zone.appendChild(creerQuestionFiche(f, "conseil", "Je le conseille ?", [["oui", "Oui"], ["bof", "Bof"], ["non", "Non"]]));
  zone.appendChild(creerQuestionFiche(f, "relire", "Je le relirais ?", [["oui", "Oui"], ["peutetre", "Peut-être"], ["non", "Non"]]));
}

function creerEtatLecture(livre) {
  const carte = document.createElement("div");
  carte.classList.add("etat-lecture-fiche");
  const texte = document.createElement("span");
  const b = document.createElement("strong");
  b.textContent = TL.statuts[livre.statut];
  texte.appendChild(b);
  if (livre.statut === "encours" || livre.statut === "pause") texte.append(` · ${texteProgression(livre)}`);
  if (livre.statut === "preco" && livre.dateSortie) texte.append(` · sort le ${formaterDate(livre.dateSortie, false)}`);
  carte.appendChild(texte);
  const actions = {
    encours: [TL.marquePage, () => ouvrirMarquePage(livre.id)],
    pause: ["Reprendre", () => reprendreLivre(livre.id)],
    pile: ["Je le commence", () => {
      commencerLivre(livre);
      rafraichirLivres();
    }],
    abandon: ["Le reprendre", () => reprendreLivre(livre.id)],
    lu: ["Je le relis", () => relireLivre(livre)],
    preco: ["Il est sorti !", () => {
      livre.statut = "pile";
      rafraichirLivres();
    }],
  }[livre.statut];
  if (actions) carte.appendChild(creerBoutonLivre(actions[0], true, actions[1]));
  if (livre.statut === "lu") {
    const pasFini = document.createElement("button");
    pasFini.type = "button";
    pasFini.classList.add("lien", "lien-petit", "pas-encore-fini");
    pasFini.textContent = "Pas encore fini ? Le remettre en cours";
    pasFini.addEventListener("click", () => remettreEnCoursLivre(livre));
    carte.appendChild(pasFini);
  }
  const avis = document.createElement("button");
  avis.type = "button";
  avis.classList.add("lien", "lien-petit", "changer-etagere");
  avis.textContent = livre.statut === "encours" ? "Changer d'avis ? Le remettre dans ma pile, ou ailleurs" : "Changer d'étagère";
  avis.addEventListener("click", () => changerEtagere(livre));
  carte.appendChild(avis);
  return carte;
}

// La saga en couvertures : ‹ tome précédent · tome suivant ›
function creerBandeauSaga(livre) {
  const tomes = livres.liste
    .filter((l) => l.saga && l.saga.nom === livre.saga.nom)
    .sort((a, b) => (numeroTome(a.saga.tome) || 0) - (numeroTome(b.saga.tome) || 0));
  const bandeau = document.createElement("div");
  bandeau.classList.add("bandeau-saga");
  const tome = numeroTome(livre.saga.tome) || 0;
  // Le voisin le plus proche : 1 → 1,5 → 2 (les hors-séries ont leur place)
  const precedent = tomes.filter((l) => l !== livre && numeroTome(l.saga.tome) < tome).pop();
  const suivant = tomes.find((l) => l !== livre && numeroTome(l.saga.tome) > tome);
  const fleche = (cible, texte, classe) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("fleche-saga", classe);
    b.textContent = texte;
    b.disabled = !cible;
    if (cible) b.addEventListener("click", () => ouvrirFicheLecture(cible.id));
    return b;
  };
  bandeau.appendChild(fleche(precedent, "‹", "precedent"));
  const milieu = document.createElement("div");
  milieu.classList.add("milieu-saga");
  const etiquette = document.createElement("p");
  etiquette.classList.add("etiquette");
  etiquette.textContent = `${livre.saga.nom} · tome ${texteTome(livre.saga.tome)}`;
  const rangee = document.createElement("div");
  rangee.classList.add("couvertures-saga");
  tomes.forEach((l) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("tome-saga");
    b.classList.toggle("actuel", l === livre);
    b.classList.toggle("lu", l.statut === "lu");
    b.setAttribute("aria-label", `Tome ${texteTome(l.saga.tome)} : ${l.titre}`);
    b.appendChild(creerCouverture(l, "mini"));
    b.addEventListener("click", () => l !== livre && ouvrirFicheLecture(l.id));
    rangee.appendChild(b);
  });
  milieu.append(etiquette, rangee);
  bandeau.appendChild(milieu);
  if (suivant) bandeau.appendChild(fleche(suivant, `tome ${texteTome(suivant.saga.tome)} ›`, "suivant"));
  else {
    // Pas encore de tome suivant : un bouton pour l'ajouter d'un geste (pratique pour les mangas)
    const plus = document.createElement("button");
    plus.type = "button";
    plus.classList.add("fleche-saga", "suivant", "ajout-tome");
    plus.textContent = `＋ tome ${Math.floor(numeroTome(livre.saga.tome)) + 1}`;
    plus.setAttribute("aria-label", `Ajouter le tome ${Math.floor(numeroTome(livre.saga.tome)) + 1} à ma pile`);
    plus.addEventListener("click", () => ajouterTomeSuivant(livre));
    bandeau.appendChild(plus);
  }
  return bandeau;
}

// Un bloc : un cadre dessiné (Carnet) ou une carte (Épuré)
function creerBlocFiche(titre, icone, couleur, contenu) {
  const bloc = document.createElement("section");
  bloc.classList.add("bloc-fiche", `bloc-${couleur}`);
  const t = document.createElement("h3");
  t.classList.add("titre-bloc-fiche");
  t.append(creerIcone(icone), titre);
  bloc.append(t, contenu);
  return bloc;
}

function creerBlocOption(livre, code, titre, icone, couleur, contenu) {
  const bloc = creerBlocFiche(titre, icone, couleur, contenu);
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("retirer-bloc");
  retirer.setAttribute("aria-label", `Retirer le bloc ${titre}`);
  retirer.appendChild(creerIcone("x"));
  retirer.addEventListener("click", () => {
    agirAvecAnnuler({
      tiroir: livres,
      message: "Bloc rangé (son contenu est gardé)",
      action: () => (ficheDe(livre).blocs[code] = false),
      apres: () => {
        sauvegarderLivres();
        afficherFicheLecture();
      },
    });
  });
  bloc.appendChild(retirer);
  return bloc;
}

function creerTexteFiche(f, cle, placeholder, lignes = 2) {
  const zone = document.createElement("textarea");
  zone.classList.add("texte-fiche", "mots-a-moi");
  zone.rows = lignes;
  zone.placeholder = placeholder;
  zone.value = f[cle] || "";
  zone.addEventListener("input", () => {
    f[cle] = zone.value;
    sauvegarderFicheBientot();
  });
  return zone;
}

// Une petite liste à puces : écrire, entrée, ça s'ajoute ; ✕ pour retirer
function creerListeFiche(livre, cle, placeholder) {
  const f = ficheDe(livre);
  const zone = document.createElement("div");
  zone.classList.add("liste-fiche");
  const dessiner = () => {
    zone.replaceChildren();
    f[cle].forEach((texte, i) => {
      const ligne = document.createElement("div");
      ligne.classList.add("puce-fiche");
      const t = document.createElement("span");
      t.classList.add("mots-a-moi");
      t.textContent = texte;
      const modifier = () =>
        ouvrirEdition({
          titre: "Modifier",
          champs: [{ cle: "texte", nom: "Texte", valeur: texte }],
          enregistrer: (v) => {
            if (v.texte) f[cle][i] = v.texte;
            else f[cle].splice(i, 1);
            sauvegarderLivres();
            dessiner();
          },
        });
      t.addEventListener("click", modifier);
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", `Retirer ${texte}`);
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () =>
        agirAvecAnnuler({ tiroir: livres, message: "Retiré", action: () => f[cle].splice(i, 1), apres: () => (sauvegarderLivres(), afficherFicheLecture()) }),
      );
      ligne.append(t, retirer);
      zone.appendChild(ligne);
    });
    const form = document.createElement("form");
    form.classList.add("ajout-puce-fiche");
    const champ = document.createElement("input");
    champ.classList.add("mots-a-moi");
    champ.placeholder = placeholder;
    champ.setAttribute("aria-label", placeholder);
    champ.maxLength = 120;
    form.appendChild(champ);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const texte = champ.value.trim();
      if (!texte) return;
      f[cle].push(texte);
      sauvegarderLivres();
      dessiner();
      zone.querySelector("input").focus();
    });
    zone.appendChild(form);
    if (window.lucide) lucide.createIcons();
  };
  dessiner();
  return zone;
}

function creerCitations(livre) {
  const f = ficheDe(livre);
  const zone = document.createElement("div");
  zone.classList.add("liste-fiche");
  const dessiner = () => {
    zone.replaceChildren();
    f.citations.forEach((c, i) => {
      const bloc = document.createElement("blockquote");
      bloc.classList.add("citation-fiche");
      const t = document.createElement("span");
      t.classList.add("mots-a-moi");
      t.textContent = `« ${c.texte} »`;
      const p = document.createElement("span");
      p.classList.add("sous-titre", "petit");
      p.textContent = c.page ? (/^\d+$/.test(String(c.page)) ? `p. ${c.page}` : String(c.page)) : "";
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", "Retirer la citation");
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () =>
        agirAvecAnnuler({ tiroir: livres, message: "Citation retirée", action: () => f.citations.splice(i, 1), apres: () => (sauvegarderLivres(), afficherFicheLecture()) }),
      );
      bloc.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        ouvrirEdition({
          titre: "La citation",
          champs: [
            { cle: "texte", nom: "Citation", valeur: c.texte },
            { cle: "page", nom: "Page", type: "number", valeur: c.page || "" },
          ],
          enregistrer: (v) => {
            c.texte = v.texte || c.texte;
            c.page = v.page || "";
            sauvegarderLivres();
            dessiner();
          },
        });
      });
      bloc.append(t, p, retirer);
      zone.appendChild(bloc);
    });
    const form = document.createElement("form");
    form.classList.add("ajout-puce-fiche", "ajout-citation");
    const champ = document.createElement("input");
    champ.classList.add("mots-a-moi");
    champ.placeholder = "Une phrase à garder…";
    champ.setAttribute("aria-label", "Une citation");
    const page = document.createElement("input");
    page.type = "number";
    page.inputMode = "numeric";
    page.placeholder = "p.";
    page.setAttribute("aria-label", "Page");
    page.classList.add("champ-page-citation");
    const ok = document.createElement("button");
    ok.type = "submit";
    ok.classList.add("bouton-rond", "bouton-rond-plein");
    ok.setAttribute("aria-label", "Ajouter la citation");
    ok.appendChild(creerIcone("plus"));
    form.append(champ, page, ok);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!champ.value.trim()) return;
      f.citations.push({ texte: champ.value.trim().replace(/^«\s*|\s*»$/g, ""), page: page.value });
      sauvegarderLivres();
      dessiner();
    });
    zone.appendChild(form);
    if (window.lucide) lucide.createIcons();
  };
  dessiner();
  return zone;
}

function creerQuestionFiche(f, cle, question, reponses) {
  const ligne = document.createElement("div");
  ligne.classList.add("question-fiche");
  const dessiner = () => {
    ligne.replaceChildren();
    const q = document.createElement("strong");
    q.textContent = question;
    ligne.appendChild(q);
    reponses.forEach(([code, nom]) =>
      ligne.appendChild(
        creerPastilleChoix(nom, f[cle] === code, () => {
          f[cle] = f[cle] === code ? "" : code;
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
  };
  dessiner();
  return ligne;
}

function creerAmbiance(livre) {
  const f = ficheDe(livre);
  const zone = document.createElement("div");
  const dessiner = () => {
    zone.replaceChildren();
    const e1 = document.createElement("p");
    e1.classList.add("etiquette");
    e1.textContent = "L'humeur du livre";
    const c1 = document.createElement("div");
    c1.classList.add("choix");
    HUMEURS_LIVRE.forEach((h) =>
      c1.appendChild(
        creerPastilleChoix(h, f.humeurs.includes(h), () => {
          f.humeurs = f.humeurs.includes(h) ? f.humeurs.filter((x) => x !== h) : [...f.humeurs, h];
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
    const e2 = document.createElement("p");
    e2.classList.add("etiquette");
    e2.textContent = "Le rythme";
    const c2 = document.createElement("div");
    c2.classList.add("choix");
    RYTHMES_LIVRE.forEach(([code, nom]) =>
      c2.appendChild(
        creerPastilleChoix(nom, f.rythme === code, () => {
          f.rythme = f.rythme === code ? "" : code;
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
    const e3 = document.createElement("p");
    e3.classList.add("etiquette");
    e3.textContent = "Les tropes";
    zone.append(e1, c1, e2, c2, e3, creerListeFiche(livre, "tropes", "enemies to lovers, found family…"));
  };
  dessiner();
  return zone;
}

function creerMoments(livre) {
  const f = ficheDe(livre);
  const zone = document.createElement("div");
  const e1 = document.createElement("p");
  e1.classList.add("etiquette");
  e1.textContent = "Ce qui m'a fait pleurer ou rire";
  const e2 = document.createElement("p");
  e2.classList.add("etiquette");
  e2.textContent = "Spoiler (flouté)";
  const spoiler = creerTexteFiche(f, "spoiler", "Ce qu'on ne dit pas à celles qui ne l'ont pas lu…", 2);
  spoiler.classList.add("spoiler-fiche");
  const voilerSpoiler = () => spoiler.classList.toggle("floute", !!spoiler.value && document.activeElement !== spoiler);
  spoiler.addEventListener("focus", () => spoiler.classList.remove("floute"));
  spoiler.addEventListener("blur", voilerSpoiler);
  setTimeout(voilerSpoiler, 0);
  zone.append(e1, creerTexteFiche(f, "pleurer", "Le chapitre 32… 😭", 2), e2, spoiler);
  return zone;
}

function creerSouvenirs(livre) {
  const f = ficheDe(livre);
  const zone = document.createElement("div");
  const photos = document.createElement("div");
  photos.classList.add("photos-souvenirs");
  f.photos.forEach((id, i) => {
    const cadre = document.createElement("span");
    cadre.classList.add("photo-souvenir");
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, id);
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("bouton-supprimer");
    retirer.setAttribute("aria-label", "Retirer la photo");
    retirer.appendChild(creerIcone("x"));
    retirer.addEventListener("click", () =>
      agirAvecAnnuler({ tiroir: livres, message: "Photo retirée", action: () => f.photos.splice(i, 1), apres: () => (sauvegarderLivres(), afficherFicheLecture()) }),
    );
    cadre.append(img, retirer);
    photos.appendChild(cadre);
  });
  const ajout = document.createElement("label");
  ajout.classList.add("ajout-photo-souvenir");
  const entree = document.createElement("input");
  entree.type = "file";
  entree.accept = "image/*";
  entree.hidden = true;
  entree.addEventListener("change", async () => {
    const fichier = entree.files[0];
    if (!fichier) return;
    try {
      f.photos.push(await enregistrerPhoto(fichier));
      sauvegarderLivres();
      afficherFicheLecture();
    } catch (e) {
      montrerPetitMessage("Cette image n'a pas pu être lue");
    }
  });
  ajout.append(entree, creerIcone("camera"), "Photo de lecture ou fanart");
  photos.appendChild(ajout);
  const e1 = document.createElement("p");
  e1.classList.add("etiquette");
  e1.textContent = "Une musique associée";
  const musique = document.createElement("input");
  musique.classList.add("champ-note", "mots-a-moi");
  musique.placeholder = "La chanson qui va avec…";
  musique.value = f.musique || "";
  musique.addEventListener("input", () => {
    f.musique = musique.value;
    sauvegarderFicheBientot();
  });
  const e2 = document.createElement("p");
  e2.classList.add("etiquette");
  e2.textContent = "Où et quand je l'ai lu";
  const ou = document.createElement("input");
  ou.classList.add("champ-note", "mots-a-moi");
  ou.placeholder = "Sous la couette, pendant les vacances…";
  ou.value = f.ouQuand || "";
  ou.addEventListener("input", () => {
    f.ouQuand = ou.value;
    sauvegarderFicheBientot();
  });
  zone.append(photos, e1, musique, e2, ou);
  return zone;
}

// ---------- Le livre ----------

// L'ancienne fiche ⓘ : elle ouvre maintenant l'onglet Le livre
function ouvrirFicheInfo(id) {
  fermerFeuilleLivre();
  ouvrirFicheLecture(id, "livre");
}

// Une ligne d'info, modifiable d'un tap
// L'étagère : toucher pour changer d'avis (pile, en cours, lu…)
function creerLigneEtagere(livre) {
  const ligne = document.createElement("button");
  ligne.type = "button";
  ligne.classList.add("ligne-info-livre");
  const n = document.createElement("span");
  n.textContent = "Étagère";
  const v = document.createElement("span");
  v.textContent = TL.statuts[livre.statut] || "—";
  ligne.append(n, v);
  ligne.addEventListener("click", () => changerEtagere(livre));
  return ligne;
}

function creerLigneInfoLivre(livre, nom, valeur, champs) {
  const ligne = document.createElement("button");
  ligne.type = "button";
  ligne.classList.add("ligne-info-livre");
  const n = document.createElement("span");
  n.textContent = nom;
  const v = document.createElement("span");
  v.textContent = valeur;
  ligne.append(n, v);
  ligne.addEventListener("click", () =>
    ouvrirEdition({
      titre: nom,
      champs,
      enregistrer: (val) => {
        Object.entries(val).forEach(([cle, x]) => {
          if (cle === "sagaNom" || cle === "sagaTome") return;
          if (cle === "genres") livre.genres = x.split(",").map((g) => g.trim()).filter(Boolean);
          else if (cle === "totalHeures") totauxDe(livre).minutes = lireDuree(x);
          else if (cle === "totPages") totauxDe(livre).pages = Math.round(Number(String(x).replace(",", ".")) || 0);
          else if (cle === "totChapitres") totauxDe(livre).chapitres = Math.round(Number(String(x).replace(",", ".")) || 0);
          else if (cle === "format") {
            livre.format = x;
            totauxDe(livre);
            if (!livre.formats.includes(x)) livre.formats.push(x);
          }
          else if (cle === "titre" && !x) return;
          else livre[cle] = x;
        });
        if ("sagaNom" in val) livre.saga = val.sagaNom ? { nom: val.sagaNom, tome: val.sagaTome ? String(val.sagaTome).trim().replace(",", ".") : "" } : null;
        if (!suivisDuLivre(livre).includes(livre.suivi)) livre.suivi = livre.format === "audio" ? "minutes" : "pages";
        majTotalLivre(livre);
        rafraichirLivres();
      },
    }),
  );
  return ligne;
}

// Je l'ai en : papier, liseuse, audio… plusieurs à la fois
function creerLigneFormatsLivre(livre) {
  totauxDe(livre);
  const ligne = document.createElement("div");
  ligne.classList.add("ligne-info-livre", "ligne-formats-livre");
  const n = document.createElement("span");
  n.textContent = "Je l'ai en";
  const choix = document.createElement("span");
  choix.classList.add("choix-formats-livre");
  Object.entries(TL.formats).forEach(([code, nom]) => {
    choix.appendChild(
      creerPastilleChoix(nom, livre.formats.includes(code), () => {
        if (livre.formats.includes(code)) {
          if (livre.formats.length === 1) return montrerPetitMessage("Il lui faut au moins un format ✦");
          livre.formats = livre.formats.filter((f) => f !== code);
          if (livre.format === code) livre.format = livre.formats[0];
        } else livre.formats.push(code);
        if (!suivisDuLivre(livre).includes(livre.suivi)) livre.suivi = livre.format === "audio" ? "minutes" : "pages";
        majTotalLivre(livre);
        rafraichirLivres();
      }),
    );
  });
  ligne.append(n, choix);
  return ligne;
}

function remplirOngletLivre(zone, livre) {
  // Le résumé
  if (livre.resume) {
    const resume = document.createElement("p");
    resume.classList.add("resume-livre", "replie");
    resume.textContent = livre.resume;
    resume.addEventListener("click", () => resume.classList.toggle("replie"));
    zone.appendChild(resume);
  }

  // La saga en couvertures
  if (livre.saga && livre.saga.nom) zone.appendChild(creerBandeauSaga(livre));

  // Le livre : dans l'ordre de ce qui compte
  const t = totauxDe(livre);
  const carte = document.createElement("div");
  carte.classList.add("carte", "infos-livre");
  carte.append(
    creerLigneInfoLivre(livre, "Titre", livre.titre, [{ cle: "titre", nom: "Titre", valeur: livre.titre }]),
    creerLigneInfoLivre(livre, "Auteur·ice", livre.auteur || "—", [{ cle: "auteur", nom: "Auteur·ice", valeur: livre.auteur }]),
    creerLigneEtagere(livre),
    creerLigneInfoLivre(livre, "Catégorie", TL.categories[categorieLivre(livre)], [{ cle: "categorie", nom: "C'est un…", type: "select", valeur: categorieLivre(livre), options: Object.entries(TL.categories) }]),
    creerLigneFormatsLivre(livre),
  );
  if (livre.formats.length > 1 && (livre.statut === "encours" || livre.statut === "pause")) {
    carte.appendChild(creerLigneInfoLivre(livre, "Je le lis en", TL.formats[livre.format], [{ cle: "format", nom: "Je le lis en", type: "select", valeur: livre.format, options: livre.formats.map((f) => [f, TL.formats[f]]) }]));
  }
  carte.append(
    creerLigneInfoLivre(livre, "Pages", t.pages ? `${t.pages} p.` : "—", [{ cle: "totPages", nom: "Nombre de pages", type: "number", valeur: t.pages || "" }]),
    creerLigneInfoLivre(livre, "Chapitres", t.chapitres ? `${t.chapitres} chap.` : "—", [{ cle: "totChapitres", nom: "Nombre de chapitres", type: "number", valeur: t.chapitres || "" }]),
    creerLigneInfoLivre(livre, "Durée", t.minutes ? texteMinutes(t.minutes) : "—", [{ cle: "totalHeures", nom: "Durée totale (9h30, 9:30, 570 min…)", valeur: dureeCourte(t.minutes) }]),
    creerLigneInfoLivre(livre, "Saga", livre.saga && livre.saga.nom ? `${livre.saga.nom} · tome ${texteTome(livre.saga.tome)}` : "—", [
      { cle: "sagaNom", nom: "Nom de la saga", valeur: livre.saga ? livre.saga.nom : "" },
      { cle: "sagaTome", nom: "Tome (1,5 pour un hors-série)", valeur: livre.saga ? texteTome(livre.saga.tome).replace("?", "") : "" },
    ]),
    creerLigneInfoLivre(livre, "Genres", (livre.genres || []).join(", ") || "—", [{ cle: "genres", nom: "Genres (séparés par des virgules)", valeur: (livre.genres || []).join(", ") }]),
    creerLigneInfoLivre(livre, "Parution", livre.parution ? String(livre.parution).slice(0, 4) : "—", [{ cle: "parution", nom: "Année de parution", valeur: livre.parution }]),
  );
  if (!livre.resume) {
    const ajout = creerLigneInfoLivre(livre, "Résumé", "＋ Ajouter", [{ cle: "resume", nom: "Le résumé", type: "textarea", valeur: "" }]);
    carte.appendChild(ajout);
  }
  zone.appendChild(carte);

  // Ce qui est à moi
  const e = document.createElement("p");
  e.classList.add("etiquette", "etiquette-a-moi");
  e.textContent = "À moi";
  zone.appendChild(e);
  const aMoi = document.createElement("div");
  aMoi.classList.add("carte", "infos-livre");
  aMoi.append(
    creerLigneInfoLivre(livre, "Langue", livre.langue === "Anglais" ? "VO anglais" : livre.langue || "—", [{ cle: "langue", nom: "Langue", valeur: livre.langue }]),
    creerLigneInfoLivre(livre, "Il vient d'où ?", (ORIGINES_LIVRE.find(([c]) => c === livre.origine) || ["", "—"])[1], [{ cle: "origine", nom: "Il vient d'où ?", type: "select", valeur: livre.origine || "", options: ORIGINES_LIVRE }]),
  );
  zone.appendChild(aMoi);
  if (typeof creerChoixCollections === "function") zone.appendChild(creerChoixCollections(livre));

  // Le reste, replié (éditeur, ISBN, résumé à modifier)
  const plus = document.createElement("details");
  plus.classList.add("plus-infos-livre");
  const titre = document.createElement("summary");
  titre.textContent = "Plus de détails";
  const carteBis = document.createElement("div");
  carteBis.classList.add("carte", "infos-livre");
  carteBis.append(
    creerLigneInfoLivre(livre, "Éditeur", livre.editeur || "—", [{ cle: "editeur", nom: "Éditeur", valeur: livre.editeur }]),
    creerLigneInfoLivre(livre, "ISBN", livre.isbn || "—", [{ cle: "isbn", nom: "ISBN", valeur: livre.isbn }]),
  );
  if (livre.resume) carteBis.appendChild(creerLigneInfoLivre(livre, "Résumé", "Modifier", [{ cle: "resume", nom: "Le résumé", type: "textarea", valeur: livre.resume }]));
  plus.append(titre, carteBis);
  zone.appendChild(plus);

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("lien", "petit", "centre", "lien-retirer-livre");
  retirer.textContent = "Retirer ce livre de ma bibliothèque";
  retirer.addEventListener("click", () => {
    agirAvecAnnuler({
      tiroir: livres,
      message: `${livre.titre} est retiré`,
      action: () => (livres.liste = livres.liste.filter((l) => l.id !== livre.id)),
      apres: () => {
        rafraichirLivres();
        if (!trouverLivre(livreOuvert) && document.getElementById("livre").classList.contains("actif")) afficherEcran("livres");
        else if (trouverLivre(livreOuvert) && !document.getElementById("livre").classList.contains("actif") && livreOuvert === livre.id) afficherEcran("livre");
      },
    });
  });
  zone.appendChild(retirer);
}

// ---------- Mes lectures ----------

let moisJoursFiche = null;

function remplirOngletLectures(zone, livre) {
  const lectures = nombreDeLectures(livre);
  const resume = document.createElement("p");
  resume.classList.add("resume-lectures");
  resume.textContent = livre.lectures.length
    ? `${lectures ? `Lu ${lectures} fois · ` : ""}${livre.jours.length} jour${livre.jours.length > 1 ? "s" : ""} de lecture en tout`
    : "Pas encore commencé.";
  zone.appendChild(resume);

  // Chaque lecture, la plus récente en haut
  [...livre.lectures].map((l, i) => [l, i]).reverse().forEach(([l, i]) => zone.appendChild(creerCarteLecture(livre, l, i)));

  // Mes jours avec ce livre : un mois, chaque jour se touche pour l'ajouter ou l'enlever
  if (livre.lectures.length || livre.jours.length) zone.appendChild(creerJoursDuLivre(livre));

  const ajouter = creerBoutonLivre("＋ Ajouter une lecture passée", false, () =>
    ouvrirEdition({
      titre: "Une lecture passée",
      champs: [
        { cle: "debut", nom: "Commencée le", type: "date", valeur: "" },
        { cle: "fin", nom: "Finie le", type: "date", valeur: "" },
        { cle: "format", nom: "En", type: "select", valeur: livre.format, options: Object.entries(TL.formats) },
      ],
      enregistrer: (v) => {
        if (!v.debut && !v.fin) return;
        livre.lectures.push({ debut: v.debut || v.fin, fin: v.fin || "", pauses: [], format: v.format || livre.format });
        totauxDe(livre);
        if (v.format && !livre.formats.includes(v.format)) livre.formats.push(v.format);
        livre.lectures.sort((a, b) => (a.debut || "").localeCompare(b.debut || ""));
        if (v.fin && (livre.statut === "pile" || livre.statut === "preco")) livre.statut = "lu";
        rafraichirLivres();
      },
    }),
  );
  ajouter.classList.add("bouton-ajout-lecture");
  if (livre.statut === "lu") zone.appendChild(creerBoutonLivre("↻ Je le relis", true, () => relireLivre(livre)));
  zone.appendChild(ajouter);
}

function creerCarteLecture(livre, l, i) {
  const carte = document.createElement("article");
  carte.classList.add("carte", "carte-lecture");
  const numero = document.createElement("span");
  numero.classList.add("numero-lecture");
  numero.textContent = i + 1;
  if (!l.fin) numero.classList.add("en-cours");
  else if (l.abandonPage) numero.classList.add("laissee");
  const texte = document.createElement("button");
  texte.type = "button";
  texte.classList.add("texte-lecture");
  const titre = document.createElement("strong");
  const duree = dureeLecture(l);
  const pauses = (l.pauses || []).reduce((s, p) => s + Math.max(0, Math.round((texteEnDate(p.fin || aujourdhuiEnTexte()) - texteEnDate(p.debut)) / UN_JOUR)), 0);
  if (!l.fin) titre.textContent = `${i || l.relecture ? "Relecture" : "En cours"} · depuis le ${formaterDate(l.debut, true)}`;
  else if (l.debut === l.fin) titre.textContent = `Le ${formaterDate(l.fin, true)}`;
  else titre.textContent = `Du ${formaterDate(l.debut, false)} au ${formaterDate(l.fin, true)}`;
  const detail = document.createElement("span");
  detail.classList.add("sous-titre", "petit");
  detail.textContent = [
    l.format && TL.formats[l.format] ? TL.formats[l.format] : "",
    l.abandonPage ? `laissé de côté${l.abandonPage !== "?" ? ` (${/^\d+$/.test(String(l.abandonPage)) ? `p. ${l.abandonPage}` : l.abandonPage})` : ""}` : "",
    `${duree} jour${duree > 1 ? "s" : ""}`,
    pauses ? `dont ${pauses} en pause (pas comptés)` : "",
    !l.fin && livre.statut !== "pile" ? texteProgression(livre) : "",
  ].filter(Boolean).join(" · ");
  texte.append(titre, detail);
  texte.setAttribute("aria-label", `Modifier les dates : ${titre.textContent}`);
  texte.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Les dates de cette lecture",
      champs: [
        { cle: "debut", nom: "Commencée le", type: "date", valeur: l.debut || "" },
        { cle: "fin", nom: l.abandonPage ? "Laissée le" : "Finie le", type: "date", valeur: l.fin || "" },
        { cle: "format", nom: "En", type: "select", valeur: l.format || livre.format, options: Object.entries(TL.formats) },
      ],
      enregistrer: (v) => {
        if (v.format) l.format = v.format;
        if (v.debut) l.debut = v.debut;
        if (l.fin || v.fin) l.fin = v.fin || l.fin;
        rafraichirLivres();
      },
    }),
  );
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("bouton-supprimer");
  retirer.setAttribute("aria-label", "Retirer cette lecture");
  retirer.appendChild(creerIcone("x"));
  retirer.addEventListener("click", () =>
    agirAvecAnnuler({ tiroir: livres, message: "Lecture retirée", action: () => livre.lectures.splice(i, 1), apres: rafraichirLivres }),
  );
  carte.append(numero, texte, retirer);
  return carte;
}

function creerJoursDuLivre(livre) {
  const carte = document.createElement("article");
  carte.classList.add("carte", "calendrier-lecture", "jours-du-livre");
  if (!moisJoursFiche || moisJoursFiche.id !== livre.id) {
    const dernier = livre.jours[livre.jours.length - 1] || (lectureEnCours(livre) && (lectureEnCours(livre).fin || lectureEnCours(livre).debut)) || aujourdhuiEnTexte();
    moisJoursFiche = { id: livre.id, mois: dernier.slice(0, 7) };
  }
  const mois = moisJoursFiche.mois;
  const d = texteEnDate(`${mois}-01`);
  const entete = document.createElement("div");
  entete.classList.add("entete-calendrier-lecture");
  const changer = (delta) => {
    const x = texteEnDate(`${mois}-01`);
    x.setMonth(x.getMonth() + delta);
    moisJoursFiche.mois = dateEnTexte(x).slice(0, 7);
    carte.replaceWith(creerJoursDuLivre(livre));
    if (window.lucide) lucide.createIcons();
  };
  const fleche = (delta, nom, icone) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton-rond");
    b.setAttribute("aria-label", nom);
    b.appendChild(creerIcone(icone));
    b.addEventListener("click", () => changer(delta));
    return b;
  };
  const nom = document.createElement("strong");
  nom.textContent = `Mes jours avec ce livre · ${d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}`;
  const suivant = fleche(1, "Mois suivant", "chevron-right");
  suivant.disabled = mois >= moisEnCours();
  entete.append(fleche(-1, "Mois précédent", "chevron-left"), nom, suivant);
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
  const nbJours = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const auj = aujourdhuiEnTexte();
  for (let n = 1; n <= nbJours; n++) {
    const date = `${mois}-${String(n).padStart(2, "0")}`;
    const cellule = document.createElement("button");
    cellule.type = "button";
    cellule.classList.add("jour-lecture");
    const lu = livre.jours.includes(date);
    cellule.classList.toggle("lu", lu);
    cellule.setAttribute("aria-pressed", lu);
    cellule.setAttribute("aria-label", `${n}${lu ? " : jour de lecture" : ""}`);
    if (lu) cellule.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>`;
    else cellule.textContent = n;
    if (date === auj) cellule.classList.add("aujourdhui");
    cellule.disabled = date > auj;
    cellule.addEventListener("click", () => {
      if (livre.jours.includes(date)) livre.jours = livre.jours.filter((j) => j !== date);
      else noterJourLu(livre, date);
      sauvegarderLivres();
      afficherLivres();
      carte.replaceWith(creerJoursDuLivre(livre));
    });
    grille.appendChild(cellule);
  }
  const bas = document.createElement("p");
  bas.classList.add("sous-titre", "petit");
  bas.textContent = "Touche un jour pour l'ajouter ou l'enlever.";
  carte.append(entete, grille, bas);
  return carte;
}
