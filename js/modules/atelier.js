// =====================================================
// Atelier découverte
// Tester un loisir sans pression : on a le droit d'essayer, d'aimer,
// de laisser tomber ou d'y revenir.
//   1. le tiroir « atelier » (et la reprise de la v33)
//   2. les étapes et les types
//   3. le meuble à tiroirs, et les filtres
//   4. ajouter un loisir
//   5. la roue des loisirs
//   6. la fiche d'un loisir : statut, « 3 essais déjà »
//   7. le carnet d'essais
//   8. les étapes pour progresser
//   9. les ressources
//  10. le matériel (j'ai / il manque → Envies)
//  11. le budget (aucun, indicatif, suivi)
//  12. les réglages de l'atelier
//  13. depuis À vivre : « Un loisir à tester »
// =====================================================

// ---------- 1. Le tiroir « atelier » ----------
// loisirs : [{ id, nom, type, etape, dateDebut, coutEstime, raisonRange, bravoVu,
//              essais: [{ id, date, ressenti, note }],
//              etapes: [{ id, nom, fait }],
//              ressources: [{ id, titre, url }],
//              materiel: [{ id, nom, prix, jai, envieId }] }]
// etape : "envie" → "test" → "adopte" ou "range" (pas pour moi : rangé, sans regret)
// types : [{ code, nom, icone }]
// reglages : { budget: "aucun" | "indicatif" | "suivi" }

const TYPES_DE_DEPART = [
  { code: "main", nom: "Fait main", icone: "scissors" },
  { code: "cuisine", nom: "Cuisine", icone: "chef-hat" },
  { code: "sport", nom: "Sport", icone: "bike" },
  { code: "langue", nom: "Langue", icone: "languages" },
  { code: "art", nom: "Art", icone: "palette" },
  { code: "autre", nom: "Autre", icone: "sparkles" },
];

let atelier = charger("atelier", null) || {};
if (!atelier.loisirs) atelier.loisirs = [];
if (!atelier.types) atelier.types = TYPES_DE_DEPART.map((t) => ({ ...t }));
if (!atelier.reglages) atelier.reglages = { budget: "indicatif" };

// Reprise des idées de la v33 (un format plus simple) : on les range dans des tiroirs
if (atelier.idees) {
  const etapes = { idee: "envie", essaye: "test", adopte: "adopte", pas_pour_moi: "range" };
  atelier.idees.forEach((idee) => {
    atelier.loisirs.push({
      id: idee.id,
      nom: idee.titre,
      type: "autre",
      etape: etapes[idee.statut] || "envie",
      dateDebut: idee.essayeLe || idee.ajouteLe,
      coutEstime: 0,
      raisonRange: idee.statut === "pas_pour_moi" ? idee.note : "",
      bravoVu: false,
      essais: [],
      etapes: idee.premierPas ? [{ id: String(nouvelId()), nom: idee.premierPas, fait: idee.premierPasFait }] : [],
      ressources: [],
      materiel: (idee.materiel || [])
        .map((id) => envies.envies.find((e) => e.id === id))
        .filter(Boolean)
        .map((e) => ({ id: String(nouvelId()) + e.id, nom: e.nom, prix: e.prix, jai: e.statut === "eue", envieId: e.id })),
    });
  });
  delete atelier.idees;
}

// Remettre d'aplomb ce qui pourrait manquer (données d'un autre appareil, d'une vieille version…)
// pour qu'un seul loisir abîmé ne vide jamais toute la page
function remettreAtelierDAplomb() {
  if (!Array.isArray(atelier.loisirs)) atelier.loisirs = [];
  atelier.loisirs = atelier.loisirs.filter((l) => l && typeof l === "object");
  if (!Array.isArray(atelier.types) || !atelier.types.length) atelier.types = TYPES_DE_DEPART.map((t) => ({ ...t }));
  atelier.loisirs.forEach((l) => {
    if (!l.id) l.id = String(nouvelId());
    if (typeof l.nom !== "string") l.nom = String(l.nom || "Loisir");
    if (!ETAPES_LOISIR[l.etape]) l.etape = "envie";
    ["essais", "etapes", "ressources", "materiel"].forEach((cle) => {
      if (!Array.isArray(l[cle])) l[cle] = [];
      l[cle] = l[cle].filter((x) => x && typeof x === "object");
    });
    l.essais.forEach((e) => {
      if (typeof e.date !== "string" || !e.date) e.date = l.dateDebut || aujourdhuiEnTexte();
    });
    if (l.projets !== undefined) {
      if (!Array.isArray(l.projets)) l.projets = [];
      l.projets = l.projets.filter((p) => p && typeof p === "object");
      l.projets.forEach((p) => {
        if (!p.id) p.id = String(nouvelId());
        if (typeof p.nom !== "string") p.nom = String(p.nom || "Projet");
        if (!Array.isArray(p.etapes)) p.etapes = [];
        p.etapes = p.etapes.filter((e) => e && typeof e === "object");
        if (!p.debut) p.debut = aujourdhuiEnTexte();
      });
    }
  });
}

function sauvegarderAtelier() {
  sauvegarder("atelier", atelier);
}

function loisirDe(id) {
  return atelier.loisirs.find((l) => l.id === id);
}

// ---------- 2. Les étapes et les types ----------

const ETAPES_LOISIR = {
  envie: { nom: "Envie d'essayer", icone: "lightbulb", couleur: "#F7D98A" },
  test: { nom: "En test", icone: "flask-conical", couleur: "#F6B69A" },
  adopte: { nom: "Adopté", icone: "sprout", couleur: "#8FC5A6" },
  range: { nom: "Pas pour moi", icone: "leaf", couleur: "#CDBDF5" },
};

function typeDe(code) {
  return atelier.types.find((t) => t.code === code) || atelier.types[atelier.types.length - 1];
}

// ---------- 3. Mon atelier : je pratique, je teste, j'ai envie ----------
// Ce qu'on pratique passe en premier, en grand ; le reste en dessous, plus léger.

// « hier », « il y a 5 jours », « le 12 nov. »
function ilYa(date) {
  const jours = Math.round((texteEnDate(aujourdhuiEnTexte()) - texteEnDate(date)) / 86400000);
  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  if (jours < 14) return `il y a ${jours} jours`;
  return `le ${formaterDate(date, false)}`;
}

function derniereSeance(loisir) {
  return [...loisir.essais].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}

function projetEnCours(loisir) {
  return (loisir.projets || []).find((p) => !p.fini) || null;
}

// Une rangée d'étoiles : allumées pour les étapes faites
function creerEtoilesProgres(faites, total, taille = 16) {
  const zone = document.createElement("span");
  zone.classList.add("etoiles-progres");
  zone.setAttribute("aria-label", `${faites} étape${faites > 1 ? "s" : ""} sur ${total}`);
  for (let i = 0; i < Math.min(total, 10); i++) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", taille);
    svg.setAttribute("height", taille);
    svg.setAttribute("aria-hidden", "true");
    svg.classList.toggle("allumee", i < Math.round((faites / total) * Math.min(total, 10)));
    svg.innerHTML = '<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/>';
    zone.appendChild(svg);
  }
  return zone;
}

// La vignette d'un loisir : la photo de la dernière séance, sinon sa tuile de couleur
function creerVignetteLoisir(loisir, taille) {
  const vignette = document.createElement("span");
  vignette.classList.add("vignette-loisir");
  vignette.style.setProperty("--taille", `${taille}px`);
  vignette.style.setProperty("--couleur-loisir", ETAPES_LOISIR[loisir.etape].couleur);
  const avecPhoto = [...loisir.essais].sort((a, b) => b.date.localeCompare(a.date)).find((e) => e.photoId);
  const projet = projetEnCours(loisir);
  const idPhoto = (avecPhoto && avecPhoto.photoId) || (projet && projet.photoId);
  if (idPhoto) {
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, idPhoto);
    vignette.appendChild(img);
  } else vignette.appendChild(creerIcone(typeDe(loisir.type).icone));
  return vignette;
}

function creerCartePratique(loisir) {
  const carte = document.createElement("article");
  carte.classList.add("carte", "carte-pratique");
  const haut = document.createElement("button");
  haut.type = "button";
  haut.classList.add("carte-pratique-haut");
  haut.addEventListener("click", () => ouvrirFicheLoisir(loisir.id));
  const texte = document.createElement("span");
  texte.classList.add("carte-pratique-texte");
  const nom = document.createElement("strong");
  nom.textContent = loisir.nom;
  texte.appendChild(nom);
  const projet = projetEnCours(loisir);
  if (projet) {
    const ligne = document.createElement("span");
    const faites = projet.etapes.filter((e) => e.fait).length;
    ligne.textContent = `En cours : ${projet.nom}${projet.etapes.length ? ` · ${faites} étape${faites > 1 ? "s" : ""} sur ${projet.etapes.length}` : ""}`;
    texte.appendChild(ligne);
    if (projet.etapes.length) texte.appendChild(creerEtoilesProgres(faites, projet.etapes.length));
  } else {
    const ligne = document.createElement("span");
    ligne.textContent = "Pas de projet en cours : touche pour en commencer un";
    texte.appendChild(ligne);
  }
  haut.append(creerVignetteLoisir(loisir, 72), texte);

  const bas = document.createElement("div");
  bas.classList.add("carte-pratique-bas");
  const infos = document.createElement("span");
  const derniere = derniereSeance(loisir);
  const n = loisir.essais.length;
  infos.textContent = n ? `${n} séance${n > 1 ? "s" : ""} · la dernière ${ilYa(derniere.date)}` : "Pas encore de séance notée";
  const seance = document.createElement("button");
  seance.type = "button";
  seance.classList.add("bouton", "bouton-petit");
  seance.append(creerIcone("plus"), "Une séance");
  seance.addEventListener("click", () => ouvrirSeance(loisir.id));
  bas.append(infos, seance);
  carte.append(haut, bas);
  return carte;
}

function creerLigneLoisir(loisir) {
  const ligne = document.createElement("button");
  ligne.type = "button";
  ligne.classList.add("carte", "ligne-loisir");
  const texte = document.createElement("span");
  texte.classList.add("carte-pratique-texte");
  const nom = document.createElement("strong");
  nom.textContent = loisir.nom;
  const detail = document.createElement("span");
  const n = loisir.essais.length;
  const derniere = derniereSeance(loisir);
  detail.textContent =
    loisir.etape === "range"
      ? loisir.raisonRange || "Essayé, rangé sans regret"
      : n
        ? `${n} essai${n > 1 ? "s" : ""}${derniere.ressenti ? ` · « ${derniere.ressenti.toLowerCase()} »` : ""}`
        : "Pas encore essayé";
  texte.append(nom, detail);
  ligne.append(creerVignetteLoisir(loisir, 46), texte, creerIcone("chevron-right"));
  ligne.addEventListener("click", () => ouvrirFicheLoisir(loisir.id));
  return ligne;
}

function titreSection(texte, action) {
  const ligne = document.createElement("div");
  ligne.classList.add("titre-section-atelier");
  const h = document.createElement("h2");
  h.textContent = texte;
  ligne.appendChild(h);
  if (action) ligne.appendChild(action);
  return ligne;
}

function afficherAtelier() {
  const zone = document.getElementById("meuble-atelier");
  zone.replaceChildren();
  remettreAtelierDAplomb();
  // Une carte qui n'arrive pas à se dessiner ne bloque pas les autres
  const sansCasse = (creer, loisir) => {
    try {
      return creer(loisir);
    } catch (erreur) {
      console.error("Atelier :", loisir && loisir.nom, erreur);
      const p = document.createElement("button");
      p.type = "button";
      p.classList.add("carte", "carte-pratique");
      p.classList.add("carte-abimee");
      const nom = document.createElement("strong");
      nom.textContent = `${(loisir && loisir.nom) || "Un loisir"} · touche pour l'ouvrir`;
      const detail = document.createElement("small");
      detail.textContent = `(petit souci d'affichage : ${erreur && erreur.message})`;
      p.append(nom, detail);
      p.addEventListener("click", () => ouvrirFicheLoisir(loisir.id));
      return p;
    }
  };
  const deLEtape = (etape) => atelier.loisirs.filter((l) => l.etape === etape);

  // Trois colonnes (sur ordinateur) ; sur téléphone, elles se suivent comme avant
  const colonne = (classe) => {
    const c = document.createElement("div");
    c.classList.add("colonne-atelier", classe);
    zone.appendChild(c);
    return c;
  };
  const videPC = (texte) => {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit", "vide-pc");
    p.textContent = texte;
    return p;
  };
  // Je pratique
  const pratique = deLEtape("adopte");
  const colPratique = colonne("colonne-pratique");
  colPratique.appendChild(titreSection("Je pratique"));
  colPratique.classList.toggle("vide", !pratique.length);
  pratique.forEach((l) => colPratique.appendChild(sansCasse(creerCartePratique, l)));
  if (!pratique.length) colPratique.appendChild(videPC("Un loisir testé et adopté arrive ici ✦"));
  // Je teste
  const teste = deLEtape("test");
  const colTeste = colonne("colonne-teste");
  colTeste.appendChild(titreSection("Je teste"));
  colTeste.classList.toggle("vide", !teste.length);
  teste.forEach((l) => colTeste.appendChild(sansCasse(creerLigneLoisir, l)));
  if (!teste.length) colTeste.appendChild(videPC("Rien en test pour l'instant. Ouvre une envie et lance-toi quand tu veux ✦"));
  // J'ai envie d'essayer : de petites pastilles, et « + »
  const colEnvie = colonne("colonne-envie");
  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.classList.add("bouton-rond");
  ajouter.setAttribute("aria-label", "Ajouter un loisir");
  ajouter.appendChild(creerIcone("plus"));
  ajouter.addEventListener("click", ouvrirNouveauLoisir);
  colEnvie.appendChild(titreSection("J'ai envie d'essayer", ajouter));
  const envies = document.createElement("div");
  envies.classList.add("envies-loisirs");
  deLEtape("envie").forEach((l) => {
    const pastille = document.createElement("button");
    pastille.type = "button";
    pastille.classList.add("pastille-envie-loisir");
    pastille.textContent = l.nom;
    pastille.addEventListener("click", () => ouvrirFicheLoisir(l.id));
    envies.appendChild(pastille);
  });
  if (!envies.children.length) {
    const vide = document.createElement("p");
    vide.classList.add("sous-titre", "petit");
    vide.textContent = "Une idée de loisir ? Note-la avec le +.";
    envies.appendChild(vide);
  }
  colEnvie.appendChild(envies);
  // Pas pour moi : replié
  const ranges = deLEtape("range");
  if (ranges.length) {
    const replie = document.createElement("details");
    replie.classList.add("loisirs-ranges");
    const resume = document.createElement("summary");
    resume.textContent = `Pas pour moi (${ranges.length})`;
    replie.appendChild(resume);
    ranges.forEach((l) => replie.appendChild(sansCasse(creerLigneLoisir, l)));
    zone.appendChild(replie);
  }
  if (!atelier.loisirs.length) {
    zone.prepend(creerPageVide({ icone: "atelier", titre: "L'atelier se repose", texte: "Note un loisir qui te fait envie : tu as le droit d'essayer, d'aimer, ou de laisser tomber." }));
  }
  afficherResumeAtelier();
}

function afficherResumeAtelier() {
  const enTest = atelier.loisirs.filter((l) => l.etape === "test").length;
  const envies = atelier.loisirs.filter((l) => l.etape === "envie").length;
  const pratique = atelier.loisirs.filter((l) => l.etape === "adopte");
  const morceaux = [];
  if (pratique.length) morceaux.push(pratique.length === 1 ? `Je pratique ${pratique[0].nom.toLowerCase()}` : `${pratique.length} loisirs pratiqués`);
  if (enTest) morceaux.push(`${enTest} en test`);
  if (envies) morceaux.push(`${envies} envie${envies > 1 ? "s" : ""} d'essayer`);
  document.getElementById("moi-atelier-resume").textContent =
    morceaux.length ? morceaux.join(" · ") : "Les loisirs que je pratique, que je teste, qui me font envie";
}

// ---------- 4. Ajouter un loisir ----------

const feuilleNouveauLoisir = document.getElementById("feuille-nouveau-loisir");
let typeNouveauLoisir = "autre";

function nouveauLoisir(nom, type = "autre") {
  const loisir = {
    id: String(nouvelId()),
    nom: nom,
    type: type,
    etape: "envie",
    dateDebut: aujourdhuiEnTexte(),
    coutEstime: 0,
    raisonRange: "",
    bravoVu: false,
    essais: [],
    etapes: [],
    ressources: [],
    materiel: [],
  };
  atelier.loisirs.push(loisir);
  sauvegarderAtelier();
  return loisir;
}

function afficherChoixTypes(zone, choisi, quandOnChoisit) {
  zone.replaceChildren();
  atelier.types.forEach((type) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("pastille-temps");
    bouton.classList.toggle("choisie", type.code === choisi);
    bouton.append(creerIcone(type.icone), type.nom);
    bouton.addEventListener("click", () => quandOnChoisit(type.code));
    zone.appendChild(bouton);
  });
}

function ouvrirNouveauLoisir() {
  typeNouveauLoisir = "autre";
  document.getElementById("form-nouveau-loisir").reset();
  const choisir = (code) => {
    typeNouveauLoisir = code;
    afficherChoixTypes(document.getElementById("nouveau-loisir-types"), code, choisir);
  };
  choisir("autre");
  feuilleNouveauLoisir.hidden = false;
  voile.hidden = false;
  document.getElementById("nouveau-loisir-nom").focus();
}

function fermerNouveauLoisir() {
  feuilleNouveauLoisir.hidden = true;
  voile.hidden = true;
}

document.getElementById("fermer-nouveau-loisir").addEventListener("click", fermerNouveauLoisir);
voile.addEventListener("click", () => {
  if (!feuilleNouveauLoisir.hidden) fermerNouveauLoisir();
});

document.getElementById("form-nouveau-loisir").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const nom = document.getElementById("nouveau-loisir-nom").value.trim();
  if (!nom) return;
  nouveauLoisir(nom, typeNouveauLoisir);
  fermerNouveauLoisir();
  afficherAtelier();
  montrerPetitMessage("Rangé dans un tiroir 🌱");
});

// ---------- 5. La roue des loisirs ----------

let loisirTire = null;

// Un petit conseil : le matériel qui manque, ou le budget
function conseilLoisir(loisir) {
  const manque = loisir.materiel.filter((m) => !m.jai);
  if (manque.length > 0) return `Il te manque : ${manque.map((m) => m.nom).join(", ")}.`;
  if (loisir.coutEstime && atelier.reglages.budget !== "aucun") return conseilBudget({ prix: loisir.coutEstime }); // envies.js
  const etape = loisir.etapes.find((e) => !e.fait);
  if (etape) return `Premier petit pas : ${etape.nom}`;
  return "Choisis un premier petit pas de 15 minutes dans sa fiche.";
}

document.getElementById("tourner-roue").addEventListener("click", () => {
  const zone = document.getElementById("resultat-roue");
  zone.replaceChildren();
  const possibles = atelier.loisirs.filter((l) => l.etape === "envie");
  if (possibles.length === 0) {
    zone.appendChild(creerPageVide({ titre: "L'atelier se repose", texte: "Pas d'envie d'essayer pour l'instant. Ajoute un tiroir !" }));
    return;
  }
  const autres = possibles.length > 1 ? possibles.filter((l) => l !== loisirTire) : possibles;
  loisirTire = autres[Math.floor(Math.random() * autres.length)];
  const bloc = document.createElement("div");
  bloc.classList.add("resultat-pioche");
  const nom = document.createElement("p");
  nom.classList.add("resultat-pioche-nom");
  nom.textContent = loisirTire.nom;
  const conseil = document.createElement("p");
  conseil.classList.add("sous-titre");
  conseil.textContent = conseilLoisir(loisirTire);
  const tire = loisirTire;
  const voir = creerBoutonEnvie("On y va", () => ouvrirFicheLoisir(tire.id), true); // envies.js
  bloc.append(nom, conseil, voir);
  zone.appendChild(bloc);
});

// ---------- 6. La fiche d'un loisir ----------

const feuilleLoisir = document.getElementById("feuille-loisir");
let loisirOuvert = null;

// La fiche n'est plus une feuille qui monte : c'est une vraie page, avec son petit ciel
// (comme sur la maquette). On la range une fois dans la section « loisir ».
(function rangerLaFicheEnPage() {
  const page = document.getElementById("loisir-page");
  feuilleLoisir.classList.remove("feuille", "feuille-haute");
  feuilleLoisir.classList.add("fiche-loisir-page");
  feuilleLoisir.hidden = false;
  feuilleLoisir.querySelector(".feuille-haut").hidden = true; // le nom est dans le ciel
  page.appendChild(feuilleLoisir);
  // « + Une séance » toujours à portée de main, au-dessus des onglets
  const seance = document.getElementById("ajouter-seance");
  feuilleLoisir.querySelector(".loisir-statut").after(seance);
  // Toucher le nom (dans le ciel) pour le renommer
  document.getElementById("loisir-nom-page").addEventListener("click", () => document.getElementById("loisir-titre-bouton").click());
})();

function ficheLoisirOuverte() {
  return document.getElementById("loisir").classList.contains("actif");
}

function ouvrirFicheLoisir(id) {
  loisirOuvert = id;
  const loisir = loisirDe(id);
  // Un loisir pratiqué s'ouvre sur ses projets ; un loisir à tester, sur son carnet
  choisirOngletLoisir(loisir && loisir.etape === "adopte" ? "projets" : "carnet");
  afficherFicheLoisir();
  afficherEcran("loisir");
}

function fermerFicheLoisir() {
  if (ficheLoisirOuverte()) afficherEcran("atelier");
  loisirOuvert = null;
}

document.getElementById("fermer-loisir").addEventListener("click", fermerFicheLoisir);
voile.addEventListener("click", () => {
});

// Modifier le loisir ouvert, puis tout réafficher
function changerLoisir(changement) {
  const loisir = loisirDe(loisirOuvert);
  if (!loisir) return;
  changement(loisir);
  sauvegarderAtelier();
  afficherAtelier();
  afficherFicheLoisir();
}

function creerLigneSimple(texte, quandOnSupprime, avant, quandOnModifie) {
  const ligne = document.createElement("div");
  ligne.classList.add("ligne-idee");
  if (avant) ligne.appendChild(avant);
  const zone = document.createElement("span");
  zone.classList.add("ligne-occasion-texte");
  if (typeof texte === "string") zone.textContent = texte;
  else zone.appendChild(texte);
  ligne.appendChild(zone);
  const supprimer = document.createElement("button");
  supprimer.type = "button";
  supprimer.classList.add("bouton-supprimer");
  supprimer.setAttribute("aria-label", "Retirer");
  supprimer.appendChild(creerIcone("x"));
  supprimer.addEventListener("click", quandOnSupprime);
  // Tout ce qu'on écrit se modifie : un petit crayon avant la croix
  if (quandOnModifie) ligne.appendChild(creerBoutonModifier("Modifier", quandOnModifie));
  ligne.appendChild(supprimer);
  return ligne;
}

// « Je pratique depuis 3 semaines · 12 séances »
function resumeLoisir(loisir) {
  const n = loisir.essais.length;
  const premiere = [...loisir.essais].sort((a, b) => a.date.localeCompare(b.date))[0];
  const depuis = premiere ? Math.round((texteEnDate(aujourdhuiEnTexte()) - texteEnDate(premiere.date)) / 86400000) : 0;
  const duree = depuis < 14 ? `${depuis || 1} jour${depuis > 1 ? "s" : ""}` : depuis < 60 ? `${Math.round(depuis / 7)} semaines` : `${Math.round(depuis / 30)} mois`;
  const minutes = loisir.essais.reduce((t, e) => t + (Number(e.duree) || 0), 0);
  const temps = minutes ? ` · ${minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60}` : ""}` : `${minutes} min`} en tout` : "";
  if (loisir.etape === "adopte") return n ? `Je pratique depuis ${duree} · ${n} séance${n > 1 ? "s" : ""}${temps}` : "Je pratique";
  if (loisir.etape === "test") return n ? `En test · ${n} essai${n > 1 ? "s" : ""}` : "En test";
  if (loisir.etape === "range") return "Pas pour moi, sans regret";
  return "J'ai envie d'essayer";
}

function afficherFicheLoisir() {
  const loisir = loisirDe(loisirOuvert);
  if (!loisir) return;
  document.getElementById("loisir-titre").textContent = loisir.nom;
  document.getElementById("loisir-nom-page").textContent = loisir.nom;
  document.getElementById("loisir-resume-page").textContent = resumeLoisir(loisir);
  // Le petit ciel prend la couleur de l'étape
  const ciel = document.querySelector("#loisir .ciel-ecran");
  if (ciel) ciel.style.background = `linear-gradient(160deg, ${ETAPES_LOISIR[loisir.etape].couleur}, #b9a6ee)`;
  document.getElementById("loisir-etape").value = loisir.etape;
  const menuType = document.getElementById("loisir-type");
  menuType.replaceChildren();
  atelier.types.forEach((type) => {
    const option = document.createElement("option");
    option.value = type.code;
    option.textContent = type.nom;
    menuType.appendChild(option);
  });
  menuType.value = typeDe(loisir.type).code;
  const raison = document.getElementById("loisir-raison");
  raison.hidden = loisir.etape !== "range";
  raison.value = loisir.raisonRange || "";

  // « 3 essais déjà, bravo ! » : une seule fois
  document.getElementById("loisir-bravo").hidden = !(
    loisir.etape === "test" &&
    loisir.essais.length >= 3 &&
    !loisir.bravoVu
  );

  afficherProjetsLoisir(loisir);
  afficherEssais(loisir);
  afficherEtapesLoisir(loisir);
  afficherRessources(loisir);
  afficherMateriel(loisir);
  afficherBudgetLoisir(loisir);
}

document.getElementById("loisir-etape").addEventListener("change", (e) => {
  changerLoisir((loisir) => {
    loisir.etape = e.target.value;
  });
  const messages = {
    test: "C'est parti 🌱",
    adopte: "Un nouveau loisir 🌱",
    range: "Tu as essayé, c'est ça qui compte 🌱",
  };
  if (messages[e.target.value]) montrerPetitMessage(messages[e.target.value]);
});

document.getElementById("loisir-type").addEventListener("change", (e) => {
  changerLoisir((loisir) => {
    loisir.type = e.target.value;
  });
});

document.getElementById("loisir-raison").addEventListener("change", (e) => {
  changerLoisir((loisir) => {
    loisir.raisonRange = e.target.value.trim();
  });
});

document.querySelectorAll("#loisir-bravo [data-decision]").forEach((bouton) => {
  bouton.addEventListener("click", () => {
    const decision = bouton.dataset.decision;
    changerLoisir((loisir) => {
      loisir.bravoVu = true;
      if (decision !== "encore") loisir.etape = decision;
    });
    montrerPetitMessage(
      decision === "adopte" ? "Un nouveau loisir 🌱" : decision === "range" ? "Rangé, sans regret 🌱" : "On continue 🌱",
    );
  });
});

// ---------- 6 bis. Les onglets de la fiche ----------
// Projets · Carnet · J'apprends · Matériel : chaque onglet range des parties de la fiche.

const ONGLETS_LOISIR = [
  ["projets", "Projets"],
  ["carnet", "Carnet"],
  ["apprends", "J'apprends"],
  ["materiel", "Matériel"],
];
let ongletLoisir = "carnet";

(function rangerLaFicheEnOnglets() {
  const sections = [...feuilleLoisir.querySelectorAll(":scope > details.section-loisir")];
  const parOnglet = { projets: [0], carnet: [1], apprends: [2, 3], materiel: [4, 5] };
  const barre = document.createElement("div");
  barre.classList.add("onglets-loisir");
  barre.setAttribute("role", "tablist");
  ONGLETS_LOISIR.forEach(([code, nom]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.dataset.onglet = code;
    bouton.setAttribute("role", "tab");
    bouton.textContent = nom;
    bouton.addEventListener("click", () => choisirOngletLoisir(code));
    barre.appendChild(bouton);
  });
  sections[0].before(barre);
  Object.entries(parOnglet).forEach(([code, rangs]) =>
    rangs.forEach((rang) => {
      const section = sections[rang];
      if (!section) return;
      section.dataset.onglet = code;
      section.open = true; // dans un onglet, tout est déplié
    }),
  );
})();

function choisirOngletLoisir(code) {
  ongletLoisir = code;
  feuilleLoisir.querySelectorAll(".onglets-loisir [data-onglet]").forEach((b) => {
    b.classList.toggle("choisi", b.dataset.onglet === code);
    b.setAttribute("aria-selected", b.dataset.onglet === code);
  });
  feuilleLoisir.querySelectorAll(":scope > details.section-loisir").forEach((section) => {
    section.hidden = section.dataset.onglet !== code;
  });
  // Le budget du loisir n'apparaît que si le réglage le veut (et dans l'onglet Matériel)
  const budgetLoisir = document.getElementById("section-budget-loisir");
  if (code === "materiel") budgetLoisir.hidden = atelier.reglages.budget === "aucun" || !moduleActif("budget");
}

// ---------- 7. Le carnet : les séances ----------
// essais : [{ id, date, ressenti, note, duree, photoId, projetId, appris }]
// (on garde le nom « essais » : ce sont aussi les séances d'un loisir pratiqué)

const RESSENTIS_SEANCE = [
  ["Dur", 1],
  ["Ça va", 2],
  ["Trop bien", 3],
];
const DUREES_SEANCE = [
  [15, "15 min"],
  [30, "30 min"],
  [60, "1 h"],
  [120, "Plus"],
];
// Les anciens ressentis (avant la v70) restent lisibles
const RESSENTIS = ["J'ai adoré", "J'ai aimé", "Mitigé", "Pas pour moi", "Raté mais drôle"];

function lunesDe(ressenti) {
  const trouve = RESSENTIS_SEANCE.find(([nom]) => nom === ressenti);
  return trouve ? "☾".repeat(trouve[1]) : "";
}

function texteDureeSeance(minutes) {
  if (!minutes) return "";
  if (minutes >= 120) return "plus de 1 h";
  return minutes >= 60 ? `${minutes / 60} h` : `${minutes} min`;
}

function afficherEssais(loisir) {
  document.getElementById("compte-essais").textContent = loisir.essais.length ? `· ${loisir.essais.length}` : "";
  const zone = document.getElementById("liste-essais");
  zone.replaceChildren();
  // Mon avancement en photos : la frise des séances avec photo, de la plus ancienne à la plus récente
  const avecPhoto = [...loisir.essais].filter((e) => e.photoId).sort((a, b) => a.date.localeCompare(b.date));
  if (avecPhoto.length >= 2) {
    const frise = document.createElement("div");
    frise.classList.add("frise-photos");
    const titre = document.createElement("p");
    titre.classList.add("etiquette");
    titre.textContent = "Mon avancement en photos";
    const bande = document.createElement("div");
    bande.classList.add("frise-photos-bande");
    avecPhoto.forEach((e) => {
      const fig = document.createElement("figure");
      const img = document.createElement("img");
      img.alt = "";
      afficherPhoto(img, e.photoId);
      const date = document.createElement("figcaption");
      date.textContent = formaterDate(e.date, false);
      fig.append(img, date);
      bande.appendChild(fig);
    });
    frise.append(titre, bande);
    zone.appendChild(frise);
    requestAnimationFrame(() => (bande.scrollLeft = bande.scrollWidth)); // la plus récente en vue
  }
  [...loisir.essais]
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((essai) => {
      const ligne = document.createElement("div");
      ligne.classList.add("seance-carnet");
      if (essai.photoId) {
        const img = document.createElement("img");
        img.alt = "";
        img.classList.add("seance-carnet-photo");
        afficherPhoto(img, essai.photoId);
        ligne.appendChild(img);
      }
      const texte = document.createElement("div");
      texte.classList.add("seance-carnet-texte");
      const haut = document.createElement("p");
      haut.classList.add("seance-carnet-date");
      const projet = (loisir.projets || []).find((p) => p.id === essai.projetId);
      haut.textContent = [formaterDate(essai.date, false), texteDureeSeance(essai.duree), lunesDe(essai.ressenti) || essai.ressenti, projet ? projet.nom : ""]
        .filter(Boolean)
        .join(" · ");
      texte.appendChild(haut);
      if (essai.note) {
        const note = document.createElement("p");
        note.textContent = essai.note;
        texte.appendChild(note);
      }
      if (essai.appris) {
        const appris = document.createElement("p");
        appris.classList.add("seance-carnet-appris");
        appris.textContent = `✦ J'ai appris : ${essai.appris}`;
        texte.appendChild(appris);
      }
      ligne.appendChild(texte);
      ligne.appendChild(
        creerBoutonModifier("Modifier la séance", () =>
          ouvrirEdition({
            titre: "Modifier la séance",
            champs: [
              { cle: "date", nom: "Date", type: "date", valeur: essai.date },
              { cle: "ressenti", nom: "C'était…", type: "select", valeur: essai.ressenti, options: [["", "—"], ...RESSENTIS_SEANCE.map(([r]) => [r, r]), ...RESSENTIS.map((r) => [r, r])] },
              { cle: "duree", nom: "Durée", type: "select", valeur: String(essai.duree || ""), options: [["", "—"], ...DUREES_SEANCE.map(([m, t]) => [String(m), t])] },
              { cle: "note", nom: "Petit mot", valeur: essai.note },
              { cle: "appris", nom: "J'ai appris", valeur: essai.appris || "" },
            ],
            enregistrer: (v) =>
              changerLoisir(() => Object.assign(essai, { ...v, date: v.date || essai.date, duree: Number(v.duree) || 0 })),
          }),
        ),
      );
      const supprimer = document.createElement("button");
      supprimer.type = "button";
      supprimer.classList.add("bouton-supprimer");
      supprimer.setAttribute("aria-label", "Retirer la séance");
      supprimer.appendChild(creerIcone("x"));
      supprimer.addEventListener("click", () =>
        agirAvecAnnuler({
          tiroir: atelier,
          message: "Séance retirée",
          action: () => {
            loisir.essais = loisir.essais.filter((x) => x.id !== essai.id);
          },
          apres: () => {
            sauvegarderAtelier();
            afficherAtelier();
            afficherFicheLoisir();
          },
        }),
      );
      ligne.appendChild(supprimer);
      zone.appendChild(ligne);
    });
}

document.getElementById("ajouter-seance").addEventListener("click", () => ouvrirSeance(loisirOuvert));

// ---------- 7 bis. La feuille « Une séance » : rapide, et le reste si on veut ----------

const feuilleSeance = document.getElementById("feuille-seance");
const seance = { loisirId: null, photoId: "", duree: 0, ressenti: "", etapesFinies: [], apprisOuvert: false };

function ouvrirSeance(loisirId) {
  const loisir = loisirDe(loisirId);
  if (!loisir) return;
  Object.assign(seance, { loisirId, photoId: "", duree: 0, ressenti: "", etapesFinies: [], apprisOuvert: false });
  document.getElementById("seance-titre").textContent = loisir.etape === "adopte" ? `Une séance de ${loisir.nom.toLowerCase()}` : `Un essai : ${loisir.nom}`;
  document.getElementById("seance-note").value = "";
  document.getElementById("seance-appris").value = "";
  document.getElementById("seance-date").value = aujourdhuiEnTexte();
  document.getElementById("seance-photo-apercu").hidden = true;
  document.getElementById("seance-photo-texte").hidden = false;
  // Le projet : celui en cours par défaut
  const projets = (loisir.projets || []).filter((p) => !p.fini);
  const menu = document.getElementById("seance-projet");
  menu.replaceChildren();
  [["", "Sans projet"], ...projets.map((p) => [p.id, p.nom])].forEach(([valeur, nom]) => {
    const option = document.createElement("option");
    option.value = valeur;
    option.textContent = nom;
    menu.appendChild(option);
  });
  menu.value = projets.length ? projets[0].id : "";
  document.getElementById("bloc-seance-projet").hidden = !projets.length;
  dessinerChoixSeance();
  feuilleSeance.hidden = false;
  voile.hidden = false;
  if (window.lucide) lucide.createIcons();
}

function fermerSeance() {
  feuilleSeance.hidden = true;
  // la fiche du loisir peut être encore ouverte dessous : on garde le voile pour elle
  voile.hidden = true;
}

function dessinerChoixSeance() {
  const loisir = loisirDe(seance.loisirId);
  // La durée
  const durees = document.getElementById("seance-durees");
  durees.replaceChildren();
  DUREES_SEANCE.forEach(([minutes, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("pastille-temps");
    b.classList.toggle("choisie", seance.duree === minutes);
    b.textContent = nom;
    b.addEventListener("click", () => {
      seance.duree = seance.duree === minutes ? 0 : minutes;
      dessinerChoixSeance();
    });
    durees.appendChild(b);
  });
  // Le ressenti : une, deux ou trois lunes
  const ressentis = document.getElementById("seance-ressentis");
  ressentis.replaceChildren();
  RESSENTIS_SEANCE.forEach(([nom, lunes]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("ressenti-seance");
    b.classList.toggle("choisi", seance.ressenti === nom);
    b.setAttribute("aria-pressed", seance.ressenti === nom);
    const l = document.createElement("span");
    l.classList.add("ressenti-lunes");
    l.textContent = "☾".repeat(lunes);
    b.append(l, nom.toLowerCase());
    b.addEventListener("click", () => {
      seance.ressenti = seance.ressenti === nom ? "" : nom;
      dessinerChoixSeance();
    });
    ressentis.appendChild(b);
  });
  // Les petits plus : « j'ai appris », et les étapes du projet qu'on vient de finir
  const extras = document.getElementById("seance-extras");
  extras.replaceChildren();
  const appris = document.createElement("button");
  appris.type = "button";
  appris.classList.add("pastille-temps", "pastille-appris");
  appris.classList.toggle("choisie", seance.apprisOuvert);
  appris.textContent = "✦ J'ai appris quelque chose";
  appris.addEventListener("click", () => {
    seance.apprisOuvert = !seance.apprisOuvert;
    dessinerChoixSeance();
    if (seance.apprisOuvert) document.getElementById("seance-appris").focus();
  });
  extras.appendChild(appris);
  document.getElementById("seance-appris").hidden = !seance.apprisOuvert;
  const projet = (loisir.projets || []).find((p) => p.id === document.getElementById("seance-projet").value);
  if (projet) {
    projet.etapes
      .filter((e) => !e.fait)
      .slice(0, 3)
      .forEach((etape) => {
        const b = document.createElement("button");
        b.type = "button";
        b.classList.add("pastille-temps", "pastille-etape-finie");
        b.classList.toggle("choisie", seance.etapesFinies.includes(etape.id));
        b.textContent = `☆ Étape finie : ${etape.nom}`;
        b.addEventListener("click", () => {
          seance.etapesFinies = seance.etapesFinies.includes(etape.id)
            ? seance.etapesFinies.filter((x) => x !== etape.id)
            : [...seance.etapesFinies, etape.id];
          dessinerChoixSeance();
        });
        extras.appendChild(b);
      });
  }
}

document.getElementById("seance-projet").addEventListener("change", () => {
  seance.etapesFinies = [];
  dessinerChoixSeance();
});

document.getElementById("seance-photo").addEventListener("change", async (e) => {
  const fichier = e.target.files[0];
  if (!fichier) return;
  try {
    seance.photoId = await enregistrerPhoto(fichier); // photos.js
    const apercu = document.getElementById("seance-photo-apercu");
    afficherPhoto(apercu, seance.photoId);
    apercu.hidden = false;
    document.getElementById("seance-photo-texte").hidden = true;
  } catch (erreur) {
    montrerPetitMessage("La photo n'a pas pu être gardée");
  }
  e.target.value = "";
});

document.getElementById("garder-seance").addEventListener("click", () => {
  const loisir = loisirDe(seance.loisirId);
  if (!loisir) return;
  const premier = loisir.essais.length === 0;
  const projetId = document.getElementById("seance-projet").value;
  loisir.essais.push({
    id: String(nouvelId()),
    date: document.getElementById("seance-date").value || aujourdhuiEnTexte(),
    ressenti: seance.ressenti,
    note: document.getElementById("seance-note").value.trim(),
    duree: seance.duree,
    photoId: seance.photoId,
    projetId,
    appris: seance.apprisOuvert ? document.getElementById("seance-appris").value.trim() : "",
  });
  // Les étapes finies pendant la séance s'allument
  const projet = (loisir.projets || []).find((p) => p.id === projetId);
  if (projet) projet.etapes.forEach((e) => seance.etapesFinies.includes(e.id) && (e.fait = true));
  // Au premier essai noté, le loisir passe « En test »
  if (loisir.etape === "envie") {
    loisir.etape = "test";
    loisir.dateDebut = aujourdhuiEnTexte();
  }
  sauvegarderAtelier();
  afficherAtelier();
  if (ficheLoisirOuverte()) afficherFicheLoisir();
  fermerSeance();
  const etoiles = seance.etapesFinies.length;
  montrerPetitMessage(
    etoiles
      ? `${etoiles > 1 ? `${etoiles} étoiles de plus` : "Une étoile de plus"} pour ${projet.nom} ✦`
      : premier
        ? "Premier essai, bravo 🌱"
        : `Séance gardée · ${loisir.essais.length} en tout ✦`,
  );
});

document.getElementById("fermer-seance").addEventListener("click", fermerSeance);
voile.addEventListener("click", () => {
  if (!feuilleSeance.hidden) fermerSeance();
});

// ---------- 7 ter. Les projets d'un loisir ----------
// projets : [{ id, nom, lien, photoId, debut, fini, etapes: [{ id, nom, fait }], compteur: { nom, valeur } | null }]
// Le compteur sert à tout : des rangs au crochet, des pages, des tours, des kilomètres…

function afficherProjetsLoisir(loisir) {
  if (!loisir.projets) loisir.projets = [];
  const enCours = loisir.projets.filter((p) => !p.fini).length;
  document.getElementById("compte-projets").textContent = loisir.projets.length ? `· ${enCours} en cours` : "";
  const zone = document.getElementById("liste-projets-loisir");
  zone.replaceChildren();
  if (!loisir.projets.length) {
    const vide = document.createElement("p");
    vide.classList.add("sous-titre", "petit");
    vide.textContent = "Un projet, c'est ce que tu fabriques ou travailles en ce moment : un ouvrage, un morceau, un défi… avec ses étapes.";
    zone.appendChild(vide);
  }
  [...loisir.projets]
    .sort((a, b) => Number(Boolean(a.fini)) - Number(Boolean(b.fini)))
    .forEach((projet) => zone.appendChild(creerCarteProjet(loisir, projet)));
}

// La photo du projet : celle que tu as choisie, sinon la dernière photo d'une séance du projet
function photoDuProjet(loisir, projet) {
  if (projet.photoId) return projet.photoId;
  const seance = [...loisir.essais].filter((e) => e.projetId === projet.id && e.photoId).sort((a, b) => b.date.localeCompare(a.date))[0];
  return seance ? seance.photoId : "";
}

function creerCouvertureProjet(loisir, projet) {
  const zone = document.createElement("label");
  zone.classList.add("couverture-projet");
  const champ = document.createElement("input");
  champ.type = "file";
  champ.accept = "image/*";
  champ.hidden = true;
  champ.addEventListener("change", async () => {
    const fichier = champ.files[0];
    if (!fichier) return;
    try {
      const id = await enregistrerPhoto(fichier);
      changerLoisir(() => (projet.photoId = id));
    } catch (erreur) {
      montrerPetitMessage("La photo n'a pas pu être gardée");
    }
  });
  zone.appendChild(champ);
  const idPhoto = photoDuProjet(loisir, projet);
  if (idPhoto) {
    const img = document.createElement("img");
    img.alt = `Photo de ${projet.nom}`;
    afficherPhoto(img, idPhoto);
    const changer = document.createElement("span");
    changer.classList.add("couverture-changer");
    changer.append(creerIcone("camera"), "Changer");
    zone.append(img, changer);
  } else {
    zone.classList.add("couverture-vide");
    zone.append(creerIcone("camera"), "Une photo du projet");
  }
  return zone;
}

function creerCarteProjet(loisir, projet) {
  const carte = document.createElement("div");
  carte.classList.add("carte-projet");
  carte.classList.toggle("projet-fini", Boolean(projet.fini));
  const haut = document.createElement("div");
  haut.classList.add("carte-projet-haut");
  const texte = document.createElement("div");
  texte.classList.add("carte-pratique-texte");
  const nom = document.createElement("strong");
  nom.textContent = projet.fini ? `${projet.nom} ✦` : projet.nom;
  const detail = document.createElement("span");
  detail.textContent = projet.fini ? `Fini le ${formaterDate(projet.fini, false)}` : `Commencé le ${formaterDate(projet.debut, false)}`;
  texte.append(nom, detail);
  if (projet.lien) {
    const lien = document.createElement("a");
    lien.href = projet.lien;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = "le patron, le tuto…";
    lien.classList.add("lien-projet");
    texte.appendChild(lien);
  }
  haut.appendChild(texte);
  haut.appendChild(
    creerBoutonModifier("Modifier le projet", () =>
      ouvrirEdition({
        titre: "Modifier le projet",
        champs: [
          { cle: "nom", nom: "Nom", valeur: projet.nom },
          { cle: "lien", nom: "Lien (patron, tuto…)", valeur: projet.lien || "" },
          { cle: "compteur", nom: "Nom du compteur (vide = pas de compteur)", valeur: projet.compteur ? projet.compteur.nom : "" },
        ],
        enregistrer: (v) =>
          changerLoisir(() => {
            projet.nom = v.nom || projet.nom;
            projet.lien = v.lien;
            projet.compteur = v.compteur ? { nom: v.compteur, valeur: projet.compteur ? projet.compteur.valeur : 0 } : null;
          }),
      }),
    ),
  );
  carte.prepend(creerCouvertureProjet(loisir, projet));
  carte.appendChild(haut);
  const infos = creerInfosProjet(loisir, projet);
  if (infos) carte.appendChild(infos);

  // Les étapes : une étoile à toucher pour l'allumer
  const etapes = document.createElement("div");
  etapes.classList.add("etapes-projet");
  projet.etapes.forEach((etape) => {
    const ligne = document.createElement("div");
    ligne.classList.add("etape-projet");
    const etoile = document.createElement("button");
    etoile.type = "button";
    etoile.classList.add("etoile-etape");
    etoile.classList.toggle("allumee", etape.fait);
    etoile.setAttribute("aria-pressed", etape.fait);
    etoile.setAttribute("aria-label", `${etape.nom} : ${etape.fait ? "faite" : "à faire"}`);
    etoile.appendChild(creerEtoilesProgres(etape.fait ? 1 : 0, 1, 20));
    etoile.addEventListener("click", () => {
      changerLoisir(() => (etape.fait = !etape.fait));
      if (!etape.fait) return;
      montrerPetitMessage(projet.etapes.every((e) => e.fait) ? `Toutes les étoiles de ${projet.nom} brillent 🌟` : "Une étoile de plus ✦");
    });
    const nomEtape = document.createElement("button");
    nomEtape.type = "button";
    nomEtape.classList.add("etape-projet-nom");
    nomEtape.textContent = etape.nom;
    nomEtape.addEventListener("click", () =>
      ouvrirEdition({
        titre: "Modifier l'étape",
        champs: [{ cle: "nom", nom: "Étape", valeur: etape.nom }],
        enregistrer: (v) => changerLoisir(() => (etape.nom = v.nom || etape.nom)),
      }),
    );
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("bouton-supprimer");
    retirer.setAttribute("aria-label", "Retirer l'étape");
    retirer.appendChild(creerIcone("x"));
    retirer.addEventListener("click", () => changerLoisir(() => (projet.etapes = projet.etapes.filter((x) => x !== etape))));
    ligne.append(etoile, nomEtape, retirer);
    etapes.appendChild(ligne);
  });
  if (!projet.fini) {
    const form = document.createElement("form");
    form.classList.add("form-article-ligne");
    const champ = document.createElement("input");
    champ.classList.add("champ-note");
    champ.type = "text";
    champ.maxLength = 60;
    champ.placeholder = "Une étape (ex. : la tête, le refrain, le 5 km…)";
    const ok = document.createElement("button");
    ok.type = "submit";
    ok.classList.add("bouton-rond", "bouton-rond-plein");
    ok.setAttribute("aria-label", "Ajouter l'étape");
    ok.appendChild(creerIcone("plus"));
    form.append(champ, ok);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const n = champ.value.trim();
      if (n) changerLoisir(() => projet.etapes.push({ id: String(nouvelId()), nom: n, fait: false }));
    });
    etapes.appendChild(form);
  }
  carte.appendChild(etapes);

  // Le compteur (si le projet en a un) : rangs, pages, tours…
  if (projet.compteur && !projet.fini) {
    const compteur = document.createElement("div");
    compteur.classList.add("compteur-projet");
    const nomC = document.createElement("span");
    nomC.textContent = projet.compteur.nom;
    const moins = document.createElement("button");
    moins.type = "button";
    moins.classList.add("compteur-moins");
    moins.setAttribute("aria-label", `${projet.compteur.nom} : moins un`);
    moins.textContent = "−";
    const valeur = document.createElement("strong");
    valeur.textContent = projet.compteur.valeur;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.classList.add("compteur-plus");
    plus.setAttribute("aria-label", `${projet.compteur.nom} : plus un`);
    plus.textContent = "+";
    // Le compteur se met à jour sur place (pas de redessin : on peut taper vite)
    const changer = (pas) => {
      projet.compteur.valeur = Math.max(0, projet.compteur.valeur + pas);
      valeur.textContent = projet.compteur.valeur;
      sauvegarderAtelier();
    };
    moins.addEventListener("click", () => changer(-1));
    plus.addEventListener("click", () => changer(1));
    const zero = document.createElement("button");
    zero.type = "button";
    zero.classList.add("lien", "lien-petit");
    zero.textContent = "remettre à 0";
    zero.addEventListener("click", () => changer(-projet.compteur.valeur));
    const boutons = document.createElement("span");
    boutons.classList.add("compteur-boutons");
    boutons.append(moins, valeur, plus);
    compteur.append(nomC, boutons, zero);
    carte.appendChild(compteur);
  }

  // Finir ou reprendre le projet
  const bas = document.createElement("div");
  bas.classList.add("carte-projet-bas");
  const finir = document.createElement("button");
  finir.type = "button";
  finir.classList.add("lien", "lien-petit");
  finir.textContent = projet.fini ? "Le reprendre" : "C'est fini !";
  finir.addEventListener("click", () => {
    changerLoisir(() => (projet.fini = projet.fini ? "" : aujourdhuiEnTexte()));
    if (projet.fini) montrerPetitMessage(`${projet.nom} est fini, bravo 🌟`);
  });
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("lien", "lien-petit", "lien-danger");
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () =>
    agirAvecAnnuler({
      tiroir: atelier,
      message: "Projet retiré",
      action: () => {
        loisir.projets = loisir.projets.filter((p) => p.id !== projet.id);
      },
      apres: () => {
        sauvegarderAtelier();
        afficherAtelier();
        afficherFicheLoisir();
      },
    }),
  );
  bas.append(finir, retirer);
  carte.appendChild(bas);
  return carte;
}

document.getElementById("ajouter-projet-loisir").addEventListener("click", () =>
  ouvrirEdition({
    titre: "Un nouveau projet",
    champs: [
      { cle: "nom", nom: "Nom du projet", valeur: "" },
      { cle: "lien", nom: "Lien (patron, tuto…) — si tu veux", valeur: "" },
      { cle: "compteur", nom: "Un compteur ? (ex. : Rangs, Pages, Tours) — si tu veux", valeur: "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      changerLoisir((loisir) => {
        if (!loisir.projets) loisir.projets = [];
        loisir.projets.push({
          id: String(nouvelId()),
          nom: v.nom,
          lien: v.lien,
          photoId: "",
          debut: aujourdhuiEnTexte(),
          fini: "",
          etapes: [],
          compteur: v.compteur ? { nom: v.compteur, valeur: 0 } : null,
        });
      });
      montrerPetitMessage("Nouveau projet, bonne création ✦");
    },
  }),
);

// ---------- 8. Les étapes pour progresser ----------

function afficherEtapesLoisir(loisir) {
  const faites = loisir.etapes.filter((e) => e.fait).length;
  document.getElementById("compte-etapes").textContent = loisir.etapes.length ? `· ${faites}/${loisir.etapes.length}` : "";
  const zone = document.getElementById("liste-etapes-loisir");
  zone.replaceChildren();
  loisir.etapes.forEach((etape) => {
    const caseACocher = document.createElement("input");
    caseACocher.type = "checkbox";
    caseACocher.checked = etape.fait;
    caseACocher.setAttribute("aria-label", etape.nom);
    caseACocher.addEventListener("change", () =>
      changerLoisir(() => {
        etape.fait = caseACocher.checked;
      }),
    );
    zone.appendChild(
      creerLigneSimple(
        etape.nom,
        () =>
          changerLoisir((l) => {
            l.etapes = l.etapes.filter((x) => x.id !== etape.id);
          }),
        caseACocher,
        () =>
          ouvrirEdition({
            titre: "Modifier l'étape",
            champs: [{ cle: "nom", nom: "Étape", valeur: etape.nom }],
            enregistrer: (v) => changerLoisir(() => (etape.nom = v.nom || etape.nom)),
          }),
      ),
    );
  });
}

document.getElementById("form-etape-loisir").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const champ = document.getElementById("etape-loisir-nom");
  const nom = champ.value.trim();
  if (!nom) return;
  changerLoisir((loisir) => loisir.etapes.push({ id: String(nouvelId()), nom, fait: false }));
  champ.value = "";
});

// ---------- 9. Les ressources ----------

function afficherRessources(loisir) {
  document.getElementById("compte-ressources").textContent = loisir.ressources.length ? `· ${loisir.ressources.length}` : "";
  const zone = document.getElementById("liste-ressources");
  zone.replaceChildren();
  loisir.ressources.forEach((ressource) => {
    const lien = document.createElement("a");
    lien.href = ressource.url;
    lien.target = "_blank";
    lien.rel = "noopener";
    lien.textContent = ressource.titre;
    zone.appendChild(
      creerLigneSimple(
        lien,
        () =>
          changerLoisir((l) => {
            l.ressources = l.ressources.filter((x) => x.id !== ressource.id);
          }),
        null,
        () =>
          ouvrirEdition({
            titre: "Modifier la ressource",
            champs: [
              { cle: "titre", nom: "Titre", valeur: ressource.titre },
              { cle: "url", nom: "Lien", type: "url", valeur: ressource.url },
            ],
            enregistrer: (v) =>
              changerLoisir(() => Object.assign(ressource, { titre: v.titre || ressource.titre, url: v.url || ressource.url })),
          }),
      ),
    );
  });
}

document.getElementById("form-ressource").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const titre = document.getElementById("ressource-titre").value.trim();
  const url = document.getElementById("ressource-url").value.trim();
  if (!titre || !url) return;
  changerLoisir((loisir) => loisir.ressources.push({ id: String(nouvelId()), titre, url }));
  evenement.target.reset();
});

// ---------- 10. Le matériel ----------

const ETAPES_ENVIE = {
  murir: "ça mûrit",
  prete: "à acheter",
  epargne: "j'économise",
  eue: "acheté",
  non: "finalement non",
  notee: "à m'offrir",
};

function afficherMateriel(loisir) {
  document.getElementById("compte-materiel").textContent = loisir.materiel.length ? `· ${loisir.materiel.length}` : "";
  // Avant un achat, l'appli rappelle ce qu'on a déjà
  const deja = loisir.materiel.filter((m) => m.jai).map((m) => m.nom);
  document.getElementById("materiel-deja").textContent = deja.length ? `Tu as déjà : ${deja.join(", ")}.` : "";

  const zone = document.getElementById("liste-materiel");
  zone.replaceChildren();
  loisir.materiel.forEach((objet) => {
    const envie = objet.envieId ? envies.envies.find((e) => e.id === objet.envieId) : null;
    // Acheté dans Envies : on l'a maintenant
    if (envie && envie.statut === "eue" && !objet.jai) objet.jai = true;

    const texte = document.createElement("span");
    texte.classList.add("ligne-occasion-texte");
    const nom = document.createElement("span");
    nom.textContent = objet.nom;
    const detail = document.createElement("span");
    detail.classList.add("sous-titre", "petit");
    const morceaux = [objet.jai ? "j'ai" : "il manque"];
    if (objet.prix) morceaux.push(formaterMontant(objet.prix));
    if (envie && !objet.jai) morceaux.push(`dans tes envies : ${ETAPES_ENVIE[envie.statut] || ""}`);
    detail.textContent = morceaux.join(" · ");
    texte.append(nom, detail);

    const ligne = creerLigneSimple(
      texte,
      () =>
        changerLoisir((l) => {
          l.materiel = l.materiel.filter((x) => x.id !== objet.id);
        }),
      null,
      () =>
        ouvrirEdition({
          titre: "Modifier le matériel",
          champs: [
            { cle: "nom", nom: "Nom", valeur: objet.nom },
            { cle: "prix", nom: "Prix (F)", type: "number", valeur: objet.prix || "" },
            { cle: "jai", nom: "Je l'ai ?", type: "select", valeur: objet.jai ? "oui" : "non", options: [["non", "Il manque"], ["oui", "Je l'ai"]] },
          ],
          enregistrer: (v) => {
            changerLoisir(() => Object.assign(objet, { nom: v.nom || objet.nom, prix: v.prix, jai: v.jai === "oui" }));
            // Déjà dans tes envies : le nouveau prix (et le nom) suivent
            if (envie) {
              envie.nom = objet.nom;
              envie.prix = objet.prix;
              sauvegarderEnvies();
              afficherEnvies();
            }
          },
        }),
    );
    // Les boutons : « Je l'ai » / « Il manque », et « Vers mes envies »
    const basculer = creerBoutonEnvie(objet.jai ? "Il manque" : "Je l'ai", () =>
      changerLoisir(() => {
        objet.jai = !objet.jai;
      }),
    );
    ligne.insertBefore(basculer, ligne.lastChild);
    if (!objet.jai && !envie) {
      const versEnvies = creerBoutonEnvie("Vers mes envies", () => envoyerVersEnvies(loisir, objet));
      versEnvies.dataset.module = "envies";
      ligne.insertBefore(versEnvies, basculer);
    }
    zone.appendChild(ligne);
  });
}

// Ce qui manque part dans Envies › À acheter, avec le délai de réflexion habituel
function envoyerVersEnvies(loisir, objet) {
  const jours = joursDeReflexion(objet.prix || 0); // envies.js
  const envie = {
    id: String(nouvelId()),
    type: "achat",
    nom: objet.nom,
    prix: objet.prix || 0,
    coeurs: 2,
    note: `Pour l'atelier : ${loisir.nom}`,
    lien: "",
    statut: jours > 0 ? "murir" : "prete",
    dateAjout: aujourdhuiEnTexte(),
    finDelai: ajouterJours(aujourdhuiEnTexte(), jours),
    projetId: null,
    chemin: jours > 0 ? "reflexion" : "direct",
    eueLe: "",
  };
  envies.envies.push(envie);
  sauvegarderEnvies();
  afficherEnvies();
  changerLoisir(() => {
    objet.envieId = envie.id;
  });
  montrerPetitMessage(jours > 0 ? `Dans tes envies, ça mûrit ${jours} jours 🌱` : "Dans tes envies 🌱");
}

document.getElementById("form-materiel").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const nom = document.getElementById("materiel-nom").value.trim();
  if (!nom) return;
  const prix = Number(document.getElementById("materiel-prix").value.replace(/\s/g, "")) || 0;
  const jai = document.getElementById("materiel-jai").checked;
  changerLoisir((loisir) => loisir.materiel.push({ id: String(nouvelId()), nom, prix, jai, envieId: null }));
  evenement.target.reset();
});

// ---------- 11. Le budget ----------

// Les dépenses du Budget reliées à ce loisir (niveau « suivi »)
function depensesDuLoisir(loisir) {
  return budget.depenses.filter((d) => d.loisirId === loisir.id && !estRentree(d));
}

function afficherBudgetLoisir(loisir) {
  const niveau = atelier.reglages.budget;
  const section = document.getElementById("section-budget-loisir");
  section.hidden = niveau === "aucun" || !moduleActif("budget") || ongletLoisir !== "materiel";
  const zone = document.getElementById("budget-loisir");
  zone.replaceChildren();
  if (niveau === "aucun") return;

  if (niveau === "indicatif") {
    // Le coût estimé de l'essai, et si ça tient dans les Plaisirs ce mois-ci
    const label = document.createElement("label");
    label.classList.add("champ");
    label.textContent = "Coût estimé pour essayer (F)";
    const champ = document.createElement("input");
    champ.classList.add("champ-note");
    champ.inputMode = "numeric";
    champ.value = loisir.coutEstime || "";
    champ.addEventListener("change", () =>
      changerLoisir((l) => {
        l.coutEstime = Number(champ.value.replace(/\s/g, "")) || 0;
      }),
    );
    label.appendChild(champ);
    zone.appendChild(label);
    if (loisir.coutEstime) {
      const conseil = document.createElement("p");
      conseil.classList.add("envie-etape");
      conseil.textContent = conseilBudget({ prix: loisir.coutEstime }); // envies.js
      zone.appendChild(conseil);
    }
    return;
  }

  // Suivi : le total depuis le début, le détail par mois, et la liste
  const depenses = depensesDuLoisir(loisir).sort((a, b) => b.date.localeCompare(a.date));
  const total = depenses.reduce((somme, d) => somme + d.montant, 0);
  const titre = document.createElement("p");
  titre.innerHTML = "";
  titre.textContent = depenses.length
    ? `Depuis le début : ${formaterMontant(total)}`
    : "Aucune dépense reliée pour l'instant. Dans une dépense du Budget, choisis « Pour un loisir de l'atelier ».";
  zone.appendChild(titre);

  const parMois = {};
  depenses.forEach((d) => {
    const mois = d.date.slice(0, 7);
    parMois[mois] = (parMois[mois] || 0) + d.montant;
  });
  Object.entries(parMois).forEach(([mois, montant]) => {
    const ligne = document.createElement("p");
    ligne.classList.add("sous-titre", "petit");
    const nomMois = texteEnDate(`${mois}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    ligne.textContent = `${majuscule(nomMois)} : ${formaterMontant(montant)}`;
    zone.appendChild(ligne);
  });
  if (depenses.length) {
    const details = document.createElement("details");
    details.classList.add("options");
    const resume = document.createElement("summary");
    resume.textContent = "Voir les dépenses";
    details.appendChild(resume);
    depenses.forEach((d) => {
      const bocal = budget.bocaux.find((b) => b.id === d.bocalId);
      const ligne = document.createElement("p");
      ligne.classList.add("sous-titre", "petit");
      ligne.textContent = [formaterDate(d.date, false), formaterMontant(d.montant), bocal ? bocal.nom : "", d.note]
        .filter(Boolean)
        .join(" · ");
      details.appendChild(ligne);
    });
    zone.appendChild(details);
  }
}

// Le menu « Pour un loisir de l'atelier ? » dans la feuille de dépense (budget-mois.js)
function remplirChoixLoisirs(choisi) {
  const bloc = document.getElementById("bloc-depense-loisir");
  const menu = document.getElementById("depense-loisir");
  const loisirs = atelier.loisirs.filter((l) => l.etape !== "range" || l.id === choisi);
  bloc.hidden = atelier.reglages.budget !== "suivi" || loisirs.length === 0;
  menu.replaceChildren();
  const aucun = document.createElement("option");
  aucun.value = "";
  aucun.textContent = "Non";
  menu.appendChild(aucun);
  loisirs.forEach((loisir) => {
    const option = document.createElement("option");
    option.value = loisir.id;
    option.textContent = loisir.nom;
    menu.appendChild(option);
  });
  menu.value = choisi || "";
}

// Planifier un moment pour essayer
document.getElementById("planifier-loisir").addEventListener("click", () => {
  const loisir = loisirDe(loisirOuvert);
  const etape = loisir.etapes.find((e) => !e.fait);
  ouvrirFeuilleElement(null, { type: "evenement", date: prochainWeekend() }); // agenda-feuille.js
  document.getElementById("element-titre").value = etape ? `${loisir.nom} : ${etape.nom}` : `${loisir.nom}`;
});

document.getElementById("supprimer-loisir").addEventListener("click", () => {
  const loisir = loisirDe(loisirOuvert);
  fermerFicheLoisir();
  agirAvecAnnuler({
    tiroir: atelier,
    message: `« ${loisir.nom} » retiré`,
    action: () => {
      atelier.loisirs = atelier.loisirs.filter((l) => l.id !== loisir.id);
    },
    apres: () => {
      sauvegarderAtelier();
      afficherAtelier();
    },
  });
});

// ---------- 12. Les réglages de l'atelier ----------

document.querySelectorAll('input[name="budget-atelier"]').forEach((bouton) => {
  bouton.checked = bouton.value === atelier.reglages.budget;
  bouton.addEventListener("change", () => {
    atelier.reglages.budget = bouton.value;
    sauvegarderAtelier();
  });
});

function afficherTypesLoisirs() {
  const zone = document.getElementById("liste-types-loisirs");
  zone.replaceChildren();
  atelier.types.forEach((type) => {
    const nom = document.createElement("span");
    nom.append(creerIcone(type.icone), type.nom);
    const ligne = creerLigneSimple(nom, () => {
      // Ses loisirs passent dans « Autre » (le dernier type)
      agirAvecAnnuler({
        tiroir: atelier,
        message: `Type « ${type.nom} » retiré`,
        action: () => {
          atelier.types = atelier.types.filter((t) => t.code !== type.code);
          const dernier = atelier.types[atelier.types.length - 1].code;
          atelier.loisirs.forEach((l) => {
            if (l.type === type.code) l.type = dernier;
          });
        },
        apres: () => {
          sauvegarderAtelier();
          afficherTypesLoisirs();
          afficherAtelier();
        },
      });
    });
    // On garde toujours au moins un type
    if (atelier.types.length === 1) ligne.lastChild.hidden = true;
    // Renommer un type
    ligne.insertBefore(
      creerBoutonModifier(`Renommer ${type.nom}`, () =>
        ouvrirEdition({
          titre: "Renommer le type",
          champs: [{ cle: "nom", nom: "Nom", valeur: type.nom }],
          enregistrer: (v) => {
            type.nom = v.nom || type.nom;
            sauvegarderAtelier();
            afficherTypesLoisirs();
            afficherAtelier();
          },
        }),
      ),
      ligne.lastChild,
    );
    zone.appendChild(ligne);
  });
}

document.getElementById("form-type-loisir").addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const champ = document.getElementById("type-loisir-nom");
  const nom = champ.value.trim();
  if (!nom) return;
  // Un nouveau type se place avant « Autre », avec une icône d'étoile
  atelier.types.splice(Math.max(atelier.types.length - 1, 0), 0, {
    code: `type-${nouvelId()}`,
    nom,
    icone: "star",
  });
  sauvegarderAtelier();
  champ.value = "";
  afficherTypesLoisirs();
  afficherAtelier();
});

// ---------- 13. Depuis À vivre : « Un loisir à tester » ----------

function versAtelier(ideeVivre) {
  agirAvecAnnuler({
    tiroir: envies,
    message: "Elle est dans ton atelier 🌱",
    action: () => {
      envies.envies = envies.envies.filter((e) => e.id !== ideeVivre.id);
    },
    apres: () => {
      sauvegarderEnvies();
      afficherEnvies();
    },
  });
  const loisir = nouveauLoisir(ideeVivre.nom);
  if (ideeVivre.note) loisir.etapes.push({ id: String(nouvelId()), nom: ideeVivre.note, fait: false });
  sauvegarderAtelier();
  // Si on annule, l'idée revient dans À vivre : on retire alors le tiroir
  const annulerAvant = quandOnAnnule;
  quandOnAnnule = () => {
    annulerAvant();
    atelier.loisirs = atelier.loisirs.filter((l) => l.id !== loisir.id);
    sauvegarderAtelier();
    afficherAtelier();
  };
  afficherAtelier();
}

sauvegarderAtelier();
afficherTypesLoisirs();
afficherAtelier();

// Renommer le loisir : toucher son titre dans la fiche
document.getElementById("loisir-titre-bouton").addEventListener("click", () => {
  const loisir = loisirDe(loisirOuvert);
  if (!loisir) return;
  ouvrirEdition({
    titre: "Renommer le loisir",
    champs: [{ cle: "nom", nom: "Nom", valeur: loisir.nom }],
    enregistrer: (v) => changerLoisir((l) => (l.nom = v.nom || l.nom)),
  });
});


// ---------- v77 : les infos d'un projet, selon le loisir ----------
// Crochet : patron, fil, taille du crochet · Coloriage : livre ou page, crayons, palette
// Bricolage : matériaux, outils, dimensions, coût. Les autres loisirs n'en ont pas besoin.
const INFOS_PROJET = [
  [/crochet|tricot|couture|broderie/i, [["patron", "Patron"], ["fil", "Fil"], ["outil", "Crochet (taille)"]]],
  [/coloriage|dessin|aquarelle|peinture/i, [["support", "Livre ou page"], ["outils", "Crayons ou feutres"], ["palette", "Palette"]]],
  [/brico|travaux|menuiserie|d[eé]co|r[eé]novation/i, [["materiaux", "Matériaux"], ["outils", "Outils"], ["mesures", "Dimensions"], ["cout", "Coût du matériel"]]],
];

function champsInfosProjet(loisir) {
  const trouve = INFOS_PROJET.find(([motif]) => motif.test(loisir.nom));
  return trouve ? trouve[1] : null;
}

function creerInfosProjet(loisir, projet) {
  const champs = champsInfosProjet(loisir);
  if (!champs) return null;
  if (!projet.infos) projet.infos = {};
  const remplis = champs.filter(([cle]) => projet.infos[cle]);
  const zone = document.createElement("button");
  zone.type = "button";
  zone.classList.add("infos-projet");
  if (!remplis.length) {
    zone.classList.add("infos-projet-vides");
    zone.textContent = `＋ Les infos (${champs.map(([, nom]) => nom.toLowerCase()).slice(0, 3).join(", ")}…)`;
  } else {
    remplis.forEach(([cle, nom]) => {
      const ligne = document.createElement("span");
      ligne.classList.add("ligne-infos-projet");
      const n = document.createElement("span");
      n.textContent = nom;
      const v = document.createElement("strong");
      v.textContent = projet.infos[cle];
      ligne.append(n, v);
      zone.appendChild(ligne);
    });
  }
  zone.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Les infos du projet",
      champs: champs.map(([cle, nom]) => ({ cle, nom, valeur: projet.infos[cle] || "" })),
      enregistrer: (v) =>
        changerLoisir(() => {
          projet.infos = { ...projet.infos, ...v };
        }),
    }),
  );
  return zone;
}

// Les loisirs de Wilya arrivent dans l'atelier (une seule fois, et jamais chez une nouvelle personne)
if (!atelier.v77 && typeof PREMIERE_VISITE !== "undefined" && !PREMIERE_VISITE) {
  [["Crochet", /crochet/i], ["Coloriage", /coloriage/i], ["Bricolage et travaux manuels", /brico|travaux manuels/i]].forEach(([nom, motif]) => {
    if (!atelier.loisirs.some((l) => motif.test(l.nom))) nouveauLoisir(nom, "main");
  });
  atelier.v77 = true;
  sauvegarderAtelier();
}
