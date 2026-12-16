// =====================================================
// Crochet, plus pratique (maquette Crochet2.dc.html, validée le 16 déc.)
//   C1 · l'accueil allégé : le statut en petit dans le ciel, le projet en cours en récap
//   C2 · Projets : une vraie liste, avec les filtres En cours / À commencer / Terminés / Abandonnés
//   C3 · la page du projet : photos, statut, date de début, description, liens utiles, barre du rang
//   C4 · le patron cumulable : la vidéo découpée + des photos du patron + du texte
//   C5 · Je compte : la référence du patron pour le rang en cours (facultative)
//   C6 · Mes carrés : gardés tels quels
//   C7 · le carnet : mes retours + ce qui se note tout seul (rangs, carrés, fini, abandonné)
//   C8 · Ressources : à acheter (par projet), mes placards, tutos et liens, mes points
//   C9 · un nouveau projet
//
// Nouveaux champs (tiroir « atelier », sur le loisir crochet) :
//   projet.etat = "" (en cours) | "acommencer" | "abandonne"   (projet.fini = date : terminé)
//   projet.abandonneLe, projet.description, projet.photos = [id], projet.liens = [{ id, titre, url }]
//   projet.patronPhotos = [id], projet.patronTexte, projet.refRangs = { "14": "3 ms, dim ×6" }
//   projet.materiel = [{ id, nom, achete }], projet.note
//   loisir.rangsJour = [{ date, projetId, de, a }]       (le carnet qui se remplit tout seul)
//   loisir.retours = [{ id, date, texte, projetId }]      (mes retours écrits)
//   loisir.placards = { laines: [{ id, nom, couleur, quantite }], outils: "" }
// =====================================================

const ETATS_PROJET_CR = {
  encours: { nom: "En cours", court: "EN COURS", fond: "#E3F3EA", encre: "#3f7a5c" },
  acommencer: { nom: "À commencer", court: "À COMMENCER", fond: "#FFF3CF", encre: "#7d5a0c" },
  termine: { nom: "Terminé", court: "TERMINÉ ✦", fond: "#EFE8FD", encre: "#4a3f8a" },
  abandonne: { nom: "Abandonné", court: "ABANDONNÉ", fond: "#F0EDF9", encre: "#6b6790" },
};
const NOMS_ETAPES_LOISIR_CR = { envie: "Envie d'essayer", test: "En test", adopte: "Adopté ✦", range: "Pas pour moi" };
const idCr = () => `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function etatProjetCr(p) {
  if (p.fini) return "termine";
  if (p.etat === "abandonne") return "abandonne";
  if (p.etat === "acommencer") return "acommencer";
  return "encours";
}
function loisirDuProjetCr(projet) {
  return atelier.loisirs.find((l) => (l.projets || []).includes(projet)) || null;
}
function elCr(balise, classes, texte) {
  const e = document.createElement(balise);
  if (classes) e.className = classes;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function boutonCr(texte, classe, action, icone) {
  const b = elCr("button", classe || "bouton-doux");
  b.type = "button";
  if (icone) b.append(creerIcone(icone), " ");
  b.append(texte);
  b.addEventListener("click", action);
  return b;
}
function pastilleCr(texte, choisie, action) {
  const b = elCr("button", "pastille-temps" + (choisie ? " choisie" : ""), texte);
  b.type = "button";
  b.setAttribute("aria-pressed", !!choisie);
  b.addEventListener("click", action);
  return b;
}
function etiquetteCr(texte) {
  return elCr("p", "etiquette-cr", texte);
}
function tagEtatCr(etat) {
  const e = ETATS_PROJET_CR[etat];
  const t = elCr("span", "tag-etat-cr", e.court);
  t.style.background = e.fond;
  t.style.color = e.encre;
  return t;
}
function vignetteProjetCr(loisir, projet, classe) {
  const v = elCr("span", classe || "vignette-projet-cr");
  const photoId = (projet.photos || [])[0] || photoDuProjet(loisir, projet);
  if (photoId) {
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, photoId);
    v.appendChild(img);
  } else if (projet.video) {
    const img = document.createElement("img");
    img.alt = "";
    img.src = vignetteYoutube(projet.video.id);
    img.addEventListener("error", () => img.remove());
    v.appendChild(img);
  }
  return v;
}
function choisirPhotoCr(quandCestGarde) {
  const champ = document.createElement("input");
  champ.type = "file";
  champ.accept = "image/*";
  champ.hidden = true;
  document.body.appendChild(champ);
  champ.addEventListener("change", async () => {
    const fichier = champ.files[0];
    champ.remove();
    if (!fichier) return;
    try {
      quandCestGarde(await enregistrerPhoto(fichier));
    } catch (e) {
      montrerPetitMessage("La photo n'a pas pu être gardée");
    }
  });
  champ.click();
}
function actionsCr(titre, actions) {
  const liste = elCr("div", "actions-cr");
  actions.forEach(([icone, texte, action]) =>
    liste.appendChild(
      boutonCr(texte, "bouton-doux", () => {
        fermerFeuilleLivre();
        action();
      }, icone),
    ),
  );
  ouvrirFeuilleLivre(titre, liste, "feuille-cr");
}
function voirPhotoCr(photoId) {
  const img = document.createElement("img");
  img.alt = "";
  img.className = "photo-grande-cr";
  afficherPhoto(img, photoId);
  ouvrirFeuilleLivre("", img, "feuille-cr");
}
// Le rang en cours : de quoi faire une barre d'avancement
function avancementProjetCr(projet) {
  if (projet.carres && typeof totalCarres === "function") {
    const { faits, total } = totalCarres(projet);
    if (total) return { pc: Math.round((faits / total) * 100), texte: `${faits} / ${total} carrés` };
  }
  const etapes = projet.etapes || [];
  const fin = finDeLEtape(etapeEnCours(projet));
  const c = compteurDe(projet);
  const etape = etapeEnCours(projet);
  const texte = [etape ? etape.nom : "", c.valeur ? `rang ${c.valeur}${fin ? ` / ${fin}` : ""}` : ""].filter(Boolean).join(" · ");
  if (etapes.length) return { pc: Math.round((etapes.filter((e) => e.fait).length / etapes.length) * 100), texte };
  return { pc: null, texte };
}
function barreCr(pc, couleur) {
  const b = elCr("span", "barre-cr");
  const plein = elCr("span", "");
  plein.style.width = `${pc}%`;
  if (couleur) plein.style.background = couleur;
  b.appendChild(plein);
  return b;
}

// =====================================================
// La fiche du loisir crochet : statut discret, onglets Mon crochet · Projets · Carnet · Ressources
// =====================================================

const zoneProjetsCr = elCr("div", "zone-onglet-cr");
zoneProjetsCr.id = "projets-crochet";
const zoneCarnetCr = elCr("div", "zone-onglet-cr");
zoneCarnetCr.id = "carnet-crochet";
const zoneRessourcesCr = elCr("div", "zone-onglet-cr");
zoneRessourcesCr.id = "ressources-crochet";
const ongletRessourcesCr = elCr("button", "", "Ressources");
ongletRessourcesCr.type = "button";
ongletRessourcesCr.dataset.onglet = "ressources";
ongletRessourcesCr.setAttribute("role", "tab");
ongletRessourcesCr.hidden = true;
ongletRessourcesCr.addEventListener("click", () => choisirOngletLoisir("ressources"));
(function poserLesZonesCr() {
  const barre = feuilleLoisir.querySelector(".onglets-loisir");
  if (!barre) return;
  barre.appendChild(ongletRessourcesCr);
  const accueil = document.getElementById("accueil-crochet") || barre;
  accueil.after(zoneProjetsCr, zoneCarnetCr, zoneRessourcesCr);
  [zoneProjetsCr, zoneCarnetCr, zoneRessourcesCr].forEach((z) => (z.hidden = true));
})();

const choisirOngletLoisirAvantCr = choisirOngletLoisir;
choisirOngletLoisir = function (code) {
  const crochet = estCrochet(loisirDe(loisirOuvert));
  if (!crochet && code === "ressources") code = "apprends";
  choisirOngletLoisirAvantCr(code);
  zoneProjetsCr.hidden = !(crochet && code === "projets");
  zoneCarnetCr.hidden = !(crochet && code === "carnet");
  zoneRessourcesCr.hidden = !(crochet && code === "ressources");
  ongletRessourcesCr.classList.toggle("choisi", code === "ressources");
  ongletRessourcesCr.setAttribute("aria-selected", code === "ressources");
  if (crochet) {
    // les anciennes sections Projets, Carnet, J'apprends et Matériel laissent la place aux nouvelles
    feuilleLoisir.querySelectorAll(":scope > details.section-loisir").forEach((s) => (s.hidden = true));
    const budget = document.getElementById("section-budget-loisir");
    if (budget) budget.hidden = true;
  }
};

const afficherFicheLoisirAvantCr = afficherFicheLoisir;
afficherFicheLoisir = function () {
  afficherFicheLoisirAvantCr();
  const loisir = loisirDe(loisirOuvert);
  const crochet = estCrochet(loisir);
  feuilleLoisir.classList.toggle("crochet-pratique", crochet);
  ongletRessourcesCr.hidden = !crochet;
  feuilleLoisir.querySelectorAll('.onglets-loisir [data-onglet="apprends"], .onglets-loisir [data-onglet="materiel"]').forEach((b) => (b.hidden = crochet));
  if (!crochet) {
    [zoneProjetsCr, zoneCarnetCr, zoneRessourcesCr].forEach((z) => (z.hidden = true));
    // le carnet de pratique (appris, envies) retourne dans le Carnet des autres loisirs
    const bloc = document.getElementById("carnet-pratique");
    const liste = document.getElementById("liste-essais");
    if (bloc && liste && zoneRessourcesCr.contains(bloc)) liste.before(bloc);
    return;
  }
  // Le statut passe en petit dans le ciel
  const resume = document.getElementById("loisir-resume-page");
  if (resume) {
    const n = loisir.essais.length + (loisir.rangsJour || []).filter((r) => !loisir.essais.some((e) => e.date === r.date)).length;
    const depuis = loisir.dateDebut ? texteEnDate(loisir.dateDebut).toLocaleDateString("fr-FR", { month: "long" }) : "";
    resume.textContent = [NOMS_ETAPES_LOISIR_CR[loisir.etape] || "", n ? `${n} séance${n > 1 ? "s" : ""}${depuis ? ` depuis ${depuis}` : ""}` : ""].filter(Boolean).join(" · ");
  }
  try {
    dessinerProjetsCr(loisir);
    dessinerCarnetCr(loisir);
    dessinerRessourcesCr(loisir);
  } catch (erreur) {
    console.error("Crochet :", erreur);
  }
  if (["apprends", "materiel"].includes(ongletLoisir)) choisirOngletLoisir("ressources");
  else choisirOngletLoisir(ongletLoisir);
  if (window.lucide) lucide.createIcons();
};

// =====================================================
// C1 · L'accueil allégé
// =====================================================

const afficherAccueilCrochetAvantCr = afficherAccueilCrochet;
afficherAccueilCrochet = function (loisir) {
  afficherAccueilCrochetAvantCr(loisir);
  const zone = document.getElementById("accueil-crochet");
  // Le projet en cours devient un récap : il ouvre sa page
  const projet = (loisir.projets || []).filter((p) => etatProjetCr(p) === "encours").sort((a, b) => (b.touche || b.debut || "").localeCompare(a.touche || a.debut || ""))[0];
  const ancienne = zone.querySelector(".carte-encours-crochet");
  if (ancienne) {
    if (projet) {
      const recap = elCr("button", "carte recap-encours-cr");
      recap.type = "button";
      recap.appendChild(vignetteProjetCr(loisir, projet));
      const t = elCr("span", "texte-recap-cr");
      const av = avancementProjetCr(projet);
      t.append(elCr("small", "", "EN COURS"), elCr("strong", "", projet.nom));
      if (av.texte) t.appendChild(elCr("span", "", av.texte));
      if (av.pc !== null) t.appendChild(barreCr(av.pc));
      recap.append(t, creerIcone("chevron-right"));
      recap.addEventListener("click", () => ouvrirProjetCrochet(projet.id));
      ancienne.replaceWith(recap);
    } else {
      const vide = elCr("div", "carte recap-encours-cr vide");
      vide.append(elCr("span", "sous-titre petit", "Pas de projet en cours. Un petit lapin, une veste, un chouchou ?"), boutonCr("＋ Un projet", "bouton", () => nouveauProjetCr()));
      ancienne.replaceWith(vide);
    }
  }
  // Les projets en carrés : seulement ceux en cours
  // « Mes projets » : « Tout voir » mène à l'onglet Projets
  zone.querySelectorAll(".titre-crochet").forEach((titre) => {
    const h = titre.querySelector("h2");
    if (!h) return;
    if (h.textContent === "Mes projets") {
      const lien = titre.querySelector(".lien-titre-crochet");
      if (lien) {
        const nouveau = boutonCr("Tout voir ›", "lien-titre-crochet", () => choisirOngletLoisir("projets"));
        lien.replaceWith(nouveau);
      }
    }
    if (h.textContent === "Idées et liens utiles") {
      // Les idées et liens se déplient à la fin, pour alléger
      const bloc = elCr("details", "carte idees-repliees-cr");
      const resume = elCr("summary", "");
      const n = (loisir.idees || []).length;
      resume.append(elCr("b", "", "Idées et liens utiles"), elCr("span", "doux-cr", n ? `${n} ▾` : "▾"));
      bloc.appendChild(resume);
      const ajouter = boutonCr("＋ Ajouter", "lien-titre-crochet", () => modifierIdeeCrochet(loisir, null));
      const suite = [];
      let el = titre.nextElementSibling;
      while (el) {
        suite.push(el);
        el = el.nextElementSibling;
      }
      titre.replaceWith(bloc);
      suite.forEach((e) => bloc.appendChild(e));
      bloc.appendChild(ajouter);
    }
  });
};

// =====================================================
// C2 · Projets : la liste et ses filtres
// =====================================================

let filtreProjetsCr = "encours";
function dessinerProjetsCr(loisir) {
  const zone = zoneProjetsCr;
  zone.replaceChildren();
  const projets = loisir.projets || [];
  const compte = (etat) => projets.filter((p) => etatProjetCr(p) === etat).length;
  if (!compte(filtreProjetsCr) && projets.length && filtreProjetsCr === "encours") {
    filtreProjetsCr = ["acommencer", "termine", "abandonne"].find((e) => compte(e)) || "encours";
  }
  const filtres = elCr("div", "filtres-cr");
  Object.entries(ETATS_PROJET_CR).forEach(([code, e]) => {
    const n = compte(code);
    const nom = { encours: "En cours", acommencer: "À commencer", termine: "Terminés", abandonne: "Abandonnés" }[code];
    filtres.appendChild(pastilleCr(n ? `${nom} · ${n}` : nom, filtreProjetsCr === code, () => {
      filtreProjetsCr = code;
      dessinerProjetsCr(loisir);
      if (window.lucide) lucide.createIcons();
    }));
  });
  zone.appendChild(filtres);
  const liste = projets
    .filter((p) => etatProjetCr(p) === filtreProjetsCr)
    .sort((a, b) => (b.fini || b.touche || b.debut || "").localeCompare(a.fini || a.touche || a.debut || ""));
  if (!liste.length) {
    const vide = { encours: "Aucun projet en cours pour l'instant.", acommencer: "Les projets qui te font envie, pas encore commencés, viendront ici.", termine: "Tes projets finis viendront ici ✦", abandonne: "Rien d'abandonné : tant mieux, ou pas encore !" }[filtreProjetsCr];
    zone.appendChild(elCr("p", "sous-titre petit", vide));
  }
  liste.forEach((p) => zone.appendChild(ligneProjetCr(loisir, p)));
  zone.appendChild(boutonCr("Un projet", "bouton", () => nouveauProjetCr(filtreProjetsCr === "acommencer" ? "acommencer" : "encours"), "plus"));
}
function ligneProjetCr(loisir, p) {
  const carte = elCr("button", "carte ligne-projet-cr");
  carte.type = "button";
  carte.appendChild(vignetteProjetCr(loisir, p));
  const t = elCr("span", "texte-ligne-projet-cr");
  const haut = elCr("span", "haut-ligne-projet-cr");
  haut.append(elCr("b", "", p.nom), tagEtatCr(etatProjetCr(p)));
  t.appendChild(haut);
  const av = avancementProjetCr(p);
  const etat = etatProjetCr(p);
  const detail =
    etat === "termine" ? `Fini le ${formaterDate(p.fini, false)}` : etat === "abandonne" ? p.description || "Mis de côté" : [p.description, etat === "encours" ? av.texte : ""].filter(Boolean).join(" · ") || (p.carres ? "Granny squares" : "");
  if (detail) t.appendChild(elCr("span", "doux-cr", detail));
  if (etat === "encours" && av.pc !== null) t.appendChild(barreCr(av.pc, p.carres ? "#b9a6ee" : ""));
  carte.append(t, creerIcone("chevron-right"));
  carte.addEventListener("click", () => ouvrirProjetCrochet(p.id));
  return carte;
}

// ---------- C9 · Un nouveau projet ----------
function nouveauProjetCr(etatParDefaut) {
  const etat = { nom: "", description: "", statut: etatParDefaut === "acommencer" ? "acommencer" : "encours", carres: false, lien: "", photoId: "" };
  const zone = elCr("div", "nouveau-projet-cr");
  const nom = elCr("input", "champ-note");
  nom.placeholder = "Le nom du projet (ex. Sac au crochet)";
  nom.setAttribute("aria-label", "Le nom du projet");
  const desc = elCr("input", "champ-note");
  desc.placeholder = "Une courte description (facultatif)";
  desc.setAttribute("aria-label", "Une courte description");
  const statut = elCr("div", "puces-cr");
  const sorte = elCr("div", "puces-cr");
  const extras = elCr("div", "puces-cr");
  const lien = elCr("input", "champ-note");
  lien.type = "url";
  lien.placeholder = "Un lien : vidéo YouTube, patron… (facultatif)";
  lien.setAttribute("aria-label", "Un lien");
  const dessiner = () => {
    statut.replaceChildren(
      pastilleCr("À commencer", etat.statut === "acommencer", () => ((etat.statut = "acommencer"), dessiner())),
      pastilleCr("En cours", etat.statut === "encours", () => ((etat.statut = "encours"), dessiner())),
    );
    sorte.replaceChildren(
      pastilleCr("Classique", !etat.carres, () => ((etat.carres = false), dessiner())),
      pastilleCr("En carrés (granny)", etat.carres, () => ((etat.carres = true), dessiner())),
    );
    extras.replaceChildren(
      pastilleCr(etat.photoId ? "✓ Une photo" : "＋ Une photo", !!etat.photoId, () =>
        choisirPhotoCr((id) => {
          etat.photoId = id;
          dessiner();
        }),
      ),
    );
  };
  dessiner();
  zone.append(nom, desc, etiquetteCr("OÙ EN EST-IL ?"), statut, etiquetteCr("C'EST UN PROJET…"), sorte, lien, extras);
  zone.appendChild(
    boutonCr("Créer le projet ✦", "bouton", () => {
      const leNom = nom.value.trim();
      if (!leNom) return montrerPetitMessage("Donne-lui un petit nom");
      const loisir = loisirCrochet();
      if (!loisir) return;
      if (!loisir.projets) loisir.projets = [];
      const url = lien.value.trim();
      const idVideo = idYoutube(url);
      const projet = {
        id: String(nouvelId()),
        nom: majuscule(leNom),
        description: desc.value.trim(),
        lien: idVideo ? "" : url,
        photoId: "",
        photos: etat.photoId ? [etat.photoId] : [],
        debut: aujourdhuiEnTexte(),
        fini: "",
        etat: etat.statut === "acommencer" ? "acommencer" : "",
        etapes: [],
        compteur: { nom: "Rangs", valeur: 0 },
        touche: new Date().toISOString(),
      };
      if (idVideo) projet.video = { url, id: idVideo };
      if (etat.carres) projet.carres = { couleurs: [], journal: [], plan: {} };
      loisir.projets.push(projet);
      sauverCrochet();
      fermerFeuilleLivre();
      filtreProjetsCr = etatProjetCr(projet);
      afficherAtelier();
      afficherFicheLoisir();
      montrerPetitMessage("Nouveau projet, bonne création ✦");
      ouvrirProjetCrochet(projet.id, projet.carres ? "carres" : "patron");
    }),
  );
  ouvrirFeuilleLivre("Un projet", zone, "feuille-cr");
  setTimeout(() => nom.focus(), 50);
}
// L'ancien « ＋ Nouveau » passe aussi par la nouvelle feuille
nouveauProjetCrochet = function () {
  nouveauProjetCr();
};

// =====================================================
// C3 · La page du projet
// =====================================================

afficherProjetCrochet = function () {
  const loisir = loisirCrochet();
  const projet = loisir && projetDe(loisir, projetCrochetOuvert);
  if (!projet) return;
  ["photos", "liens", "patronPhotos", "materiel"].forEach((k) => {
    if (!Array.isArray(projet[k])) projet[k] = [];
  });
  // l'ancienne photo de couverture rejoint le bandeau
  if (projet.photoId && !projet.photos.includes(projet.photoId)) projet.photos.unshift(projet.photoId);
  if (ongletProjetCrochet === "fiche") ongletProjetCrochet = "notes";
  if (ongletProjetCrochet === "carres" && !projet.carres) ongletProjetCrochet = "patron";
  const etat = etatProjetCr(projet);
  document.getElementById("crochet-projet-retour").textContent = "Projets";
  document.getElementById("crochet-projet-nom").textContent = projet.nom;
  const seances = loisir.essais.filter((e) => e.projetId === projet.id).length + (loisir.rangsJour || []).filter((r) => r.projetId === projet.id).length;
  document.getElementById("crochet-projet-resume").textContent =
    etat === "termine"
      ? `Fini le ${formaterDate(projet.fini, false)} ✦`
      : etat === "abandonne"
        ? "Mis de côté"
        : etat === "acommencer"
          ? "À commencer"
          : [`Commencé le ${formaterDate(projet.debut, false)}`, seances ? `${seances} séance${seances > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  const page = document.getElementById("crochet-projet-page");
  page.replaceChildren();
  try {
    hautProjetCr(page, loisir, projet);
    const onglets = [
      ["patron", "Le patron"],
      ["materiel", "Matériel"],
      ["notes", "Mes notes"],
    ];
    if (projet.carres) onglets.unshift(["carres", "Mes carrés"]);
    const barre = elCr("div", "onglets-loisir onglets-crochet");
    barre.setAttribute("role", "tablist");
    onglets.forEach(([code, nom]) => {
      const b = elCr("button", code === ongletProjetCrochet ? "choisi" : "", nom);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", code === ongletProjetCrochet);
      b.addEventListener("click", () => {
        ongletProjetCrochet = code;
        afficherProjetCrochet();
      });
      barre.appendChild(b);
    });
    page.appendChild(barre);
    if (ongletProjetCrochet === "carres") remplirCarresCrochet(page, projet);
    else if (ongletProjetCrochet === "materiel") materielProjetCr(page, loisir, projet);
    else if (ongletProjetCrochet === "notes") notesProjetCr(page, loisir, projet);
    else patronCr(page, loisir, projet);
    // La barre du rang en cours, toujours là (sauf projet fini, abandonné ou pas commencé)
    page.querySelectorAll(".barre-rang-crochet").forEach((b) => b.remove());
    if (etat === "encours") page.appendChild(creerBarreRang(projet));
  } catch (erreur) {
    console.error("Projet crochet :", erreur);
    page.appendChild(elCr("p", "sous-titre petit", `Petit souci d'affichage (${erreur.message}).`));
  }
  if (window.lucide) lucide.createIcons();
};

function hautProjetCr(page, loisir, projet) {
  // Les photos en bandeau
  const bandeau = elCr("div", "bandeau-photos-cr");
  projet.photos.forEach((id, i) => {
    const b = elCr("button", "photo-bandeau-cr" + (i === 0 ? " premiere" : ""));
    b.type = "button";
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, id);
    b.appendChild(img);
    b.setAttribute("aria-label", i === 0 ? "Photo de couverture" : `Photo ${i + 1}`);
    b.addEventListener("click", () =>
      actionsCr("Cette photo", [
        ["maximize-2", "La voir en grand", () => voirPhotoCr(id)],
        ...(i > 0 ? [["star", "En couverture", () => {
          projet.photos.splice(i, 1);
          projet.photos.unshift(id);
          projet.photoId = id;
          rafraichirProjetCrochet();
        }]] : []),
        ["trash-2", "Retirer", () =>
          agirAvecAnnuler({
            tiroir: atelier,
            message: "La photo est retirée",
            action: () => {
              const p = projetDe(loisirCrochet(), projet.id);
              p.photos = p.photos.filter((x) => x !== id);
              if (p.photoId === id) p.photoId = p.photos[0] || "";
            },
            apres: () => {
              sauverCrochet();
              afficherProjetCrochet();
            },
          })],
      ]),
    );
    bandeau.appendChild(b);
  });
  const ajout = elCr("button", "ajout-photo-cr");
  ajout.type = "button";
  ajout.setAttribute("aria-label", "Ajouter une photo");
  ajout.appendChild(creerIcone("plus"));
  ajout.addEventListener("click", () =>
    choisirPhotoCr((id) => {
      projet.photos.push(id);
      if (!projet.photoId) projet.photoId = id;
      rafraichirProjetCrochet();
    }),
  );
  bandeau.appendChild(ajout);
  page.appendChild(bandeau);

  // Statut et date de début
  const puces = elCr("div", "puces-cr");
  const etat = etatProjetCr(projet);
  const e = ETATS_PROJET_CR[etat];
  const statut = pastilleCr(`${e.nom} ▾`, false, () => changerEtatProjetCr(projet));
  statut.style.background = e.fond;
  statut.style.color = e.encre;
  puces.appendChild(statut);
  puces.appendChild(
    pastilleCr(`Commencé le ${formaterDate(projet.debut, false)} ✎`, false, () =>
      ouvrirEdition({
        titre: "Commencé le",
        champs: [{ cle: "debut", nom: "La date de début", type: "date", valeur: projet.debut }],
        enregistrer: (v) => {
          if (v.debut) projet.debut = v.debut;
          rafraichirProjetCrochet();
        },
      }),
    ),
  );
  page.appendChild(puces);

  // La petite description
  const desc = elCr("button", "description-cr" + (projet.description ? "" : " vide"), projet.description || "＋ Une petite description");
  desc.type = "button";
  desc.addEventListener("click", () =>
    ouvrirEdition({
      titre: projet.nom,
      champs: [
        { cle: "nom", nom: "Le nom", valeur: projet.nom },
        { cle: "description", nom: "Une courte description", type: "textarea", valeur: projet.description || "" },
      ],
      enregistrer: (v) => {
        if (v.nom) projet.nom = v.nom;
        projet.description = (v.description || "").trim();
        rafraichirProjetCrochet();
      },
    }),
  );
  page.appendChild(desc);

  // Mes liens utiles
  const liens = elCr("div", "carte liens-cr");
  const haut = elCr("div", "haut-carte-cr");
  haut.appendChild(etiquetteCr("MES LIENS UTILES"));
  haut.appendChild(boutonCr("Un lien", "lien-titre-crochet", () => modifierLienCr(projet, null), "plus"));
  liens.appendChild(haut);
  const ligne = (icone, fond, titre, sous, action, href) => {
    const l = elCr(href ? "a" : "button", "ligne-lien-cr");
    if (href) {
      l.href = href;
      l.target = "_blank";
      l.rel = "noopener";
    } else l.type = "button";
    const ic = elCr("span", "icone-lien-cr");
    ic.style.background = fond;
    ic.appendChild(creerIcone(icone));
    const t = elCr("span", "texte-lien-cr");
    t.appendChild(elCr("b", "", titre));
    if (sous) t.appendChild(elCr("span", "doux-cr", sous));
    l.append(ic, t);
    if (action) l.addEventListener("click", action);
    return l;
  };
  let rien = true;
  if (projet.video) {
    rien = false;
    const n = (projet.etapes || []).length;
    liens.appendChild(ligne("youtube", "#FDE4E1", "La vidéo du patron", n ? `découpée en ${n} étape${n > 1 ? "s" : ""}` : "à découper en étapes", () => {
      ongletProjetCrochet = "patron";
      afficherProjetCrochet();
    }));
  }
  if (projet.patronPhotos.length) {
    rien = false;
    liens.appendChild(ligne("file-image", "#EFE8FD", "Le patron (photo)", `${projet.patronPhotos.length} page${projet.patronPhotos.length > 1 ? "s" : ""}`, () => {
      ongletProjetCrochet = "patron";
      afficherProjetCrochet();
    }));
  }
  if (projet.lien) {
    rien = false;
    liens.appendChild(ligne("link", "#E6EEFB", "Mon patron (lien)", projet.lien.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40), null, projet.lien));
  }
  projet.liens.forEach((l) => {
    rien = false;
    const a = ligne(sourceIconeCr(l.url), "#E6EEFB", l.titre || "Un lien", l.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40), null, l.url);
    const modif = elCr("button", "bouton-supprimer modifier-lien-cr");
    modif.type = "button";
    modif.setAttribute("aria-label", `Modifier ${l.titre || "le lien"}`);
    modif.appendChild(creerIcone("pencil"));
    modif.addEventListener("click", () => modifierLienCr(projet, l));
    const rang = elCr("div", "rang-lien-cr");
    rang.append(a, modif);
    liens.appendChild(rang);
  });
  if (rien) liens.appendChild(elCr("p", "sous-titre petit", "Une vidéo, un patron, un post Instagram : tout ce qui sert à ce projet."));
  page.appendChild(liens);
}
function sourceIconeCr(url) {
  if (/youtu\.?be/i.test(url)) return "youtube";
  if (/instagram/i.test(url)) return "instagram";
  if (/pinterest|pin\.it/i.test(url)) return "pin";
  return "link";
}
function modifierLienCr(projet, lien) {
  ouvrirEdition({
    titre: lien ? "Le lien" : "Un lien utile",
    champs: [
      { cle: "titre", nom: "Son nom (ex. Le patron du sac)", valeur: lien ? lien.titre : "" },
      { cle: "url", nom: "Le lien (vide pour le retirer)", type: "url", valeur: lien ? lien.url : "" },
    ],
    enregistrer: (v) => {
      const url = (v.url || "").trim();
      if (lien && !url) projet.liens = projet.liens.filter((x) => x.id !== lien.id);
      else if (url && idYoutube(url) && !projet.video && !lien) {
        // une vidéo YouTube devient la vidéo du patron, qu'on peut découper
        projet.video = { url, id: idYoutube(url) };
        projet.moment = 0;
      } else if (lien) Object.assign(lien, { titre: v.titre, url });
      else if (url) projet.liens.push({ id: idCr(), titre: v.titre, url });
      rafraichirProjetCrochet();
    },
  });
}
function changerEtatProjetCr(projet) {
  const changer = (code) => {
    const avant = etatProjetCr(projet);
    if (code === avant) return;
    if (code === "termine") {
      projet.fini = aujourdhuiEnTexte();
      projet.etat = "";
    } else {
      projet.fini = "";
      projet.etat = code === "encours" ? "" : code;
      if (code === "abandonne") projet.abandonneLe = aujourdhuiEnTexte();
      if (code === "encours" && avant === "acommencer") projet.debut = aujourdhuiEnTexte();
    }
    projet.touche = new Date().toISOString();
    sauverCrochet();
    afficherProjetCrochet();
    afficherFicheLoisir();
    if (code === "termine") montrerPetitMessage(`${projet.nom} est fini, bravo 🌟`);
  };
  actionsCr("Où en est ce projet ?", [
    ["play", "En cours", () => changer("encours")],
    ["clock", "À commencer", () => changer("acommencer")],
    ["sparkles", "Terminé ✦", () => changer("termine")],
    ["archive", "Abandonné", () => changer("abandonne")],
  ]);
}

// ---------- C4 · Le patron, cumulable ----------
function patronCr(page, loisir, projet) {
  const aVideo = !!projet.video || (projet.etapes || []).length;
  if (aVideo) {
    page.appendChild(etiquetteCr(projet.video ? "LA VIDÉO, EN ÉTAPES" : "LES ÉTAPES"));
    const temp = elCr("div", "patron-video-cr");
    remplirPatronCrochet(temp, loisir, projet);
    temp.querySelectorAll(".barre-rang-crochet, .lien-projet").forEach((b) => b.remove());
    if (!projet.video) temp.querySelectorAll(".ajout-video-crochet").forEach((b) => b.remove());
    page.appendChild(temp);
  }
  if (projet.patronPhotos.length) {
    page.appendChild(etiquetteCr("LE PATRON EN PHOTO"));
    const grille = elCr("div", "photos-patron-cr");
    projet.patronPhotos.forEach((id) => {
      const b = elCr("button", "photo-patron-cr");
      b.type = "button";
      const img = document.createElement("img");
      img.alt = "";
      afficherPhoto(img, id);
      b.appendChild(img);
      b.addEventListener("click", () =>
        actionsCr("Le patron", [
          ["maximize-2", "Le voir en grand", () => voirPhotoCr(id)],
          ["trash-2", "Retirer", () =>
            agirAvecAnnuler({
              tiroir: atelier,
              message: "La page du patron est retirée",
              action: () => {
                const p = projetDe(loisirCrochet(), projet.id);
                p.patronPhotos = p.patronPhotos.filter((x) => x !== id);
              },
              apres: () => {
                sauverCrochet();
                afficherProjetCrochet();
              },
            })],
        ]),
      );
      grille.appendChild(b);
    });
    page.appendChild(grille);
  }
  if (projet.patronTexte) {
    page.appendChild(etiquetteCr("LE PATRON EN TEXTE"));
    const carte = elCr("button", "carte texte-patron-cr");
    carte.type = "button";
    projet.patronTexte.split("\n").forEach((l) => {
      const p = elCr("span", "ligne-patron-cr");
      const m = l.match(/^(\s*R\s*\d+(?:\s*[-–à]\s*\d+)?\s*)([:.)-]?)(.*)$/i);
      if (m) p.append(elCr("b", "", m[1].trim()), `${m[2] ? ` ${m[2]}` : " :"}${m[3]}`);
      else p.textContent = l || " ";
      carte.appendChild(p);
    });
    carte.addEventListener("click", () => modifierTextePatronCr(projet));
    page.appendChild(carte);
  }
  if (!aVideo && !projet.patronPhotos.length && !projet.patronTexte) {
    page.appendChild(elCr("p", "sous-titre petit", "Une vidéo découpée en étapes, des photos du patron, du texte… ou les trois à la fois."));
  }
  const puces = elCr("div", "puces-cr");
  if (!projet.video) puces.appendChild(pastilleCr("＋ Une vidéo", false, () => demanderVideo(projet)));
  puces.appendChild(
    pastilleCr("＋ Une photo", false, () =>
      choisirPhotoCr((id) => {
        projet.patronPhotos.push(id);
        rafraichirProjetCrochet();
      }),
    ),
  );
  puces.appendChild(pastilleCr(projet.patronTexte ? "✎ Le texte" : "＋ Du texte", false, () => modifierTextePatronCr(projet)));
  if (!projet.video && !(projet.etapes || []).length) puces.appendChild(pastilleCr("＋ Des étapes", false, () => modifierEtapeCrochet(projet, null)));
  page.appendChild(puces);
}
function modifierTextePatronCr(projet) {
  ouvrirEdition({
    titre: "Le patron en texte",
    champs: [{ cle: "texte", nom: "Une ligne par rang (ex. R14 : 3 ms, dim ×6) : « Je compte » te montrera le bon rang", type: "textarea", valeur: projet.patronTexte || "" }],
    enregistrer: (v) => {
      projet.patronTexte = (v.texte || "").replace(/\s+$/, "");
      rafraichirProjetCrochet();
    },
  });
}

// ---------- Matériel du projet (il remonte dans « À acheter ») ----------
function materielProjetCr(page, loisir, projet) {
  const carte = elCr("div", "carte carte-cr");
  carte.appendChild(etiquetteCr("POUR CE PROJET"));
  if (!projet.materiel.length) carte.appendChild(elCr("p", "sous-titre petit", "La laine, le crochet, les yeux de sécurité… Ce qui manque apparaît dans Ressources › À acheter."));
  const apresMat = () => {
    sauverCrochet();
    afficherProjetCrochet();
  };
  projet.materiel.forEach((m) =>
    carte.appendChild(
      ligneCaseCr(m.nom, m.achete, m.achete ? "je l'ai" : "à acheter", () => {
        if (!m.achete && m.couleur) return acheterLaineCr(loisir, m, () => (projetDe(loisirCrochet(), projet.id).materiel.find((x) => x.id === m.id).achete = true), apresMat);
        m.achete = !m.achete;
        apresMat();
      }, () =>
        agirAvecAnnuler({
          tiroir: atelier,
          message: `« ${m.nom} » est retiré`,
          action: () => {
            const p = projetDe(loisirCrochet(), projet.id);
            p.materiel = p.materiel.filter((x) => x.id !== m.id);
          },
          apres: apresMat,
        }),
      m.couleur ? m : null,
      () =>
        feuilleLaineCr({ ...m, couleur: m.couleur || "" }, {
          titre: m.couleur ? "La laine" : m.nom,
          quantite: true,
          enregistrer: (v) => {
            Object.assign(m, { nom: v.nom, couleur: v.couleur, teinte: v.teinte, quantite: v.quantite });
            apresMat();
          },
        }),
      ),
    ),
  );
  carte.appendChild(formAjoutCr("Ex. : crochet 4 mm, yeux de sécurité", (texte, deja) => {
    projet.materiel.push({ id: idCr(), nom: texte, achete: deja });
    apresMat();
  }, true));
  carte.appendChild(boutonCr("Une laine (avec sa couleur)", "lien petit", () =>
    feuilleLaineCr({}, {
      titre: "Une laine pour ce projet",
      quantite: true,
      enregistrer: (v) => {
        projet.materiel.push({ id: idCr(), nom: v.nom, couleur: v.couleur, teinte: v.teinte, quantite: v.quantite, achete: false });
        apresMat();
      },
    }), "plus"));
  page.appendChild(carte);
  // Les infos du projet (patron, fil, taille du crochet), si elles existent déjà
  const infos = projet.infos && Object.values(projet.infos).some(Boolean);
  if (infos) {
    const bloc = elCr("div", "carte carte-cr");
    bloc.appendChild(etiquetteCr("LES INFOS"));
    Object.entries({ patron: "Patron", fil: "Fil", outil: "Crochet" }).forEach(([cle, nom]) => {
      if (projet.infos[cle]) bloc.appendChild(elCr("p", "info-cr", `${nom} : ${projet.infos[cle]}`));
    });
    page.appendChild(bloc);
  }
}
function ligneCaseCr(nom, fait, tag, basculer, retirer, laine, modifier) {
  const ligne = elCr("div", "ligne-case-cr" + (fait ? " faite" : ""));
  const b = elCr("button", "corps-case-cr");
  b.type = "button";
  b.setAttribute("aria-pressed", !!fait);
  const rond = elCr("span", "case-cr" + (fait ? " faite" : ""));
  if (fait) rond.appendChild(creerIcone("check"));
  const texte = elCr("span", "nom-case-cr");
  texte.appendChild(elCr("span", "", nom));
  if (laine && laine.teinte) texte.appendChild(elCr("small", "teinte-cr", laine.teinte));
  if (tag) texte.appendChild(elCr("span", "tag-cr", tag));
  b.append(rond, texte);
  b.addEventListener("click", basculer);
  if (laine && laine.couleur) {
    // la pelote : la toucher pour changer la couleur
    const pelote = elCr("button", "mini-pelote-cr");
    pelote.type = "button";
    pelote.style.background = laine.couleur;
    pelote.setAttribute("aria-label", `La couleur de ${nom}`);
    if (modifier) pelote.addEventListener("click", modifier);
    ligne.appendChild(pelote);
  }
  ligne.appendChild(b);
  if (modifier && !(laine && laine.couleur)) {
    const crayon = elCr("button", "bouton-supprimer");
    crayon.type = "button";
    crayon.setAttribute("aria-label", `Modifier ${nom}`);
    crayon.appendChild(creerIcone("pencil"));
    crayon.addEventListener("click", modifier);
    ligne.appendChild(crayon);
  }
  if (retirer) {
    const x = elCr("button", "bouton-supprimer");
    x.type = "button";
    x.setAttribute("aria-label", `Retirer ${nom}`);
    x.appendChild(creerIcone("x"));
    x.addEventListener("click", retirer);
    ligne.appendChild(x);
  }
  return ligne;
}
function formAjoutCr(placeholder, ajouter, avecDeja) {
  const form = elCr("form", "form-ajout-cr");
  const champ = elCr("input", "champ-note");
  champ.placeholder = placeholder;
  champ.setAttribute("aria-label", placeholder);
  champ.maxLength = 80;
  const b = elCr("button", "bouton-rond bouton-rond-plein");
  b.type = "submit";
  b.setAttribute("aria-label", "Ajouter");
  b.appendChild(creerIcone("plus"));
  form.append(champ, b);
  let deja = null;
  if (avecDeja) {
    deja = elCr("label", "reglage-case deja-cr");
    const c = elCr("input");
    c.type = "checkbox";
    deja.append(c, " Je l'ai déjà");
    form.appendChild(deja);
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = champ.value.trim();
    if (!t) return;
    ajouter(t, deja ? deja.querySelector("input").checked : false);
  });
  return form;
}

// ---------- Mes notes (et ce que le carnet a noté pour ce projet) ----------
function notesProjetCr(page, loisir, projet) {
  const note = elCr("button", "carte note-projet-cr" + (projet.note ? "" : " vide"), projet.note || "Mes notes : une astuce, une modif du patron, la laine utilisée…");
  note.type = "button";
  note.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Mes notes",
      champs: [{ cle: "note", nom: "Pour ce projet", type: "textarea", valeur: projet.note || "" }],
      enregistrer: (v) => {
        projet.note = (v.note || "").trim();
        rafraichirProjetCrochet();
      },
    }),
  );
  page.appendChild(note);
  const entrees = entreesCarnetCr(loisir).filter((e) => e.projetId === projet.id);
  if (entrees.length) {
    const carte = elCr("div", "carte carnet-liste-cr");
    entrees.slice(0, 12).forEach((e) => carte.appendChild(ligneCarnetCr(loisir, e, false)));
    page.appendChild(carte);
  }
  const boutons = elCr("div", "boutons-cr");
  const etat = etatProjetCr(projet);
  if (etat !== "termine") boutons.appendChild(boutonCr("C'est fini ✦", "bouton", () => {
    projet.fini = aujourdhuiEnTexte();
    projet.etat = "";
    sauverCrochet();
    afficherProjetCrochet();
    afficherFicheLoisir();
    montrerPetitMessage(`${projet.nom} est fini, bravo 🌟`);
  }));
  if (etat !== "abandonne" && etat !== "termine") boutons.appendChild(boutonCr("Je l'abandonne", "bouton-doux", () => {
    projet.etat = "abandonne";
    projet.abandonneLe = aujourdhuiEnTexte();
    sauverCrochet();
    afficherProjetCrochet();
    afficherFicheLoisir();
    montrerPetitMessage("Mis de côté, sans regret 🌙");
  }));
  if (etat === "termine" || etat === "abandonne") boutons.appendChild(boutonCr("Le reprendre", "bouton-doux", () => {
    projet.fini = "";
    projet.etat = "";
    sauverCrochet();
    afficherProjetCrochet();
    afficherFicheLoisir();
  }));
  boutons.appendChild(boutonCr("Retirer", "bouton-doux", () =>
    agirAvecAnnuler({
      tiroir: atelier,
      message: `« ${projet.nom} » est retiré`,
      action: () => {
        const l = loisirCrochet();
        l.projets = l.projets.filter((p) => p.id !== projet.id);
      },
      apres: () => {
        sauverCrochet();
        const encore = projetDe(loisirCrochet(), projet.id);
        if (encore) afficherProjetCrochet();
        else {
          afficherEcran("loisir");
          afficherFicheLoisir();
          choisirOngletLoisir("projets");
        }
      },
    }), "trash-2"));
  page.appendChild(boutons);
}

// ---------- La barre du rang : « Je compte » ----------
const creerBarreRangAvantCr = creerBarreRang;
creerBarreRang = function (projet) {
  const barre = creerBarreRangAvantCr(projet);
  const fini = barre.querySelector(".rang-fini");
  const compte = boutonCr("Je compte", "je-compte-cr", () => ouvrirJeCrochete(projet.id));
  if (fini) fini.before(compte);
  const petit = barre.querySelector(".centre-rang small");
  if (petit) petit.textContent = "RANG";
  return barre;
};

// =====================================================
// C5 · Je compte : la référence du patron pour le rang en cours
// =====================================================

function refDuRangCr(projet, rang) {
  if (projet.refRangs && projet.refRangs[rang]) return projet.refRangs[rang];
  // dans le patron en texte : « R14 : … » ou « R14-16 : … »
  for (const ligne of String(projet.patronTexte || "").split("\n")) {
    const m = ligne.match(/^\s*R\s*(\d+)(?:\s*[-–à]\s*(\d+))?\s*[:.)-]?\s*(.+)$/i);
    if (m) {
      const de = Number(m[1]);
      const a = m[2] ? Number(m[2]) : de;
      if (rang >= de && rang <= a) return m[3].trim();
    }
  }
  return "";
}
const dessinerJeCrocheteAvantCr = dessinerJeCrochete;
dessinerJeCrochete = function (projet) {
  dessinerJeCrocheteAvantCr(projet);
  const ecran = document.getElementById("je-crochete");
  if (!ecran) return;
  const consigne = ecran.querySelector(".consigne-je-crochete");
  const ancienne = ecran.querySelector(".note-je-crochete");
  if (!consigne || !ancienne) return;
  const rang = compteurDe(projet).valeur;
  const etape = etapeEnCours(projet);
  const ref = refDuRangCr(projet, rang) || (etape && etape.note) || "";
  const titre = consigne.querySelector("small");
  if (titre) titre.textContent = `${etape ? `${etape.nom.toUpperCase()} · ` : ""}LE PATRON DU RANG ${rang} ✎`;
  const note = ancienne.cloneNode(false);
  note.textContent = ref || "Touche ici pour noter le patron de ce rang (facultatif)";
  note.classList.toggle("vide", !ref);
  note.addEventListener("click", () =>
    ouvrirEdition({
      titre: `Le patron du rang ${rang}`,
      champs: [{ cle: "ref", nom: "Ce que dit le patron (ex. 3 ms, dim ×6)", valeur: (projet.refRangs && projet.refRangs[rang]) || refDuRangCr(projet, rang) || "" }],
      enregistrer: (v) => {
        if (!projet.refRangs) projet.refRangs = {};
        if (v.ref) projet.refRangs[rang] = v.ref;
        else delete projet.refRangs[rang];
        sauverCrochet();
        dessinerJeCrochete(projet);
      },
    }),
  );
  ancienne.replaceWith(note);
};

// =====================================================
// C7 · Le carnet : mes retours + ce qui se note tout seul
// =====================================================

// Chaque changement de rang est noté : un seul « rang a → b » par jour et par projet
const changerRangAvantCr = changerRang;
changerRang = function (projet, pas) {
  const avant = compteurDe(projet).valeur;
  changerRangAvantCr(projet, pas);
  const apres = compteurDe(projet).valeur;
  const loisir = loisirDuProjetCr(projet);
  if (!loisir || avant === apres) return;
  if (!Array.isArray(loisir.rangsJour)) loisir.rangsJour = [];
  const auj = aujourdhuiEnTexte();
  let entree = loisir.rangsJour.find((r) => r.date === auj && r.projetId === projet.id);
  if (!entree) {
    entree = { date: auj, projetId: projet.id, de: avant, a: apres };
    loisir.rangsJour.push(entree);
  } else entree.a = apres;
  if (entree.a === entree.de) loisir.rangsJour = loisir.rangsJour.filter((r) => r !== entree);
  // un projet « à commencer » qu'on se met à compter passe en cours
  if (projet.etat === "acommencer" && pas > 0) projet.etat = "";
  sauverCrochet();
};

function entreesCarnetCr(loisir) {
  const entrees = [];
  const nomDe = (id) => ((loisir.projets || []).find((p) => p.id === id) || {}).nom || "Un projet";
  (loisir.rangsJour || []).forEach((r) => {
    const n = r.a - r.de;
    entrees.push({ cle: `r${r.date}${r.projetId}`, date: r.date, auto: true, icone: "trending-up", fond: "#E3F3EA", projetId: r.projetId, texte: `${nomDe(r.projetId)} : rang ${r.de} → ${r.a}${n > 1 ? ` (+${n})` : ""}` });
  });
  (loisir.projets || []).forEach((p) => {
    if (p.carres && Array.isArray(p.carres.journal)) {
      const parJour = {};
      p.carres.journal.forEach((j) => (parJour[j.date] = (parJour[j.date] || 0) + 1));
      Object.entries(parJour).forEach(([date, n]) =>
        entrees.push({ cle: `c${date}${p.id}`, date, auto: true, icone: "grid-3x3", fond: "#EFE8FD", projetId: p.id, texte: `${p.nom} : +${n} carré${n > 1 ? "s" : ""}` }),
      );
    }
    if (p.fini) entrees.push({ cle: `f${p.id}`, date: p.fini, auto: true, icone: "sparkles", fond: "#FFF3CF", projetId: p.id, texte: `${p.nom} terminé ✦` });
    if (p.etat === "abandonne") entrees.push({ cle: `a${p.id}`, date: p.abandonneLe || p.touche?.slice(0, 10) || p.debut, auto: true, icone: "archive", fond: "#F0EDF9", projetId: p.id, texte: `${p.nom} mis de côté` });
  });
  (loisir.retours || []).forEach((r) => entrees.push({ cle: r.id, date: r.date, auto: false, icone: "pencil", fond: "#FBE3EA", projetId: r.projetId || "", texte: r.texte, retour: r }));
  (loisir.essais || []).forEach((e) => {
    const texte = [e.projetId ? nomDe(e.projetId) : "", e.note || "", e.appris ? `appris : ${e.appris}` : ""].filter(Boolean).join(" · ");
    entrees.push({ cle: `s${e.id}`, date: e.date, auto: false, seance: e, icone: "clock", fond: "#E6EEFB", projetId: e.projetId || "", texte: `Séance${e.duree ? ` de ${e.duree} min` : ""}${texte ? ` · ${texte}` : ""}` });
  });
  return entrees.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
function dateCarnetCr(date) {
  const auj = aujourdhuiEnTexte();
  if (date === auj) return "AUJOURD'HUI";
  if (date === ajouterJours(auj, -1)) return "HIER";
  return formaterDate(date, false).toUpperCase();
}
function ligneCarnetCr(loisir, e, modifiable) {
  const ligne = elCr(modifiable && e.retour ? "button" : "div", "ligne-carnet-cr");
  if (ligne.tagName === "BUTTON") ligne.type = "button";
  const ic = elCr("span", "icone-carnet-cr");
  ic.style.background = e.fond;
  ic.appendChild(creerIcone(e.icone));
  const t = elCr("span", "texte-carnet-cr");
  const haut = elCr("span", "haut-carnet-cr");
  haut.append(elCr("small", "", dateCarnetCr(e.date)), elCr("span", e.auto ? "marque-auto-cr" : "marque-retour-cr", e.auto ? "noté tout seul" : e.seance ? "séance" : "mon retour"));
  t.append(haut, elCr("span", e.retour ? "manuscrit-cr" : "", e.texte));
  ligne.append(ic, t);
  if (modifiable && e.retour) {
    ligne.addEventListener("click", () =>
      ouvrirEdition({
        titre: "Mon retour",
        champs: [
          { cle: "texte", nom: "Mon retour (vide pour le retirer)", type: "textarea", valeur: e.retour.texte },
          { cle: "date", nom: "Le jour", type: "date", valeur: e.retour.date },
        ],
        enregistrer: (v) => {
          if (!v.texte) loisir.retours = loisir.retours.filter((r) => r.id !== e.retour.id);
          else Object.assign(e.retour, { texte: v.texte.trim(), date: v.date || e.retour.date });
          sauverCrochet();
          dessinerCarnetCr(loisir);
        },
      }),
    );
  }
  return ligne;
}
let carnetToutCr = false;
function dessinerCarnetCr(loisir) {
  const zone = zoneCarnetCr;
  zone.replaceChildren();
  if (!Array.isArray(loisir.retours)) loisir.retours = [];
  const form = elCr("form", "carte retour-cr");
  const champ = elCr("textarea", "champ-note manuscrit-cr");
  champ.rows = 2;
  champ.placeholder = "Un petit retour, une astuce, ce que j'ai appris…";
  champ.setAttribute("aria-label", "Un petit retour");
  const bas = elCr("div", "bas-retour-cr");
  const projetsEnCours = (loisir.projets || []).filter((p) => etatProjetCr(p) === "encours");
  const choix = elCr("select", "champ-note");
  choix.setAttribute("aria-label", "Pour quel projet");
  choix.appendChild(new Option("Pour tout le crochet", ""));
  projetsEnCours.forEach((p) => choix.appendChild(new Option(p.nom, p.id)));
  const garder = elCr("button", "bouton bouton-petit", "Garder");
  garder.type = "submit";
  bas.append(choix, garder);
  form.append(champ, bas);
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const texte = champ.value.trim();
    if (!texte) return;
    loisir.retours.push({ id: idCr(), date: aujourdhuiEnTexte(), texte, projetId: choix.value });
    sauverCrochet();
    dessinerCarnetCr(loisir);
    montrerPetitMessage("C'est noté ✎");
  });
  zone.appendChild(form);

  const entrees = entreesCarnetCr(loisir);
  if (!entrees.length) {
    zone.appendChild(elCr("p", "sous-titre petit", "Le carnet se remplit tout seul quand tu comptes tes rangs, finis un carré ou un projet. Et tu peux y écrire tes retours."));
  } else {
    const carte = elCr("div", "carte carnet-liste-cr");
    (carnetToutCr ? entrees : entrees.slice(0, 20)).forEach((e) => carte.appendChild(ligneCarnetCr(loisir, e, true)));
    zone.appendChild(carte);
    if (entrees.length > 20 && !carnetToutCr) zone.appendChild(boutonCr(`Voir tout (${entrees.length})`, "lien petit centre", () => ((carnetToutCr = true), dessinerCarnetCr(loisir))));
  }
  const seance = boutonCr("Une séance complète", "lien petit centre", () => ouvrirSeance(loisir.id), "plus");
  zone.appendChild(seance);
  if (window.lucide) lucide.createIcons();
}

// =====================================================
// C8 · Ressources : à acheter, mes placards, tutos et liens, mes points
// =====================================================

function dessinerRessourcesCr(loisir) {
  const zone = zoneRessourcesCr;
  const pratique = document.getElementById("carnet-pratique");
  zone.replaceChildren();
  if (!Array.isArray(loisir.materiel)) loisir.materiel = [];
  if (!Array.isArray(loisir.ressources)) loisir.ressources = [];
  if (!loisir.placards) loisir.placards = { laines: [], outils: "" };
  if (!Array.isArray(loisir.placards.laines)) loisir.placards.laines = [];
  const redessiner = () => {
    sauverCrochet();
    dessinerRessourcesCr(loisir);
    if (window.lucide) lucide.createIcons();
  };

  // À acheter : le matériel du loisir pas encore acheté + celui de chaque projet
  const achats = [];
  loisir.materiel.forEach((m) => achats.push({ m, nom: m.nom, fait: !!m.deja, tag: "", projet: null, cocher: (val) => (m.deja = val), retirer: () => loisir.materiel.splice(loisir.materiel.indexOf(m), 1) }));
  (loisir.projets || [])
    .filter((p) => ["encours", "acommencer"].includes(etatProjetCr(p)))
    .forEach((p) => (p.materiel || []).forEach((m) => achats.push({ m, nom: m.nom, fait: !!m.achete, tag: p.nom, projet: p, cocher: (val) => (m.achete = val), retirer: () => (p.materiel = p.materiel.filter((x) => x !== m)) })));
  const projetsOuverts = (loisir.projets || []).filter((p) => ["encours", "acommencer"].includes(etatProjetCr(p)));
  const modifierAchat = (a) =>
    feuilleLaineCr({ ...a.m, couleur: a.m.couleur || "", projetId: a.projet ? a.projet.id : "" }, {
      titre: a.m.couleur ? "La laine à acheter" : a.nom,
      quantite: true,
      projets: projetsOuverts,
      enregistrer: (v) => {
        Object.assign(a.m, { nom: v.nom, couleur: v.couleur, teinte: v.teinte, quantite: v.quantite });
        const cible = projetsOuverts.find((p) => p.id === v.projetId) || null;
        if (cible !== a.projet) {
          // la ligne change de projet
          a.retirer();
          if (cible) cible.materiel.push({ id: a.m.id || idCr(), nom: a.m.nom, couleur: a.m.couleur, teinte: a.m.teinte, quantite: a.m.quantite, achete: !!(a.m.achete || a.m.deja) });
          else loisir.materiel.push({ nom: a.m.nom, prix: a.m.prix || 0, deja: !!(a.m.achete || a.m.deja), couleur: a.m.couleur, teinte: a.m.teinte, quantite: a.m.quantite });
        }
        redessiner();
      },
    });
  const aAcheter = achats.filter((a) => !a.fait);
  const carteAchats = elCr("div", "carte carte-cr");
  carteAchats.appendChild(etiquetteCr(`À ACHETER${aAcheter.length ? ` · ${aAcheter.length}` : ""}`));
  if (!achats.length) carteAchats.appendChild(elCr("p", "sous-titre petit", "Ce qui manque pour tes projets : ajoute-le ici, ou dans l'onglet Matériel d'un projet."));
  [...aAcheter, ...achats.filter((a) => a.fait).slice(0, 5)].forEach((a) =>
    carteAchats.appendChild(
      ligneCaseCr(
        a.nom,
        a.fait,
        [a.tag, a.m.quantite].filter(Boolean).join(" · "),
        () => {
          if (!a.fait && a.m.couleur) return acheterLaineCr(loisir, a.m, () => a.cocher(true), redessiner);
          a.cocher(!a.fait);
          redessiner();
        },
        () =>
          agirAvecAnnuler({
            tiroir: atelier,
            message: `« ${a.nom} » est retiré`,
            action: a.retirer,
            apres: redessiner,
          }),
        a.m.couleur ? a.m : null,
        () => modifierAchat(a),
      ),
    ),
  );
  const form = formAjoutCr("Ex. : crochet 4 mm", (texte) => {
    const cible = projetsOuverts.find((p) => p.id === choixProjet.value);
    if (cible) {
      if (!Array.isArray(cible.materiel)) cible.materiel = [];
      cible.materiel.push({ id: idCr(), nom: texte, achete: false });
    } else loisir.materiel.push({ nom: texte, prix: 0, deja: false });
    redessiner();
  });
  const choixProjet = elCr("select", "champ-note choix-projet-cr");
  choixProjet.setAttribute("aria-label", "Pour quel projet");
  choixProjet.appendChild(new Option("Pour tout le crochet", ""));
  projetsOuverts.forEach((p) => choixProjet.appendChild(new Option(p.nom, p.id)));
  if (projetsOuverts.length) form.appendChild(choixProjet);
  carteAchats.appendChild(form);
  carteAchats.appendChild(boutonCr("Une laine (avec sa couleur)", "lien petit", () =>
    feuilleLaineCr({ projetId: choixProjet.value }, {
      titre: "Une laine à acheter",
      quantite: true,
      projets: projetsOuverts,
      enregistrer: (v) => {
        const cible = projetsOuverts.find((p) => p.id === v.projetId);
        const ligne = { nom: v.nom, couleur: v.couleur, teinte: v.teinte, quantite: v.quantite };
        if (cible) {
          if (!Array.isArray(cible.materiel)) cible.materiel = [];
          cible.materiel.push({ id: idCr(), ...ligne, achete: false });
        } else loisir.materiel.push({ ...ligne, prix: 0, deja: false });
        redessiner();
      },
    }), "plus"));
  zone.appendChild(carteAchats);

  // Dans mes placards
  const placards = elCr("div", "carte carte-cr");
  const haut = elCr("div", "haut-carte-cr");
  haut.appendChild(etiquetteCr("DANS MES PLACARDS"));
  haut.appendChild(boutonCr("Une laine", "lien-titre-crochet", () => modifierLaineCr(loisir, null, redessiner), "plus"));
  placards.appendChild(haut);
  if (loisir.placards.laines.length) {
    const pelotes = elCr("div", "pelotes-cr");
    loisir.placards.laines.forEach((l) => {
      const b = elCr("button", "pelote-cr");
      b.type = "button";
      const boule = elCr("span", "boule-cr");
      boule.style.background = l.couleur || "#F6EEDC";
      b.append(boule, elCr("span", "nom-pelote-cr", l.nom));
      if (l.teinte) b.appendChild(elCr("span", "teinte-cr", l.teinte));
      if (l.quantite) b.appendChild(elCr("span", "doux-cr", l.quantite));
      b.setAttribute("aria-label", [l.nom, l.teinte, l.quantite].filter(Boolean).join(", "));
      b.addEventListener("click", () => modifierLaineCr(loisir, l, redessiner));
      pelotes.appendChild(b);
    });
    placards.appendChild(pelotes);
  } else placards.appendChild(elCr("p", "sous-titre petit", "Tes laines, pour savoir ce que tu as avant d'en racheter."));
  const outils = elCr("button", "outils-cr" + (loisir.placards.outils ? "" : " vide"), loisir.placards.outils ? `Crochets et outils : ${loisir.placards.outils}` : "＋ Mes crochets et outils (tailles, marqueurs…)");
  outils.type = "button";
  outils.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Mes crochets et outils",
      champs: [{ cle: "outils", nom: "Ce que tu as (ex. 2,5 · 3 · 4 mm, marqueurs, aiguille à laine)", type: "textarea", valeur: loisir.placards.outils || "" }],
      enregistrer: (v) => {
        loisir.placards.outils = (v.outils || "").trim();
        redessiner();
      },
    }),
  );
  placards.appendChild(outils);
  zone.appendChild(placards);

  // Tutos et liens (les ressources du loisir)
  const tutos = elCr("details", "carte repli-cr");
  const resume = elCr("summary", "");
  resume.append(elCr("b", "", "Tutos et liens"), elCr("span", "doux-cr", `${loisir.ressources.length} ▾`));
  tutos.appendChild(resume);
  loisir.ressources.forEach((r) => {
    const rang = elCr("div", "rang-lien-cr");
    const a = elCr("a", "ligne-lien-cr");
    a.href = r.url;
    a.target = "_blank";
    a.rel = "noopener";
    const ic = elCr("span", "icone-lien-cr");
    ic.style.background = "#E6EEFB";
    ic.appendChild(creerIcone(sourceIconeCr(r.url)));
    const t = elCr("span", "texte-lien-cr");
    t.append(elCr("b", "", r.titre || r.url), elCr("span", "doux-cr", String(r.url).replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)));
    a.append(ic, t);
    const x = elCr("button", "bouton-supprimer");
    x.type = "button";
    x.setAttribute("aria-label", `Retirer ${r.titre || "ce lien"}`);
    x.appendChild(creerIcone("x"));
    x.addEventListener("click", () => agirAvecAnnuler({ tiroir: atelier, message: "Le lien est retiré", action: () => loisir.ressources.splice(loisir.ressources.indexOf(r), 1), apres: redessiner }));
    rang.append(a, x);
    tutos.appendChild(rang);
  });
  tutos.appendChild(
    boutonCr("Un tuto ou un lien", "bouton-doux", () =>
      ouvrirEdition({
        titre: "Un tuto ou un lien",
        champs: [
          { cle: "titre", nom: "Son nom (ex. Tuto cercle magique)", valeur: "" },
          { cle: "url", nom: "Le lien", type: "url", valeur: "" },
        ],
        enregistrer: (v) => {
          if (!v.url) return;
          loisir.ressources.push({ titre: v.titre || v.url, url: v.url });
          redessiner();
          zoneRessourcesCr.querySelector(".repli-cr").open = true;
        },
      }), "plus"),
  );
  zone.appendChild(tutos);

  // Mes points
  const points = pointsDe(loisir);
  const maitrises = points.filter((p) => p.etat === "ok").length;
  const lienPoints = elCr("button", "carte ligne-repli-cr");
  lienPoints.type = "button";
  lienPoints.append(elCr("b", "", "Mes points"), elCr("span", "doux-cr", `${maitrises} / ${points.length} ›`));
  lienPoints.addEventListener("click", () => ouvrirPointsCrochet());
  zone.appendChild(lienPoints);

  // Ce que j'apprends : le carnet de pratique (appris, envies), déplacé ici
  if (pratique && pratique.childNodes.length) {
    const bloc = elCr("details", "carte repli-cr");
    const r = elCr("summary", "");
    r.append(elCr("b", "", "Ce que j'apprends"), elCr("span", "doux-cr", `${(loisir.appris || []).length} ▾`));
    bloc.append(r, pratique);
    zone.appendChild(bloc);
  }

  // Le loisir : son statut (Adopté…), sans prendre de place en haut
  const reglage = elCr("details", "carte repli-cr");
  const resumeR = elCr("summary", "");
  resumeR.append(elCr("b", "", "Le loisir"), elCr("span", "doux-cr", `${NOMS_ETAPES_LOISIR_CR[loisir.etape] || ""} ▾`));
  reglage.appendChild(resumeR);
  const select = elCr("select", "champ-note");
  select.setAttribute("aria-label", "Où j'en suis avec le crochet");
  Object.entries({ envie: "Envie d'essayer", test: "En test", adopte: "Adopté", range: "Pas pour moi" }).forEach(([v, n]) => select.appendChild(new Option(n, v, false, loisir.etape === v)));
  select.addEventListener("change", () => {
    const original = document.getElementById("loisir-etape");
    original.value = select.value;
    original.dispatchEvent(new Event("change", { bubbles: true }));
  });
  reglage.appendChild(select);
  zone.appendChild(reglage);
}
// =====================================================
// Une laine : la pelote (le visuel) + la vraie couleur écrite, si on veut
//   valeurs : { nom, couleur, teinte, quantite, projetId }
//   options : { titre, quantite: bool, projets: [{ id, nom }] | null, retirer: fn | null, enregistrer: fn(valeurs) }
// =====================================================
function feuilleLaineCr(valeurs, options) {
  const v = { nom: "", couleur: COULEURS_LAINE[3][0], teinte: "", quantite: "", projetId: "", ...valeurs };
  if (!v.couleur) v.couleur = "";
  const zone = elCr("div", "feuille-laine-cr");
  const apercu = elCr("div", "apercu-laine-cr");
  const boule = elCr("span", "boule-cr grande");
  const texteApercu = elCr("span", "texte-apercu-laine-cr");
  apercu.append(boule, texteApercu);
  const nom = elCr("input", "champ-note");
  nom.placeholder = "Quoi ? (ex. Coton, laine mérinos)";
  nom.setAttribute("aria-label", "Quelle laine");
  nom.value = v.nom;
  const teinte = elCr("input", "champ-note");
  teinte.placeholder = "La vraie couleur, si tu veux (ex. Rose poudré, réf. 12)";
  teinte.setAttribute("aria-label", "La vraie couleur");
  teinte.value = v.teinte || "";
  const majApercu = () => {
    boule.style.background = v.couleur || "transparent";
    boule.classList.toggle("sans-couleur", !v.couleur);
    texteApercu.replaceChildren(elCr("b", "", nom.value.trim() || "Ma laine"));
    if (teinte.value.trim()) texteApercu.appendChild(elCr("span", "doux-cr", teinte.value.trim()));
  };
  nom.addEventListener("input", majApercu);
  teinte.addEventListener("input", majApercu);

  // Les pelotes à choisir, et une teinte libre pour plus de nuances
  const nuancier = elCr("div", "nuancier-laine-cr");
  const dessinerNuancier = () => {
    nuancier.replaceChildren();
    // « pas de couleur » : un crochet, des yeux de sécurité… ce n'est pas une laine
    const aucune = elCr("button", "pastille-laine-cr aucune" + (!v.couleur ? " choisie" : ""));
    aucune.type = "button";
    aucune.setAttribute("aria-label", "Pas de couleur (ce n'est pas une laine)");
    aucune.setAttribute("aria-pressed", !v.couleur);
    aucune.appendChild(creerIcone("ban"));
    aucune.addEventListener("click", () => {
      v.couleur = "";
      dessinerNuancier();
      majApercu();
      if (window.lucide) lucide.createIcons();
    });
    nuancier.appendChild(aucune);
    COULEURS_LAINE.forEach(([couleur, nomCouleur]) => {
      const b = elCr("button", "pastille-laine-cr" + (v.couleur && v.couleur.toLowerCase() === couleur.toLowerCase() ? " choisie" : ""));
      b.type = "button";
      b.style.background = couleur;
      b.setAttribute("aria-label", nomCouleur);
      b.setAttribute("aria-pressed", !!v.couleur && v.couleur.toLowerCase() === couleur.toLowerCase());
      b.addEventListener("click", () => {
        v.couleur = couleur;
        dessinerNuancier();
        majApercu();
        if (window.lucide) lucide.createIcons();
      });
      nuancier.appendChild(b);
    });
    const libre = elCr("label", "pastille-laine-cr libre" + (v.couleur && !COULEURS_LAINE.some(([c]) => c.toLowerCase() === v.couleur.toLowerCase()) ? " choisie" : ""));
    libre.setAttribute("aria-label", "Une autre teinte");
    libre.title = "Une autre teinte";
    const choix = elCr("input");
    choix.type = "color";
    choix.value = /^#[0-9a-f]{6}$/i.test(v.couleur) ? v.couleur : "#f4b9c8";
    choix.addEventListener("input", () => {
      v.couleur = choix.value;
      libre.style.background = choix.value;
      majApercu();
    });
    choix.addEventListener("change", dessinerNuancier);
    if (libre.classList.contains("choisie")) libre.style.background = v.couleur;
    libre.append(choix, creerIcone("pipette"));
    nuancier.appendChild(libre);
  };
  dessinerNuancier();
  majApercu();

  zone.append(apercu, nom, etiquetteCr("LA COULEUR DE LA PELOTE"), nuancier, teinte);
  let quantite = null;
  if (options.quantite) {
    quantite = elCr("input", "champ-note");
    quantite.placeholder = "Combien ? (ex. 3 pelotes, ½)";
    quantite.setAttribute("aria-label", "Combien");
    quantite.value = v.quantite || "";
    zone.appendChild(quantite);
  }
  let projet = null;
  if (options.projets && options.projets.length) {
    projet = elCr("select", "champ-note");
    projet.setAttribute("aria-label", "Pour quel projet");
    projet.appendChild(new Option("Pour tout le crochet", ""));
    options.projets.forEach((p) => projet.appendChild(new Option(p.nom, p.id, false, p.id === v.projetId)));
    zone.appendChild(projet);
  }
  const boutons = elCr("div", "boutons-cr");
  if (options.retirer) boutons.appendChild(boutonCr("Retirer", "bouton-doux", () => {
    fermerFeuilleLivre();
    options.retirer();
  }, "trash-2"));
  boutons.appendChild(boutonCr("C'est bon ✦", "bouton", () => {
    const leNom = nom.value.trim();
    if (!leNom && !teinte.value.trim()) return montrerPetitMessage("Écris ce que c'est, ou sa couleur");
    fermerFeuilleLivre();
    options.enregistrer({ nom: leNom || teinte.value.trim(), couleur: v.couleur, teinte: teinte.value.trim(), quantite: quantite ? quantite.value.trim() : "", projetId: projet ? projet.value : v.projetId });
  }));
  zone.appendChild(boutons);
  ouvrirFeuilleLivre(options.titre, zone, "feuille-cr");
  if (window.lucide) lucide.createIcons();
}
function modifierLaineCr(loisir, laine, apres) {
  feuilleLaineCr(laine || {}, {
    titre: laine ? "Ma laine" : "Une laine dans mes placards",
    quantite: true,
    retirer: laine
      ? () => agirAvecAnnuler({ tiroir: atelier, message: `« ${laine.nom} » est retirée des placards`, action: () => (loisir.placards.laines = loisir.placards.laines.filter((x) => x !== laine)), apres })
      : null,
    enregistrer: (v) => {
      const valeurs = { nom: v.nom, couleur: v.couleur, teinte: v.teinte, quantite: v.quantite };
      if (laine) Object.assign(laine, valeurs);
      else loisir.placards.laines.push({ id: idCr(), ...valeurs });
      apres();
    },
  });
}
// Une laine achetée rejoint les placards (avec « Annuler » si ce n'était pas voulu)
function acheterLaineCr(loisir, m, cocher, apres) {
  agirAvecAnnuler({
    tiroir: atelier,
    message: `« ${m.nom} » achetée et rangée dans tes placards ✦`,
    action: () => {
      cocher();
      if (!loisir.placards) loisir.placards = { laines: [], outils: "" };
      loisir.placards.laines.push({ id: idCr(), nom: m.nom, couleur: m.couleur, teinte: m.teinte || "", quantite: m.quantite || "" });
    },
    apres,
  });
}
