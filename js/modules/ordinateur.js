// =====================================================
// Sur ordinateur (écran large) : l'accueil et Moi prennent toute la place
//   1. la barre de gauche : mes raccourcis et l'état de la synchro
//   2. l'accueil : « Ma journée » à gauche, les autres cartes en grille à droite
//   3. Moi : des tuiles qui montrent un aperçu de chaque coin
// Le téléphone ne change pas : tout se défait sous 1100 px de large.
// =====================================================

const ecranLarge = window.matchMedia("(min-width: 1100px)");

// ---------- 1. La barre de gauche ----------

const RACCOURCIS_PC = [
  ["repas", "Repas", "utensils", "repas"],
  ["courses", "Courses", "shopping-basket", "courses"],
  ["livres", "Mes livres", "book-open", "livres"],
  ["journal", "Mon journal", "book-heart", "journal"],
];

(function preparerBarrePC() {
  const barre = document.querySelector(".barre-nav");
  if (!barre) return;
  const bloc = document.createElement("div");
  bloc.classList.add("raccourcis-pc");
  const titre = document.createElement("p");
  titre.textContent = "Mes raccourcis";
  bloc.appendChild(titre);
  RACCOURCIS_PC.forEach(([ecran, nom, icone, module]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("raccourci-pc");
    b.dataset.module = module;
    b.append(creerIcone(icone), nom);
    b.addEventListener("click", () => afficherEcran(ecran));
    bloc.appendChild(b);
  });
  const synchro = document.createElement("button");
  synchro.type = "button";
  synchro.id = "synchro-pc";
  synchro.classList.add("synchro-pc");
  synchro.addEventListener("click", () => {
    afficherEcran("reglages");
    const carte = document.getElementById("carte-compte");
    if (carte) carte.scrollIntoView({ block: "center" });
  });
  barre.append(bloc, synchro);
  if (window.lucide) lucide.createIcons();
})();

// L'état de la synchro, en une ligne (synchro.js appelle afficherEtatCompte)
function afficherSynchroPC() {
  const zone = document.getElementById("synchro-pc");
  if (!zone) return;
  zone.replaceChildren();
  const point = document.createElement("span");
  point.classList.add("point-synchro");
  let texte = "Sur cet appareil";
  if (typeof utilisateur !== "undefined" && utilisateur && typeof etatSynchro !== "undefined" && etatSynchro.lie === utilisateur.id) {
    const attente = Object.keys(etatSynchro.sale).length;
    if (attente) {
      texte = "J'envoie…";
      point.classList.add("en-attente");
    } else {
      texte = `Synchronisé${etatSynchro.derniere && typeof texteIlYa === "function" ? ` · ${texteIlYa(etatSynchro.derniere)}` : ""}`;
      point.classList.add("a-jour");
    }
  }
  zone.append(point, texte);
}
setInterval(afficherSynchroPC, 30000);

// ---------- 2. L'accueil : Ma journée à gauche ----------

const CARTES_MA_JOURNEE = ["aujourdhui", "demain", "notes", "vivre"];

function rangerAccueilPC() {
  const feuille = document.querySelector("#accueil > .feuille-ecran");
  if (!feuille) return;
  let colonne = feuille.querySelector(":scope > .colonne-journee");
  let grille = feuille.querySelector(":scope > .grille-accueil");
  if (ecranLarge.matches) {
    if (!colonne) {
      colonne = document.createElement("div");
      colonne.classList.add("colonne-journee");
      const titre = document.createElement("h2");
      titre.classList.add("titre-ma-journee");
      titre.textContent = "Ma journée";
      const menu = document.createElement("div");
      menu.id = "menu-du-jour-pc";
      colonne.append(titre, menu);
      grille = document.createElement("div");
      grille.classList.add("grille-accueil");
      feuille.append(colonne, grille);
    }
    feuille.querySelectorAll(":scope > .carte-accueil").forEach((carte) => (CARTES_MA_JOURNEE.includes(carte.dataset.carte) ? colonne : grille).appendChild(carte));
    dessinerMenuDuJourPC();
  } else if (colonne) {
    [...colonne.querySelectorAll(".carte-accueil"), ...grille.querySelectorAll(".carte-accueil")].forEach((carte) => feuille.appendChild(carte));
    colonne.remove();
    grille.remove();
  }
}

// Ce qu'on mange aujourd'hui, en petites lignes (midi, soir)
function dessinerMenuDuJourPC() {
  const zone = document.getElementById("menu-du-jour-pc");
  if (!zone || typeof repasDu !== "function" || (typeof moduleActif === "function" && !moduleActif("repas"))) return;
  zone.replaceChildren();
  const aujourdhui = aujourdhuiEnTexte();
  [["midi", "Midi"], ["soir", "Soir"]].forEach(([moment, nom]) => {
    const leRepas = repasDu(aujourdhui, moment);
    if (!leRepas) return;
    const ligne = document.createElement("button");
    ligne.type = "button";
    ligne.classList.add("ligne-menu-pc", `menu-${moment}`);
    const quand = document.createElement("b");
    quand.textContent = nom;
    const quoi = document.createElement("span");
    quoi.textContent = nomDuRepas(leRepas);
    ligne.append(quand, quoi);
    ligne.addEventListener("click", () => afficherEcran("repas"));
    zone.appendChild(ligne);
  });
}

// ---------- 3. Moi : des aperçus dans les tuiles ----------

function apercuMoi(ecran) {
  const tuile = document.querySelector(`#moi .carte-lien[data-ecran="${ecran}"]`);
  if (!tuile) return null;
  let zone = tuile.querySelector(".apercu-moi");
  if (!zone) {
    zone = document.createElement("span");
    zone.classList.add("apercu-moi");
    tuile.appendChild(zone);
  }
  zone.replaceChildren();
  return zone;
}

function dessinerApercusMoi() {
  if (!ecranLarge.matches) return;
  // Mes livres : les couvertures en cours et la pile du mois
  if (typeof livres !== "undefined") {
    const zone = apercuMoi("livres");
    if (zone) {
      const mois = typeof moisEnCours === "function" ? moisEnCours() : "";
      [...livres.liste.filter((l) => l.statut === "encours"), ...livres.liste.filter((l) => l.statut === "pile" && l.pileMois === mois)].slice(0, 6).forEach((l) => zone.appendChild(creerCouverture(l, "mini")));
      zone.classList.add("apercu-couvertures");
    }
  }
  // Bouger : les étoiles de la semaine
  if (typeof joursBougesSemaine === "function") {
    const zone = apercuMoi("bouger");
    if (zone) {
      const lundi = lundiDe(aujourdhuiEnTexte());
      const jours = joursBougesSemaine(lundi);
      "LMMJVSD".split("").forEach((lettre, i) => {
        const j = document.createElement("span");
        j.classList.add("jour-bouger-pc");
        j.classList.toggle("bouge", jours.has(ajouterJours(lundi, i)));
        j.innerHTML = `<i>★</i>${lettre}`;
        zone.appendChild(j);
      });
      zone.classList.add("apercu-semaine");
    }
  }
  // Mon journal : les dernières photos
  if (typeof journal !== "undefined" && journal && journal.entrees) {
    const zone = apercuMoi("journal");
    if (zone) {
      const avecPhoto = [...journal.entrees].filter((e) => e.photo).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      avecPhoto.forEach((e) => {
        const img = document.createElement("img");
        img.alt = "";
        afficherPhoto(img, e.photo);
        zone.appendChild(img);
      });
      if (avecPhoto.length) for (let i = avecPhoto.length; i < 3; i++) zone.appendChild(document.createElement("i"));
      zone.classList.add("apercu-photos");
    }
  }
  // Ma santé : le prochain rendez-vous (et le suivant)
  if (typeof rdvSante === "function") {
    const zone = apercuMoi("sante");
    if (zone) {
      zone.classList.add("apercu-lignes");
      const rdv = rdvSante().slice(0, 2);
      rdv.forEach((e) => {
        const l = document.createElement("span");
        l.classList.add("ligne-apercu-pc");
        const quand = document.createElement("b");
        quand.textContent = `${formaterDate(e.date, false)}${e.heure ? ` · ${e.heure}` : ""}`;
        l.append(quand, ` ${e.titre}`);
        zone.appendChild(l);
      });
      if (!rdv.length) {
        const l = document.createElement("span");
        l.classList.add("ligne-apercu-pc", "doux");
        l.textContent = "Aucun rendez-vous à venir ✦";
        zone.appendChild(l);
      }
    }
  }
  // Mon atelier : les loisirs que je pratique, et le projet en cours
  if (typeof atelier !== "undefined" && atelier.loisirs) {
    const zone = apercuMoi("atelier");
    if (zone) {
      zone.classList.add("apercu-lignes");
      const pratique = atelier.loisirs.filter((l) => l.etape === "adopte").slice(0, 3);
      pratique.forEach((l) => {
        const ligne = document.createElement("span");
        ligne.classList.add("ligne-apercu-pc");
        const nom = document.createElement("b");
        nom.textContent = l.nom;
        const projet = (l.projets || []).filter((p) => !p.fini).sort((a, b) => (b.touche || b.debut || "").localeCompare(a.touche || a.debut || ""))[0];
        ligne.append(nom, projet ? ` · ${projet.nom}${projet.compteur && projet.compteur.valeur ? ` (rang ${projet.compteur.valeur})` : ""}` : "");
        zone.appendChild(ligne);
      });
      const teste = atelier.loisirs.filter((l) => l.etape === "test").length;
      if (teste) {
        const l = document.createElement("span");
        l.classList.add("ligne-apercu-pc", "doux");
        l.textContent = `${teste} loisir${teste > 1 ? "s" : ""} à l'essai`;
        zone.appendChild(l);
      }
    }
  }
  // Donjons & Dragons : mon perso et sa prochaine session
  if (typeof campagneActive === "function") {
    const zone = apercuMoi("dnd");
    const c = campagneActive();
    if (zone && c) {
      zone.classList.add("apercu-lignes");
      const p = c.perso;
      const l1 = document.createElement("span");
      l1.classList.add("ligne-apercu-pc");
      const nom = document.createElement("b");
      nom.textContent = p.nom;
      l1.append(nom, ` · ${p.pv}/${p.pvMax} PV · CA ${p.ca}`);
      zone.appendChild(l1);
      const l2 = document.createElement("span");
      l2.classList.add("ligne-apercu-pc", "doux");
      l2.textContent = c.prochaine.date ? `Prochaine session : ${formaterDate(c.prochaine.date, false)}${c.prochaine.heure ? ` · ${c.prochaine.heure}` : ""}` : `${c.sessions.length} session${c.sessions.length > 1 ? "s" : ""} dans le carnet`;
      zone.appendChild(l2);
    }
  }
  // Mes voyages : le prochain, et où en sont les préparatifs
  if (typeof prochainsVoyages === "function") {
    const zone = apercuMoi("voyage");
    const v = prochainsVoyages()[0];
    if (zone && v) {
      zone.classList.add("apercu-lignes");
      const l1 = document.createElement("span");
      l1.classList.add("ligne-apercu-pc");
      const nom = document.createElement("b");
      nom.textContent = v.nom;
      l1.append(nom, ` · ${compteAReboursVoy(v).replace(" ✦", "").toLowerCase()}`);
      const [faits, total] = compteValise(v);
      const l2 = document.createElement("span");
      l2.classList.add("ligne-apercu-pc", "doux");
      l2.textContent = `Valise ${faits}/${total} · ${v.adresses.length} adresse${v.adresses.length > 1 ? "s" : ""} dans le guide`;
      zone.append(l1, l2);
    }
  }
  // Mon ciel : un petit bout de ciel étoilé
  const ciel = apercuMoi("jardin");
  if (ciel) {
    ciel.classList.add("apercu-ciel");
    ciel.innerHTML = `<svg viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true"><path d="M30 22L90 44L160 18M220 48L290 26" stroke="#fff" stroke-dasharray="3 5" opacity="0.5" fill="none"/>${[[30, 22, 6], [90, 44, 4], [160, 18, 6], [220, 48, 4], [290, 26, 5], [60, 58, 2], [250, 12, 2], [120, 60, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${r > 3 ? "#F4C95D" : "#fff"}"/>`).join("")}</svg>`;
  }
}

// Afficher un écran : on prépare l'accueil et Moi au passage
const afficherEcranAvantPC = afficherEcran;
afficherEcran = function (id) {
  afficherEcranAvantPC(id);
  if (id === "moi") dessinerApercusMoi();
  if (id === "accueil") dessinerMenuDuJourPC();
};

function mettreEnPagePC() {
  document.body.classList.toggle("ecran-large", ecranLarge.matches);
  // Le menu de douceurs est déjà ouvert à côté de la boîte
  const menuSoin = document.querySelector("#soin details.carte-repliable");
  if (menuSoin && ecranLarge.matches) menuSoin.open = true;
  rangerAccueilPC();
  dessinerApercusMoi();
  afficherSynchroPC();
}
ecranLarge.addEventListener("change", mettreEnPagePC);
mettreEnPagePC();
