// =====================================================
// L'atelier, la suite (maquette Atelier3.dc.html, validée le 8 déc.)
//   A1 · les 8 dernières semaines de chaque loisir pratiqué, en petites barres
//        (sans objectif ni série), et la carte douce « Alors, on la garde ? »
//   A2 · le moment de décider : adopter, encore un peu (3 essais), ranger sans regret
//   A3 · le carnet de pratique : les chiffres, ce que j'ai appris, mes prochaines envies
//   A5 · Mes dessins (papier crème à points, rangés par thème)
//   A6 · un dessin : en grand, ses étapes, son mot
//   P1 · sur ordinateur : la liste des loisirs à gauche, la fiche au centre, la semaine à droite
//
// Rangé dans le tiroir « atelier » :
//   loisir.decisionApres : nombre d'essais avant de reproposer de décider (3 par défaut)
//   loisir.appris : ["Maille serrée", …]  loisir.envies : ["Un plaid granny", …]
//   atelier.dessins : [{ id, titre, date, photoId, etapes: [photoId], note, themes: [], technique }]
//   atelier.reglages.ideeDessin : true / false (l'idée de dessin du jour)
// =====================================================

const ESSAIS_AVANT_DECISION = 3;
const THEMES_DESSIN_DE_DEPART = ["Motifs", "Personnages", "Croquis", "Paysages"];
const IDEES_DESSIN = [
  "Dessine ta tasse préférée", "Une plante de ta maison", "Ce que tu vois par la fenêtre", "Un personnage de ton livre en cours",
  "Ta main, en 5 minutes", "Un motif de vagues", "Ton goûter", "Un animal en trois formes simples", "La lune, de trois façons",
  "Un objet bleu", "Une carte d'un pays imaginaire", "Tes chaussures", "Un nuage qui ressemble à quelque chose", "Une maison minuscule",
  "Ton astre d'Astarée, à ta façon", "Un fruit coupé en deux", "Une page de motifs d'étoiles", "Le plat de ce soir",
];

if (!Array.isArray(atelier.dessins)) atelier.dessins = [];
if (atelier.reglages && atelier.reglages.ideeDessin === undefined) atelier.reglages.ideeDessin = true;

const lundiDeLaSemaine = (date) => {
  const d = texteEnDate(date);
  const decal = (d.getDay() + 6) % 7;
  return ajouterJours(date, -decal);
};
// Le nombre de séances de chacune des 8 dernières semaines (la plus ancienne d'abord)
function semainesDuLoisir(loisir, combien = 8) {
  const lundi = lundiDeLaSemaine(aujourdhuiEnTexte());
  const debuts = Array.from({ length: combien }, (_, i) => ajouterJours(lundi, -7 * (combien - 1 - i)));
  return debuts.map((debut) => {
    const fin = ajouterJours(debut, 7);
    return loisir.essais.filter((e) => e.date >= debut && e.date < fin).length;
  });
}
function creerBarresSemaines(valeurs) {
  const zone = document.createElement("span");
  zone.className = "barres-semaines";
  const total = valeurs.reduce((s, v) => s + v, 0);
  zone.setAttribute("aria-label", `${total} séance${total > 1 ? "s" : ""} ces 8 dernières semaines`);
  valeurs.forEach((v) => {
    const b = document.createElement("i");
    b.style.height = `${6 + Math.min(v, 3) * 7}px`;
    if (v) b.classList.add("pleine");
    zone.appendChild(b);
  });
  return zone;
}
const minutesDuLoisir = (loisir) => loisir.essais.reduce((s, e) => s + (Number(e.duree) || 0), 0);
function texteHeures(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}
const doitDecider = (loisir) => loisir.etape === "test" && loisir.essais.length >= (loisir.decisionApres || ESSAIS_AVANT_DECISION);

// ---------- A1 · les petites barres, la carte « Alors, on la garde ? » ----------
const creerCartePratiqueAvantPlus = creerCartePratique;
creerCartePratique = function (loisir) {
  const carte = creerCartePratiqueAvantPlus(loisir);
  const texte = carte.querySelector(".carte-pratique-texte");
  if (texte) texte.appendChild(creerBarresSemaines(semainesDuLoisir(loisir)));
  return carte;
};
const creerLigneLoisirAvantPlus = creerLigneLoisir;
creerLigneLoisir = function (loisir) {
  const ligne = creerLigneLoisirAvantPlus(loisir);
  if (doitDecider(loisir)) {
    const p = document.createElement("span");
    p.className = "pastille-decider";
    p.textContent = "Décider";
    ligne.insertBefore(p, ligne.lastElementChild);
  }
  return ligne;
};

const afficherAtelierAvantPlus = afficherAtelier;
afficherAtelier = function () {
  afficherAtelierAvantPlus();
  const zone = document.getElementById("meuble-atelier");
  // « Alors, on la garde ? » : en haut, seulement pour un loisir qui a fait ses essais
  const aDecider = atelier.loisirs.find(doitDecider);
  if (aDecider) {
    const carte = document.createElement("button");
    carte.type = "button";
    carte.className = "carte carte-decider";
    const icone = document.createElement("span");
    icone.className = "icone-decider";
    icone.appendChild(creerIcone("sparkles"));
    const texte = document.createElement("span");
    const petit = document.createElement("small");
    petit.textContent = `${aDecider.essais.length} ESSAIS FAITS ✦`;
    const fort = document.createElement("strong");
    fort.textContent = `${aDecider.nom} : alors, on le garde ?`;
    texte.append(petit, fort);
    carte.append(icone, texte, creerIcone("chevron-right"));
    carte.addEventListener("click", () => ouvrirDecision(aDecider.id));
    zone.prepend(carte);
  }
  // Mes dessins : leur rangée, après les loisirs
  zone.appendChild(creerRangeeDessins());
  // Le petit résumé de la semaine, dans le ciel
  const sous = document.querySelector("#atelier .ciel-contenu .sous-titre, #atelier > .sous-titre");
  if (sous) {
    const lundi = lundiDeLaSemaine(aujourdhuiEnTexte());
    const cetteSemaine = atelier.loisirs.flatMap((l) => l.essais.filter((e) => e.date >= lundi));
    const minutes = cetteSemaine.reduce((s, e) => s + (Number(e.duree) || 0), 0);
    sous.textContent = cetteSemaine.length
      ? `Cette semaine : ${cetteSemaine.length} séance${cetteSemaine.length > 1 ? "s" : ""}${minutes ? ` · ${texteHeures(minutes)} de toi` : ""}`
      : "Je pratique, je teste, j'ai envie. Et le droit de laisser tomber.";
  }
  if (typeof dessinerListeAtelierPC === "function") dessinerListeAtelierPC();
};

// ---------- A2 · le moment de décider ----------
function ouvrirDecision(id) {
  const loisir = loisirDe(id);
  if (!loisir) return;
  const contenu = document.createElement("div");
  contenu.className = "decision-loisir";
  const recap = document.createElement("div");
  recap.className = "carte recap-decision";
  const etiquette = document.createElement("p");
  etiquette.className = "etiquette";
  etiquette.textContent = `Tes ${loisir.essais.length} essais`;
  recap.appendChild(etiquette);
  const photos = loisir.essais.filter((e) => e.photoId).slice(-3);
  if (photos.length) {
    const rangee = document.createElement("div");
    rangee.className = "photos-decision";
    photos.forEach((e) => {
      const img = document.createElement("img");
      img.alt = "";
      afficherPhoto(img, e.photoId);
      rangee.appendChild(img);
    });
    recap.appendChild(rangee);
  }
  const chiffres = document.createElement("p");
  chiffres.className = "chiffres-decision";
  const minutes = minutesDuLoisir(loisir);
  const lunes = loisir.essais.map((e) => lunesDe(e.ressenti)).filter(Boolean).join("  ");
  chiffres.textContent = [minutes ? `${texteHeures(minutes)} en tout` : "", lunes, loisir.dateDebut ? `depuis le ${formaterDate(loisir.dateDebut, false)}` : ""].filter(Boolean).join(" · ");
  recap.appendChild(chiffres);
  const mot = [...loisir.essais].reverse().find((e) => e.note);
  if (mot) {
    const p = document.createElement("p");
    p.className = "mot-decision";
    p.textContent = `« ${mot.note} »`;
    recap.appendChild(p);
  }
  contenu.appendChild(recap);

  const choix = (icone, titre, texte, plein, action) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "choix-decision" + (plein ? " plein" : "");
    const ic = document.createElement("span");
    ic.className = "icone-choix-decision";
    ic.appendChild(creerIcone(icone));
    const t = document.createElement("span");
    const fort = document.createElement("strong");
    fort.textContent = titre;
    const petit = document.createElement("small");
    petit.textContent = texte;
    t.append(fort, petit);
    b.append(ic, t);
    b.addEventListener("click", action);
    return b;
  };
  const apres = () => {
    sauvegarderAtelier();
    fermerFeuilleLivre();
    afficherAtelier();
    if (ficheLoisirOuverte()) afficherFicheLoisir();
  };
  contenu.append(
    choix("sprout", "Je l'adopte ✦", "Il passe dans « Je pratique », avec son carnet de pratique", true, () => {
      loisir.etape = "adopte";
      loisir.dateAdoption = aujourdhuiEnTexte();
      delete loisir.decisionApres;
      apres();
      montrerPetitMessage(`${loisir.nom} rejoint ce que tu pratiques ✦`);
    }),
    choix("refresh-cw", "Encore un peu", "3 essais de plus, sans pression", false, () => {
      loisir.decisionApres = loisir.essais.length + ESSAIS_AVANT_DECISION;
      apres();
      montrerPetitMessage("On en reparle dans 3 essais 🌱");
    }),
    choix("moon", "Je le range, sans regret", "Il garde ses photos. Tu pourras le ressortir un jour", false, () => {
      fermerFeuilleLivre();
      ouvrirEdition({
        titre: `Ranger ${loisir.nom}`,
        champs: [{ cle: "raison", nom: "Un mot pour plus tard (facultatif)", valeur: "" }],
        enregistrer: (v) => {
          loisir.etape = "range";
          loisir.raisonRange = v.raison || "Essayé, rangé sans regret";
          delete loisir.decisionApres;
          apres();
          montrerPetitMessage("Rangé sans regret. Merci d'avoir essayé 🌙");
        },
      });
    }),
  );
  const aide = document.createElement("p");
  aide.className = "sous-titre petit centre";
  aide.textContent = "Rien d'obligatoire : cette carte revient seulement si tu la touches.";
  contenu.appendChild(aide);
  ouvrirFeuilleLivre(`${loisir.nom} : alors, ce loisir ?`, contenu);
}

// Dans la fiche d'un loisir en test : le même choix, à portée de main
const afficherFicheLoisirAvantPlus = afficherFicheLoisir;
afficherFicheLoisir = function () {
  afficherFicheLoisirAvantPlus();
  const loisir = loisirDe(loisirOuvert);
  let bouton = document.getElementById("bouton-decider-loisir");
  if (!loisir || loisir.etape !== "test" || loisir.essais.length < 1) {
    if (bouton) bouton.remove();
  } else {
    if (!bouton) {
      bouton = document.createElement("button");
      bouton.type = "button";
      bouton.id = "bouton-decider-loisir";
      bouton.className = "bouton-doux";
      const seance = document.getElementById("ajouter-seance");
      seance.after(bouton);
    }
    bouton.textContent = doitDecider(loisir) ? "✦ Alors, on le garde ?" : "Je sais déjà : on décide";
    bouton.onclick = () => ouvrirDecision(loisir.id);
  }
  if (typeof dessinerListeAtelierPC === "function") dessinerListeAtelierPC();
};

// ---------- A3 · le carnet de pratique ----------
const afficherEssaisAvantPlus = afficherEssais;
afficherEssais = function (loisir) {
  afficherEssaisAvantPlus(loisir);
  const liste = document.getElementById("liste-essais");
  let bloc = document.getElementById("carnet-pratique");
  if (!bloc) {
    bloc = document.createElement("div");
    bloc.id = "carnet-pratique";
    liste.before(bloc);
  }
  bloc.replaceChildren();
  if (!Array.isArray(loisir.appris)) loisir.appris = [];
  if (!Array.isArray(loisir.envies)) loisir.envies = [];
  if (!loisir.essais.length && !loisir.appris.length && !loisir.envies.length) return;

  // Les chiffres
  const chiffres = document.createElement("div");
  chiffres.className = "chiffres-pratique";
  const finis = (loisir.projets || []).filter((p) => p.fini).length;
  const appris = [...new Set([...loisir.appris, ...loisir.essais.map((e) => e.appris).filter(Boolean)])];
  [
    [String(loisir.essais.length), `séance${loisir.essais.length > 1 ? "s" : ""}`],
    [texteHeures(minutesDuLoisir(loisir)), "de pratique"],
    [String(finis), `projet${finis > 1 ? "s" : ""} fini${finis > 1 ? "s" : ""}`],
  ].forEach(([v, t]) => {
    const c = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = v;
    const s = document.createElement("span");
    s.textContent = t;
    c.append(b, s);
    chiffres.appendChild(c);
  });
  bloc.appendChild(chiffres);
  bloc.appendChild(creerBarresSemaines(semainesDuLoisir(loisir)));

  // J'ai appris
  const pastilles = (titre, liste, cle, aide, coche) => {
    const t = document.createElement("p");
    t.className = "etiquette etiquette-espacee";
    t.textContent = titre;
    const zone = document.createElement("div");
    zone.className = "pastilles-pratique";
    liste.forEach((texte) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "pastille-pratique" + (coche ? " cochee" : "");
      if (coche) b.appendChild(creerIcone("check"));
      b.append(texte);
      const dansListe = loisir[cle].includes(texte);
      b.setAttribute("aria-label", `${texte}${dansListe ? " : toucher pour retirer" : ""}`);
      if (dansListe)
        b.addEventListener("click", () =>
          agirAvecAnnuler({
            tiroir: atelier,
            message: `« ${texte} » retiré`,
            action: () => (loisir[cle] = loisir[cle].filter((x) => x !== texte)),
            apres: () => {
              sauvegarderAtelier();
              afficherFicheLoisir();
            },
          }),
        );
      zone.appendChild(b);
    });
    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "pastille-pratique ajouter";
    plus.textContent = `＋ ${aide}`;
    plus.addEventListener("click", () =>
      ouvrirEdition({
        titre,
        champs: [{ cle: "texte", nom: aide, valeur: "" }],
        enregistrer: (v) => {
          if (!v.texte) return;
          if (!loisir[cle].includes(v.texte)) loisir[cle].push(v.texte);
          sauvegarderAtelier();
          afficherFicheLoisir();
        },
      }),
    );
    zone.appendChild(plus);
    bloc.append(t, zone);
  };
  pastilles("J'ai appris", appris, "appris", "J'ai appris…", true);
  pastilles("Mes prochaines envies", loisir.envies, "envies", "Une envie", false);
};

// =====================================================
// A5 · A6 · Mes dessins
// =====================================================

let dessinOuvert = null;
let filtreDessins = "";
let ideeDessinDuJour = Math.floor(Date.now() / 86400000) % IDEES_DESSIN.length;

const themesDessins = () => [...new Set([...THEMES_DESSIN_DE_DEPART, ...atelier.dessins.flatMap((d) => d.themes || [])])];
const dessinDe = (id) => atelier.dessins.find((d) => d.id === id) || null;

function vignetteDessin(dessin, classe) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = classe || "vignette-dessin";
  const img = document.createElement("img");
  img.alt = dessin.titre || "Un dessin";
  afficherPhoto(img, dessin.photoId);
  b.appendChild(img);
  if (dessin.titre) {
    const t = document.createElement("span");
    t.textContent = dessin.titre;
    b.appendChild(t);
  }
  b.addEventListener("click", () => ouvrirDessins(dessin.id));
  return b;
}

function creerRangeeDessins() {
  const bloc = document.createElement("div");
  bloc.className = "rangee-dessins-atelier";
  const voir = document.createElement("button");
  voir.type = "button";
  voir.className = "lien-titre-colo";
  voir.textContent = atelier.dessins.length ? "tout voir ›" : "＋ un dessin";
  voir.addEventListener("click", () => (atelier.dessins.length ? ouvrirDessins() : ajouterDessin()));
  bloc.appendChild(titreSection("Mes dessins", voir));
  if (atelier.dessins.length) {
    const rangee = document.createElement("div");
    rangee.className = "vignettes-dessins";
    [...atelier.dessins].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).forEach((d) => rangee.appendChild(vignetteDessin(d)));
    bloc.appendChild(rangee);
  } else {
    const p = document.createElement("p");
    p.className = "sous-titre petit";
    p.textContent = "Une place pour tes dessins : une photo ou un scan, rangés par thème.";
    bloc.appendChild(p);
  }
  return bloc;
}

function ouvrirDessins(id) {
  dessinOuvert = id || null;
  afficherDessins();
  if (!document.getElementById("dessins").classList.contains("actif")) afficherEcran("dessins");
  window.scrollTo(0, 0);
}
document.getElementById("dessins-retour").addEventListener("click", () => {
  if (dessinOuvert) {
    dessinOuvert = null;
    afficherDessins();
    window.scrollTo(0, 0);
  } else {
    afficherEcran("atelier");
    afficherAtelier();
  }
});

function choisirPhotoDessin(quandCestGarde) {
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

function ajouterDessin() {
  choisirPhotoDessin((photoId) => {
    const dessin = { id: `dessin-${nouvelId()}-${Math.random().toString(36).slice(2, 5)}`, titre: "", date: aujourdhuiEnTexte(), photoId, etapes: [], note: "", themes: filtreDessins ? [filtreDessins] : [], technique: "" };
    atelier.dessins.push(dessin);
    sauvegarderAtelier();
    montrerPetitMessage("Dessin gardé ✦");
    ouvrirDessins(dessin.id);
  });
}

function afficherDessins() {
  const page = document.getElementById("dessins-page");
  const titre = document.getElementById("dessins-titre");
  const resume = document.getElementById("dessins-resume");
  document.getElementById("dessins-retour-texte").textContent = dessinOuvert ? "Mes dessins" : "Mon atelier";
  page.replaceChildren();
  const dessin = dessinOuvert ? dessinDe(dessinOuvert) : null;
  if (dessin) return afficherUnDessin(dessin, page, titre, resume);
  dessinOuvert = null;

  titre.textContent = "Mes dessins";
  const ceMois = atelier.dessins.filter((d) => d.date.startsWith(aujourdhuiEnTexte().slice(0, 7))).length;
  resume.textContent = atelier.dessins.length ? `${atelier.dessins.length} dessin${atelier.dessins.length > 1 ? "s" : ""}${ceMois ? ` · ${ceMois} ce mois-ci` : ""}` : "Ton carnet de croquis";

  const filtres = document.createElement("div");
  filtres.className = "filtres-colo";
  [["", "Tout"], ...themesDessins().map((t) => [t, t])].forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pastille-temps" + (filtreDessins === code ? " choisie" : "");
    b.textContent = nom;
    b.addEventListener("click", () => {
      filtreDessins = code;
      afficherDessins();
    });
    filtres.appendChild(b);
  });
  page.appendChild(filtres);

  const liste = [...atelier.dessins].filter((d) => !filtreDessins || (d.themes || []).includes(filtreDessins)).sort((a, b) => b.date.localeCompare(a.date));
  const papier = document.createElement("div");
  papier.className = "papier-dessins";
  liste.forEach((d) => papier.appendChild(vignetteDessin(d, "dessin-papier")));
  if (!liste.length) {
    const p = document.createElement("p");
    p.className = "sous-titre petit centre";
    p.textContent = atelier.dessins.length ? "Pas encore de dessin dans ce thème." : "Ton carnet est tout neuf : ajoute ton premier dessin ✦";
    papier.appendChild(p);
  }
  page.appendChild(papier);

  if (atelier.reglages.ideeDessin) {
    const idee = document.createElement("div");
    idee.className = "carte idee-dessin";
    const ic = document.createElement("span");
    ic.className = "icone-decider";
    ic.appendChild(creerIcone("brush"));
    const t = document.createElement("span");
    const petit = document.createElement("small");
    petit.textContent = "L'IDÉE DU JOUR (SI TU VEUX)";
    const texte = document.createElement("strong");
    texte.textContent = IDEES_DESSIN[ideeDessinDuJour % IDEES_DESSIN.length];
    t.append(petit, texte);
    const autre = document.createElement("button");
    autre.type = "button";
    autre.className = "bouton-supprimer";
    autre.setAttribute("aria-label", "Une autre idée");
    autre.appendChild(creerIcone("refresh-cw"));
    autre.addEventListener("click", () => {
      ideeDessinDuJour += 1;
      afficherDessins();
    });
    idee.append(ic, t, autre);
    page.appendChild(idee);
  }
  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.className = "bouton bouton-large";
  ajouter.append(creerIcone("plus"), " Un dessin (photo ou scan)");
  ajouter.addEventListener("click", ajouterDessin);
  page.appendChild(ajouter);
}

function afficherUnDessin(dessin, page, titre, resume) {
  titre.textContent = dessin.titre || "Un dessin";
  resume.textContent = [formaterDate(dessin.date, true), ...(dessin.themes || []), dessin.technique].filter(Boolean).join(" · ");
  const grand = document.createElement("div");
  grand.className = "papier-dessins un";
  const img = document.createElement("img");
  img.alt = dessin.titre || "Le dessin";
  afficherPhoto(img, dessin.photoId);
  grand.appendChild(img);
  page.appendChild(grand);

  const e = document.createElement("p");
  e.className = "etiquette";
  e.textContent = "Les étapes";
  const etapes = document.createElement("div");
  etapes.className = "etapes-dessin";
  (dessin.etapes || []).forEach((photoId) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "etape-dessin";
    const i = document.createElement("img");
    i.alt = "Une étape";
    afficherPhoto(i, photoId);
    b.appendChild(i);
    b.setAttribute("aria-label", "Retirer cette étape");
    b.addEventListener("click", () =>
      agirAvecAnnuler({
        tiroir: atelier,
        message: "Étape retirée",
        action: () => (dessin.etapes = dessin.etapes.filter((x) => x !== photoId)),
        apres: () => {
          sauvegarderAtelier();
          afficherDessins();
        },
      }),
    );
    etapes.appendChild(b);
  });
  const plus = document.createElement("button");
  plus.type = "button";
  plus.className = "etape-dessin ajouter";
  plus.setAttribute("aria-label", "Ajouter une étape en photo");
  plus.appendChild(creerIcone("camera"));
  plus.addEventListener("click", () =>
    choisirPhotoDessin((id) => {
      dessin.etapes = [...(dessin.etapes || []), id];
      sauvegarderAtelier();
      afficherDessins();
    }),
  );
  etapes.appendChild(plus);
  page.append(e, etapes);

  const mot = document.createElement("button");
  mot.type = "button";
  mot.className = "carte mot-dessin" + (dessin.note ? "" : " vide");
  mot.textContent = dessin.note || "Un petit mot sur ce dessin…";
  mot.addEventListener("click", modifier);
  page.appendChild(mot);

  const themes = document.createElement("div");
  themes.className = "filtres-colo";
  [...(dessin.themes || []), dessin.technique].filter(Boolean).forEach((t) => {
    const s = document.createElement("span");
    s.className = "pastille-temps";
    s.textContent = t;
    themes.appendChild(s);
  });
  page.appendChild(themes);

  const boutons = document.createElement("div");
  boutons.className = "boutons-colo";
  const bouton = (texte, icone, action) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bouton-doux";
    b.append(creerIcone(icone), ` ${texte}`);
    b.addEventListener("click", action);
    return b;
  };
  boutons.append(
    bouton("Modifier", "pencil", modifier),
    bouton("Retirer", "trash-2", () =>
      agirAvecAnnuler({
        tiroir: atelier,
        message: "Dessin retiré",
        action: () => (atelier.dessins = atelier.dessins.filter((d) => d.id !== dessin.id)),
        apres: () => {
          sauvegarderAtelier();
          dessinOuvert = null;
          afficherDessins();
        },
      }),
    ),
  );
  page.appendChild(boutons);

  function modifier() {
    ouvrirEdition({
      titre: "Ce dessin",
      champs: [
        { cle: "titre", nom: "Son petit nom", valeur: dessin.titre || "" },
        { cle: "themes", nom: `Thèmes, séparés par des virgules (${themesDessins().join(", ")})`, valeur: (dessin.themes || []).join(", ") },
        { cle: "technique", nom: "Technique (encre, aquarelle…)", valeur: dessin.technique || "" },
        { cle: "date", nom: "Date", type: "date", valeur: dessin.date },
        { cle: "note", nom: "Un petit mot", type: "textarea", valeur: dessin.note || "" },
      ],
      enregistrer: (v) => {
        Object.assign(dessin, {
          titre: v.titre,
          themes: v.themes.split(",").map((t) => majuscule(t.trim())).filter(Boolean),
          technique: v.technique,
          date: v.date || dessin.date,
          note: v.note,
        });
        sauvegarderAtelier();
        afficherDessins();
      },
    });
  }
}

// Les photos des dessins ne partent pas au ménage des photos
document.addEventListener("DOMContentLoaded", () => {
  if (typeof photosEnUsage !== "function") return;
  const photosEnUsageAvantDessins = photosEnUsage;
  photosEnUsage = function () {
    const ids = photosEnUsageAvantDessins();
    (atelier.dessins || []).forEach((d) => {
      if (d.photoId) ids.push(d.photoId);
      (d.etapes || []).forEach((p) => ids.push(p));
    });
    return ids;
  };
});

// Le réglage « une idée de dessin du jour »
(function reglageIdeeDessin() {
  const champ = document.getElementById("reglage-idee-dessin");
  if (!champ) return;
  champ.checked = atelier.reglages.ideeDessin !== false;
  champ.addEventListener("change", () => {
    atelier.reglages.ideeDessin = champ.checked;
    sauvegarderAtelier();
  });
})();

// =====================================================
// P1 · L'atelier sur ordinateur : la liste, la fiche, la semaine
// =====================================================

const atelierLarge = window.matchMedia("(min-width: 1100px)");
let dernierLoisirPC = null;

function premierLoisirPC() {
  const ordre = ["adopte", "test", "envie", "range"];
  const tries = [...atelier.loisirs].sort((a, b) => ordre.indexOf(a.etape) - ordre.indexOf(b.etape));
  return (dernierLoisirPC && loisirDe(dernierLoisirPC)) || tries[0] || null;
}

function dessinerListeAtelierPC() {
  const feuille = document.querySelector("#loisir .feuille-ecran");
  if (!feuille) return;
  let gauche = document.getElementById("liste-atelier-pc");
  let droite = document.getElementById("cote-atelier-pc");
  if (!gauche) {
    gauche = document.createElement("aside");
    gauche.id = "liste-atelier-pc";
    gauche.className = "carte panneau-atelier-pc";
    feuille.prepend(gauche);
    droite = document.createElement("aside");
    droite.id = "cote-atelier-pc";
    droite.className = "carte panneau-atelier-pc";
    feuille.appendChild(droite);
  }
  if (!atelierLarge.matches) return;
  gauche.replaceChildren();
  const groupes = [["adopte", "Je pratique"], ["test", "Je teste"], ["envie", "J'ai envie"]];
  groupes.forEach(([etape, nom]) => {
    const liste = atelier.loisirs.filter((l) => l.etape === etape);
    if (!liste.length) return;
    const t = document.createElement("p");
    t.className = "etiquette";
    t.textContent = nom;
    gauche.appendChild(t);
    liste.forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ligne-atelier-pc" + (l.id === loisirOuvert ? " choisie" : "");
      b.appendChild(creerVignetteLoisir(l, 40));
      const texte = document.createElement("span");
      const fort = document.createElement("strong");
      fort.textContent = l.nom;
      const petit = document.createElement("small");
      const derniere = derniereSeance(l);
      petit.textContent = doitDecider(l) ? `${l.essais.length} essais · à décider ✦` : l.essais.length ? `${l.essais.length} séance${l.essais.length > 1 ? "s" : ""} · ${ilYa(derniere.date)}` : "pas encore essayé";
      texte.append(fort, petit);
      b.appendChild(texte);
      b.addEventListener("click", () => ouvrirFicheLoisir(l.id));
      gauche.appendChild(b);
    });
  });
  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.className = "bouton-doux";
  ajouter.textContent = "＋ Un loisir";
  ajouter.addEventListener("click", ouvrirNouveauLoisir);
  gauche.appendChild(ajouter);
  const dessins = document.createElement("button");
  dessins.type = "button";
  dessins.className = "ligne-atelier-pc lien-dessins-pc";
  const ic = document.createElement("span");
  ic.className = "icone-decider";
  ic.appendChild(creerIcone("brush"));
  const t = document.createElement("span");
  const fort = document.createElement("strong");
  fort.textContent = "Mes dessins";
  const petit = document.createElement("small");
  petit.textContent = `${atelier.dessins.length} dessin${atelier.dessins.length > 1 ? "s" : ""}`;
  t.append(fort, petit);
  dessins.append(ic, t);
  dessins.addEventListener("click", () => ouvrirDessins());
  gauche.appendChild(dessins);

  // À droite : ma semaine, et mes derniers dessins
  droite.replaceChildren();
  const lundi = lundiDeLaSemaine(aujourdhuiEnTexte());
  const semaine = atelier.loisirs.flatMap((l) => l.essais.filter((e) => e.date >= lundi).map((e) => ({ ...e, loisir: l.nom })));
  const h = document.createElement("h2");
  h.textContent = "Cette semaine";
  const gros = document.createElement("p");
  gros.className = "gros-chiffre-pc";
  gros.textContent = texteHeures(semaine.reduce((s, e) => s + (Number(e.duree) || 0), 0));
  const detail = document.createElement("p");
  detail.className = "sous-titre petit";
  detail.textContent = semaine.length ? `${semaine.length} séance${semaine.length > 1 ? "s" : ""} · ${[...new Set(semaine.map((e) => e.loisir.toLowerCase()))].join(", ")}` : "Pas encore de séance cette semaine. Rien ne presse ✦";
  droite.append(h, gros, detail);
  const toutes = atelier.loisirs.map((l) => semainesDuLoisir(l));
  droite.appendChild(creerBarresSemaines(toutes.length ? toutes[0].map((_, i) => toutes.reduce((s, v) => s + v[i], 0)) : Array(8).fill(0)));
  const rangee = creerRangeeDessins();
  droite.appendChild(rangee);
}

// Sur ordinateur, « Mon atelier » s'ouvre directement sur la liste + la fiche
const afficherEcranAvantAtelierPC = afficherEcran;
afficherEcran = function (id) {
  if (id === "atelier" && atelierLarge.matches && atelier.loisirs.length && !afficherEcran.versAtelierPC) {
    const l = premierLoisirPC();
    if (l) {
      afficherEcran.versAtelierPC = true;
      try {
        ouvrirFicheLoisir(l.id);
      } finally {
        afficherEcran.versAtelierPC = false;
      }
      return;
    }
  }
  afficherEcranAvantAtelierPC(id);
  if (id === "loisir") {
    dernierLoisirPC = loisirOuvert;
    dessinerListeAtelierPC();
  }
};
// Le retour de la fiche, sur ordinateur, revient à Moi (sinon on retomberait sur la fiche)
const fermerFicheLoisirAvantPC = fermerFicheLoisir;
fermerFicheLoisir = function () {
  if (atelierLarge.matches && ficheLoisirOuverte()) {
    loisirOuvert = null;
    afficherEcran("moi");
    return;
  }
  fermerFicheLoisirAvantPC();
};
document.querySelector('#loisir button.retour[data-ecran="atelier"]')?.addEventListener(
  "click",
  (e) => {
    if (!atelierLarge.matches) return;
    e.stopImmediatePropagation();
    afficherEcran("moi");
  },
  true,
);
atelierLarge.addEventListener("change", dessinerListeAtelierPC);
afficherAtelier();
