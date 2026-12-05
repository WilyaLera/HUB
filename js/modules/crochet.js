// =====================================================
// La page Crochet (maquette Crochet.dc.html, validée le 4 déc.)
//   K1 · l'accueil du crochet (onglet « Mon crochet » de la fiche du loisir)
//   K2 · un projet : le patron vidéo découpé en étapes + le compteur collant
//   K3 · « Je crochète » : le grand compteur plein écran
//   K4 · les carrés d'un projet patchwork + le plan d'assemblage
//   K5 · mes points
//   K6 · le lecteur YouTube, pour découper la vidéo en étapes
//
// Tout est rangé dans le tiroir « atelier », sur le loisir crochet :
//   loisir.points = [{ id, nom, abr, etat: envie|cours|ok, video, essais, note }]
//   loisir.pointDuMoment = id
//   projet.video = { url, id }            projet.moment = secondes (pour « Reprendre »)
//   projet.etapes[] gagnent { debut (secondes), rangs ("R14–17") }
//   projet.compteur = { nom: "Rangs", valeur }   projet.mailles = { total, valeur }
//   projet.carres = { couleurs: [{ id, nom, couleur, faits, total }], journal: [{ date, couleur }],
//                     plan: { dos: { cols, rangs, cases: [idCouleur] }, … } }
// =====================================================

const estCrochet = (loisir) => !!loisir && /crochet/i.test(loisir.nom);

const POINTS_DE_DEPART = [
  ["Maille en l'air", "ml", "○"],
  ["Maille coulée", "mc", "•"],
  ["Maille serrée", "ms", "×"],
  ["Cercle magique", "CM", "◎"],
  ["Augmentation", "aug", "V"],
  ["Diminution", "dim", "Λ"],
  ["Demi-bride", "db", "T"],
  ["Bride", "B", "Ŧ"],
  ["Granny square", "", "▦"],
];
const ETATS_POINT = {
  envie: { nom: "À apprendre", classe: "envie" },
  cours: { nom: "J'apprends", classe: "cours" },
  ok: { nom: "Je maîtrise", classe: "ok" },
};
const COULEURS_LAINE = [
  ["#7fbfa0", "Menthe"],
  ["#F4B9C8", "Rose"],
  ["#b9a6ee", "Lavande"],
  ["#F6EEDC", "Crème"],
  ["#F4C95D", "Moutarde"],
  ["#9FB4EE", "Bleu ciel"],
  ["#F6B69A", "Pêche"],
  ["#C9A27E", "Caramel"],
  ["#6B66A6", "Prune"],
  ["#FFFFFF", "Blanc"],
  ["#3A356E", "Nuit"],
  ["#A8D5C2", "Sauge"],
];
const PARTIES_VESTE = [
  ["dos", "Le dos"],
  ["devantG", "Devant gauche"],
  ["devantD", "Devant droit"],
  ["mancheG", "Manche gauche"],
  ["mancheD", "Manche droite"],
];

function loisirCrochet() {
  return loisirDe(loisirOuvert);
}
function pointsDe(loisir) {
  if (!loisir.points) {
    loisir.points = POINTS_DE_DEPART.map(([nom, abr, symbole]) => ({ id: String(nouvelId()) + abr + nom.length, nom, abr, symbole, etat: "envie", video: "", essais: 0, note: "" }));
  }
  return loisir.points;
}
function projetDe(loisir, id) {
  return (loisir.projets || []).find((p) => p.id === id) || null;
}
// Le projet du moment : le dernier touché parmi ceux qui ne sont pas finis
function projetDuMoment(loisir) {
  const enCours = (loisir.projets || []).filter((p) => !p.fini);
  return enCours.sort((a, b) => (b.touche || b.debut || "").localeCompare(a.touche || a.debut || ""))[0] || null;
}
function compteurDe(projet) {
  if (!projet.compteur) projet.compteur = { nom: "Rangs", valeur: 0 };
  return projet.compteur;
}
// L'étape en cours : la première qui n'est pas cochée
function etapeEnCours(projet) {
  return (projet.etapes || []).find((e) => !e.fait) || null;
}
// « R14–17 » → 17 (le dernier rang de l'étape)
function finDeLEtape(etape) {
  const n = String((etape && etape.rangs) || "").match(/\d+/g);
  return n ? Number(n[n.length - 1]) : 0;
}

// ---------- Le temps d'une vidéo ----------
function texteTempsVideo(secondes) {
  const s = Math.max(0, Math.round(secondes || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}
// « 12:40 », « 1:02:03 », « 760 » → secondes
function lireMoment(texte) {
  const t = String(texte || "").trim();
  if (!t) return null;
  const parts = t.split(/[:h'm]/).filter(Boolean).map(Number);
  if (parts.some(isNaN)) return null;
  return parts.reduce((total, n) => total * 60 + n, 0);
}
// L'identifiant d'une vidéo YouTube, quelle que soit la forme du lien
function idYoutube(lien) {
  const t = String(lien || "").trim();
  const m = t.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || t.match(/^([\w-]{11})$/);
  return m ? m[1] : "";
}
const lienYoutube = (id, secondes) => `https://www.youtube.com/watch?v=${id}${secondes ? `&t=${Math.round(secondes)}s` : ""}`;
const vignetteYoutube = (id) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

function sauverCrochet() {
  sauvegarderAtelier();
}

// =====================================================
// K1 · L'onglet « Mon crochet » dans la fiche du loisir
// =====================================================

const zoneAccueilCrochet = document.createElement("div");
zoneAccueilCrochet.id = "accueil-crochet";
zoneAccueilCrochet.hidden = true;
const ongletCrochet = document.createElement("button");
ongletCrochet.type = "button";
ongletCrochet.dataset.onglet = "crochet";
ongletCrochet.setAttribute("role", "tab");
ongletCrochet.textContent = "Mon crochet";
ongletCrochet.hidden = true;
ongletCrochet.addEventListener("click", () => choisirOngletLoisir("crochet"));
(function poserLOngletCrochet() {
  const barre = feuilleLoisir.querySelector(".onglets-loisir");
  if (!barre) return;
  barre.prepend(ongletCrochet);
  barre.after(zoneAccueilCrochet);
})();

const choisirOngletLoisirAvant = choisirOngletLoisir;
choisirOngletLoisir = function (code) {
  choisirOngletLoisirAvant(code);
  zoneAccueilCrochet.hidden = code !== "crochet";
};
const ouvrirFicheLoisirAvant = ouvrirFicheLoisir;
ouvrirFicheLoisir = function (id) {
  ouvrirFicheLoisirAvant(id);
  const loisir = loisirDe(id);
  if (estCrochet(loisir) && loisir.etape !== "envie" && loisir.etape !== "range") choisirOngletLoisir("crochet");
};
const afficherFicheLoisirAvant = afficherFicheLoisir;
afficherFicheLoisir = function () {
  afficherFicheLoisirAvant();
  const loisir = loisirDe(loisirOuvert);
  const crochet = estCrochet(loisir);
  ongletCrochet.hidden = !crochet;
  feuilleLoisir.classList.toggle("fiche-crochet", crochet);
  const ciel = document.querySelector("#loisir .ciel-ecran");
  if (ciel) {
    ciel.classList.toggle("ciel-crochet", crochet);
    if (crochet) ciel.style.background = "";
  }
  if (!crochet) {
    zoneAccueilCrochet.hidden = true;
    if (ongletLoisir === "crochet") choisirOngletLoisir("projets");
    return;
  }
  try {
    afficherAccueilCrochet(loisir);
  } catch (erreur) {
    console.error("Crochet :", erreur);
    zoneAccueilCrochet.replaceChildren();
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit");
    p.textContent = `Petit souci d'affichage (${erreur.message}). Les autres onglets marchent.`;
    zoneAccueilCrochet.appendChild(p);
  }
};

function creerTitreCrochet(texte, droite, action) {
  const ligne = document.createElement("div");
  ligne.classList.add("titre-crochet");
  const h = document.createElement("h2");
  h.textContent = texte;
  ligne.appendChild(h);
  if (droite) {
    const b = document.createElement(action ? "button" : "span");
    if (action) {
      b.type = "button";
      b.addEventListener("click", action);
    }
    b.classList.add("lien-titre-crochet");
    b.textContent = droite;
    ligne.appendChild(b);
  }
  return ligne;
}

function creerCompteurMini(projet, quandCaChange) {
  const c = compteurDe(projet);
  const boite = document.createElement("div");
  boite.classList.add("compteur-mini-crochet");
  const moins = document.createElement("button");
  moins.type = "button";
  moins.textContent = "−";
  moins.setAttribute("aria-label", "Un rang de moins");
  const centre = document.createElement("span");
  const petit = document.createElement("small");
  petit.textContent = "RANG";
  const valeur = document.createElement("b");
  valeur.textContent = c.valeur;
  centre.append(petit, valeur);
  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  plus.classList.add("plein");
  plus.setAttribute("aria-label", "Un rang de plus");
  const changer = (pas) => {
    changerRang(projet, pas);
    valeur.textContent = c.valeur;
    if (quandCaChange) quandCaChange();
  };
  moins.addEventListener("click", (e) => (e.stopPropagation(), changer(-1)));
  plus.addEventListener("click", (e) => (e.stopPropagation(), changer(1)));
  boite.append(moins, centre, plus);
  return boite;
}

// +1 / −1 rang : sur place (on tape vite), et l'étape se coche toute seule à son dernier rang
function changerRang(projet, pas) {
  const c = compteurDe(projet);
  const avant = c.valeur;
  c.valeur = Math.max(0, c.valeur + pas);
  projet.touche = new Date().toISOString();
  if (projet.mailles && pas > 0) projet.mailles.valeur = 0;
  const etape = etapeEnCours(projet);
  const fin = finDeLEtape(etape);
  if (pas > 0 && etape && fin && avant <= fin && c.valeur > fin) {
    etape.fait = true;
    montrerPetitMessage(`« ${etape.nom} » est finie ✦`);
  }
  sauverCrochet();
}

function afficherAccueilCrochet(loisir) {
  const zone = zoneAccueilCrochet;
  zone.replaceChildren();
  if (!loisir.projets) loisir.projets = [];
  const projet = projetDuMoment(loisir);

  // Le projet en cours
  if (projet) {
    const carte = document.createElement("div");
    carte.classList.add("carte", "carte-encours-crochet");
    const haut = document.createElement("button");
    haut.type = "button";
    haut.classList.add("haut-encours-crochet");
    haut.addEventListener("click", () => ouvrirProjetCrochet(projet.id));
    const photoId = photoDuProjet(loisir, projet);
    const vignette = document.createElement(photoId || !projet.video ? "span" : "img");
    vignette.classList.add("vignette-crochet");
    if (photoId) {
      const img = document.createElement("img");
      img.alt = "";
      afficherPhoto(img, photoId);
      vignette.appendChild(img);
    } else if (projet.video) {
      vignette.src = vignetteYoutube(projet.video.id);
      vignette.alt = "";
      vignette.addEventListener("error", () => vignette.removeAttribute("src"));
    }
    const texte = document.createElement("span");
    texte.classList.add("texte-encours-crochet");
    const etiquette = document.createElement("small");
    etiquette.textContent = "EN COURS";
    const nom = document.createElement("strong");
    nom.textContent = projet.nom;
    const detail = document.createElement("span");
    const etape = etapeEnCours(projet);
    detail.textContent = [etape ? etape.nom : "", `rang ${compteurDe(projet).valeur}`].filter(Boolean).join(" · ");
    texte.append(etiquette, nom, detail);
    haut.append(vignette, texte);
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-encours-crochet");
    ligne.append(haut, creerCompteurMini(projet, () => afficherAccueilCrochet(loisir)));
    const boutons = document.createElement("div");
    boutons.classList.add("boutons-crochet");
    const jeCrochete = document.createElement("button");
    jeCrochete.type = "button";
    jeCrochete.classList.add("bouton");
    jeCrochete.append(creerIcone("smartphone"), " Je crochète");
    jeCrochete.addEventListener("click", () => ouvrirJeCrochete(projet.id));
    boutons.appendChild(jeCrochete);
    if (projet.video) {
      const reprendre = document.createElement("button");
      reprendre.type = "button";
      reprendre.classList.add("bouton-doux");
      const quand = projet.moment || (etape && etape.debut) || 0;
      reprendre.append(creerIcone("youtube"), quand ? ` Reprendre à ${texteTempsVideo(quand)}` : " La vidéo");
      reprendre.addEventListener("click", () => ouvrirLecteur({ projetId: projet.id, depuis: quand }));
      boutons.appendChild(reprendre);
    }
    carte.append(ligne, boutons);
    zone.appendChild(carte);
  } else {
    const vide = document.createElement("div");
    vide.classList.add("carte", "carte-encours-crochet", "vide");
    const p = document.createElement("p");
    p.textContent = "Pas de projet en cours. Un petit lapin, une veste, un chouchou ?";
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton");
    b.textContent = "＋ Un projet";
    b.addEventListener("click", nouveauProjetCrochet);
    vide.append(p, b);
    zone.appendChild(vide);
  }

  // Les projets en carrés (la veste patchwork)
  (loisir.projets || [])
    .filter((p) => p.carres && !p.fini)
    .forEach((p) => {
      const { faits, total } = totalCarres(p);
      zone.appendChild(creerTitreCrochet(p.nom, `${faits} / ${total} carrés`));
      const carte = document.createElement("button");
      carte.type = "button";
      carte.classList.add("carte", "carte-carres-crochet");
      carte.addEventListener("click", () => ouvrirProjetCrochet(p.id, "carres"));
      const mini = document.createElement("span");
      mini.classList.add("mini-carres");
      const pastilles = [];
      p.carres.couleurs.forEach((c) => {
        for (let k = 0; k < c.total; k++) pastilles.push(k < c.faits ? c.couleur : "");
      });
      pastilles.sort((a, b) => Number(!a) - Number(!b));
      pastilles.slice(0, 40).forEach((c) => {
        const s = document.createElement("span");
        if (c) s.style.background = c;
        mini.appendChild(s);
      });
      const texte = document.createElement("span");
      texte.classList.add("texte-carres");
      const fort = document.createElement("b");
      fort.textContent = total - faits > 0 ? `Plus que ${total - faits} ✦` : "Tous les carrés sont faits ✦";
      const reste = p.carres.couleurs.filter((c) => c.total > c.faits).sort((a, b) => b.total - b.faits - (a.total - a.faits));
      const sous = document.createElement("span");
      sous.textContent = reste.length ? `dont ${reste.slice(0, 2).map((c) => `${c.total - c.faits} ${c.nom.toLowerCase()}`).join(" et ")}` : "Place à l'assemblage";
      texte.append(fort, sous);
      carte.append(mini, texte, creerIcone("chevron-right"));
      zone.appendChild(carte);
    });

  // Mes points
  const points = pointsDe(loisir);
  const maitrises = points.filter((p) => p.etat === "ok").length;
  zone.appendChild(creerTitreCrochet("Mes points", `${maitrises} / ${points.length} maîtrisés ›`, () => ouvrirPointsCrochet()));
  const pastilles = document.createElement("div");
  pastilles.classList.add("pastilles-points");
  [...points]
    .sort((a, b) => ["ok", "cours", "envie"].indexOf(a.etat) - ["ok", "cours", "envie"].indexOf(b.etat))
    .slice(0, 8)
    .forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("pastille-point", ETATS_POINT[p.etat].classe);
      b.textContent = `${p.etat === "ok" ? "✓ " : p.etat === "cours" ? "… " : ""}${p.nom}`;
      b.addEventListener("click", () => ouvrirPointsCrochet());
      pastilles.appendChild(b);
    });
  zone.appendChild(pastilles);

  // Mes projets
  zone.appendChild(creerTitreCrochet("Mes projets", "＋ Nouveau", nouveauProjetCrochet));
  const rangee = document.createElement("div");
  rangee.classList.add("rangee-projets-crochet");
  [...loisir.projets]
    .sort((a, b) => Number(Boolean(a.fini)) - Number(Boolean(b.fini)) || (b.touche || b.debut || "").localeCompare(a.touche || a.debut || ""))
    .forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("mini-projet-crochet");
      const image = document.createElement("span");
      image.classList.add("image-mini-projet");
      const idPhoto = photoDuProjet(loisir, p);
      if (idPhoto) {
        const img = document.createElement("img");
        img.alt = "";
        afficherPhoto(img, idPhoto);
        image.appendChild(img);
      } else if (p.video) {
        const img = document.createElement("img");
        img.alt = "";
        img.src = vignetteYoutube(p.video.id);
        img.addEventListener("error", () => img.remove());
        image.appendChild(img);
      }
      const nom = document.createElement("strong");
      nom.textContent = p.nom;
      const etat = document.createElement("small");
      etat.textContent = p.fini ? "fini ✦" : p.carres ? `${totalCarres(p).faits} carrés` : "en cours";
      b.append(image, nom, etat);
      b.addEventListener("click", () => ouvrirProjetCrochet(p.id));
      rangee.appendChild(b);
    });
  if (!loisir.projets.length) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit");
    p.textContent = "Tes projets arriveront ici, avec leur photo.";
    rangee.appendChild(p);
  }
  zone.appendChild(rangee);

  // Mes idées et liens utiles : un patron vu passer, une idée pour plus tard
  if (!Array.isArray(loisir.idees)) loisir.idees = [];
  zone.appendChild(creerTitreCrochet("Idées et liens utiles", "＋ Ajouter", () => modifierIdeeCrochet(loisir, null)));
  if (!loisir.idees.length) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit");
    p.textContent = "Un lien vers un patron, une chaîne YouTube, une idée de projet pour plus tard…";
    zone.appendChild(p);
  }
  const liste = document.createElement("div");
  liste.classList.add("idees-crochet");
  loisir.idees.forEach((idee) => {
    const carte = document.createElement("div");
    carte.classList.add("carte", "idee-crochet");
    const icone = document.createElement("span");
    icone.classList.add("icone-idee-crochet");
    icone.appendChild(creerIcone(idee.lien ? "link" : "lightbulb"));
    const texte = document.createElement("button");
    texte.type = "button";
    texte.classList.add("texte-idee-crochet");
    const fort = document.createElement("strong");
    fort.textContent = idee.texte || idee.lien;
    texte.appendChild(fort);
    if (idee.note) {
      const note = document.createElement("small");
      note.textContent = idee.note;
      texte.appendChild(note);
    }
    texte.addEventListener("click", () => modifierIdeeCrochet(loisir, idee));
    carte.append(icone, texte);
    if (idee.lien) {
      const ouvrir = document.createElement("a");
      ouvrir.href = idee.lien;
      ouvrir.target = "_blank";
      ouvrir.rel = "noopener";
      ouvrir.classList.add("ouvrir-idee-crochet");
      ouvrir.setAttribute("aria-label", `Ouvrir ${idee.texte || "le lien"}`);
      ouvrir.appendChild(creerIcone("external-link"));
      carte.appendChild(ouvrir);
    }
    liste.appendChild(carte);
  });
  zone.appendChild(liste);
}

function modifierIdeeCrochet(loisir, idee) {
  ouvrirEdition({
    titre: idee ? "Mon idée" : "Une idée ou un lien",
    champs: [
      { cle: "texte", nom: "L'idée (ex. : un sac en granny squares)", valeur: idee ? idee.texte : "" },
      { cle: "lien", nom: "Un lien (si tu en as un)", valeur: idee ? idee.lien : "" },
      { cle: "note", nom: "Une petite note", valeur: idee ? idee.note : "" },
    ],
    enregistrer: (v) => {
      if (!v.texte && !v.lien) return;
      const lien = v.lien && !/^https?:\/\//i.test(v.lien) ? `https://${v.lien}` : v.lien || "";
      const cible = idee || { id: String(nouvelId()), date: aujourdhuiEnTexte() };
      cible.texte = v.texte || "";
      cible.lien = lien;
      cible.note = v.note || "";
      if (!idee) loisir.idees.unshift(cible);
      sauverCrochet();
      afficherFicheLoisir();
    },
  });
  if (!idee) return;
  const zone = document.getElementById("modifier-champs");
  const projet = document.createElement("button");
  projet.type = "button";
  projet.classList.add("lien", "lien-petit");
  projet.textContent = "En faire un projet ✦";
  projet.addEventListener("click", () => {
    fermerEdition();
    const id = idYoutube(idee.lien);
    const nouveau = { id: String(nouvelId()), nom: idee.texte || "Nouveau projet", lien: id ? "" : idee.lien, photoId: "", debut: aujourdhuiEnTexte(), fini: "", etapes: [], compteur: { nom: "Rangs", valeur: 0 }, touche: new Date().toISOString() };
    if (id) nouveau.video = { url: idee.lien, id };
    if (!loisir.projets) loisir.projets = [];
    loisir.projets.push(nouveau);
    loisir.idees = loisir.idees.filter((x) => x !== idee);
    sauverCrochet();
    afficherFicheLoisir();
    montrerPetitMessage("C'est devenu un projet, bonne création ✦");
    ouvrirProjetCrochet(nouveau.id);
  });
  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.classList.add("lien", "lien-petit", "lien-danger");
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () => {
    fermerEdition();
    agirAvecAnnuler({ tiroir: atelier, message: "Idée retirée", action: () => (loisir.idees = loisir.idees.filter((x) => x !== idee)), apres: () => (sauverCrochet(), afficherFicheLoisir()) });
  });
  zone.append(projet, retirer);
}

function nouveauProjetCrochet() {
  ouvrirEdition({
    titre: "Un nouveau projet",
    champs: [
      { cle: "nom", nom: "Nom du projet", valeur: "" },
      { cle: "video", nom: "La vidéo YouTube du patron (si tu en as une)", valeur: "" },
      { cle: "carres", nom: "C'est un projet en carrés ?", type: "select", valeur: "non", options: [["non", "Non"], ["oui", "Oui (patchwork, granny squares…)"]] },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const loisir = loisirCrochet();
      if (!loisir) return;
      if (!loisir.projets) loisir.projets = [];
      const id = idYoutube(v.video);
      const projet = {
        id: String(nouvelId()),
        nom: v.nom,
        lien: id ? "" : v.video || "",
        photoId: "",
        debut: aujourdhuiEnTexte(),
        fini: "",
        etapes: [],
        compteur: { nom: "Rangs", valeur: 0 },
        touche: new Date().toISOString(),
      };
      if (id) projet.video = { url: v.video, id };
      if (v.carres === "oui") projet.carres = { couleurs: [], journal: [], plan: {} };
      loisir.projets.push(projet);
      sauverCrochet();
      afficherAtelier();
      afficherFicheLoisir();
      montrerPetitMessage("Nouveau projet, bonne création ✦");
      ouvrirProjetCrochet(projet.id, projet.carres ? "carres" : "patron");
    },
  });
}

// =====================================================
// K2 / K4 · La page d'un projet
// =====================================================

let projetCrochetOuvert = null;
let ongletProjetCrochet = "patron";

function ouvrirProjetCrochet(id, onglet) {
  projetCrochetOuvert = id;
  const loisir = loisirCrochet();
  const projet = loisir && projetDe(loisir, id);
  if (!projet) return;
  ongletProjetCrochet = onglet || (projet.carres && !projet.video && !(projet.etapes || []).length ? "carres" : "patron");
  afficherProjetCrochet();
  afficherEcran("crochet-projet");
}

function rafraichirProjetCrochet() {
  sauverCrochet();
  afficherProjetCrochet();
}

function afficherProjetCrochet() {
  const loisir = loisirCrochet();
  const projet = loisir && projetDe(loisir, projetCrochetOuvert);
  if (!projet) return;
  document.getElementById("crochet-projet-retour").textContent = loisir.nom;
  document.getElementById("crochet-projet-nom").textContent = projet.nom;
  const seances = loisir.essais.filter((e) => e.projetId === projet.id).length;
  document.getElementById("crochet-projet-resume").textContent = projet.fini
    ? `Fini le ${formaterDate(projet.fini, false)} ✦`
    : [`Commencé le ${formaterDate(projet.debut, false)}`, seances ? `${seances} séance${seances > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · ");
  const page = document.getElementById("crochet-projet-page");
  page.replaceChildren();

  const onglets = [
    ["patron", "Le patron"],
    ["carres", "Mes carrés"],
    ["fiche", "La fiche"],
  ];
  if (projet.carres) onglets.unshift(onglets.splice(1, 1)[0]);
  const barre = document.createElement("div");
  barre.classList.add("onglets-loisir", "onglets-crochet");
  barre.setAttribute("role", "tablist");
  onglets.forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.textContent = nom;
    b.classList.toggle("choisi", code === ongletProjetCrochet);
    b.setAttribute("aria-selected", code === ongletProjetCrochet);
    b.addEventListener("click", () => {
      ongletProjetCrochet = code;
      afficherProjetCrochet();
    });
    barre.appendChild(b);
  });
  page.appendChild(barre);

  if (ongletProjetCrochet === "patron") remplirPatronCrochet(page, loisir, projet);
  else if (ongletProjetCrochet === "carres") remplirCarresCrochet(page, projet);
  else {
    const carte = creerCarteProjet(loisir, projet);
    carte.classList.add("carte-projet-crochet");
    page.appendChild(carte);
  }
}

// La vignette de la vidéo, avec son petit bouton lecture
function creerVignetteVideo(id, texte, duree, quand) {
  const b = document.createElement("button");
  b.type = "button";
  b.classList.add("vignette-video");
  b.setAttribute("aria-label", "Lire la vidéo");
  const img = document.createElement("img");
  img.alt = "";
  img.src = vignetteYoutube(id);
  img.addEventListener("error", () => img.remove());
  const play = document.createElement("span");
  play.classList.add("play-video");
  play.appendChild(creerIcone("play"));
  b.append(img, play);
  if (texte) {
    const t = document.createElement("span");
    t.classList.add("etiquette-video", "gauche");
    t.textContent = texte;
    b.appendChild(t);
  }
  if (duree) {
    const d = document.createElement("span");
    d.classList.add("etiquette-video", "droite");
    d.textContent = duree;
    b.appendChild(d);
  }
  b.addEventListener("click", quand);
  return b;
}

function remplirPatronCrochet(page, loisir, projet) {
  if (!projet.etapes) projet.etapes = [];
  // La vidéo du patron
  if (projet.video) {
    page.appendChild(
      creerVignetteVideo(projet.video.id, projet.moment ? `Reprendre à ${texteTempsVideo(projet.moment)}` : "", projet.video.duree ? texteTempsVideo(projet.video.duree) : "", () =>
        ouvrirLecteur({ projetId: projet.id, depuis: projet.moment || 0 }),
      ),
    );
    const outils = document.createElement("div");
    outils.classList.add("outils-video-crochet");
    const decouper = document.createElement("button");
    decouper.type = "button";
    decouper.classList.add("bouton-doux");
    decouper.append(creerIcone("scissors"), " Découper en étapes");
    decouper.addEventListener("click", () => ouvrirLecteur({ projetId: projet.id, depuis: projet.moment || 0, decouper: true }));
    const changer = document.createElement("button");
    changer.type = "button";
    changer.classList.add("lien", "lien-petit");
    changer.textContent = "changer la vidéo";
    changer.addEventListener("click", () => demanderVideo(projet));
    outils.append(decouper, changer);
    page.appendChild(outils);
  } else {
    const ajouter = document.createElement("button");
    ajouter.type = "button";
    ajouter.classList.add("carte", "ajout-video-crochet");
    ajouter.append(creerIcone("youtube"), "Ajouter la vidéo du patron");
    const sous = document.createElement("small");
    sous.textContent = "Colle le lien YouTube : tu pourras la découper en étapes.";
    ajouter.appendChild(sous);
    ajouter.addEventListener("click", () => demanderVideo(projet));
    page.appendChild(ajouter);
    if (projet.lien) {
      const lien = document.createElement("a");
      lien.href = projet.lien;
      lien.target = "_blank";
      lien.rel = "noopener";
      lien.classList.add("lien-projet");
      lien.textContent = "Mon patron (lien)";
      page.appendChild(lien);
    }
  }

  // Les étapes
  const liste = document.createElement("div");
  liste.classList.add("etapes-crochet");
  const enCours = etapeEnCours(projet);
  projet.etapes.forEach((etape) => {
    const ligne = document.createElement("div");
    ligne.classList.add("etape-crochet");
    ligne.classList.toggle("faite", !!etape.fait);
    ligne.classList.toggle("en-cours", etape === enCours && !projet.fini);
    const caseE = document.createElement("button");
    caseE.type = "button";
    caseE.classList.add("case-etape-crochet");
    caseE.setAttribute("aria-pressed", !!etape.fait);
    caseE.setAttribute("aria-label", `${etape.nom || "Étape"} : ${etape.fait ? "faite" : "à faire"}`);
    if (etape.fait) caseE.appendChild(creerIcone("check"));
    caseE.addEventListener("click", () => {
      etape.fait = !etape.fait;
      if (etape.fait) montrerPetitMessage("Une étape de plus ✦");
      rafraichirProjetCrochet();
    });
    const texte = document.createElement("button");
    texte.type = "button";
    texte.classList.add("texte-etape-crochet");
    const nom = document.createElement("span");
    nom.classList.add("nom-etape-crochet");
    nom.textContent = etape.nom || "Étape sans nom";
    texte.appendChild(nom);
    if (etape === enCours && !projet.fini) {
      const sous = document.createElement("small");
      sous.textContent = [`rang ${compteurDe(projet).valeur}`, etape.rangs].filter(Boolean).join(" · ");
      texte.appendChild(sous);
    } else if (etape.rangs) {
      const r = document.createElement("small");
      r.classList.add("rangs-etape");
      r.textContent = etape.rangs;
      texte.appendChild(r);
    }
    texte.addEventListener("click", () => modifierEtapeCrochet(projet, etape));
    ligne.append(caseE, texte);
    if (projet.video && etape.debut !== undefined && etape.debut !== null) {
      const moment = document.createElement("button");
      moment.type = "button";
      moment.classList.add("moment-etape");
      moment.append(creerIcone("play"), texteTempsVideo(etape.debut));
      moment.setAttribute("aria-label", `Voir la vidéo à ${texteTempsVideo(etape.debut)}`);
      moment.addEventListener("click", () => ouvrirLecteur({ projetId: projet.id, depuis: etape.debut }));
      ligne.appendChild(moment);
    }
    liste.appendChild(ligne);
  });
  page.appendChild(liste);
  if (projet.video && projet.etapes.some((e) => e.debut !== undefined && e.debut !== null)) {
    const astuce = document.createElement("p");
    astuce.classList.add("sous-titre", "petit", "centre");
    astuce.textContent = "▶ ouvre la vidéo pile au bon moment";
    page.appendChild(astuce);
  }
  const ajout = document.createElement("button");
  ajout.type = "button";
  ajout.classList.add("bouton-doux", "ajout-etape-crochet");
  ajout.textContent = "＋ Une étape";
  ajout.addEventListener("click", () => modifierEtapeCrochet(projet, null));
  page.appendChild(ajout);

  // Le compteur collant
  if (!projet.fini) page.appendChild(creerBarreRang(projet));
}

function demanderVideo(projet) {
  ouvrirEdition({
    titre: "La vidéo du patron",
    champs: [{ cle: "url", nom: "Le lien YouTube", valeur: projet.video ? projet.video.url : "" }],
    enregistrer: (v) => {
      if (!v.url) {
        delete projet.video;
        return rafraichirProjetCrochet();
      }
      const id = idYoutube(v.url);
      if (!id) return montrerPetitMessage("Ce lien ne ressemble pas à une vidéo YouTube");
      projet.video = { url: v.url, id };
      projet.moment = 0;
      rafraichirProjetCrochet();
    },
  });
}

function modifierEtapeCrochet(projet, etape) {
  ouvrirEdition({
    titre: etape ? "L'étape" : "Une nouvelle étape",
    champs: [
      { cle: "nom", nom: "Nom (ex. : la tête, les oreilles ×2)", valeur: etape ? etape.nom : "" },
      { cle: "rangs", nom: "Ses rangs (ex. : R14–17), si tu veux", valeur: etape ? etape.rangs || "" : "" },
      ...(projet.video ? [{ cle: "debut", nom: "Le moment dans la vidéo (ex. : 12:40)", valeur: etape && etape.debut != null ? texteTempsVideo(etape.debut) : "" }] : []),
    ],
    enregistrer: (v) => {
      const cible = etape || { id: String(nouvelId()), nom: "", fait: false };
      cible.nom = v.nom || cible.nom || "Étape";
      cible.rangs = v.rangs || "";
      if ("debut" in v) cible.debut = lireMoment(v.debut);
      if (!etape) projet.etapes.push(cible);
      trierEtapes(projet);
      rafraichirProjetCrochet();
    },
  });
}
// Les étapes avec un moment se rangent dans l'ordre de la vidéo
function trierEtapes(projet) {
  if (!projet.etapes.every((e) => e.debut != null)) return;
  projet.etapes.sort((a, b) => a.debut - b.debut);
}

function creerBarreRang(projet) {
  const c = compteurDe(projet);
  const barre = document.createElement("div");
  barre.classList.add("barre-rang-crochet");
  const moins = document.createElement("button");
  moins.type = "button";
  moins.classList.add("moins-rang");
  moins.textContent = "−";
  moins.setAttribute("aria-label", "Un rang de moins");
  const centre = document.createElement("button");
  centre.type = "button";
  centre.classList.add("centre-rang");
  centre.setAttribute("aria-label", "Je crochète : le grand compteur");
  const petit = document.createElement("small");
  petit.textContent = "RANG EN COURS";
  const valeur = document.createElement("strong");
  const sur = document.createElement("span");
  const dessiner = () => {
    valeur.textContent = c.valeur;
    const fin = finDeLEtape(etapeEnCours(projet));
    sur.textContent = fin ? ` / ${fin}` : "";
  };
  dessiner();
  const ligneValeur = document.createElement("span");
  ligneValeur.append(valeur, sur);
  centre.append(petit, ligneValeur);
  centre.addEventListener("click", () => ouvrirJeCrochete(projet.id));
  const fini = document.createElement("button");
  fini.type = "button";
  fini.classList.add("rang-fini");
  fini.append("Rang fini ", creerIcone("check"));
  moins.addEventListener("click", () => {
    changerRang(projet, -1);
    afficherProjetCrochet();
  });
  fini.addEventListener("click", () => {
    changerRang(projet, 1);
    afficherProjetCrochet();
  });
  barre.append(moins, centre, fini);
  return barre;
}

// ---------- K4 · Les carrés ----------

function totalCarres(projet) {
  const couleurs = (projet.carres && projet.carres.couleurs) || [];
  return { faits: couleurs.reduce((t, c) => t + (c.faits || 0), 0), total: couleurs.reduce((t, c) => t + (c.total || 0), 0) };
}

function creerAnneauCarres(pc) {
  const r = 26;
  const L = 2 * Math.PI * r;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.classList.add("anneau-carres");
  svg.innerHTML = `<circle cx="32" cy="32" r="${r}" fill="#fff" stroke="#EAF5EF" stroke-width="6"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#7fbfa0" stroke-width="6" stroke-linecap="round" stroke-dasharray="${((L * pc) / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="36" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">${pc}%</text>`;
  return svg;
}

function remplirCarresCrochet(page, projet) {
  if (!projet.carres) {
    const carte = document.createElement("div");
    carte.classList.add("carte", "carte-sans-carres");
    const p = document.createElement("p");
    p.textContent = "Pour les projets en carrés (patchwork, granny squares) : compte tes carrés par couleur et dessine ton plan d'assemblage.";
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton");
    b.textContent = "Mon projet est en carrés";
    b.addEventListener("click", () => {
      projet.carres = { couleurs: [], journal: [], plan: {} };
      rafraichirProjetCrochet();
    });
    carte.append(p, b);
    page.appendChild(carte);
    return;
  }
  const carres = projet.carres;
  if (!carres.journal) carres.journal = [];
  if (!carres.plan) carres.plan = {};
  const { faits, total } = totalCarres(projet);

  // Le résumé
  const resume = document.createElement("div");
  resume.classList.add("resume-carres");
  resume.appendChild(creerAnneauCarres(total ? Math.round((faits / total) * 100) : 0));
  const texte = document.createElement("div");
  const fort = document.createElement("b");
  fort.textContent = `${faits} carré${faits > 1 ? "s" : ""} sur ${total}`;
  const mois = aujourdhuiEnTexte().slice(0, 7);
  const ceMois = carres.journal.filter((j) => j.date.startsWith(mois)).length;
  const parJour = {};
  carres.journal.forEach((j) => (parJour[j.date] = (parJour[j.date] || 0) + 1));
  const record = Math.max(0, ...Object.values(parJour));
  const sous = document.createElement("span");
  sous.textContent = [`Ce mois-ci : ${ceMois}`, record > 1 ? `ton record : ${record} en un jour` : ""].filter(Boolean).join(" · ");
  texte.append(fort, sous);
  resume.appendChild(texte);
  page.appendChild(resume);

  // Par couleur
  const carte = document.createElement("div");
  carte.classList.add("carte", "couleurs-carres");
  const etiquette = document.createElement("p");
  etiquette.classList.add("etiquette");
  etiquette.textContent = "Par couleur · touche + quand un carré est fini";
  carte.appendChild(etiquette);
  carres.couleurs.forEach((c) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-couleur-carres");
    const pastille = document.createElement("button");
    pastille.type = "button";
    pastille.classList.add("pastille-couleur-carres");
    pastille.style.background = c.couleur;
    pastille.setAttribute("aria-label", `Modifier ${c.nom}`);
    pastille.addEventListener("click", () => modifierCouleurCarres(projet, c));
    const nom = document.createElement("button");
    nom.type = "button";
    nom.classList.add("nom-couleur-carres");
    nom.textContent = c.nom;
    nom.addEventListener("click", () => modifierCouleurCarres(projet, c));
    const jauge = document.createElement("span");
    jauge.classList.add("jauge-carres");
    const plein = document.createElement("span");
    plein.style.width = `${c.total ? Math.min(100, (c.faits / c.total) * 100) : 0}%`;
    plein.style.background = c.couleur;
    jauge.appendChild(plein);
    const compte = document.createElement("b");
    compte.textContent = `${c.faits}/${c.total}`;
    const moins = document.createElement("button");
    moins.type = "button";
    moins.classList.add("moins-carre");
    moins.textContent = "−";
    moins.setAttribute("aria-label", `Un carré ${c.nom} de moins`);
    moins.addEventListener("click", () => {
      if (!c.faits) return;
      c.faits -= 1;
      const i = carres.journal.map((j) => j.couleur).lastIndexOf(c.id);
      if (i >= 0) carres.journal.splice(i, 1);
      rafraichirProjetCrochet();
    });
    const plus = document.createElement("button");
    plus.type = "button";
    plus.classList.add("plus-carre");
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Un carré ${c.nom} de plus`);
    plus.addEventListener("click", () => {
      c.faits = (c.faits || 0) + 1;
      if (c.faits > c.total) c.total = c.faits;
      carres.journal.push({ date: aujourdhuiEnTexte(), couleur: c.id });
      projet.touche = new Date().toISOString();
      const t = totalCarres(projet);
      montrerPetitMessage(t.faits === t.total ? "Tous les carrés sont faits, bravo 🌟" : `Un carré de plus ✦ (${t.faits}/${t.total})`);
      rafraichirProjetCrochet();
    });
    ligne.append(pastille, nom, jauge, compte, moins, plus);
    carte.appendChild(ligne);
  });
  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.classList.add("lien", "lien-petit");
  ajouter.textContent = "＋ Une couleur";
  ajouter.addEventListener("click", () => modifierCouleurCarres(projet, null));
  carte.appendChild(ajouter);
  page.appendChild(carte);

  // Le plan d'assemblage
  if (carres.couleurs.length) remplirPlanCarres(page, projet);
}

function modifierCouleurCarres(projet, couleur) {
  const carres = projet.carres;
  const libre = COULEURS_LAINE.find(([c]) => !carres.couleurs.some((x) => x.couleur === c)) || COULEURS_LAINE[0];
  ouvrirEdition({
    titre: couleur ? couleur.nom : "Une couleur de laine",
    champs: [
      { cle: "couleur", nom: "La couleur", type: "select", valeur: couleur ? couleur.couleur : libre[0], options: COULEURS_LAINE.map(([c, n]) => [c, n]) },
      { cle: "nom", nom: "Son nom (ex. : rose poudré)", valeur: couleur ? couleur.nom : "" },
      { cle: "total", nom: "Combien de carrés en tout ?", type: "number", valeur: couleur ? couleur.total : 8 },
      { cle: "faits", nom: "Déjà faits", type: "number", valeur: couleur ? couleur.faits : 0 },
    ],
    enregistrer: (v) => {
      const cible = couleur || { id: String(nouvelId()), faits: 0 };
      cible.couleur = v.couleur || cible.couleur;
      cible.nom = v.nom || (COULEURS_LAINE.find(([c]) => c === cible.couleur) || [, "Couleur"])[1];
      cible.total = Math.max(0, Math.round(Number(v.total) || 0));
      cible.faits = Math.max(0, Math.round(Number(v.faits) || 0));
      if (cible.faits > cible.total) cible.total = cible.faits;
      if (!couleur) carres.couleurs.push(cible);
      rafraichirProjetCrochet();
    },
  });
  // Retirer une couleur : depuis la même fenêtre, avec Annuler
  if (couleur) {
    const zone = document.getElementById("modifier-champs");
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("lien", "lien-petit", "lien-danger");
    retirer.textContent = "Retirer cette couleur";
    retirer.addEventListener("click", () => {
      fermerEdition();
      agirAvecAnnuler({
        tiroir: atelier,
        message: `${couleur.nom} retirée`,
        action: () => {
          carres.couleurs = carres.couleurs.filter((c) => c !== couleur);
          Object.values(carres.plan).forEach((partie) => (partie.cases = partie.cases.map((x) => (x === couleur.id ? "" : x))));
        },
        apres: rafraichirProjetCrochet,
      });
    });
    zone.appendChild(retirer);
  }
}

let partieCarres = "dos";
function remplirPlanCarres(page, projet) {
  const carres = projet.carres;
  const titre = document.createElement("div");
  titre.classList.add("titre-crochet");
  const h = document.createElement("h2");
  h.textContent = "Mon plan d'assemblage";
  const choix = document.createElement("select");
  choix.classList.add("choix-partie-carres");
  choix.setAttribute("aria-label", "La partie à dessiner");
  PARTIES_VESTE.forEach(([code, nom]) => {
    const o = document.createElement("option");
    o.value = code;
    o.textContent = nom + (carres.plan[code] ? "" : " (vide)");
    choix.appendChild(o);
  });
  choix.value = partieCarres;
  choix.addEventListener("change", () => {
    partieCarres = choix.value;
    afficherProjetCrochet();
  });
  titre.append(h, choix);
  page.appendChild(titre);

  const partie = carres.plan[partieCarres];
  if (!partie) {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("bouton-doux", "ajout-partie-carres");
    b.textContent = "＋ Dessiner cette partie";
    b.addEventListener("click", () => tailleDePartie(projet, partieCarres));
    page.appendChild(b);
    return;
  }
  // Les carrés finis se remplissent tout seuls, couleur par couleur, dans l'ordre des parties
  const restants = {};
  carres.couleurs.forEach((c) => (restants[c.id] = c.faits || 0));
  const remplis = {};
  PARTIES_VESTE.forEach(([code]) => {
    const p = carres.plan[code];
    if (!p) return;
    remplis[code] = p.cases.map((id) => {
      if (id && restants[id] > 0) {
        restants[id] -= 1;
        return true;
      }
      return false;
    });
  });
  const grille = document.createElement("div");
  grille.classList.add("plan-carres");
  grille.style.setProperty("--cols", partie.cols);
  partie.cases.forEach((id, i) => {
    const couleur = carres.couleurs.find((c) => c.id === id);
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("case-plan");
    b.classList.toggle("remplie", !!(couleur && remplis[partieCarres][i]));
    if (couleur) b.style.setProperty("--couleur", couleur.couleur);
    b.setAttribute("aria-label", `Case ${i + 1} : ${couleur ? couleur.nom : "sans couleur"}`);
    // Toucher une case : la couleur suivante (puis vide)
    b.addEventListener("click", () => {
      const ids = ["", ...carres.couleurs.map((c) => c.id)];
      partie.cases[i] = ids[(ids.indexOf(id) + 1) % ids.length];
      rafraichirProjetCrochet();
    });
    grille.appendChild(b);
  });
  page.appendChild(grille);
  const aide = document.createElement("p");
  aide.classList.add("sous-titre", "petit");
  aide.textContent = "Touche une case pour changer sa couleur · les carrés finis se remplissent tout seuls";
  const taille = document.createElement("button");
  taille.type = "button";
  taille.classList.add("lien", "lien-petit");
  taille.textContent = `${partie.cols} × ${partie.rangs} carrés · changer`;
  taille.addEventListener("click", () => tailleDePartie(projet, partieCarres));
  page.append(aide, taille);
}

function tailleDePartie(projet, code) {
  const partie = projet.carres.plan[code];
  ouvrirEdition({
    titre: (PARTIES_VESTE.find(([c]) => c === code) || [, "La partie"])[1],
    champs: [
      { cle: "cols", nom: "Carrés en largeur", type: "number", valeur: partie ? partie.cols : 6 },
      { cle: "rangs", nom: "Carrés en hauteur", type: "number", valeur: partie ? partie.rangs : 6 },
    ],
    enregistrer: (v) => {
      const cols = Math.min(20, Math.max(1, Math.round(Number(v.cols) || 1)));
      const rangs = Math.min(30, Math.max(1, Math.round(Number(v.rangs) || 1)));
      const avant = partie ? partie.cases : [];
      const ancienCols = partie ? partie.cols : cols;
      const cases = [];
      for (let r = 0; r < rangs; r++) for (let c = 0; c < cols; c++) cases.push(c < ancienCols ? avant[r * ancienCols + c] || "" : "");
      projet.carres.plan[code] = { cols, rangs, cases };
      rafraichirProjetCrochet();
    },
  });
}

// =====================================================
// K3 · Je crochète : le grand compteur
// =====================================================

let verrouCrochet = null;
async function garderLEcranCrochet() {
  try {
    if ("wakeLock" in navigator) verrouCrochet = await navigator.wakeLock.request("screen");
  } catch (e) {
    verrouCrochet = null; // pas grave : l'écran s'éteindra comme d'habitude
  }
}
function lacherLEcranCrochet() {
  if (verrouCrochet) verrouCrochet.release().catch(() => {});
  verrouCrochet = null;
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && document.getElementById("je-crochete")) garderLEcranCrochet();
});

function ouvrirJeCrochete(projetId) {
  const loisir = loisirCrochet();
  const projet = loisir && projetDe(loisir, projetId);
  if (!projet) return;
  fermerJeCrochete();
  const ecran = document.createElement("div");
  ecran.id = "je-crochete";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-label", `Je crochète : ${projet.nom}`);
  document.body.appendChild(ecran);
  document.body.classList.add("sans-defilement");
  garderLEcranCrochet();
  dessinerJeCrochete(projet);
}

function fermerJeCrochete() {
  const ecran = document.getElementById("je-crochete");
  if (!ecran) return;
  ecran.remove();
  document.body.classList.remove("sans-defilement");
  lacherLEcranCrochet();
  if (document.getElementById("crochet-projet").classList.contains("actif")) afficherProjetCrochet();
  if (ficheLoisirOuverte()) afficherFicheLoisir();
}

function dessinerJeCrochete(projet) {
  const ecran = document.getElementById("je-crochete");
  if (!ecran) return;
  ecran.replaceChildren();
  const c = compteurDe(projet);
  const etape = etapeEnCours(projet);
  const fin = finDeLEtape(etape);

  const haut = document.createElement("div");
  haut.classList.add("haut-je-crochete");
  const retour = document.createElement("button");
  retour.type = "button";
  retour.classList.add("retour-je-crochete");
  retour.append(creerIcone("chevron-left"), projet.nom);
  retour.addEventListener("click", fermerJeCrochete);
  const allume = document.createElement("span");
  allume.append(creerIcone("smartphone"), verrouCrochet || "wakeLock" in navigator ? " l'écran reste allumé" : "");
  haut.append(retour, allume);

  const consigne = document.createElement("div");
  consigne.classList.add("consigne-je-crochete");
  const titreE = document.createElement("small");
  titreE.textContent = etape ? `${etape.nom}${etape.rangs ? ` · ${etape.rangs}` : ""}`.toUpperCase() : projet.nom.toUpperCase();
  consigne.appendChild(titreE);
  const note = document.createElement("button");
  note.type = "button";
  note.classList.add("note-je-crochete");
  note.textContent = (etape && etape.note) || "Touche ici pour noter le rang à faire (ex. : 3 ms, dim ×6)";
  note.classList.toggle("vide", !(etape && etape.note));
  note.addEventListener("click", () => {
    if (!etape) return modifierEtapeCrochet(projet, null);
    ouvrirEdition({
      titre: "Le rang à faire",
      champs: [{ cle: "note", nom: "Ce que dit le patron", valeur: etape.note || "" }],
      enregistrer: (v) => {
        etape.note = v.note;
        sauverCrochet();
        dessinerJeCrochete(projet);
      },
    });
  });
  consigne.appendChild(note);
  if (projet.video && etape && etape.debut != null) {
    const revoir = document.createElement("button");
    revoir.type = "button";
    revoir.classList.add("revoir-je-crochete");
    revoir.append(creerIcone("play"), ` revoir ce passage (${texteTempsVideo(etape.debut)})`);
    revoir.addEventListener("click", () => ouvrirLecteur({ projetId: projet.id, depuis: etape.debut, auDessus: true }));
    consigne.appendChild(revoir);
  }

  // La grande zone : on touche n'importe où pour +1 rang
  const grand = document.createElement("button");
  grand.type = "button";
  grand.classList.add("grand-compteur");
  grand.setAttribute("aria-label", `Rang ${c.valeur}. Toucher pour un rang de plus`);
  const petit = document.createElement("small");
  petit.textContent = "RANG";
  const chiffre = document.createElement("strong");
  chiffre.textContent = c.valeur;
  const sous = document.createElement("span");
  sous.textContent = `${fin ? `sur ${fin} · ` : ""}touche n'importe où pour +1`;
  grand.append(petit, chiffre, sous);
  const plusUn = () => {
    if (navigator.vibrate) navigator.vibrate(15);
    changerRang(projet, 1);
    dessinerJeCrochete(projet);
  };
  grand.addEventListener("click", plusUn);

  // Les mailles (en option)
  const mailles = document.createElement("div");
  mailles.classList.add("mailles-je-crochete");
  if (projet.mailles && projet.mailles.total) {
    const m = projet.mailles;
    const tete = document.createElement("div");
    tete.classList.add("tete-mailles");
    const t1 = document.createElement("span");
    t1.textContent = "MAILLES DU RANG";
    const t2 = document.createElement("button");
    t2.type = "button";
    t2.textContent = `${m.valeur} / ${m.total}`;
    t2.addEventListener("click", () => reglerMailles(projet));
    tete.append(t1, t2);
    mailles.appendChild(tete);
    if (m.total <= 60) {
      const points = document.createElement("div");
      points.classList.add("points-mailles");
      for (let i = 0; i < m.total; i++) {
        const p = document.createElement("span");
        p.classList.toggle("faite", i < m.valeur);
        p.classList.toggle("prochaine", i === m.valeur);
        points.appendChild(p);
      }
      mailles.appendChild(points);
    }
  } else {
    const activer = document.createElement("button");
    activer.type = "button";
    activer.classList.add("activer-mailles");
    activer.textContent = "Compter aussi les mailles du rang";
    activer.addEventListener("click", () => reglerMailles(projet));
    mailles.appendChild(activer);
  }

  const bas = document.createElement("div");
  bas.classList.add("bas-je-crochete");
  const moins = document.createElement("button");
  moins.type = "button";
  moins.classList.add("moins-je-crochete");
  moins.textContent = "−";
  moins.setAttribute("aria-label", "Un rang de moins");
  moins.addEventListener("click", () => {
    changerRang(projet, -1);
    dessinerJeCrochete(projet);
  });
  bas.appendChild(moins);
  if (projet.mailles && projet.mailles.total) {
    const maille = document.createElement("button");
    maille.type = "button";
    maille.classList.add("maille-je-crochete");
    maille.textContent = "+1 maille";
    maille.addEventListener("click", () => {
      const m = projet.mailles;
      if (navigator.vibrate) navigator.vibrate(8);
      m.valeur = Math.min(m.total, m.valeur + 1);
      sauverCrochet();
      if (m.valeur === m.total) montrerPetitMessage("Rang complet ✦ Touche « Rang fini »");
      dessinerJeCrochete(projet);
    });
    bas.appendChild(maille);
  }
  const fini = document.createElement("button");
  fini.type = "button";
  fini.classList.add("fini-je-crochete");
  fini.append("Rang fini ", creerIcone("check"));
  fini.addEventListener("click", plusUn);
  bas.appendChild(fini);

  ecran.append(haut, consigne, grand, mailles, bas);
  if (window.lucide) lucide.createIcons();
}

function reglerMailles(projet) {
  ouvrirEdition({
    titre: "Les mailles du rang",
    champs: [{ cle: "total", nom: "Combien de mailles dans ce rang ? (vide = ne plus compter)", type: "number", valeur: projet.mailles ? projet.mailles.total : "" }],
    enregistrer: (v) => {
      const n = Math.round(Number(v.total) || 0);
      projet.mailles = n > 0 ? { total: Math.min(400, n), valeur: projet.mailles ? Math.min(projet.mailles.valeur, n) : 0 } : null;
      sauverCrochet();
      dessinerJeCrochete(projet);
    },
  });
}

// =====================================================
// K5 · Mes points
// =====================================================

let filtrePoints = "tous";

function ouvrirPointsCrochet() {
  afficherPointsCrochet();
  afficherEcran("crochet-points");
}

function afficherPointsCrochet() {
  const loisir = loisirCrochet();
  if (!loisir) return;
  const points = pointsDe(loisir);
  const ok = points.filter((p) => p.etat === "ok").length;
  const cours = points.filter((p) => p.etat === "cours").length;
  document.getElementById("crochet-points-resume").textContent = `${ok} maîtrisé${ok > 1 ? "s" : ""}${cours ? ` · ${cours} en cours` : ""}`;
  const page = document.getElementById("crochet-points-page");
  page.replaceChildren();

  // Le point du moment : celui choisi, sinon le premier que j'apprends
  const duMoment = points.find((p) => p.id === loisir.pointDuMoment && p.etat !== "ok") || points.find((p) => p.etat === "cours");
  if (duMoment) {
    const carte = document.createElement("div");
    carte.classList.add("carte", "point-du-moment");
    const id = idYoutube(duMoment.video);
    if (id) carte.appendChild(creerVignetteVideo(id, "", "", () => ouvrirLecteur({ video: id, titre: duMoment.nom })));
    const texte = document.createElement("div");
    texte.classList.add("texte-point-moment");
    const e = document.createElement("small");
    e.textContent = "LE POINT DU MOMENT";
    const nom = document.createElement("strong");
    nom.textContent = duMoment.nom;
    const essais = document.createElement("span");
    const n = duMoment.essais || 0;
    essais.textContent = `Pratiqué ${n} fois ${"●".repeat(Math.min(5, n))}${"○".repeat(Math.max(0, 5 - n))}`;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.classList.add("bouton-doux");
    plus.textContent = "＋1 essai";
    plus.addEventListener("click", () => {
      duMoment.essais = n + 1;
      sauverCrochet();
      montrerPetitMessage(duMoment.essais >= 5 ? "Tu le maîtrises peut-être déjà ? ✦" : "Un essai de plus ✦");
      afficherPointsCrochet();
    });
    texte.append(e, nom, essais, plus);
    carte.appendChild(texte);
    page.appendChild(carte);
  }

  // Les filtres
  const filtres = document.createElement("div");
  filtres.classList.add("filtres-points");
  [
    ["tous", `Tous ${points.length}`],
    ["cours", `J'apprends ${cours}`],
    ["envie", `À apprendre ${points.filter((p) => p.etat === "envie").length}`],
    ["ok", `Je maîtrise ${ok}`],
  ].forEach(([code, nom]) =>
    filtres.appendChild(
      creerPastilleChoix(nom, filtrePoints === code, () => {
        filtrePoints = code;
        afficherPointsCrochet();
      }),
    ),
  );
  page.appendChild(filtres);

  points
    .filter((p) => filtrePoints === "tous" || p.etat === filtrePoints)
    .forEach((p) => {
      const carte = document.createElement("div");
      carte.classList.add("carte", "carte-point", ETATS_POINT[p.etat].classe);
      const symbole = document.createElement("span");
      symbole.classList.add("symbole-point");
      symbole.textContent = p.symbole || p.nom.charAt(0);
      const texte = document.createElement("button");
      texte.type = "button";
      texte.classList.add("texte-point");
      const nom = document.createElement("strong");
      nom.textContent = p.nom;
      if (p.abr) {
        const abr = document.createElement("span");
        abr.classList.add("abr-point");
        abr.textContent = ` ${p.abr}`;
        nom.appendChild(abr);
      }
      const sous = document.createElement("small");
      const id = idYoutube(p.video);
      sous.textContent = [id ? "▶ ma vidéo" : p.video ? "mon tuto (lien)" : "＋ une vidéo", p.essais ? `${p.essais} essai${p.essais > 1 ? "s" : ""}` : "", p.note].filter(Boolean).join(" · ");
      texte.append(nom, sous);
      texte.addEventListener("click", () => modifierPoint(loisir, p));
      const etat = document.createElement("button");
      etat.type = "button";
      etat.classList.add("etat-point", ETATS_POINT[p.etat].classe);
      etat.textContent = ETATS_POINT[p.etat].nom;
      etat.setAttribute("aria-label", `${p.nom} : ${ETATS_POINT[p.etat].nom}. Toucher pour changer`);
      // Toucher l'état : à apprendre → j'apprends → je maîtrise
      etat.addEventListener("click", () => {
        p.etat = { envie: "cours", cours: "ok", ok: "envie" }[p.etat];
        if (p.etat === "ok") montrerPetitMessage(`${p.nom} : maîtrisé, bravo 🌟`);
        if (p.etat === "cours" && !points.some((x) => x.id === loisir.pointDuMoment && x.etat === "cours")) loisir.pointDuMoment = p.id;
        sauverCrochet();
        afficherPointsCrochet();
      });
      carte.append(symbole, texte);
      if (id) {
        const voir = document.createElement("button");
        voir.type = "button";
        voir.classList.add("voir-point");
        voir.setAttribute("aria-label", `Voir la vidéo : ${p.nom}`);
        voir.appendChild(creerIcone("play"));
        voir.addEventListener("click", () => ouvrirLecteur({ video: id, titre: p.nom }));
        carte.appendChild(voir);
      }
      carte.appendChild(etat);
      page.appendChild(carte);
    });

  const ajouter = document.createElement("button");
  ajouter.type = "button";
  ajouter.classList.add("bouton-doux", "ajout-point");
  ajouter.textContent = "＋ Un point";
  ajouter.addEventListener("click", () => modifierPoint(loisir, null));
  page.appendChild(ajouter);
}

function modifierPoint(loisir, point) {
  ouvrirEdition({
    titre: point ? point.nom : "Un nouveau point",
    champs: [
      { cle: "nom", nom: "Le point", valeur: point ? point.nom : "" },
      { cle: "abr", nom: "Son abréviation (ex. : ms)", valeur: point ? point.abr : "" },
      { cle: "etat", nom: "Où j'en suis", type: "select", valeur: point ? point.etat : "envie", options: Object.entries(ETATS_POINT).map(([c, e]) => [c, e.nom]) },
      { cle: "video", nom: "Le lien de mon tuto (YouTube…)", valeur: point ? point.video : "" },
      { cle: "note", nom: "Une note (ex. : pour la veste)", valeur: point ? point.note : "" },
      { cle: "moment", nom: "Mon point du moment ?", type: "select", valeur: point && loisir.pointDuMoment === point.id ? "oui" : "non", options: [["non", "Non"], ["oui", "Oui"]] },
    ],
    enregistrer: (v) => {
      const cible = point || { id: String(nouvelId()), essais: 0, symbole: "" };
      cible.nom = v.nom || cible.nom || "Point";
      cible.abr = v.abr || "";
      cible.etat = v.etat || "envie";
      cible.video = v.video || "";
      cible.note = v.note || "";
      if (!point) pointsDe(loisir).push(cible);
      if (v.moment === "oui") loisir.pointDuMoment = cible.id;
      else if (loisir.pointDuMoment === cible.id) loisir.pointDuMoment = "";
      sauverCrochet();
      afficherPointsCrochet();
    },
  });
  if (point) {
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("lien", "lien-petit", "lien-danger");
    retirer.textContent = "Retirer ce point";
    retirer.addEventListener("click", () => {
      fermerEdition();
      agirAvecAnnuler({
        tiroir: atelier,
        message: `${point.nom} retiré`,
        action: () => (loisir.points = loisir.points.filter((p) => p !== point)),
        apres: () => {
          sauverCrochet();
          afficherPointsCrochet();
        },
      });
    });
    document.getElementById("modifier-champs").appendChild(retirer);
  }
}

// =====================================================
// K6 · Le lecteur YouTube (et découper la vidéo en étapes)
// =====================================================

let apiYoutube = null;
function chargerApiYoutube() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (apiYoutube) return apiYoutube;
  apiYoutube = new Promise((ok, pasOk) => {
    const avant = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (avant) avant();
      ok(window.YT);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => {
      apiYoutube = null;
      pasOk(new Error("YouTube injoignable"));
    };
    document.head.appendChild(s);
    setTimeout(() => pasOk(new Error("YouTube trop lent")), 12000);
  });
  return apiYoutube;
}

let lecteur = null; // { player, options, minuteur }

// options : { projetId, depuis, decouper } pour un projet ; { video, titre } pour un tuto
function ouvrirLecteur(options) {
  fermerLecteur();
  const loisir = loisirCrochet();
  const projet = options.projetId && loisir ? projetDe(loisir, options.projetId) : null;
  const id = projet && projet.video ? projet.video.id : options.video;
  if (!id) return;
  const ecran = document.createElement("div");
  ecran.id = "lecteur-crochet";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-label", "Lecteur vidéo");
  ecran.classList.toggle("au-dessus", !!options.auDessus);
  document.body.appendChild(ecran);
  document.body.classList.add("sans-defilement");

  const haut = document.createElement("div");
  haut.classList.add("haut-lecteur");
  const retour = document.createElement("button");
  retour.type = "button";
  retour.classList.add("retour-lecteur");
  retour.append(creerIcone("chevron-left"), projet ? projet.nom : options.titre || "Retour");
  retour.addEventListener("click", fermerLecteur);
  const titre = document.createElement("h2");
  titre.textContent = projet ? (options.decouper ? "Découper la vidéo" : "Le patron") : options.titre || "";
  haut.append(retour, titre);

  const cadre = document.createElement("div");
  cadre.classList.add("cadre-lecteur");
  const place = document.createElement("div");
  place.id = "place-lecteur";
  cadre.appendChild(place);
  const secours = document.createElement("a");
  secours.classList.add("secours-lecteur");
  secours.href = lienYoutube(id, options.depuis);
  secours.target = "_blank";
  secours.rel = "noopener";
  secours.textContent = "Ouvrir sur YouTube";
  ecran.append(haut, cadre);

  lecteur = { player: null, options, projet, minuteur: null };
  chargerApiYoutube()
    .then((YT) => {
      if (!lecteur || lecteur.options !== options) return;
      lecteur.player = new YT.Player("place-lecteur", {
        videoId: id,
        playerVars: { start: Math.floor(options.depuis || 0), playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (e) => {
            if (projet && projet.video) {
              const d = e.target.getDuration && e.target.getDuration();
              if (d && projet.video.duree !== Math.round(d)) {
                projet.video.duree = Math.round(d);
                sauverCrochet();
              }
              dessinerMarques();
            }
            if (options.depuis) e.target.playVideo();
          },
        },
      });
    })
    .catch(() => {
      cadre.classList.add("sans-lecteur");
      const p = document.createElement("p");
      p.textContent = "La vidéo ne peut pas se lire ici (pas de réseau ?).";
      cadre.append(p, secours);
    });

  if (!projet) {
    ecran.appendChild(secours.cloneNode(true));
    return;
  }

  // Les marques des étapes sous la vidéo
  const frise = document.createElement("div");
  frise.classList.add("frise-lecteur");
  ecran.appendChild(frise);
  const dessinerMarques = () => {
    frise.replaceChildren();
    const duree = projet.video.duree;
    if (!duree) return;
    projet.etapes
      .filter((e) => e.debut != null)
      .forEach((e) => {
        const m = document.createElement("button");
        m.type = "button";
        m.classList.add("marque-lecteur");
        m.style.left = `${Math.min(100, (e.debut / duree) * 100)}%`;
        m.setAttribute("aria-label", `${e.nom} : ${texteTempsVideo(e.debut)}`);
        m.addEventListener("click", () => allerAuMomentVideo(e.debut));
        frise.appendChild(m);
      });
  };

  const outils = document.createElement("div");
  outils.classList.add("outils-lecteur");
  const nouvelle = document.createElement("button");
  nouvelle.type = "button";
  nouvelle.classList.add("bouton");
  nouvelle.append(creerIcone("clock"), " Nouvelle étape ici");
  nouvelle.addEventListener("click", () => {
    const t = momentActuel();
    const etape = { id: String(nouvelId()), nom: "", rangs: "", fait: false, debut: t };
    projet.etapes.push(etape);
    trierEtapes(projet);
    sauverCrochet();
    dessinerListe(etape.id);
    dessinerMarques();
  });
  const recul = document.createElement("button");
  recul.type = "button";
  recul.classList.add("bouton-doux");
  recul.textContent = "↺ 10 s";
  recul.addEventListener("click", () => allerAuMomentVideo(Math.max(0, momentActuel() - 10)));
  const pause = document.createElement("button");
  pause.type = "button";
  pause.classList.add("bouton-doux");
  pause.setAttribute("aria-label", "Lecture ou pause");
  pause.textContent = "▶ / ❚❚";
  pause.addEventListener("click", () => {
    const p = lecteur && lecteur.player;
    if (!p || !p.getPlayerState) return;
    if (p.getPlayerState() === 1) p.pauseVideo();
    else p.playVideo();
  });
  outils.append(nouvelle, recul, pause);
  ecran.appendChild(outils);
  const aide = document.createElement("p");
  aide.classList.add("aide-lecteur");
  aide.textContent = "Pendant la vidéo, touche « Nouvelle étape ici » : le moment est noté, tu n'as qu'à nommer l'étape (et ses rangs si tu veux).";
  ecran.appendChild(aide);

  const liste = document.createElement("div");
  liste.classList.add("carte", "liste-lecteur");
  ecran.appendChild(liste);
  const dessinerListe = (focus) => {
    liste.replaceChildren();
    if (!projet.etapes.length) {
      const p = document.createElement("p");
      p.classList.add("sous-titre", "petit");
      p.textContent = "Pas encore d'étape.";
      liste.appendChild(p);
    }
    projet.etapes.forEach((etape) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-lecteur");
      const quand = document.createElement("button");
      quand.type = "button";
      quand.classList.add("quand-lecteur");
      quand.textContent = etape.debut != null ? texteTempsVideo(etape.debut) : "—";
      quand.setAttribute("aria-label", etape.debut != null ? `Aller à ${texteTempsVideo(etape.debut)}` : "Noter le moment actuel");
      quand.addEventListener("click", () => {
        if (etape.debut != null) return allerAuMomentVideo(etape.debut);
        etape.debut = momentActuel();
        trierEtapes(projet);
        sauverCrochet();
        dessinerListe();
        dessinerMarques();
      });
      const nom = document.createElement("input");
      nom.type = "text";
      nom.classList.add("champ-note");
      nom.placeholder = "Nom de l'étape…";
      nom.value = etape.nom || "";
      nom.maxLength = 60;
      nom.setAttribute("aria-label", "Nom de l'étape");
      nom.addEventListener("change", () => {
        etape.nom = nom.value.trim();
        sauverCrochet();
      });
      const rangs = document.createElement("input");
      rangs.type = "text";
      rangs.classList.add("champ-note", "rangs-lecteur");
      rangs.placeholder = "R…";
      rangs.value = etape.rangs || "";
      rangs.maxLength = 14;
      rangs.setAttribute("aria-label", "Ses rangs");
      rangs.addEventListener("change", () => {
        etape.rangs = rangs.value.trim();
        sauverCrochet();
      });
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", "Retirer l'étape");
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () => {
        projet.etapes = projet.etapes.filter((e) => e !== etape);
        sauverCrochet();
        dessinerListe();
        dessinerMarques();
      });
      ligne.append(quand, nom, rangs, retirer);
      liste.appendChild(ligne);
      if (focus === etape.id) setTimeout(() => nom.focus(), 50);
    });
  };
  dessinerListe();
  const bon = document.createElement("button");
  bon.type = "button";
  bon.classList.add("bouton", "bon-lecteur");
  bon.append("C'est bon ", creerIcone("check"));
  bon.addEventListener("click", fermerLecteur);
  ecran.appendChild(bon);
  if (window.lucide) lucide.createIcons();
}

function momentActuel() {
  const p = lecteur && lecteur.player;
  return p && p.getCurrentTime ? Math.round(p.getCurrentTime()) : Math.round((lecteur && lecteur.options.depuis) || 0);
}
function allerAuMomentVideo(secondes) {
  const p = lecteur && lecteur.player;
  if (!p || !p.seekTo) return;
  p.seekTo(secondes, true);
  p.playVideo();
}

function fermerLecteur() {
  const ecran = document.getElementById("lecteur-crochet");
  if (!ecran) return;
  // On garde où on en est, pour « Reprendre »
  if (lecteur && lecteur.projet && lecteur.player && lecteur.player.getCurrentTime) {
    const t = Math.round(lecteur.player.getCurrentTime());
    if (t > 0) lecteur.projet.moment = t;
    sauverCrochet();
  }
  try {
    if (lecteur && lecteur.player && lecteur.player.destroy) lecteur.player.destroy();
  } catch (e) {
    // rien
  }
  lecteur = null;
  ecran.remove();
  if (!document.getElementById("je-crochete")) document.body.classList.remove("sans-defilement");
  if (document.getElementById("crochet-projet").classList.contains("actif")) afficherProjetCrochet();
  if (ficheLoisirOuverte()) afficherFicheLoisir();
  if (document.getElementById("crochet-points").classList.contains("actif")) afficherPointsCrochet();
}

// Le bouton retour du téléphone ferme d'abord le lecteur ou le grand compteur
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (document.getElementById("lecteur-crochet")) fermerLecteur();
  else if (document.getElementById("je-crochete")) fermerJeCrochete();
});
