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
const ORIGINES_LIVRE = [["", "—"], ["moi", "À moi"], ["kindle", "Kindle / liseuse"], ["audio", "Appli audio"], ["emprunte", "Emprunté"], ["offert", "Offert"], ["biblio", "Bibliothèque"]];

function ficheDe(livre) {
  if (!livre.fiche) livre.fiche = {};
  const f = livre.fiche;
  ["aime", "moins", "seconds", "citations", "humeurs", "tropes", "photos"].forEach((cle) => Array.isArray(f[cle]) || (f[cle] = []));
  if (!f.blocs) f.blocs = {};
  return f;
}

function ouvrirFicheLecture(id) {
  livreOuvert = id;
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

// ---------- 1. La fiche lecture ----------

function afficherFicheLecture() {
  const livre = trouverLivre(livreOuvert);
  const zone = document.getElementById("livre-fiche");
  if (!zone) return;
  zone.replaceChildren();
  if (!livre) return;
  const f = ficheDe(livre);
  document.getElementById("livre-titre").textContent = livre.titre;
  document.getElementById("livre-sous-titre").textContent = "Ma fiche lecture";
  zone.classList.toggle("fiche-carnet", livres.reglages.style === "carnet");
  zone.classList.toggle("fiche-epure", livres.reglages.style !== "carnet");
  zone.classList.toggle("fiche-manuscrite", livres.reglages.manuscrit);

  // L'en-tête léger
  const entete = document.createElement("div");
  entete.classList.add("entete-fiche-livre");
  const infos = document.createElement("span");
  const lectures = nombreDeLectures(livre);
  const pages = !livre.total ? "" : livre.suivi === "minutes" ? texteMinutes(livre.total) : livre.suivi === "chapitres" ? `${livre.total} chap.` : livre.suivi === "pages" ? `${livre.total} p.` : "";
  infos.textContent = [livre.auteur, pages, TL.formats[livre.format].toLowerCase()].filter(Boolean).join(" · ");
  if (lectures) {
    const b = document.createElement("strong");
    b.textContent = ` · lu ${lectures} fois`;
    infos.appendChild(b);
  }
  const boutonInfo = document.createElement("button");
  boutonInfo.type = "button";
  boutonInfo.classList.add("bouton-rond", "bouton-info-livre");
  boutonInfo.setAttribute("aria-label", "La fiche du livre");
  boutonInfo.appendChild(creerIcone("info"));
  boutonInfo.addEventListener("click", () => ouvrirFicheInfo(livre.id));
  entete.append(infos, boutonInfo);
  zone.appendChild(entete);

  // Où j'en suis (si pas encore lu)
  if (livre.statut !== "lu") zone.appendChild(creerEtatLecture(livre));

  // La saga
  if (livre.saga && livre.saga.nom) zone.appendChild(creerBandeauSaga(livre));

  // L'essentiel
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
  };
  dessinerEtoiles();
  zone.appendChild(ligneEtoiles);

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
  if (window.lucide) lucide.createIcons();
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
    preco: ["Il est sorti !", () => {
      livre.statut = "pile";
      rafraichirLivres();
    }],
  }[livre.statut];
  if (actions) carte.appendChild(creerBoutonLivre(actions[0], true, actions[1]));
  return carte;
}

// La saga en couvertures : ‹ tome précédent · tome suivant ›
function creerBandeauSaga(livre) {
  const tomes = livres.liste
    .filter((l) => l.saga && l.saga.nom === livre.saga.nom)
    .sort((a, b) => (Number(a.saga.tome) || 0) - (Number(b.saga.tome) || 0));
  const bandeau = document.createElement("div");
  bandeau.classList.add("bandeau-saga");
  const tome = Number(livre.saga.tome) || 0;
  const precedent = tomes.find((l) => Number(l.saga.tome) === tome - 1);
  const suivant = tomes.find((l) => Number(l.saga.tome) === tome + 1);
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
  etiquette.textContent = `${livre.saga.nom} · tome ${livre.saga.tome || "?"}`;
  const rangee = document.createElement("div");
  rangee.classList.add("couvertures-saga");
  tomes.forEach((l) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("tome-saga");
    b.classList.toggle("actuel", l === livre);
    b.classList.toggle("lu", l.statut === "lu");
    b.setAttribute("aria-label", `Tome ${l.saga.tome} : ${l.titre}`);
    b.appendChild(creerCouverture(l, "mini"));
    b.addEventListener("click", () => l !== livre && ouvrirFicheLecture(l.id));
    rangee.appendChild(b);
  });
  milieu.append(etiquette, rangee);
  bandeau.appendChild(milieu);
  const droite = fleche(suivant, suivant ? `tome ${suivant.saga.tome} ›` : "›", "suivant");
  bandeau.appendChild(droite);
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

// ---------- 2. La fiche du livre ⓘ ----------

function ouvrirFicheInfo(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  const contenu = document.createElement("div");
  contenu.classList.add("fiche-info-livre");

  const haut = document.createElement("div");
  haut.classList.add("haut-fiche-info");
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
      ouvrirFicheInfo(livre.id);
    } catch (e) {
      montrerPetitMessage("Cette image n'a pas pu être lue");
    }
  });
  photo.append(entree, creerCouverture(livre, "grande"));
  const texte = document.createElement("div");
  const titre = document.createElement("p");
  titre.classList.add("titre-fiche-info");
  titre.textContent = livre.titre;
  const auteur = document.createElement("p");
  auteur.classList.add("sous-titre");
  auteur.textContent = livre.auteur;
  const pastilles = document.createElement("div");
  pastilles.classList.add("pastilles-fiche-info");
  [...(livre.genres || []), livre.langue === "Anglais" ? "VO anglais" : livre.langue].filter(Boolean).forEach((g) => {
    const p = document.createElement("span");
    p.classList.add("pastille-info-livre");
    p.textContent = g;
    pastilles.appendChild(p);
  });
  texte.append(titre, auteur, pastilles);
  haut.append(photo, texte);
  contenu.appendChild(haut);

  if (livre.resume) {
    const resume = document.createElement("p");
    resume.classList.add("resume-livre", "replie");
    resume.textContent = livre.resume;
    resume.addEventListener("click", () => resume.classList.toggle("replie"));
    contenu.appendChild(resume);
  }

  // Les infos, chacune modifiable d'un tap
  const carte = document.createElement("div");
  carte.classList.add("carte", "infos-livre");
  const totalTexte = livre.suivi === "minutes" || livre.format === "audio" ? (livre.total ? texteMinutes(livre.total) : "—") : livre.total || "—";
  const lignes = [
    ["Titre", livre.titre, [{ cle: "titre", nom: "Titre", valeur: livre.titre }]],
    ["Auteur·ice", livre.auteur || "—", [{ cle: "auteur", nom: "Auteur·ice", valeur: livre.auteur }]],
    ["Saga", livre.saga && livre.saga.nom ? `${livre.saga.nom} · tome ${livre.saga.tome || "?"}` : "—", [
      { cle: "sagaNom", nom: "Nom de la saga", valeur: livre.saga ? livre.saga.nom : "" },
      { cle: "sagaTome", nom: "Tome", type: "number", valeur: livre.saga ? livre.saga.tome : "" },
    ]],
    [livre.format === "audio" ? "Durée totale" : livre.suivi === "chapitres" ? "Chapitres" : "Pages", totalTexte, [
      livre.format === "audio"
        ? { cle: "totalHeures", nom: "Durée totale (en heures)", type: "number", valeur: livre.total ? Math.round((livre.total / 60) * 10) / 10 : "" }
        : { cle: "total", nom: livre.suivi === "chapitres" ? "Nombre de chapitres" : "Nombre de pages", type: "number", valeur: livre.total || "" },
    ]],
    ["Format", TL.formats[livre.format], [{ cle: "format", nom: "Format", type: "select", valeur: livre.format, options: Object.entries(TL.formats) }]],
    ["Langue", livre.langue || "—", [{ cle: "langue", nom: "Langue", valeur: livre.langue }]],
    ["Genres", (livre.genres || []).join(", ") || "—", [{ cle: "genres", nom: "Genres (séparés par des virgules)", valeur: (livre.genres || []).join(", ") }]],
    ["Éditeur · parution", [livre.editeur, livre.parution].filter(Boolean).join(" · ") || "—", [
      { cle: "editeur", nom: "Éditeur", valeur: livre.editeur },
      { cle: "parution", nom: "Parution", valeur: livre.parution },
    ]],
    ["ISBN", livre.isbn || "—", [{ cle: "isbn", nom: "ISBN", valeur: livre.isbn }]],
    ["Il vient d'où ?", (ORIGINES_LIVRE.find(([c]) => c === livre.origine) || ["", "—"])[1], [{ cle: "origine", nom: "Il vient d'où ?", type: "select", valeur: livre.origine || "", options: ORIGINES_LIVRE }]],
  ];
  lignes.forEach(([nom, valeur, champs]) => {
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
            else if (cle === "totalHeures") livre.total = Math.round((Number(x) || 0) * 60);
            else if (cle === "titre" && !x) return;
            else livre[cle] = x;
          });
          if ("sagaNom" in val) livre.saga = val.sagaNom ? { nom: val.sagaNom, tome: val.sagaTome ? String(val.sagaTome) : "" } : null;
          if (!suivisPourFormat(livre.format).includes(livre.suivi)) livre.suivi = livre.format === "audio" ? "minutes" : "pages";
          rafraichirLivres();
          ouvrirFicheInfo(livre.id);
        },
      }),
    );
    carte.appendChild(ligne);
  });
  contenu.appendChild(carte);
  if (typeof creerChoixCollections === "function") contenu.appendChild(creerChoixCollections(livre));

  // Mes lectures
  if (livre.lectures.length) {
    const hist = document.createElement("div");
    hist.classList.add("carte", "historique-lectures");
    const e = document.createElement("p");
    e.classList.add("etiquette");
    e.textContent = "Mes lectures";
    hist.appendChild(e);
    livre.lectures.forEach((l) => {
      const debut = formaterDate(l.debut, true);
      const ligne = (couleur, texteLigne) => {
        const p = document.createElement("p");
        p.classList.add("ligne-historique");
        const point = document.createElement("span");
        point.classList.add("point-historique");
        point.style.background = couleur;
        p.append(point, texteLigne);
        hist.appendChild(p);
      };
      ligne("var(--sauge)", `Commencé le ${debut}`);
      (l.pauses || []).forEach((p) =>
        ligne("var(--peche)", `Pause du ${formaterDate(p.debut, false)}${p.fin ? ` au ${formaterDate(p.fin, false)}` : ""} (non comptée)`),
      );
      if (l.fin) {
        const duree = dureeLecture(l);
        ligne(l.abandonPage ? "var(--lavande)" : "var(--or)", l.abandonPage ? `Laissé de côté le ${formaterDate(l.fin, true)} (${l.abandonPage})` : `Fini le ${formaterDate(l.fin, true)} · ${duree} jour${duree > 1 ? "s" : ""} ✦`);
      }
    });
    const jours = document.createElement("p");
    jours.classList.add("sous-titre", "petit");
    jours.textContent = `${livre.jours.length} jour${livre.jours.length > 1 ? "s" : ""} de lecture en tout`;
    hist.appendChild(jours);
    contenu.appendChild(hist);
  }

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("lien", "petit", "centre", "lien-retirer-livre");
  retirer.textContent = "Retirer ce livre de ma bibliothèque";
  retirer.addEventListener("click", () => {
    fermerFeuilleLivre();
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
  contenu.appendChild(retirer);
  ouvrirFeuilleLivre("ⓘ La fiche du livre", contenu, "feuille-fiche-info");
}
