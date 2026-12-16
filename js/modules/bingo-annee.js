// =====================================================
// Le bingo de l'année (maquette BingoAnnee.dc.html, validée le 15 déc.)
//   Dans Mon ciel : les objectifs de l'année en grille 5×5.
//   G1 la carte dans Mon ciel · G2 la grille · G3 une case · G4 remplir ma grille
//   G5 « Une ligne ! » · G6 la carte de l'accueil (facultative, cachée au départ)
//
// Tiroir « bingoAnnee » :
//   { grilles: { "2027": { mot, cases: [25 × { texte, source, cible, fait, faitLe, objectifId } | null], lignesFetees } },
//     reglages: { dansCiel: true } }
//   La case 12 (le milieu) est toujours le mot de l'année : elle compte comme faite.
//   source : "" (je coche) | "livres" | "bouger" | "voyages" | "journal" | "ciel"
// =====================================================

const MILIEU_BA = 12;
const SOURCES_BA = {
  livres: { nom: "Mes livres", unite: "livre", texte: "livres lus" },
  bouger: { nom: "Bouger", unite: "fois", texte: "fois où j'ai bougé" },
  voyages: { nom: "Mes voyages", unite: "voyage", texte: "voyages" },
  journal: { nom: "Mon journal", unite: "page", texte: "pages de journal" },
  ciel: { nom: "Mon ciel", unite: "constellation", texte: "constellations complètes" },
};
// Des idées, par coin de l'appli : [texte, source, cible]
const IDEES_BA = {
  Livres: [["Lire 20 livres", "livres", 20], ["Lire 12 livres", "livres", 12], ["Un livre de plus de 600 pages"], ["Un livre en anglais"], ["Relire un livre doudou"], ["Finir une saga"], ["Un livre d'un genre jamais lu"]],
  Bouger: [["50 promenades", "bouger", 50], ["Bouger 100 fois", "bouger", 100], ["Une randonnée"], ["Essayer un nouveau sport"], ["Nager dans la mer"], ["Un cours de yoga"]],
  Maison: [["Ranger une pièce à fond"], ["Trier mes vêtements"], ["Repeindre un mur"], ["Planter des herbes aromatiques"], ["Tester 10 nouvelles recettes"], ["Un dîner pour des amis"]],
  Voyages: [["Un voyage", "voyages", 1], ["Deux voyages", "voyages", 2], ["Un week-end ailleurs"], ["Voir un lieu jamais vu"], ["Un pique-nique"]],
  Atelier: [["Finir un projet de crochet"], ["Apprendre un nouveau point"], ["Colorier 10 pages"], ["Un nouveau loisir à l'essai"], ["Remplir un carnet de dessins"]],
  Moi: [["12 pages de journal", "journal", 12], ["Compléter 3 constellations", "ciel", 3], ["Une journée rien que pour moi"], ["Un week-end sans écran"], ["Dormir avant 23 h une semaine"], ["Une soirée douce par semaine"], ["Écrire une lettre"], ["Un concert ou un spectacle"]],
  Foyer: [["Remplir un bocal d'épargne"], ["Un rendez-vous à deux par mois"], ["Une sortie en famille"], ["Faire le point sur le budget"]],
};

let bingoAnnee = charger("bingoAnnee", null) || {};
if (!bingoAnnee.grilles) bingoAnnee.grilles = {};
if (!bingoAnnee.reglages) bingoAnnee.reglages = { dansCiel: true };
function sauvegarderBingoAnnee() {
  sauvegarder("bingoAnnee", bingoAnnee);
}

// En décembre, on prépare déjà l'année qui vient
function anneeDuBingo() {
  const d = new Date();
  return String(d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear());
}
let anneeVueBA = anneeDuBingo();
function grilleBA(annee) {
  const cle = annee || anneeVueBA;
  if (!bingoAnnee.grilles[cle]) bingoAnnee.grilles[cle] = { mot: "", cases: Array(25).fill(null), lignesFetees: 0 };
  const g = bingoAnnee.grilles[cle];
  if (!Array.isArray(g.cases) || g.cases.length !== 25) g.cases = Array.from({ length: 25 }, (_, i) => (g.cases || [])[i] || null);
  return g;
}
const grilleExisteBA = (annee) => {
  const g = bingoAnnee.grilles[annee];
  return g && (g.mot || g.cases.some(Boolean));
};

// ---------- Ce qui avance tout seul ----------
function compterSourceBA(source, annee) {
  try {
    if (source === "livres" && typeof livres !== "undefined") {
      return livres.liste.filter((l) => (l.lectures || []).some((x) => x.fin && !x.abandonPage && x.fin.startsWith(annee))).length;
    }
    if (source === "bouger" && typeof bouger !== "undefined") return bouger.seances.filter((s) => (s.date || "").startsWith(annee)).length;
    if (source === "voyages" && typeof voyage !== "undefined") return voyage.voyages.filter((v) => (v.debut || "").startsWith(annee)).length;
    if (source === "journal" && typeof journal !== "undefined" && journal) return (journal.entrees || []).filter((e) => (e.date || "").startsWith(annee)).length;
    if (source === "ciel" && typeof jardin !== "undefined") return jardin.objectifs.filter((o) => (o.cueilliLe || "").startsWith(annee)).length;
  } catch (e) {
    /* une source absente : la case se coche à la main */
  }
  return 0;
}
function avanceeBA(c, annee) {
  if (!c || !c.source || !SOURCES_BA[c.source]) return null;
  const cible = Math.max(1, Number(c.cible) || 1);
  return { n: Math.min(compterSourceBA(c.source, annee), cible), cible };
}
// Les cases reliées (une source, une constellation) se cochent toutes seules
function majAutoBA(annee) {
  const g = grilleBA(annee);
  let change = false;
  g.cases.forEach((c) => {
    if (!c || c.fait) return;
    const a = avanceeBA(c, annee);
    const objectif = c.objectifId && typeof objectifDe === "function" ? objectifDe(c.objectifId) : null;
    if ((a && a.n >= a.cible) || (objectif && objectif.cueilliLe)) {
      c.fait = true;
      c.faitLe = aujourdhuiEnTexte();
      change = true;
    }
  });
  if (change) sauvegarderBingoAnnee();
}

// ---------- Les lignes ----------
const LIGNES_BA = (() => {
  const l = [];
  for (let i = 0; i < 5; i++) {
    l.push([0, 1, 2, 3, 4].map((j) => i * 5 + j));
    l.push([0, 1, 2, 3, 4].map((j) => j * 5 + i));
  }
  l.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return l;
})();
const caseFaiteBA = (g, i) => i === MILIEU_BA || !!(g.cases[i] && g.cases[i].fait);
const lignesFaitesBA = (g) => LIGNES_BA.filter((l) => l.every((i) => caseFaiteBA(g, i)));
const nbFaitesBA = (g) => g.cases.filter((c, i) => i !== MILIEU_BA && c && c.fait).length + 1;
const nbRempliesBA = (g) => g.cases.filter((c, i) => i !== MILIEU_BA && c).length;

// =====================================================
// L'écran « Mon bingo »
// =====================================================

let vueBA = "grille"; // "grille" | "remplir"
let categorieBA = "Tout";

function elBA(balise, classes, texte) {
  const e = document.createElement(balise);
  if (classes) e.className = classes;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function pastilleBA(texte, choisie, action) {
  const b = elBA("button", "pastille-temps" + (choisie ? " choisie" : ""), texte);
  b.type = "button";
  b.setAttribute("aria-pressed", choisie);
  b.addEventListener("click", action);
  return b;
}
function boutonBA(texte, plein, action) {
  const b = elBA("button", plein ? "bouton" : "bouton-doux", texte);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
}

// La grille en miniature (Mon ciel, l'accueil)
function miniGrilleBA(g, taille) {
  const mini = elBA("span", "mini-grille-ba");
  mini.style.setProperty("--case-ba", `${taille}px`);
  const enLigne = new Set(lignesFaitesBA(g).flat());
  for (let i = 0; i < 25; i++) {
    const c = elBA("span", "mini-case-ba");
    if (i === MILIEU_BA) {
      c.classList.add("milieu");
      c.textContent = "★";
    } else if (enLigne.has(i)) c.classList.add("en-ligne");
    else if (caseFaiteBA(g, i)) c.classList.add("faite");
    else if (!g.cases[i]) c.classList.add("vide");
    mini.appendChild(c);
  }
  return mini;
}

function afficherBingoAnnee() {
  const zone = document.getElementById("bingo-annee-page");
  if (!zone) return;
  const g = grilleBA();
  majAutoBA(anneeVueBA);
  zone.replaceChildren();
  const titre = document.getElementById("bingo-annee-titre");
  const resume = document.getElementById("bingo-annee-resume");
  const retour = document.getElementById("bingo-annee-retour-texte");
  try {
    if (vueBA === "remplir") {
      titre.textContent = "Ma grille";
      retour.textContent = `Mon bingo ${anneeVueBA}`;
      vueRemplirBA(g, zone, resume);
    } else {
      titre.textContent = `Mon bingo ${anneeVueBA}`;
      retour.textContent = "Mon ciel";
      vueGrilleBA(g, zone, resume);
    }
  } catch (erreur) {
    console.error("Bingo de l'année :", erreur);
    zone.replaceChildren(elBA("p", "sous-titre petit", `Petit souci d'affichage (${erreur.message}).`));
  }
  if (window.lucide) lucide.createIcons();
}

// ---------- G2 · La grille ----------
function vueGrilleBA(g, zone, resume) {
  const lignes = lignesFaitesBA(g).length;
  const remplies = nbRempliesBA(g);
  resume.textContent = remplies
    ? `${nbFaitesBA(g)} sur 25${lignes ? ` · ${lignes} ligne${lignes > 1 ? "s" : ""}` : ""}`
    : "25 cases pour tes envies de l'année";
  if (!remplies && !g.mot) {
    const vide = elBA("div", "carte vide-ba");
    vide.append(
      elBA("strong", "", `Ton bingo ${anneeVueBA}`),
      elBA("p", "sous-titre petit", "Choisis 24 envies pour l'année, et un mot pour la case du milieu. Certaines cases avanceront toutes seules avec le reste de l'appli ✨"),
      boutonBA("Remplir ma grille", true, () => {
        vueBA = "remplir";
        afficherBingoAnnee();
      }),
    );
    zone.appendChild(vide);
  }
  const enLigne = new Set(lignesFaitesBA(g).flat());
  const grille = elBA("div", "grille-ba");
  for (let i = 0; i < 25; i++) {
    const b = elBA("button", "case-ba");
    b.type = "button";
    if (i === MILIEU_BA) {
      b.classList.add("milieu");
      b.append(elBA("span", "mot-ba", g.mot || "mon mot"), elBA("span", "etoile-ba", "★"));
      b.setAttribute("aria-label", g.mot ? `Mon mot de l'année : ${g.mot}` : "Choisir mon mot de l'année");
      b.addEventListener("click", () => changerMotBA(g));
    } else {
      const c = g.cases[i];
      if (!c) {
        b.classList.add("vide");
        b.appendChild(creerIcone("plus"));
        b.setAttribute("aria-label", "Case vide : la remplir");
        b.addEventListener("click", () => modifierCaseBA(g, i));
      } else {
        if (c.fait) b.classList.add("faite");
        if (enLigne.has(i)) b.classList.add("en-ligne");
        if (c.fait) b.appendChild(elBA("span", "coin-ba", "★"));
        b.appendChild(elBA("span", "texte-case-ba", c.texte));
        const a = avanceeBA(c, anneeVueBA);
        if (a && !c.fait) b.appendChild(elBA("span", "avance-ba", `${a.n}/${a.cible}`));
        b.setAttribute("aria-label", `${c.texte}${c.fait ? " : fait" : a ? ` : ${a.n} sur ${a.cible}` : ""}`);
        b.addEventListener("click", () => ouvrirCaseBA(g, i));
      }
    }
    grille.appendChild(b);
  }
  zone.appendChild(grille);

  const puces = elBA("div", "puces-ba");
  puces.appendChild(pastilleBA("✎ Modifier ma grille", false, () => {
    vueBA = "remplir";
    afficherBingoAnnee();
  }));
  Object.keys(bingoAnnee.grilles)
    .filter((a) => a !== anneeVueBA && grilleExisteBA(a))
    .sort()
    .forEach((a) =>
      puces.appendChild(pastilleBA(`Mon ${a}`, false, () => {
        anneeVueBA = a;
        afficherBingoAnnee();
      })),
    );
  if (anneeVueBA !== anneeDuBingo()) {
    puces.appendChild(pastilleBA(`Revenir à ${anneeDuBingo()}`, true, () => {
      anneeVueBA = anneeDuBingo();
      afficherBingoAnnee();
    }));
  }
  zone.appendChild(puces);

  if (g.mot) {
    const mot = elBA("div", "carte mot-annee-ba");
    mot.appendChild(elBA("p", "manuscrit-ba", `La case du milieu, c'est mon mot pour l'année : « ${g.mot} ».`));
    zone.appendChild(mot);
  }
  const deco = elBA("p", "sous-titre petit doux-ba", "Une case peut attendre toute l'année : rien ne s'éteint, rien ne se perd.");
  zone.appendChild(deco);

  // G5 · Une ligne ! (une fois par nouvelle ligne, même cochée toute seule)
  const nb = lignesFaitesBA(g).length;
  if (nb > (g.lignesFetees || 0)) {
    const complet = nbFaitesBA(g) === 25;
    g.lignesFetees = nb;
    sauvegarderBingoAnnee();
    setTimeout(() => feterLigneBA(g, complet), 250);
  } else if (nb < (g.lignesFetees || 0)) {
    g.lignesFetees = nb;
    sauvegarderBingoAnnee();
  }
}

function feterLigneBA(g, complet) {
  const contenu = elBA("div", "fete-ba");
  const reste = 25 - nbFaitesBA(g);
  contenu.append(
    elBA("span", "grande-etoile-ba", "✦"),
    elBA("p", "titre-fete-ba", complet ? "Bingo !" : "Une ligne !"),
    elBA("p", "sous-titre", complet ? `Toute ta grille ${anneeVueBA} brille. Quelle année ✨` : "Toute une ligne de ta grille brille."),
  );
  if (!complet) contenu.appendChild(elBA("p", "manuscrit-ba", `Plus que ${reste} case${reste > 1 ? "s" : ""} pour le grand bingo.`));
  contenu.appendChild(boutonBA("Je regarde ma grille", true, fermerFeuilleLivre));
  ouvrirFeuilleLivre("", contenu, "feuille-fete-ba");
}

function changerMotBA(g) {
  ouvrirEdition({
    titre: "Mon mot pour l'année",
    champs: [{ cle: "mot", nom: "Un mot qui te guide (douceur, oser, ensemble…)", valeur: g.mot || "" }],
    enregistrer: (v) => {
      g.mot = (v.mot || "").trim();
      sauvegarderBingoAnnee();
      afficherBingoAnnee();
    },
  });
}

// ---------- G3 · Une case ----------
function coinDeLIdee(texte) {
  return Object.keys(IDEES_BA).find((k) => IDEES_BA[k].some(([t]) => t === texte)) || "";
}
function ouvrirCaseBA(g, i) {
  const c = g.cases[i];
  const contenu = elBA("div", "feuille-case-ba");
  const coin = coinDeLIdee(c.texte);
  contenu.appendChild(elBA("small", "etiquette-ba", `CASE ${i < MILIEU_BA ? i + 1 : i}${coin ? ` · ${coin.toUpperCase()}` : ""}`));
  contenu.appendChild(elBA("p", "titre-case-ba", c.texte));

  const a = avanceeBA(c, anneeVueBA);
  if (a) {
    const carte = elBA("div", "carte avance-carte-ba");
    const haut = elBA("div", "haut-avance-ba");
    const t = elBA("span", "");
    t.append(elBA("b", "", "Avance toute seule"), elBA("br"), elBA("span", "doux-ba", `avec ${SOURCES_BA[c.source].nom} · ${SOURCES_BA[c.source].texte} en ${anneeVueBA}`));
    haut.append(t, elBA("b", "chiffre-ba", `${a.n} / ${a.cible}`));
    const barre = elBA("span", "barre-ba");
    const plein = elBA("span", "");
    plein.style.width = `${Math.round((a.n / a.cible) * 100)}%`;
    barre.appendChild(plein);
    carte.append(haut, barre);
    contenu.appendChild(carte);
  }
  const objectif = c.objectifId && typeof objectifDe === "function" ? objectifDe(c.objectifId) : null;
  if (objectif) {
    const lien = elBA("button", "carte lien-constellation-ba");
    lien.type = "button";
    lien.appendChild(dessinerConstellation(objectif, 44));
    const t = elBA("span", "");
    const { faits, total } = avancement(objectif);
    t.append(elBA("b", "", "Ma constellation"), elBA("br"), elBA("span", "doux-ba", total ? `${stadeDe(objectif).nom} · ${faits}/${total} petits pas` : "Ajoute ses petits pas"));
    lien.appendChild(t);
    lien.addEventListener("click", () => {
      fermerFeuilleLivre();
      afficherEcran("jardin");
      ouvrirObjectif(objectif.id);
    });
    contenu.appendChild(lien);
  } else if (!c.fait && !a) {
    contenu.appendChild(elBA("p", "etiquette-ba", "OU EN PETITS PAS"));
    const puces = elBA("div", "puces-ba");
    puces.appendChild(pastilleBA("En faire une constellation ✦", false, () => {
      const nouvel = {
        id: idJardin(),
        nom: majuscule(c.texte),
        couleur: COULEURS_JARDIN[jardin.objectifs.length % COULEURS_JARDIN.length][0],
        focus: enJardin().length < FOCUS_MAX,
        dateCible: `${anneeVueBA}-12-31`,
        lien: null,
        creeLe: aujourdhuiEnTexte(),
        cueilliLe: "",
      };
      jardin.objectifs.push(nouvel);
      c.objectifId = nouvel.id;
      sauvegarderJardin();
      sauvegarderBingoAnnee();
      fermerFeuilleLivre();
      afficherEcran("jardin");
      ouvrirObjectif(nouvel.id);
      montrerPetitMessage("Une constellation pour ta case ✦ Ajoute ses petits pas");
    }));
    contenu.appendChild(puces);
  }

  const boutons = elBA("div", "boutons-ba");
  boutons.append(
    boutonBA(c.fait ? "Pas encore" : "C'est fait ✦", !c.fait, () => {
      c.fait = !c.fait;
      c.faitLe = c.fait ? aujourdhuiEnTexte() : "";
      // décochée à la main : une case reliée ne se recoche pas tout de suite
      if (!c.fait && a && a.n >= a.cible) c.cible = a.cible + 1;
      sauvegarderBingoAnnee();
      fermerFeuilleLivre();
      afficherBingoAnnee();
      afficherCarteBingoAccueil();
    }),
    boutonBA("Changer la case", false, () => {
      fermerFeuilleLivre();
      modifierCaseBA(g, i);
    }),
  );
  contenu.appendChild(boutons);
  const vider = elBA("button", "lien petit centre", "Vider la case");
  vider.type = "button";
  vider.addEventListener("click", () => {
    fermerFeuilleLivre();
    agirAvecAnnuler({
      tiroir: bingoAnnee,
      message: `« ${c.texte} » est retirée de ta grille`,
      action: () => (g.cases[i] = null),
      apres: () => {
        sauvegarderBingoAnnee();
        afficherBingoAnnee();
      },
    });
  });
  contenu.appendChild(vider);
  ouvrirFeuilleLivre("", contenu, "feuille-case-bingo-annee");
}

function modifierCaseBA(g, i) {
  const c = g.cases[i];
  ouvrirEdition({
    titre: c ? "Ma case" : "Une case",
    champs: [
      { cle: "texte", nom: "Mon envie pour l'année", valeur: c ? c.texte : "" },
      { cle: "source", nom: "Elle avance toute seule avec…", type: "select", valeur: c ? c.source || "" : "", options: [["", "Rien, je la coche moi-même"], ...Object.entries(SOURCES_BA).map(([k, s]) => [k, `${s.nom} (${s.texte})`])] },
      { cle: "cible", nom: "Combien ? (si elle avance toute seule)", type: "number", valeur: c ? c.cible || "" : "" },
    ],
    enregistrer: (v) => {
      const texte = (v.texte || "").trim();
      if (!texte) return;
      const nouvelle = c || { fait: false, faitLe: "", objectifId: "" };
      Object.assign(nouvelle, { texte: majuscule(texte), source: v.source || "", cible: v.source ? Math.max(1, Number(v.cible) || 1) : 0 });
      g.cases[i] = nouvelle;
      sauvegarderBingoAnnee();
      afficherBingoAnnee();
    },
  });
}

// ---------- G4 · Remplir ma grille ----------
function premiereCaseVideBA(g) {
  return g.cases.findIndex((c, i) => i !== MILIEU_BA && !c);
}
function placerBA(g, texte, source, cible) {
  const i = premiereCaseVideBA(g);
  if (i < 0) {
    montrerPetitMessage("Ta grille est pleine ✨ Vide une case pour en mettre une autre");
    return false;
  }
  g.cases[i] = { texte: majuscule(texte), source: source || "", cible: source ? cible || 1 : 0, fait: false, faitLe: "", objectifId: "" };
  return true;
}
function vueRemplirBA(g, zone, resume) {
  const remplies = nbRempliesBA(g);
  resume.textContent = `${remplies} case${remplies > 1 ? "s" : ""} remplie${remplies > 1 ? "s" : ""} · ${24 - remplies} à choisir`;

  // Le mot du milieu
  const mot = elBA("div", "carte carte-ba");
  mot.appendChild(elBA("p", "etiquette-ba", "MON MOT POUR L'ANNÉE (LA CASE DU MILIEU)"));
  const champMot = elBA("input", "champ-note manuscrit-ba");
  champMot.placeholder = "douceur, oser, ensemble…";
  champMot.value = g.mot || "";
  champMot.addEventListener("change", () => {
    g.mot = champMot.value.trim();
    sauvegarderBingoAnnee();
  });
  mot.appendChild(champMot);
  zone.appendChild(mot);

  // Une case à moi
  const moi = elBA("div", "carte carte-ba");
  moi.appendChild(elBA("p", "etiquette-ba", "UNE CASE À MOI"));
  const ligne = elBA("form", "ligne-case-moi-ba");
  const champ = elBA("input", "champ-note manuscrit-ba");
  champ.placeholder = "Apprendre à faire du pain…";
  champ.setAttribute("aria-label", "Une case à moi");
  const ajouter = elBA("button", "bouton bouton-petit", "Ajouter");
  ajouter.type = "submit";
  ligne.append(champ, ajouter);
  ligne.addEventListener("submit", (e) => {
    e.preventDefault();
    const texte = champ.value.trim();
    if (!texte) return;
    if (placerBA(g, texte)) {
      sauvegarderBingoAnnee();
      afficherBingoAnnee();
      const nouveau = document.querySelector(".ligne-case-moi-ba input");
      if (nouveau) nouveau.focus();
    }
  });
  moi.appendChild(ligne);
  zone.appendChild(moi);

  // Des idées, par coin de l'appli
  zone.appendChild(elBA("p", "etiquette-ba", "DES IDÉES, PAR COIN DE L'APPLI"));
  const filtres = elBA("div", "filtres-ba");
  ["Tout", ...Object.keys(IDEES_BA)].forEach((k) =>
    filtres.appendChild(pastilleBA(k, categorieBA === k, () => {
      categorieBA = k;
      afficherBingoAnnee();
    })),
  );
  zone.appendChild(filtres);
  const idees = elBA("div", "puces-ba idees-ba");
  const prises = new Set(g.cases.filter(Boolean).map((c) => c.texte));
  Object.entries(IDEES_BA)
    .filter(([k]) => categorieBA === "Tout" || categorieBA === k)
    .forEach(([, liste]) =>
      liste.forEach(([texte, source, cible]) => {
        const prise = prises.has(texte);
        const b = pastilleBA(`${prise ? "✓" : "＋"} ${texte}`, false, () => {
          if (prise) {
            const i = g.cases.findIndex((c) => c && c.texte === texte);
            if (i >= 0) g.cases[i] = null;
          } else if (!placerBA(g, texte, source, cible)) return;
          sauvegarderBingoAnnee();
          afficherBingoAnnee();
        });
        if (prise) b.classList.add("prise-ba");
        if (source) b.title = `Avance toute seule avec ${SOURCES_BA[source].nom}`;
        idees.appendChild(b);
      }),
    );
  zone.appendChild(idees);

  const boutons = elBA("div", "boutons-ba");
  boutons.append(
    boutonBA("Remplir au hasard", false, () => {
      const toutes = Object.values(IDEES_BA).flat().filter(([t]) => !g.cases.some((c) => c && c.texte === t));
      for (let k = toutes.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [toutes[k], toutes[j]] = [toutes[j], toutes[k]];
      }
      let n = 0;
      while (premiereCaseVideBA(g) >= 0 && toutes.length) {
        const [t, s, cible] = toutes.pop();
        placerBA(g, t, s, cible);
        n++;
      }
      sauvegarderBingoAnnee();
      afficherBingoAnnee();
      if (n) montrerPetitMessage(`${n} case${n > 1 ? "s" : ""} remplie${n > 1 ? "s" : ""} au hasard : tout reste modifiable`);
    }),
    boutonBA("C'est bon", true, () => {
      vueBA = "grille";
      afficherBingoAnnee();
      window.scrollTo(0, 0);
    }),
  );
  zone.appendChild(boutons);
}

// ---------- G1 · La carte dans Mon ciel ----------
function carteCielBA() {
  const annee = anneeDuBingo();
  const g = grilleBA(annee);
  majAutoBA(annee);
  const carte = elBA("button", "carte carte-bingo-ciel");
  carte.type = "button";
  const fond = elBA("span", "fond-mini-ba");
  fond.appendChild(miniGrilleBA(g, 15));
  const t = elBA("span", "texte-bingo-ciel");
  const remplies = nbRempliesBA(g);
  const lignes = lignesFaitesBA(g).length;
  const auto = g.cases.filter((c) => c && c.source && !c.fait).length;
  t.appendChild(elBA("small", "", `MON BINGO ${annee} ✦`));
  if (remplies) {
    t.appendChild(elBA("b", "", `${nbFaitesBA(g)} sur 25`));
    const detail = [lignes ? `${lignes} ligne${lignes > 1 ? "s" : ""} !` : "", auto ? `${auto} case${auto > 1 ? "s" : ""} avance${auto > 1 ? "nt" : ""} toute${auto > 1 ? "s" : ""} seule${auto > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
    t.appendChild(elBA("span", "", detail || "Une case à la fois"));
  } else {
    t.appendChild(elBA("b", "", "Ma grille de l'année"));
    t.appendChild(elBA("span", "", "24 envies et un mot pour l'année"));
  }
  carte.append(fond, t);
  carte.addEventListener("click", () => {
    anneeVueBA = annee;
    vueBA = remplies || g.mot ? "grille" : "remplir";
    afficherEcran("bingo-annee");
  });
  return carte;
}

// ---------- G6 · La carte de l'accueil ----------
function afficherCarteBingoAccueil() {
  const carte = document.querySelector('[data-carte="bingo"]');
  if (!carte) return;
  const zone = document.getElementById("accueil-bingo");
  zone.replaceChildren();
  const annee = anneeDuBingo();
  const g = grilleBA(annee);
  const aFaire = g.cases.filter((c, i) => i !== MILIEU_BA && c && !c.fait && !c.source);
  carte.dataset.vide = aFaire.length ? "false" : "true";
  if (!aFaire.length) return;
  const semaine = Math.floor(texteEnDate(aujourdhuiEnTexte()) / (7 * 86400000));
  const c = aFaire[semaine % aFaire.length];
  const ligne = elBA("div", "ligne-bingo-accueil");
  const fond = elBA("span", "fond-mini-ba petit");
  fond.appendChild(miniGrilleBA(g, 10));
  const t = elBA("span", "");
  t.append(elBA("small", "etiquette-ba", `MON BINGO ${annee}`), elBA("br"), elBA("span", "", "Une case pour cette semaine ?"), elBA("br"), elBA("strong", "", `« ${c.texte} »`));
  ligne.append(fond, t);
  zone.appendChild(ligne);
}

// ---------- Les branchements ----------
document.getElementById("bingo-annee-retour").addEventListener("click", () => {
  if (vueBA === "remplir") {
    vueBA = "grille";
    afficherBingoAnnee();
    window.scrollTo(0, 0);
  } else afficherEcran("jardin");
});
document.querySelector('[data-carte="bingo"]')?.addEventListener("click", () => {
  anneeVueBA = anneeDuBingo();
  vueBA = "grille";
});

const afficherJardinAvantBingo = afficherJardin;
afficherJardin = function () {
  afficherJardinAvantBingo();
  const zone = document.getElementById("contenu-jardin");
  if (zone && bingoAnnee.reglages.dansCiel !== false) zone.prepend(carteCielBA());
};

const afficherEcranAvantBingo = afficherEcran;
afficherEcran = function (id, ...reste) {
  if (id === "bingo-annee") afficherBingoAnnee();
  if (id === "jardin") afficherJardin();
  if (id === "accueil") afficherCarteBingoAccueil();
  return afficherEcranAvantBingo(id, ...reste);
};

(function reglageBingoAnnee() {
  const champ = document.getElementById("reglage-bingo-ciel");
  if (!champ) return;
  champ.checked = bingoAnnee.reglages.dansCiel !== false;
  champ.addEventListener("change", () => {
    bingoAnnee.reglages.dansCiel = champ.checked;
    sauvegarderBingoAnnee();
    afficherJardin();
  });
})();

afficherJardin();
afficherCarteBingoAccueil();
if (typeof placerCartesAccueil === "function") placerCartesAccueil();
