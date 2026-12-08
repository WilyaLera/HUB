// =====================================================
// Sur ordinateur : la liste et la fiche (maquette PC3.dc.html, validée le 8 déc.)
//   L1 · Livres : la fiche d'un livre garde la liste à sa gauche (recherche comprise)
//   L2 · Notes : la note s'écrit à droite, la liste reste à gauche
//   L3 · Recettes : la recette s'ouvre à côté du carnet (la semaine se range le temps de la lire)
//   L4 · Santé : les rubriques à gauche, le détail à droite
// Seulement à partir de 1100 px : le téléphone ne change pas.
// =====================================================

const largeFiches = window.matchMedia("(min-width: 1100px)");
const surOrdiFiches = () => largeFiches.matches;
const ecranActifFiches = (id) => document.getElementById(id) && document.getElementById(id).classList.contains("actif");

// Ancrer une feuille (qui monte d'habitude du bas) dans une colonne de la page, et l'en sortir
const parentsDOrigine = new Map();
function ancrerFeuille(feuille, conteneur) {
  if (!parentsDOrigine.has(feuille)) parentsDOrigine.set(feuille, feuille.parentElement);
  if (feuille.parentElement !== conteneur) conteneur.appendChild(feuille);
  feuille.classList.add("feuille-ancree");
}
function libererFeuille(feuille) {
  if (!feuille.classList.contains("feuille-ancree")) return;
  feuille.classList.remove("feuille-ancree");
  const parent = parentsDOrigine.get(feuille);
  if (parent && feuille.parentElement !== parent) parent.appendChild(feuille);
}
function colonneFiche(ecranId, id, texteVide) {
  const feuilleEcran = document.querySelector(`#${ecranId} > .feuille-ecran`);
  if (!feuilleEcran) return null;
  let col = document.getElementById(id);
  if (!col) {
    col = document.createElement("div");
    col.id = id;
    col.className = "colonne-fiche-pc";
    const vide = document.createElement("p");
    vide.className = "vide-fiche-pc";
    vide.textContent = texteVide;
    col.appendChild(vide);
    feuilleEcran.appendChild(col);
  }
  return col;
}

// ---------- L2 · Notes ----------
function nettoyerNoteVide() {
  const note = noteDe(noteOuverte);
  if (note && !note.titre.trim() && !note.texte.trim() && note.items.length === 0) {
    carnetNotes.notes = carnetNotes.notes.filter((n) => n.id !== note.id);
    sauvegarderNotes();
  }
}
const ouvrirNoteAvantPC = ouvrirNote;
ouvrirNote = function (id) {
  if (!(surOrdiFiches() && ecranActifFiches("notes"))) return ouvrirNoteAvantPC(id);
  if (noteOuverte && noteOuverte !== id) nettoyerNoteVide();
  const col = colonneFiche("notes", "colonne-note-pc", "Choisis une note à gauche, ou écris-en une nouvelle avec le ＋");
  document.getElementById("notes").classList.add("avec-fiche-pc");
  ancrerFeuille(feuilleNote, col);
  noteOuverte = id;
  afficherFeuilleNote(true);
  feuilleNote.hidden = false;
  voile.hidden = true;
  afficherNotes();
};
const afficherNotesAvantPC = afficherNotes;
afficherNotes = function () {
  afficherNotesAvantPC();
  // La note ouverte est marquée dans la liste
  const ouverte = noteDe(noteOuverte);
  document.querySelectorAll("#liste-notes .carte-note").forEach((c) => {
    const titre = c.querySelector(".carte-note-haut strong");
    c.classList.toggle("choisie", !!(ouverte && feuilleNote.classList.contains("feuille-ancree") && titre && titre.textContent === (ouverte.titre || "Sans titre")));
  });
};

// ---------- L3 · Recettes ----------
const ouvrirFicheRecetteAvantPC = ouvrirFicheRecette;
ouvrirFicheRecette = function (id) {
  if (!(surOrdiFiches() && ecranActifFiches("repas"))) return ouvrirFicheRecetteAvantPC(id);
  ouvrirFicheRecetteAvantPC(id);
  const col = colonneFiche("repas", "colonne-recette-pc", "");
  let retour = document.getElementById("retour-semaine-pc");
  if (!retour) {
    retour = document.createElement("button");
    retour.type = "button";
    retour.id = "retour-semaine-pc";
    retour.className = "bouton-doux";
    retour.append(creerIcone("chevron-left"), " Ma semaine");
    retour.addEventListener("click", fermerFicheRecette);
    col.prepend(retour);
  }
  document.getElementById("repas").classList.add("avec-fiche-pc");
  ancrerFeuille(feuilleRecette, col);
  voile.hidden = true;
};
const fermerFicheRecetteAvantPC = fermerFicheRecette;
fermerFicheRecette = function () {
  fermerFicheRecetteAvantPC();
  document.getElementById("repas").classList.remove("avec-fiche-pc");
  libererFeuille(feuilleRecette);
};
// Le bouton ✕ de la feuille appelle l'ancienne fonction : on le rebranche
document.getElementById("fermer-recette").addEventListener("click", () => {
  document.getElementById("repas").classList.remove("avec-fiche-pc");
  libererFeuille(feuilleRecette);
});

// ---------- L1 · Livres : la liste à gauche de la fiche ----------
let rechercheListePC = "";
function livresPourListePC() {
  const livre = trouverLivre(livreOuvert);
  let liste;
  if (["lus", "pile", "pause", "abandon", "preco"].includes(listeBiblio) && typeof livresDeLaListeBiblio === "function" && livre && livre.statut === { lus: "lu", pile: "pile", pause: "pause", abandon: "abandon", preco: "preco" }[listeBiblio]) {
    liste = livresDeLaListeBiblio();
  } else {
    liste = livres.liste.filter((l) => livre && l.statut === livre.statut);
  }
  const q = rechercheListePC.trim().toLowerCase();
  if (q) liste = liste.filter((l) => `${l.titre} ${l.auteur || ""} ${l.saga ? l.saga.nom : ""}`.toLowerCase().includes(q));
  return liste;
}
function dessinerListeLivresPC() {
  const feuilleEcran = document.querySelector("#livre > .feuille-ecran");
  if (!feuilleEcran || !surOrdiFiches()) return;
  let panneau = document.getElementById("liste-livres-pc");
  if (!panneau) {
    panneau = document.createElement("aside");
    panneau.id = "liste-livres-pc";
    panneau.className = "carte panneau-liste-pc";
    feuilleEcran.prepend(panneau);
  }
  document.getElementById("livre").classList.add("avec-liste-pc");
  panneau.replaceChildren();
  const champ = document.createElement("input");
  champ.type = "search";
  champ.className = "champ-note";
  champ.placeholder = "Chercher un titre, un·e auteur·ice…";
  champ.value = rechercheListePC;
  champ.setAttribute("aria-label", "Chercher dans la liste");
  const lignes = document.createElement("div");
  lignes.className = "lignes-liste-pc";
  const dessinerLignes = () => {
    lignes.replaceChildren();
    const liste = livresPourListePC();
    const compte = document.createElement("p");
    compte.className = "sous-titre petit";
    compte.textContent = `${liste.length} livre${liste.length > 1 ? "s" : ""}`;
    lignes.appendChild(compte);
    liste.slice(0, 200).forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ligne-liste-pc" + (l.id === livreOuvert ? " choisie" : "");
      b.appendChild(creerCouverture(l, "mini"));
      const t = document.createElement("span");
      const fort = document.createElement("strong");
      fort.textContent = l.titre;
      const petit = document.createElement("small");
      const etoiles = l.fiche && l.fiche.etoiles ? ` · ${"★".repeat(l.fiche.etoiles)}` : "";
      petit.textContent = `${l.auteur || ""}${etoiles}`;
      t.append(fort, petit);
      b.appendChild(t);
      b.addEventListener("click", () => ouvrirFicheLecture(l.id));
      lignes.appendChild(b);
    });
  };
  champ.addEventListener("input", () => {
    rechercheListePC = champ.value;
    dessinerLignes();
  });
  panneau.append(champ, lignes);
  dessinerLignes();
  const choisie = lignes.querySelector(".choisie");
  if (choisie) choisie.scrollIntoView({ block: "nearest" });
}

// ---------- L4 · Santé : les rubriques à gauche ----------
function completerOngletsSantePC() {
  const barre = document.getElementById("onglets-sante");
  if (!barre) return;
  document.getElementById("sante").classList.toggle("avec-liste-pc", surOrdiFiches() && !barre.hidden);
  if (!surOrdiFiches()) return;
  barre.querySelectorAll("button").forEach((b) => {
    if (b.querySelector("small")) return;
    const nom = b.textContent;
    let detail = "";
    try {
      if (/rendez/i.test(nom)) {
        const n = rdvSante().length;
        detail = n ? `${n} à venir` : "rien de prévu";
      } else if (/cycle/i.test(nom)) {
        const i = infosCycle();
        detail = i.derniere ? `jour ${i.jourDuCycle}${i.prochaine ? ` · prochaines vers le ${formaterDate(i.prochaine, false)}` : ""}` : "à commencer";
      } else if (/migraine/i.test(nom)) {
        const mois = aujourdhuiEnTexte().slice(0, 7);
        const n = sante.migraines.filter((m) => (m.date || "").startsWith(mois)).length;
        detail = `${n} ce mois-ci`;
      }
    } catch (e) {
      detail = "";
    }
    const texte = document.createElement("span");
    texte.className = "texte-onglet-sante";
    const fort = document.createElement("strong");
    fort.textContent = nom;
    texte.appendChild(fort);
    if (detail) {
      const petit = document.createElement("small");
      petit.textContent = detail;
      texte.appendChild(petit);
    }
    b.replaceChildren(texte);
  });
}
const afficherSanteAvantPC = afficherSante;
afficherSante = function () {
  afficherSanteAvantPC();
  completerOngletsSantePC();
};

// ---------- En changeant d'écran : ranger ce qui était ancré ----------
const afficherEcranAvantFiches = afficherEcran;
afficherEcran = function (id) {
  // On quitte les notes : la note ouverte se ferme (et retrouve sa place de feuille)
  if (id !== "notes" && feuilleNote.classList.contains("feuille-ancree")) {
    if (!feuilleNote.hidden) fermerNote();
    document.getElementById("notes").classList.remove("avec-fiche-pc");
    libererFeuille(feuilleNote);
  }
  if (id !== "repas" && feuilleRecette.classList.contains("feuille-ancree")) fermerFicheRecette();
  afficherEcranAvantFiches(id);
  if (!surOrdiFiches()) return;
  if (id === "livre") dessinerListeLivresPC();
  if (id === "notes" && noteOuverte === null) {
    // La note la plus récente s'ouvre à droite
    const premiere = carnetNotes.notes.filter((n) => !n.archivee).sort((a, b) => Number(b.epinglee) - Number(a.epinglee) || (b.modifieLe || "").localeCompare(a.modifieLe || ""))[0];
    colonneFiche("notes", "colonne-note-pc", "Choisis une note à gauche, ou écris-en une nouvelle avec le ＋");
    document.getElementById("notes").classList.add("avec-fiche-pc");
    if (premiere) ouvrirNote(premiere.id);
  }
  if (id === "sante") completerOngletsSantePC();
};

// La fiche d'un livre qui se redessine garde sa liste à jour (la ligne choisie suit)
const afficherFicheLectureAvantPC = afficherFicheLecture;
afficherFicheLecture = function () {
  afficherFicheLectureAvantPC();
  if (surOrdiFiches() && ecranActifFiches("livre")) dessinerListeLivresPC();
};

largeFiches.addEventListener("change", () => {
  if (!surOrdiFiches()) {
    if (feuilleNote.classList.contains("feuille-ancree")) {
      if (!feuilleNote.hidden) fermerNote();
      libererFeuille(feuilleNote);
    }
    if (feuilleRecette.classList.contains("feuille-ancree")) fermerFicheRecette();
    document.querySelectorAll(".avec-fiche-pc, .avec-liste-pc").forEach((e) => e.classList.remove("avec-fiche-pc", "avec-liste-pc"));
  }
});
