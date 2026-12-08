// =====================================================
// La page Coloriage (maquette Coloriage.dc.html, validée le 7 déc.)
//   C1 · l'accueil (onglet « Mon coloriage » de la fiche du loisir)
//   C2 · un livre de coloriage : ses pages en petits carrés
//   C3 · une page : avant / étapes / maintenant, sa palette, mon avis
//   C4 · mon nuancier : la photo de ma feuille de couleurs, et la pipette
//   C5 · mes palettes : la palette du jour, prise dans mon nuancier
//   C6 · « Je colorie » : l'écran doux, le temps qui passe
//   C7–C9 · mes défis : surprise, page en morceaux, à l'aveugle, le dé…
//
// Tout est rangé dans le tiroir « atelier », sur le loisir coloriage :
//   loisir.livresColo = [{ id, nom, pages, note, photoId }]
//   loisir.pagesColo  = [{ id, livreId, numero, nom, fini, debut, touche, prefere,
//                          photos: [{ id, date }], palette: [{ couleur, nom }],
//                          etoiles, avis, minutes, seances, defi }]
//   loisir.nuanciers  = [{ id, nom, photoId, couleurs: [{ id, couleur, x, y, nom, racheter }] }]
//   loisir.palettesColo = [{ id, nom, couleurs: [hex] }]
//   loisir.defiColo   = { morceaux: { pageId, photoId, decoupe, ordre, tirees, faites, jour } | null }
// =====================================================

const estColoriage = (loisir) => !!loisir && /colori/i.test(loisir.nom);

const DEFIS_SURPRISE_COLO = [
  "Trois couleurs, pas une de plus",
  "Que des pastels",
  "Une couleur que tu n'utilises jamais",
  "Le fond d'abord, le reste après",
  "Que des couleurs froides",
  "Que des couleurs chaudes",
  "Les couleurs du ciel de ce soir",
  "Les couleurs de ta tasse préférée",
  "Un dégradé dans chaque zone",
  "Une page en noir et une seule couleur",
  "Les couleurs d'un livre que tu aimes",
  "Colorie de la main gauche (ou droite !) pendant 10 minutes",
  "Les couleurs de la mer à Nouméa",
  "Rien que des verts",
  "Commence par le plus petit détail",
];
const TEINTES_COLO = ["rose", "bleu", "vert", "violet", "jaune", "pêche", "gris", "turquoise"];
const THEMES_MOIS_COLO = [
  "Nouveau départ", "Douceur et cœurs", "Jardin qui s'éveille", "Pluie et arcs-en-ciel",
  "Fleurs", "Bord de mer", "Vacances", "Fruits d'été",
  "Feuilles d'automne", "Lumières de la nuit", "Cocooning", "Lumières d'hiver",
];
const DECOUPE_COLO = 9;

function loisirColoriage() {
  const loisir = loisirDe(loisirOuvert);
  return loisir && estColoriage(loisir) ? preparerColo(loisir) : null;
}
// On s'assure que tout est là (les anciennes données n'ont rien de tout ça)
function preparerColo(loisir) {
  if (!Array.isArray(loisir.livresColo)) loisir.livresColo = [];
  if (!Array.isArray(loisir.pagesColo)) loisir.pagesColo = [];
  if (!Array.isArray(loisir.nuanciers)) loisir.nuanciers = [];
  if (!Array.isArray(loisir.palettesColo)) loisir.palettesColo = [];
  if (!loisir.defiColo || typeof loisir.defiColo !== "object") loisir.defiColo = { morceaux: null };
  if (!Array.isArray(loisir.essais)) loisir.essais = [];
  loisir.pagesColo.forEach((p) => {
    if (!Array.isArray(p.photos)) p.photos = [];
    if (!Array.isArray(p.palette)) p.palette = [];
  });
  loisir.nuanciers.forEach((n) => {
    if (!Array.isArray(n.couleurs)) n.couleurs = [];
  });
  return loisir;
}
function sauverColo() {
  sauvegarderAtelier();
}
const pageColoDe = (loisir, id) => loisir.pagesColo.find((p) => p.id === id) || null;
const livreColoDe = (loisir, id) => loisir.livresColo.find((l) => l.id === id) || null;
const nuancierDe = (loisir, id) => loisir.nuanciers.find((n) => n.id === id) || null;
const dernierePhotoColo = (page) => (page && page.photos.length ? page.photos[page.photos.length - 1].id : "");

function pageColoDuMoment(loisir) {
  return [...loisir.pagesColo].filter((p) => !p.fini).sort((a, b) => (b.touche || b.debut || "").localeCompare(a.touche || a.debut || ""))[0] || null;
}
function nomPageColo(loisir, page) {
  if (page.nom) return page.nom;
  const livre = livreColoDe(loisir, page.livreId);
  return livre ? `${livre.nom} · page ${page.numero}` : "Une page";
}
function detailPageColo(loisir, page) {
  const livre = livreColoDe(loisir, page.livreId);
  const morceaux = [];
  if (livre) morceaux.push(page.nom ? `${livre.nom} · page ${page.numero}` : `Livre ${livre.nom}`);
  else morceaux.push("Hors livre");
  if (page.seances) morceaux.push(`${page.seances} séance${page.seances > 1 ? "s" : ""}`);
  if (page.minutes) morceaux.push(texteDureeColo(page.minutes));
  return morceaux.join(" · ");
}
function texteDureeColo(minutes) {
  const m = Math.round(minutes || 0);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
}
// Toutes les couleurs attrapées, avec leur boîte et leur numéro
function couleursAttrapees(loisir) {
  const toutes = [];
  loisir.nuanciers.forEach((n) => n.couleurs.forEach((c, i) => toutes.push({ ...c, numero: i + 1, boiteId: n.id, boite: n.nom })));
  return toutes;
}

// ---------- Petits outils d'affichage ----------
function elColo(balise, classes, texte) {
  const e = document.createElement(balise);
  if (classes) e.className = classes;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function boutonColo(texte, plein, action, icone) {
  const b = elColo("button", plein ? "bouton" : "bouton-doux");
  b.type = "button";
  if (icone) b.append(creerIcone(icone), " ");
  b.append(texte);
  b.addEventListener("click", action);
  return b;
}
function titreColo(texte, droite, action) {
  const ligne = elColo("div", "titre-colo");
  ligne.appendChild(elColo("h2", "", texte));
  if (droite) {
    const b = elColo(action ? "button" : "span", "lien-titre-colo", droite);
    if (action) {
      b.type = "button";
      b.addEventListener("click", action);
    }
    ligne.appendChild(b);
  }
  return ligne;
}
function pastilleColo(texte, choisie, action) {
  const b = elColo("button", "pastille-temps" + (choisie ? " choisie" : ""), texte);
  b.type = "button";
  b.setAttribute("aria-pressed", choisie);
  b.addEventListener("click", action);
  return b;
}
function rondCouleur(couleur, legende, action) {
  const r = elColo(action ? "button" : "span", "rond-colo");
  if (action) {
    r.type = "button";
    r.addEventListener("click", action);
  }
  const pastille = elColo("span", "pastille-colo");
  pastille.style.background = couleur;
  r.appendChild(pastille);
  if (legende) r.appendChild(elColo("small", "", legende));
  return r;
}
function imagePhotoColo(photoId, alt) {
  const img = document.createElement("img");
  img.alt = alt || "";
  afficherPhoto(img, photoId);
  return img;
}
// Le petit mandala quand il n'y a pas encore de photo
function mandalaColo(couleurs) {
  const c = couleurs && couleurs.length ? couleurs : ["#f4a7c2", "#f4c95d", "#8fc5a6", "#9fb4ee", "#cdbdf5", "#f6b69a"];
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("mandala-colo");
  for (let i = 0; i < 8; i++) {
    const e = document.createElementNS(ns, "ellipse");
    e.setAttribute("cx", "32");
    e.setAttribute("cy", "16");
    e.setAttribute("rx", "7");
    e.setAttribute("ry", "13");
    e.setAttribute("fill", c[i % c.length]);
    e.setAttribute("stroke", "#2E2A5C");
    e.setAttribute("stroke-width", "1.3");
    e.setAttribute("transform", `rotate(${i * 45} 32 32)`);
    svg.appendChild(e);
  }
  const centre = document.createElementNS(ns, "circle");
  centre.setAttribute("cx", "32");
  centre.setAttribute("cy", "32");
  centre.setAttribute("r", "6");
  centre.setAttribute("fill", "#fff");
  centre.setAttribute("stroke", "#2E2A5C");
  centre.setAttribute("stroke-width", "1.3");
  svg.appendChild(centre);
  return svg;
}
function vignetteColo(page, classe) {
  const v = elColo("span", classe || "vignette-colo");
  const id = dernierePhotoColo(page);
  if (id) v.appendChild(imagePhotoColo(id));
  else v.appendChild(mandalaColo(page && page.palette.map((p) => p.couleur)));
  return v;
}
function etoilesColo(n) {
  return "★".repeat(n || 0) + "☆".repeat(5 - (n || 0));
}
// Un champ photo caché, ouvert par un bouton : renvoie l'id de la photo gardée
function choisirPhotoColo(quandCestGarde) {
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
      const id = await enregistrerPhoto(fichier);
      quandCestGarde(id);
    } catch (e) {
      montrerPetitMessage("La photo n'a pas pu être gardée");
    }
  });
  champ.click();
}

// Les photos du coloriage ne doivent pas partir au ménage des photos
// (photos.js se charge après ce fichier : on attend que tout soit là)
document.addEventListener("DOMContentLoaded", () => {
  if (typeof photosEnUsage !== "function") return;
  const photosEnUsageAvantColo = photosEnUsage;
  photosEnUsage = function () {
    const ids = photosEnUsageAvantColo();
    if (typeof atelier !== "undefined") {
      atelier.loisirs.forEach((l) => {
        (l.pagesColo || []).forEach((p) => (p.photos || []).forEach((ph) => ph.id && ids.push(ph.id)));
        (l.livresColo || []).forEach((v) => v.photoId && ids.push(v.photoId));
        (l.nuanciers || []).forEach((n) => n.photoId && ids.push(n.photoId));
        if (l.defiColo && l.defiColo.morceaux && l.defiColo.morceaux.photoId) ids.push(l.defiColo.morceaux.photoId);
      });
    }
    return ids;
  };
});

// =====================================================
// C1 · L'onglet « Mon coloriage » dans la fiche du loisir
// =====================================================

const zoneAccueilColo = document.createElement("div");
zoneAccueilColo.id = "accueil-coloriage";
zoneAccueilColo.hidden = true;
const ongletColo = document.createElement("button");
ongletColo.type = "button";
ongletColo.dataset.onglet = "coloriage";
ongletColo.setAttribute("role", "tab");
ongletColo.textContent = "Mon coloriage";
ongletColo.hidden = true;
ongletColo.addEventListener("click", () => choisirOngletLoisir("coloriage"));
(function poserLOngletColo() {
  const barre = feuilleLoisir.querySelector(".onglets-loisir");
  if (!barre) return;
  barre.prepend(ongletColo);
  barre.after(zoneAccueilColo);
})();

const choisirOngletLoisirAvantColo = choisirOngletLoisir;
choisirOngletLoisir = function (code) {
  choisirOngletLoisirAvantColo(code);
  zoneAccueilColo.hidden = code !== "coloriage";
};
const ouvrirFicheLoisirAvantColo = ouvrirFicheLoisir;
ouvrirFicheLoisir = function (id) {
  ouvrirFicheLoisirAvantColo(id);
  const loisir = loisirDe(id);
  if (estColoriage(loisir) && loisir.etape !== "envie" && loisir.etape !== "range") choisirOngletLoisir("coloriage");
};
const afficherFicheLoisirAvantColo = afficherFicheLoisir;
afficherFicheLoisir = function () {
  afficherFicheLoisirAvantColo();
  const loisir = loisirDe(loisirOuvert);
  const colo = estColoriage(loisir);
  ongletColo.hidden = !colo;
  feuilleLoisir.classList.toggle("fiche-coloriage", colo);
  const ciel = document.querySelector("#loisir .ciel-ecran");
  if (ciel) {
    ciel.classList.toggle("ciel-coloriage", colo);
    if (colo) ciel.style.background = "";
  }
  if (!colo) {
    zoneAccueilColo.hidden = true;
    if (ongletLoisir === "coloriage") choisirOngletLoisir("projets");
    return;
  }
  try {
    afficherAccueilColo(preparerColo(loisir));
  } catch (erreur) {
    console.error("Coloriage :", erreur);
    zoneAccueilColo.replaceChildren(elColo("p", "sous-titre petit", `Petit souci d'affichage (${erreur.message}). Les autres onglets marchent.`));
  }
};

function afficherAccueilColo(loisir) {
  const zone = zoneAccueilColo;
  zone.replaceChildren();
  const page = pageColoDuMoment(loisir);

  // La page en cours
  const carte = elColo("div", "carte carte-encours-colo");
  if (page) {
    const haut = elColo("button", "haut-encours-colo");
    haut.type = "button";
    haut.addEventListener("click", () => ouvrirVueColo({ vue: "page", id: page.id }));
    const texte = elColo("span", "texte-encours-colo");
    texte.append(elColo("small", "", page.defi ? `EN COURS · DÉFI` : "EN COURS"), elColo("strong", "", nomPageColo(loisir, page)), elColo("span", "", detailPageColo(loisir, page)));
    if (page.palette.length) {
      const crayons = elColo("span", "crayons-colo");
      page.palette.slice(0, 7).forEach((c) => {
        const s = elColo("span");
        s.style.background = c.couleur;
        crayons.appendChild(s);
      });
      texte.appendChild(crayons);
    }
    haut.append(vignetteColo(page), texte);
    const boutons = elColo("div", "boutons-colo");
    boutons.append(
      boutonColo("Je colorie", true, () => ouvrirJeColorie(page.id), "pencil"),
      boutonColo("Où j'en suis", false, () => ajouterPhotoPageColo(loisir, page), "camera"),
    );
    carte.append(haut, boutons);
  } else {
    carte.classList.add("vide");
    carte.appendChild(elColo("p", "", "Pas de page en cours. Un mandala, une page de ton livre, une image imprimée ?"));
    carte.appendChild(boutonColo("＋ Une page", true, () => nouvellePageColo(loisir, null)));
  }
  zone.appendChild(carte);

  // Le défi « page en morceaux » en cours
  const morceaux = loisir.defiColo.morceaux;
  if (morceaux && pageColoDe(loisir, morceaux.pageId)) {
    const b = elColo("button", "carte ligne-defi-colo");
    b.type = "button";
    b.append(elColo("span", "icone-defi-colo", "🧩"), elColo("span", "", "La page en morceaux"), elColo("b", "", `${morceaux.faites.length} / ${morceaux.decoupe}`));
    b.addEventListener("click", () => ouvrirVueColo({ vue: "morceaux" }));
    zone.appendChild(b);
  }

  // Ma galerie
  const finies = loisir.pagesColo.filter((p) => p.fini).sort((a, b) => b.fini.localeCompare(a.fini));
  zone.appendChild(titreColo("Ma galerie", finies.length ? "tout voir ›" : "", () => ouvrirVueColo({ vue: "galerie" })));
  if (finies.length) {
    const rangee = elColo("div", "galerie-colo");
    finies.slice(0, 4).forEach((p) => rangee.appendChild(tuilePageColo(loisir, p)));
    zone.appendChild(rangee);
  } else {
    zone.appendChild(elColo("p", "sous-titre petit", "Tes pages finies arriveront ici, avec leur photo et tes étoiles."));
  }

  // Mes livres de coloriage
  zone.appendChild(titreColo("Mes livres de coloriage", "＋ Un livre", () => modifierLivreColo(loisir, null)));
  const livres = elColo("div", "livres-colo");
  loisir.livresColo.forEach((livre) => livres.appendChild(carteLivreColo(loisir, livre)));
  const volantes = loisir.pagesColo.filter((p) => !p.livreId);
  if (volantes.length) livres.appendChild(carteLivreColo(loisir, null));
  if (!livres.children.length) livres.appendChild(elColo("p", "sous-titre petit", "Ajoute tes livres de coloriage pour suivre leurs pages."));
  zone.appendChild(livres);

  // Mes couleurs
  zone.appendChild(titreColo("Mes couleurs"));
  const attrapees = couleursAttrapees(loisir);
  const aRacheter = attrapees.filter((c) => c.racheter).length;
  const couleurs = elColo("div", "liens-couleurs-colo");
  const nuancier = elColo("button", "carte lien-colo");
  nuancier.type = "button";
  nuancier.append(
    creerIcone("palette"),
    elColo("span", "", "Mon nuancier"),
    elColo("small", aRacheter ? "a-racheter-colo" : "", loisir.nuanciers.length ? (aRacheter ? `${aRacheter} à racheter` : `${loisir.nuanciers.length} boîte${loisir.nuanciers.length > 1 ? "s" : ""}`) : "à photographier"),
  );
  nuancier.addEventListener("click", () => ouvrirVueColo({ vue: "nuancier" }));
  const palettes = elColo("button", "carte lien-colo");
  palettes.type = "button";
  palettes.append(creerIcone("swatch-book"), elColo("span", "", "Mes palettes"), elColo("small", "", "la palette du jour"));
  palettes.addEventListener("click", () => ouvrirVueColo({ vue: "palettes" }));
  couleurs.append(nuancier, palettes);
  zone.appendChild(couleurs);

  // Mes défis
  zone.appendChild(titreColo("Mes défis", "tous les défis ›", () => ouvrirVueColo({ vue: "defis" })));
  zone.appendChild(carteSurpriseColo(loisir));
}

function tuilePageColo(loisir, page) {
  const b = elColo("button", "tuile-page-colo");
  b.type = "button";
  b.addEventListener("click", () => ouvrirVueColo({ vue: "page", id: page.id }));
  const v = vignetteColo(page, "image-tuile-colo");
  if (page.defi) v.appendChild(elColo("span", "badge-defi-colo", "✦"));
  if (page.prefere) v.appendChild(elColo("span", "coeur-colo", "♥"));
  b.append(v, elColo("small", page.etoiles ? "etoiles-tuile-colo" : "", page.etoiles ? etoilesColo(page.etoiles) : nomPageColo(loisir, page)));
  b.setAttribute("aria-label", nomPageColo(loisir, page));
  return b;
}

function carteLivreColo(loisir, livre) {
  const b = elColo("button", "livre-colo");
  b.type = "button";
  const pages = loisir.pagesColo.filter((p) => (livre ? p.livreId === livre.id : !p.livreId));
  const finies = pages.filter((p) => p.fini).length;
  const couv = elColo("span", "couverture-livre-colo");
  if (livre && livre.photoId) couv.appendChild(imagePhotoColo(livre.photoId));
  else couv.appendChild(mandalaColo(["#fff"]));
  const nom = elColo("strong", "", livre ? livre.nom : "Pages volantes");
  const total = livre && livre.pages ? livre.pages : 0;
  const sous = elColo("small", "", total ? `${finies} / ${total} pages` : `${finies} finie${finies > 1 ? "s" : ""} · ${pages.length} en tout`);
  const barre = elColo("span", "barre-livre-colo");
  const rempli = elColo("span");
  rempli.style.width = `${total ? Math.min(100, (finies / total) * 100) : pages.length ? (finies / pages.length) * 100 : 0}%`;
  barre.appendChild(rempli);
  b.append(couv, nom, sous, barre);
  b.addEventListener("click", () => ouvrirVueColo({ vue: "livre", id: livre ? livre.id : "" }));
  return b;
}

// Une nouvelle page (dans un livre, ou volante)
function nouvellePageColo(loisir, livreId, numero, apres) {
  const livres = [["", "Hors livre (imprimée, d'une appli…)"], ...loisir.livresColo.map((l) => [l.id, l.nom])];
  ouvrirEdition({
    titre: "Une nouvelle page",
    champs: [
      { cle: "nom", nom: "Son petit nom (facultatif)", valeur: "" },
      { cle: "livreId", nom: "Dans quel livre ?", type: "select", options: livres, valeur: livreId || "" },
      { cle: "numero", nom: "Page n°", type: "number", valeur: numero || "" },
    ],
    enregistrer: (v) => {
      const page = creerPageColo(loisir, { nom: v.nom, livreId: v.livreId, numero: v.numero || null });
      sauverColo();
      if (apres) apres(page);
      else ouvrirVueColo({ vue: "page", id: page.id });
    },
  });
}
function creerPageColo(loisir, { nom = "", livreId = "", numero = null, defi = "" }) {
  const page = {
    id: `colo-${nouvelId()}-${Math.random().toString(36).slice(2, 5)}`,
    nom,
    livreId: livreId || "",
    numero,
    debut: aujourdhuiEnTexte(),
    touche: new Date().toISOString(),
    fini: "",
    prefere: false,
    photos: [],
    palette: [],
    etoiles: 0,
    avis: "",
    minutes: 0,
    seances: 0,
    defi,
  };
  loisir.pagesColo.push(page);
  if (loisir.etape === "envie") {
    loisir.etape = "test";
    loisir.dateDebut = aujourdhuiEnTexte();
  }
  return page;
}

function ajouterPhotoPageColo(loisir, page, apres) {
  choisirPhotoColo((id) => {
    page.photos.push({ id, date: aujourdhuiEnTexte() });
    page.touche = new Date().toISOString();
    sauverColo();
    montrerPetitMessage(page.photos.length === 1 ? "La photo « avant » est gardée ✦" : "L'avancée est gardée ✦");
    if (apres) apres();
    else rafraichirColo();
  });
}

function modifierLivreColo(loisir, livre) {
  ouvrirEdition({
    titre: livre ? "Mon livre de coloriage" : "Un nouveau livre de coloriage",
    champs: [
      { cle: "nom", nom: "Son nom", valeur: livre ? livre.nom : "" },
      { cle: "pages", nom: "Combien de pages à colorier ?", type: "number", valeur: livre ? livre.pages || "" : "" },
      { cle: "note", nom: "Un petit mot (éditions, papier, feutres OK…)", type: "textarea", valeur: livre ? livre.note || "" : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      if (livre) Object.assign(livre, { nom: v.nom, pages: Math.max(0, Math.round(v.pages)) || 0, note: v.note });
      else {
        livre = { id: `livre-colo-${nouvelId()}`, nom: v.nom, pages: Math.max(0, Math.round(v.pages)) || 0, note: v.note, photoId: "" };
        loisir.livresColo.push(livre);
      }
      sauverColo();
      ouvrirVueColo({ vue: "livre", id: livre.id }, !!document.getElementById("coloriage").classList.contains("actif"));
    },
  });
}

// =====================================================
// L'écran « coloriage » : les vues C2 à C9, avec leur propre « retour »
// =====================================================

let pileVuesColo = [];

function ouvrirVueColo(vue, remplacer) {
  const ecran = document.getElementById("coloriage");
  const dejaLa = ecran.classList.contains("actif");
  if (!dejaLa) pileVuesColo = [];
  if (remplacer && pileVuesColo.length) pileVuesColo[pileVuesColo.length - 1] = vue;
  else pileVuesColo.push(vue);
  afficherVueColo();
  if (!dejaLa) afficherEcran("coloriage");
  window.scrollTo(0, 0);
}
function rafraichirColo() {
  if (document.getElementById("coloriage").classList.contains("actif")) afficherVueColo();
  if (ficheLoisirOuverte()) afficherFicheLoisir();
}
document.getElementById("coloriage-retour").addEventListener("click", () => {
  pileVuesColo.pop();
  if (pileVuesColo.length) {
    afficherVueColo();
    window.scrollTo(0, 0);
  } else {
    afficherEcran("loisir");
    if (ficheLoisirOuverte()) afficherFicheLoisir();
  }
});

function afficherVueColo() {
  const loisir = loisirColoriage();
  const page = document.getElementById("coloriage-page");
  if (!loisir || !pileVuesColo.length) return;
  const vue = pileVuesColo[pileVuesColo.length - 1];
  const precedente = pileVuesColo[pileVuesColo.length - 2];
  const nomsVues = { livre: "Le livre", page: "La page", galerie: "Ma galerie", nuancier: "Mon nuancier", palettes: "Mes palettes", defis: "Mes défis", morceaux: "La page en morceaux", aveugle: "À l'aveugle" };
  document.getElementById("coloriage-retour-texte").textContent = precedente ? nomsVues[precedente.vue] || loisir.nom : loisir.nom;
  page.replaceChildren();
  const titre = document.getElementById("coloriage-titre");
  const resume = document.getElementById("coloriage-resume");
  try {
    const dessiner = { livre: vueLivreColo, page: vuePageColo, galerie: vueGalerieColo, nuancier: vueNuancierColo, palettes: vuePalettesColo, defis: vueDefisColo, morceaux: vueMorceauxColo, aveugle: vueAveugleColo }[vue.vue];
    dessiner(loisir, vue, page, titre, resume);
  } catch (erreur) {
    console.error("Coloriage :", erreur);
    page.replaceChildren(elColo("p", "sous-titre petit", `Petit souci d'affichage (${erreur.message}).`));
  }
}

// ---------- C2 · Un livre ----------
let filtreLivreColo = "toutes";
function vueLivreColo(loisir, vue, zone, titre, resume) {
  const livre = livreColoDe(loisir, vue.id);
  const pages = loisir.pagesColo.filter((p) => (livre ? p.livreId === livre.id : !p.livreId));
  titre.textContent = livre ? livre.nom : "Pages volantes";
  const finies = pages.filter((p) => p.fini).length;
  resume.textContent = livre && livre.pages ? `${finies} page${finies > 1 ? "s" : ""} finie${finies > 1 ? "s" : ""} sur ${livre.pages}` : `${finies} finie${finies > 1 ? "s" : ""} · ${pages.length - finies} en cours`;

  if (livre) {
    const carte = elColo("div", "carte entete-livre-colo");
    const couv = elColo("label", "couverture-livre-colo grande");
    if (livre.photoId) couv.appendChild(imagePhotoColo(livre.photoId, `Couverture de ${livre.nom}`));
    else couv.append(creerIcone("camera"));
    couv.setAttribute("aria-label", "Photo de la couverture");
    couv.addEventListener("click", (e) => {
      e.preventDefault();
      choisirPhotoColo((id) => {
        livre.photoId = id;
        sauverColo();
        afficherVueColo();
      });
    });
    const texte = elColo("div", "texte-livre-colo");
    texte.append(elColo("strong", "", livre.nom));
    if (livre.note) texte.append(elColo("span", "", livre.note));
    const actions = elColo("div", "boutons-colo");
    actions.append(
      boutonColo("Modifier", false, () => modifierLivreColo(loisir, livre), "pencil"),
      boutonColo("Retirer", false, () =>
        agirAvecAnnuler({
          tiroir: atelier,
          message: `« ${livre.nom} » est retiré (ses pages restent, en volantes)`,
          action: () => {
            loisir.livresColo = loisir.livresColo.filter((l) => l.id !== livre.id);
            loisir.pagesColo.forEach((p) => p.livreId === livre.id && (p.livreId = ""));
            sauverColo();
          },
          apres: () => document.getElementById("coloriage-retour").click(),
        }), "trash-2"),
    );
    texte.appendChild(actions);
    carte.append(couv, texte);
    zone.appendChild(carte);
  }

  const filtres = elColo("div", "filtres-colo");
  [
    ["toutes", `Toutes${livre && livre.pages ? ` ${livre.pages}` : ` ${pages.length}`}`],
    ["finies", `Finies ${finies}`],
    ["preferees", "Mes préférées ♥"],
  ].forEach(([code, nom]) =>
    filtres.appendChild(
      pastilleColo(nom, filtreLivreColo === code, () => {
        filtreLivreColo = code;
        afficherVueColo();
      }),
    ),
  );
  zone.appendChild(filtres);

  const grille = elColo("div", "carte grille-pages-colo");
  const parNumero = {};
  pages.forEach((p) => p.numero && (parNumero[p.numero] = p));
  const garde = (p) => filtreLivreColo === "toutes" || (filtreLivreColo === "finies" && p && p.fini) || (filtreLivreColo === "preferees" && p && p.prefere);
  const caseDe = (numero, p) => {
    const b = elColo("button", "case-page-colo");
    b.type = "button";
    if (p) b.classList.add(p.fini ? "finie" : "cours");
    if (p && p.prefere) b.classList.add("preferee");
    b.textContent = p && p.prefere ? "♥" : numero || "•";
    b.setAttribute("aria-label", p ? `${nomPageColo(loisir, p)}${p.fini ? ", finie" : ", en cours"}` : `Page ${numero}, pas commencée`);
    b.addEventListener("click", () => {
      if (p) ouvrirVueColo({ vue: "page", id: p.id });
      else {
        const nouvelle = creerPageColo(loisir, { livreId: livre ? livre.id : "", numero });
        sauverColo();
        ouvrirVueColo({ vue: "page", id: nouvelle.id });
      }
    });
    return b;
  };
  if (livre && livre.pages) {
    for (let n = 1; n <= livre.pages; n++) if (garde(parNumero[n])) grille.appendChild(caseDe(n, parNumero[n]));
    pages.filter((p) => !p.numero || p.numero > livre.pages).forEach((p) => garde(p) && grille.appendChild(caseDe(p.numero, p)));
  } else {
    pages.forEach((p) => garde(p) && grille.appendChild(caseDe(p.numero, p)));
  }
  if (!grille.children.length) grille.appendChild(elColo("p", "sous-titre petit", filtreLivreColo === "toutes" ? "Pas encore de page ici." : "Rien dans ce filtre pour l'instant."));
  zone.appendChild(grille);
  const legende = elColo("p", "legende-pages-colo");
  legende.innerHTML = '<span class="l-finie"></span> finie <span class="l-cours"></span> en cours · ♥ préférée · touche une page pour sa fiche';
  zone.appendChild(legende);
  zone.appendChild(boutonColo(livre ? "＋ Une page sans numéro" : "＋ Une page volante", false, () => nouvellePageColo(loisir, livre ? livre.id : "")));
  zone.appendChild(elColo("p", "sous-titre petit", "Pas besoin de tout remplir : tu peux colorier dans le désordre."));
}

// ---------- C3 · Une page ----------
function vuePageColo(loisir, vue, zone, titre, resume) {
  const page = pageColoDe(loisir, vue.id);
  if (!page) {
    zone.appendChild(elColo("p", "sous-titre petit", "Cette page n'existe plus."));
    return;
  }
  titre.textContent = nomPageColo(loisir, page);
  resume.textContent = [page.fini ? `Finie le ${formaterDate(page.fini, false)} ✦` : "", detailPageColo(loisir, page)].filter(Boolean).join(" · ");

  if (page.defi) {
    const defi = elColo("p", "badge-page-colo", `✦ Défi : ${page.defi}`);
    zone.appendChild(defi);
  }

  // Avant / étapes / maintenant
  const photos = elColo("div", "photos-page-colo");
  page.photos.forEach((ph, i) => {
    const cadre = elColo("figure", "photo-page-colo");
    cadre.appendChild(imagePhotoColo(ph.id, `Photo du ${formaterDate(ph.date, false)}`));
    const derniere = i === page.photos.length - 1;
    const legende = i === 0 && page.photos.length > 1 ? "AVANT" : derniere ? (page.fini ? "FINIE" : "MAINTENANT") : formaterDate(ph.date, false).toUpperCase();
    cadre.appendChild(elColo("figcaption", "", legende));
    cadre.tabIndex = 0;
    cadre.setAttribute("role", "button");
    cadre.addEventListener("click", () => voirPhotoColo(page, ph));
    photos.appendChild(cadre);
  });
  const ajouter = elColo("button", "photo-page-colo ajouter");
  ajouter.type = "button";
  ajouter.append(creerIcone("camera"), elColo("span", "", page.photos.length ? "L'avancée" : "La photo « avant »"));
  ajouter.addEventListener("click", () => ajouterPhotoPageColo(loisir, page));
  photos.appendChild(ajouter);
  zone.appendChild(photos);

  // Ma palette pour cette page
  const palette = elColo("div", "carte palette-page-colo");
  palette.appendChild(elColo("p", "etiquette-colo", "MA PALETTE POUR CETTE PAGE"));
  const ronds = elColo("div", "ronds-colo");
  page.palette.forEach((c) =>
    ronds.appendChild(
      rondCouleur(c.couleur, c.nom || "", () =>
        agirAvecAnnuler({
          tiroir: atelier,
          message: "Couleur retirée de la palette",
          action: () => {
            page.palette = page.palette.filter((x) => x !== c);
            sauverColo();
          },
          apres: () => afficherVueColo(),
        }),
      ),
    ),
  );
  const plus = elColo("button", "rond-colo ajouter-rond-colo");
  plus.type = "button";
  plus.setAttribute("aria-label", "Ajouter une couleur");
  plus.append(elColo("span", "pastille-colo", "＋"));
  plus.addEventListener("click", () => choisirCouleurPourPage(loisir, page));
  ronds.appendChild(plus);
  palette.appendChild(ronds);
  if (!page.palette.length) palette.appendChild(elColo("p", "sous-titre petit", "Les couleurs que tu utilises, prises dans ton nuancier ou une palette."));
  zone.appendChild(palette);

  // Mon avis
  const avis = elColo("div", "carte avis-colo");
  const haut = elColo("div", "haut-avis-colo");
  haut.appendChild(elColo("span", "", "Mon avis"));
  const etoiles = elColo("span", "etoiles-colo");
  for (let n = 1; n <= 5; n++) {
    const e = elColo("button", n <= (page.etoiles || 0) ? "pleine" : "", "★");
    e.type = "button";
    e.setAttribute("aria-label", `${n} étoile${n > 1 ? "s" : ""}`);
    e.addEventListener("click", () => {
      page.etoiles = page.etoiles === n ? 0 : n;
      sauverColo();
      afficherVueColo();
    });
    etoiles.appendChild(e);
  }
  haut.appendChild(etoiles);
  const mot = elColo("button", "mot-avis-colo" + (page.avis ? "" : " vide"), page.avis || "Ton petit mot, à la main…");
  mot.type = "button";
  mot.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Mon avis sur cette page",
      champs: [{ cle: "avis", nom: "Ce que tu en penses, ce que tu referais", type: "textarea", valeur: page.avis || "" }],
      enregistrer: (v) => {
        page.avis = v.avis;
        sauverColo();
        afficherVueColo();
      },
    }),
  );
  avis.append(haut, mot);
  zone.appendChild(avis);

  // Les boutons
  const boutons = elColo("div", "boutons-colo");
  if (!page.fini) boutons.appendChild(boutonColo("Je continue", true, () => ouvrirJeColorie(page.id), "pencil"));
  boutons.appendChild(
    boutonColo(page.fini ? "Pas finie finalement" : "Finie ✦", false, () => {
      page.fini = page.fini ? "" : aujourdhuiEnTexte();
      page.touche = new Date().toISOString();
      sauverColo();
      if (page.fini) montrerPetitMessage("Une page de plus dans ta galerie ✦");
      afficherVueColo();
    }),
  );
  boutons.appendChild(
    boutonColo(page.prefere ? "♥ Préférée" : "♡ Préférée", false, () => {
      page.prefere = !page.prefere;
      sauverColo();
      afficherVueColo();
    }),
  );
  zone.appendChild(boutons);

  const autres = elColo("div", "boutons-colo discrets");
  autres.append(
    boutonColo("Modifier", false, () => {
      const livres = [["", "Hors livre"], ...loisir.livresColo.map((l) => [l.id, l.nom])];
      ouvrirEdition({
        titre: "Cette page",
        champs: [
          { cle: "nom", nom: "Son petit nom", valeur: page.nom || "" },
          { cle: "livreId", nom: "Livre", type: "select", options: livres, valeur: page.livreId || "" },
          { cle: "numero", nom: "Page n°", type: "number", valeur: page.numero || "" },
          { cle: "defi", nom: "Défi (facultatif)", valeur: page.defi || "" },
        ],
        enregistrer: (v) => {
          Object.assign(page, { nom: v.nom, livreId: v.livreId, numero: v.numero || null, defi: v.defi });
          sauverColo();
          afficherVueColo();
        },
      });
    }, "pencil"),
    boutonColo("Supprimer", false, () =>
      agirAvecAnnuler({
        tiroir: atelier,
        message: "Page supprimée",
        action: () => {
          loisir.pagesColo = loisir.pagesColo.filter((p) => p.id !== page.id);
          if (loisir.defiColo.morceaux && loisir.defiColo.morceaux.pageId === page.id) loisir.defiColo.morceaux = null;
          sauverColo();
        },
        apres: () => document.getElementById("coloriage-retour").click(),
      }), "trash-2"),
  );
  zone.appendChild(autres);
}
// Une photo en grand, et de quoi la retirer
function voirPhotoColo(page, ph) {
  const contenu = elColo("div", "voir-photo-colo");
  contenu.append(
    imagePhotoColo(ph.id, `Photo du ${formaterDate(ph.date, false)}`),
    boutonColo("Retirer cette photo", false, () => {
      fermerFeuilleLivre();
      agirAvecAnnuler({
        tiroir: atelier,
        message: "Photo retirée",
        action: () => {
          page.photos = page.photos.filter((x) => x !== ph);
          sauverColo();
        },
        apres: () => rafraichirColo(),
      });
    }, "trash-2"),
  );
  ouvrirFeuilleLivre(formaterDate(ph.date, true), contenu);
}

// Ajouter une couleur à la palette d'une page : depuis mon nuancier, une palette, ou à la main
function choisirCouleurPourPage(loisir, page) {
  const contenu = elColo("div", "choix-couleur-colo");
  const ajouter = (couleur, nom) => {
    page.palette.push({ couleur, nom: nom || "" });
    page.touche = new Date().toISOString();
    sauverColo();
    fermerFeuilleLivre();
    rafraichirColo();
  };
  const attrapees = couleursAttrapees(loisir);
  if (attrapees.length) {
    contenu.appendChild(elColo("p", "etiquette-colo", "DANS MON NUANCIER"));
    const ronds = elColo("div", "ronds-colo libres");
    attrapees.forEach((c) => ronds.appendChild(rondCouleur(c.couleur, c.nom || `n° ${c.numero}`, () => ajouter(c.couleur, c.nom || `n° ${c.numero}`))));
    contenu.appendChild(ronds);
  }
  if (loisir.palettesColo.length) {
    contenu.appendChild(elColo("p", "etiquette-colo", "UNE PALETTE ENTIÈRE"));
    loisir.palettesColo.forEach((pal) => {
      const b = elColo("button", "bande-palette-colo petite");
      b.type = "button";
      b.setAttribute("aria-label", pal.nom);
      pal.couleurs.forEach((c) => {
        const s = elColo("span");
        s.style.background = c;
        b.appendChild(s);
      });
      b.addEventListener("click", () => {
        pal.couleurs.forEach((c) => page.palette.push({ couleur: c, nom: "" }));
        sauverColo();
        fermerFeuilleLivre();
        rafraichirColo();
      });
      contenu.append(elColo("small", "", pal.nom), b);
    });
  }
  contenu.appendChild(elColo("p", "etiquette-colo", "À LA MAIN"));
  const ligne = elColo("div", "ligne-main-colo");
  const champ = document.createElement("input");
  champ.type = "color";
  champ.value = "#f4a7c2";
  champ.setAttribute("aria-label", "Choisir une couleur");
  const nom = document.createElement("input");
  nom.type = "text";
  nom.className = "champ-note";
  nom.placeholder = "Nom ou code (facultatif)";
  nom.maxLength = 30;
  ligne.append(champ, nom, boutonColo("Ajouter", true, () => ajouter(champ.value, nom.value.trim())));
  contenu.appendChild(ligne);
  if (!attrapees.length) contenu.appendChild(elColo("p", "sous-titre petit", "Astuce : prends ton nuancier en photo pour attraper tes vraies couleurs."));
  ouvrirFeuilleLivre("Une couleur pour cette page", contenu);
}

// ---------- La galerie ----------
function vueGalerieColo(loisir, vue, zone, titre, resume) {
  const finies = loisir.pagesColo.filter((p) => p.fini).sort((a, b) => b.fini.localeCompare(a.fini));
  titre.textContent = "Ma galerie";
  const defis = finies.filter((p) => p.defi).length;
  resume.textContent = `${finies.length} page${finies.length > 1 ? "s" : ""} finie${finies.length > 1 ? "s" : ""}${defis ? ` · ${defis} défi${defis > 1 ? "s" : ""} ✦` : ""}`;
  const grille = elColo("div", "galerie-colo grande");
  finies.forEach((p) => grille.appendChild(tuilePageColo(loisir, p)));
  zone.appendChild(grille);
  if (!finies.length) zone.appendChild(elColo("p", "sous-titre petit", "Rien encore : ta première page finie s'installera ici ✦"));
}

// =====================================================
// C4 · Mon nuancier : la photo, et la pipette
// =====================================================

let couleurAttrapeeColo = null; // { couleur, x, y } en attente
let couleurChoisieColo = null; // id d'une couleur déjà gardée

function vueNuancierColo(loisir, vue, zone, titre, resume) {
  titre.textContent = "Mon nuancier";
  const toutes = couleursAttrapees(loisir);
  const aRacheter = toutes.filter((c) => c.racheter);
  resume.textContent = loisir.nuanciers.length ? `${loisir.nuanciers.length} boîte${loisir.nuanciers.length > 1 ? "s" : ""} · ${toutes.length} couleur${toutes.length > 1 ? "s" : ""} attrapée${toutes.length > 1 ? "s" : ""}${aRacheter.length ? ` · ${aRacheter.length} à racheter` : ""}` : "Ta feuille de couleurs, en photo";

  if (!loisir.nuanciers.length) {
    const carte = elColo("div", "carte explication-colo");
    carte.append(
      elColo("strong", "", "Comment ça marche ?"),
      elColo("p", "", "Colorie une fois une petite case de chaque feutre sur une feuille (avec son numéro si tu veux), puis prends-la en photo. Une photo de ta boîte ouverte marche aussi."),
      elColo("p", "", "Ensuite, touche la photo pour attraper une couleur, comme une pipette. Rien à saisir feutre par feutre."),
      boutonColo("＋ Ma première boîte", true, () => nouvelleBoiteColo(loisir)),
    );
    zone.appendChild(carte);
    return;
  }
  let boite = nuancierDe(loisir, vue.id) || loisir.nuanciers[0];
  if (vue.id !== boite.id) vue.id = boite.id;

  const pastilles = elColo("div", "filtres-colo");
  loisir.nuanciers.forEach((n) =>
    pastilles.appendChild(
      pastilleColo(n.nom, n.id === boite.id, () => {
        vue.id = n.id;
        vue.retrouver = null;
        couleurAttrapeeColo = null;
        couleurChoisieColo = null;
        afficherVueColo();
      }),
    ),
  );
  pastilles.appendChild(pastilleColo("＋", false, () => nouvelleBoiteColo(loisir)));
  zone.appendChild(pastilles);

  if (!boite.photoId) {
    const vide = elColo("button", "carte photo-nuancier-vide");
    vide.type = "button";
    vide.append(creerIcone("camera"), elColo("strong", "", "Prendre ma feuille de couleurs en photo"), elColo("small", "", "ou ta boîte ouverte, bien à plat, à la lumière du jour"));
    vide.addEventListener("click", () =>
      choisirPhotoColo((id) => {
        boite.photoId = id;
        sauverColo();
        afficherVueColo();
      }),
    );
    zone.appendChild(vide);
  } else {
    const cadre = elColo("div", "photo-nuancier");
    const img = imagePhotoColo(boite.photoId, `Nuancier ${boite.nom}`);
    cadre.appendChild(img);
    // Les couleurs déjà attrapées : de petits ronds numérotés sur la photo
    boite.couleurs.forEach((c, i) => {
      const marque = elColo("button", "marque-nuancier", String(i + 1));
      marque.type = "button";
      marque.style.left = `${c.x * 100}%`;
      marque.style.top = `${c.y * 100}%`;
      marque.style.background = c.couleur;
      marque.setAttribute("aria-label", `Couleur n° ${i + 1}${c.nom ? ` (${c.nom})` : ""}`);
      if (vue.retrouver === c.id || couleurChoisieColo === c.id) marque.classList.add("retrouvee");
      marque.addEventListener("click", (e) => {
        e.stopPropagation();
        couleurAttrapeeColo = null;
        couleurChoisieColo = c.id;
        afficherVueColo();
      });
      cadre.appendChild(marque);
    });
    if (couleurAttrapeeColo) {
      const visee = elColo("span", "visee-nuancier");
      visee.style.left = `${couleurAttrapeeColo.x * 100}%`;
      visee.style.top = `${couleurAttrapeeColo.y * 100}%`;
      cadre.appendChild(visee);
    }
    cadre.addEventListener("click", (e) => {
      const bord = img.getBoundingClientRect();
      const x = (e.clientX - bord.left) / bord.width;
      const y = (e.clientY - bord.top) / bord.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      const couleur = pipetteColo(img, x, y);
      if (!couleur) {
        montrerPetitMessage("La couleur n'a pas pu être lue sur cette photo");
        return;
      }
      couleurAttrapeeColo = { couleur, x, y };
      couleurChoisieColo = null;
      afficherVueColo();
    });
    zone.appendChild(cadre);
    if (vue.retrouver) setTimeout(() => cadre.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }

  // La couleur attrapée (nouvelle) ou choisie (déjà gardée)
  const choisie = boite.couleurs.find((c) => c.id === couleurChoisieColo);
  if (couleurAttrapeeColo || choisie) {
    const carte = elColo("div", "carte attrapee-colo");
    carte.appendChild(elColo("p", "etiquette-colo", choisie ? `COULEUR N° ${boite.couleurs.indexOf(choisie) + 1}` : "COULEUR ATTRAPÉE"));
    const ligne = elColo("div", "ligne-attrapee-colo");
    const rond = elColo("span", "pastille-colo grande");
    rond.style.background = choisie ? choisie.couleur : couleurAttrapeeColo.couleur;
    const nom = document.createElement("input");
    nom.type = "text";
    nom.className = "champ-note";
    nom.maxLength = 30;
    nom.placeholder = "Un nom ou un code, si tu veux";
    nom.value = choisie ? choisie.nom || "" : "";
    nom.setAttribute("aria-label", "Nom ou code de la couleur");
    ligne.append(rond, nom);
    carte.appendChild(ligne);
    const boutons = elColo("div", "boutons-colo");
    if (choisie) {
      nom.addEventListener("change", () => {
        choisie.nom = nom.value.trim();
        sauverColo();
      });
      boutons.append(
        boutonColo(choisie.racheter ? "✓ À racheter" : "À racheter", !!choisie.racheter, () => {
          choisie.nom = nom.value.trim();
          choisie.racheter = !choisie.racheter;
          sauverColo();
          if (choisie.racheter) montrerPetitMessage("Notée « à racheter » ✦");
          afficherVueColo();
        }),
        boutonColo("Retirer", false, () =>
          agirAvecAnnuler({
            tiroir: atelier,
            message: "Couleur retirée du nuancier",
            action: () => {
              boite.couleurs = boite.couleurs.filter((c) => c !== choisie);
              couleurChoisieColo = null;
              sauverColo();
            },
            apres: () => afficherVueColo(),
          }), "trash-2"),
      );
    } else {
      const garder = (racheter) => {
        const c = { id: `c-${nouvelId()}-${Math.random().toString(36).slice(2, 5)}`, couleur: couleurAttrapeeColo.couleur, x: couleurAttrapeeColo.x, y: couleurAttrapeeColo.y, nom: nom.value.trim(), racheter };
        boite.couleurs.push(c);
        couleurAttrapeeColo = null;
        couleurChoisieColo = null;
        sauverColo();
        montrerPetitMessage(racheter ? "Gardée, et notée « à racheter » ✦" : `Couleur n° ${boite.couleurs.length} gardée ✦`);
        afficherVueColo();
      };
      boutons.append(boutonColo("♥ La garder", true, () => garder(false)), boutonColo("À racheter", false, () => garder(true)));
    }
    carte.appendChild(boutons);
    zone.appendChild(carte);
  } else if (boite.photoId) {
    zone.appendChild(elColo("p", "sous-titre petit", "Touche la photo pour attraper une couleur, comme une pipette. Les ronds numérotés sont celles que tu as gardées."));
  }

  // À racheter (toutes boîtes)
  if (aRacheter.length) {
    zone.appendChild(titreColo("À racheter"));
    const liste = elColo("div", "carte ronds-colo libres");
    aRacheter.forEach((c) =>
      liste.appendChild(
        rondCouleur(c.couleur, c.nom || `${c.boite} n° ${c.numero}`, () => {
          vue.id = c.boiteId;
          couleurChoisieColo = c.id;
          couleurAttrapeeColo = null;
          afficherVueColo();
        }),
      ),
    );
    zone.appendChild(liste);
  }

  const actions = elColo("div", "boutons-colo discrets");
  if (boite.photoId)
    actions.appendChild(
      boutonColo("Refaire la photo", false, () =>
        choisirPhotoColo((id) => {
          boite.photoId = id;
          sauverColo();
          montrerPetitMessage("Nouvelle photo. Les couleurs gardées restent ✦");
          afficherVueColo();
        }), "camera"),
    );
  actions.append(
    boutonColo("Renommer", false, () =>
      ouvrirEdition({
        titre: "Cette boîte",
        champs: [{ cle: "nom", nom: "Son nom", valeur: boite.nom }],
        enregistrer: (v) => {
          if (v.nom) boite.nom = v.nom;
          sauverColo();
          afficherVueColo();
        },
      }), "pencil"),
    boutonColo("Retirer la boîte", false, () =>
      agirAvecAnnuler({
        tiroir: atelier,
        message: `« ${boite.nom} » est retirée`,
        action: () => {
          loisir.nuanciers = loisir.nuanciers.filter((n) => n.id !== boite.id);
          vue.id = "";
          sauverColo();
        },
        apres: () => afficherVueColo(),
      }), "trash-2"),
  );
  zone.appendChild(actions);
}

function nouvelleBoiteColo(loisir) {
  ouvrirEdition({
    titre: "Une boîte de couleurs",
    champs: [{ cle: "nom", nom: "Son nom (Feutres pinceau, Crayons, Posca…)", valeur: "" }],
    enregistrer: (v) => {
      if (!v.nom) return;
      const boite = { id: `boite-${nouvelId()}`, nom: v.nom, photoId: "", couleurs: [] };
      loisir.nuanciers.push(boite);
      sauverColo();
      const vue = pileVuesColo[pileVuesColo.length - 1];
      if (vue && vue.vue === "nuancier") {
        vue.id = boite.id;
        afficherVueColo();
      } else ouvrirVueColo({ vue: "nuancier", id: boite.id });
    },
  });
}

// La pipette : la moyenne d'un petit carré de pixels autour du doigt
function pipetteColo(img, x, y) {
  try {
    const l = img.naturalWidth;
    const h = img.naturalHeight;
    if (!l || !h) return "";
    const toile = document.createElement("canvas");
    toile.width = l;
    toile.height = h;
    const ctx = toile.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const r = Math.max(2, Math.round(Math.min(l, h) / 120));
    const px = Math.min(l - r - 1, Math.max(r, Math.round(x * l)));
    const py = Math.min(h - r - 1, Math.max(r, Math.round(y * h)));
    const d = ctx.getImageData(px - r, py - r, r * 2 + 1, r * 2 + 1).data;
    let R = 0;
    let G = 0;
    let B = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      R += d[i];
      G += d[i + 1];
      B += d[i + 2];
    }
    return "#" + [R, G, B].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return "";
  }
}

// =====================================================
// C5 · Mes palettes
// =====================================================

let decalagePaletteColo = 0;
// Un petit hasard qui ne change pas de la journée (sauf si tu demandes « une autre »)
function hasardColo(graine) {
  let h = 2166136261;
  for (const c of graine) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
function paletteDuJourColo(loisir) {
  const toutes = couleursAttrapees(loisir);
  if (toutes.length < 3) return null;
  const hasard = hasardColo(`${aujourdhuiEnTexte()}-${decalagePaletteColo}`);
  const melange = [...toutes];
  for (let i = melange.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [melange[i], melange[j]] = [melange[j], melange[i]];
  }
  return melange.slice(0, Math.min(5, melange.length));
}

function vuePalettesColo(loisir, vue, zone, titre, resume) {
  titre.textContent = "Mes palettes";
  resume.textContent = "Des harmonies prêtes à colorier";
  const duJour = paletteDuJourColo(loisir);
  const carte = elColo("div", "carte palette-jour-colo");
  carte.appendChild(elColo("p", "etiquette-colo rose", "LA PALETTE DU JOUR · PRISE DANS TON NUANCIER"));
  if (duJour) {
    const ronds = elColo("div", "ronds-colo");
    duJour.forEach((c) => ronds.appendChild(rondCouleur(c.couleur, c.nom || `n° ${c.numero}`, () => ouvrirVueColo({ vue: "nuancier", id: c.boiteId, retrouver: c.id }))));
    carte.appendChild(ronds);
    carte.appendChild(elColo("p", "sous-titre petit", "Touche une couleur pour la retrouver sur la photo de ton nuancier."));
    const boutons = elColo("div", "boutons-colo");
    boutons.append(
      boutonColo("Une autre", false, () => {
        decalagePaletteColo += 1;
        afficherVueColo();
      }, "refresh-cw"),
      boutonColo("♥ La garder", true, () =>
        ouvrirEdition({
          titre: "Garder cette palette",
          champs: [{ cle: "nom", nom: "Son petit nom", valeur: "" }],
          enregistrer: (v) => {
            loisir.palettesColo.push({ id: `pal-${nouvelId()}`, nom: v.nom || "Ma palette", couleurs: duJour.map((c) => c.couleur) });
            sauverColo();
            montrerPetitMessage("Palette gardée ✦");
            afficherVueColo();
          },
        }),
      ),
    );
    carte.appendChild(boutons);
  } else {
    carte.appendChild(elColo("p", "", "Attrape au moins 3 couleurs dans ton nuancier : la palette du jour sera tirée de tes vraies couleurs."));
    carte.appendChild(boutonColo("Mon nuancier", true, () => ouvrirVueColo({ vue: "nuancier" }), "palette"));
  }
  zone.appendChild(carte);

  const pages = loisir.pagesColo;
  loisir.palettesColo.forEach((pal) => {
    const b = elColo("button", "carte palette-gardee-colo");
    b.type = "button";
    const haut = elColo("span", "haut-palette-colo");
    const utilisee = pages.filter((p) => p.paletteId === pal.id).length;
    haut.append(elColo("strong", "", pal.nom), elColo("small", "", utilisee ? `${utilisee} page${utilisee > 1 ? "s" : ""}` : ""));
    const bande = elColo("span", "bande-palette-colo");
    pal.couleurs.forEach((c) => {
      const s = elColo("span");
      s.style.background = c;
      bande.appendChild(s);
    });
    b.append(haut, bande);
    b.addEventListener("click", () => actionsPaletteColo(loisir, pal));
    zone.appendChild(b);
  });

  const attrapees = couleursAttrapees(loisir).slice(-5);
  if (attrapees.length >= 2) {
    const b = elColo("div", "carte palette-gardee-colo");
    const haut = elColo("span", "haut-palette-colo");
    haut.append(elColo("strong", "", "Mes couleurs attrapées ♥"), elColo("small", "", "les dernières"));
    const bande = elColo("span", "bande-palette-colo");
    attrapees.forEach((c) => {
      const s = elColo("span");
      s.style.background = c.couleur;
      bande.appendChild(s);
    });
    b.append(haut, bande);
    zone.appendChild(b);
  }
  zone.appendChild(elColo("p", "sous-titre petit", "Touche une palette gardée pour la poser sur ta page en cours."));
}

function actionsPaletteColo(loisir, pal) {
  const page = pageColoDuMoment(loisir);
  const contenu = elColo("div", "boutons-feuille-colo");
  if (page)
    contenu.appendChild(
      boutonColo(`La poser sur « ${nomPageColo(loisir, page)} »`, true, () => {
        page.palette = pal.couleurs.map((c) => ({ couleur: c, nom: "" }));
        page.paletteId = pal.id;
        sauverColo();
        fermerFeuilleLivre();
        montrerPetitMessage("Palette posée sur ta page ✦");
        rafraichirColo();
      }),
    );
  contenu.append(
    boutonColo("Renommer", false, () => {
      fermerFeuilleLivre();
      ouvrirEdition({
        titre: "Cette palette",
        champs: [{ cle: "nom", nom: "Son petit nom", valeur: pal.nom }],
        enregistrer: (v) => {
          if (v.nom) pal.nom = v.nom;
          sauverColo();
          afficherVueColo();
        },
      });
    }),
    boutonColo("Retirer", false, () => {
      fermerFeuilleLivre();
      agirAvecAnnuler({
        tiroir: atelier,
        message: `Palette « ${pal.nom} » retirée`,
        action: () => {
          loisir.palettesColo = loisir.palettesColo.filter((p) => p !== pal);
          sauverColo();
        },
        apres: () => afficherVueColo(),
      });
    }),
  );
  ouvrirFeuilleLivre(pal.nom, contenu);
}

// =====================================================
// C7 · Mes défis
// =====================================================

let surpriseColo = Math.floor(Math.random() * DEFIS_SURPRISE_COLO.length);

function carteSurpriseColo(loisir) {
  const carte = elColo("div", "carte surprise-colo");
  carte.appendChild(elColo("p", "etiquette-colo rose", "LE DÉFI SURPRISE"));
  const texte = DEFIS_SURPRISE_COLO[surpriseColo % DEFIS_SURPRISE_COLO.length];
  carte.appendChild(elColo("p", "texte-surprise-colo", `« ${texte} »`));
  const boutons = elColo("div", "boutons-colo");
  boutons.append(
    boutonColo("Un autre", false, () => {
      surpriseColo = (surpriseColo + 1 + Math.floor(Math.random() * (DEFIS_SURPRISE_COLO.length - 1))) % DEFIS_SURPRISE_COLO.length;
      rafraichirColo();
    }, "refresh-cw"),
    boutonColo("C'est parti", true, () => lancerDefiColo(loisir, texte)),
  );
  carte.appendChild(boutons);
  return carte;
}

// Un défi se joue sur une page : celle en cours, ou une nouvelle
function choisirPagePourDefi(loisir, quandChoisie) {
  const contenu = elColo("div", "boutons-feuille-colo");
  const page = pageColoDuMoment(loisir);
  if (page)
    contenu.appendChild(
      boutonColo(`Sur « ${nomPageColo(loisir, page)} »`, true, () => {
        fermerFeuilleLivre();
        quandChoisie(page);
      }),
    );
  contenu.appendChild(
    boutonColo("Sur une nouvelle page", !page, () => {
      fermerFeuilleLivre();
      nouvellePageColo(loisir, "", null, quandChoisie);
    }),
  );
  const autres = loisir.pagesColo.filter((p) => !p.fini && p !== page).slice(0, 4);
  autres.forEach((p) =>
    contenu.appendChild(
      boutonColo(nomPageColo(loisir, p), false, () => {
        fermerFeuilleLivre();
        quandChoisie(p);
      }),
    ),
  );
  ouvrirFeuilleLivre("Sur quelle page ?", contenu);
}

function lancerDefiColo(loisir, texte, options) {
  choisirPagePourDefi(loisir, (page) => {
    page.defi = texte;
    page.touche = new Date().toISOString();
    sauverColo();
    ouvrirJeColorie(page.id, options);
  });
}

function vueDefisColo(loisir, vue, zone, titre, resume) {
  titre.textContent = "Mes défis";
  const reussis = loisir.pagesColo.filter((p) => p.fini && p.defi).length;
  resume.textContent = reussis ? `${reussis} défi${reussis > 1 ? "s" : ""} réussi${reussis > 1 ? "s" : ""} ✦` : "Pour colorier autrement, juste pour jouer";
  zone.appendChild(carteSurpriseColo(loisir));
  const mois = new Date().getMonth();
  const nomMois = new Date().toLocaleDateString("fr-FR", { month: "long" });
  const morceaux = loisir.defiColo.morceaux;
  const tuiles = [
    ["🧩", "La page en morceaux", "Une case par jour, tirée au sort", "jaune", morceaux ? `${morceaux.faites.length} / ${morceaux.decoupe}` : "", () => ouvrirVueColo({ vue: "morceaux" })],
    ["🙈", "À l'aveugle", "Pioche tes feutres sans regarder", "lavande", "", () => ouvrirVueColo({ vue: "aveugle" })],
    ["🎲", "Le dé des couleurs", "Le dé choisit la couleur de chaque zone", "menthe", "", () => ouvrirDeColo(loisir)],
    ["⏳", "15 minutes", "Un quart d'heure, on s'arrête où on en est", "rose", "", () => lancerDefiColo(loisir, "15 minutes", { minutes: 15 })],
    ["🌙", "Une seule teinte", "Tout en nuances d'une couleur", "bleu", "", () => {
      const teinte = TEINTES_COLO[Math.floor(Math.random() * TEINTES_COLO.length)];
      montrerPetitMessage(`Ta teinte : ${teinte} ✦`);
      lancerDefiColo(loisir, `Tout en nuances de ${teinte}`);
    }],
    ["✦", "Le défi du mois", `${THEMES_MOIS_COLO[mois]}, en ${nomMois}`, "peche", "", () => lancerDefiColo(loisir, `Défi de ${nomMois} : ${THEMES_MOIS_COLO[mois]}`)],
  ];
  const grille = elColo("div", "grille-defis-colo");
  tuiles.forEach(([icone, nom, desc, teinte, badge, action]) => {
    const b = elColo("button", `tuile-defi-colo ${teinte}`);
    b.type = "button";
    b.append(elColo("span", "icone-defi-colo", icone), elColo("strong", "", nom), elColo("small", "", desc));
    if (badge) b.appendChild(elColo("span", "badge-tuile-colo", badge));
    b.addEventListener("click", action);
    grille.appendChild(b);
  });
  zone.appendChild(grille);
  zone.appendChild(elColo("p", "sous-titre petit", "Rien d'obligatoire. Tes défis réussis gardent leur photo dans ta galerie, avec un petit badge ✦"));
}

// ---------- Le dé des couleurs ----------
function couleursDuDe(loisir) {
  const page = pageColoDuMoment(loisir);
  if (page && page.palette.length >= 2) return { source: "la palette de ta page", couleurs: page.palette.slice(0, 6).map((c) => ({ couleur: c.couleur, nom: c.nom })) };
  const attrapees = couleursAttrapees(loisir);
  if (attrapees.length >= 2) return { source: "ton nuancier", couleurs: attrapees.map((c) => ({ couleur: c.couleur, nom: c.nom || `${c.boite} n° ${c.numero}` })) };
  return null;
}
function ouvrirDeColo(loisir) {
  const contenu = elColo("div", "de-colo");
  const face = elColo("div", "face-de-colo", "🎲");
  const texte = elColo("p", "sous-titre", "");
  const source = couleursDuDe(loisir);
  const lancer = () => {
    face.classList.remove("roule");
    void face.offsetWidth;
    face.classList.add("roule");
    if (source) {
      const c = source.couleurs[Math.floor(Math.random() * source.couleurs.length)];
      face.textContent = "";
      face.style.background = c.couleur;
      texte.textContent = c.nom ? `Cette zone : ${c.nom}` : "Cette zone, dans cette couleur ✦";
    } else {
      const n = 1 + Math.floor(Math.random() * 6);
      face.style.background = "";
      face.textContent = String(n);
      texte.textContent = `Le ${n === 1 ? "1er" : `${n}e`} feutre de ta rangée, pour cette zone ✦`;
    }
  };
  contenu.append(face, texte, boutonColo("Lancer le dé", true, lancer, "dices"));
  contenu.appendChild(elColo("p", "sous-titre petit", source ? `Les couleurs viennent de ${source.source}. Une zone, un lancer.` : "Aligne 6 feutres devant toi : le dé choisit lequel prendre pour chaque zone."));
  ouvrirFeuilleLivre("Le dé des couleurs", contenu);
  lancer();
}

// ---------- C8 · La page en morceaux ----------
function vueMorceauxColo(loisir, vue, zone, titre, resume) {
  titre.textContent = "La page en morceaux";
  let m = loisir.defiColo.morceaux;
  const page = m && pageColoDe(loisir, m.pageId);
  if (!m || !page) {
    loisir.defiColo.morceaux = null;
    resume.textContent = "Une case par jour, tirée au sort";
    const carte = elColo("div", "carte explication-colo");
    carte.append(
      elColo("p", "", "Prends ta page encore blanche en photo. L'appli la découpe en cases et t'en tire une par jour : tu ne colories que celle-là, et tu découvres le reste petit à petit."),
      boutonColo("Choisir ma page", true, () =>
        choisirPagePourDefi(loisir, (p) => {
          const commencer = (photoId) => {
            const ordre = melangerColo(DECOUPE_COLO);
            loisir.defiColo.morceaux = { pageId: p.id, photoId, decoupe: DECOUPE_COLO, ordre, tirees: [], faites: [], jour: "" };
            p.defi = "La page en morceaux";
            sauverColo();
            if (pileVuesColo.length && pileVuesColo[pileVuesColo.length - 1].vue === "morceaux") afficherVueColo();
            else ouvrirVueColo({ vue: "morceaux" });
          };
          const derniere = p.photos.length ? p.photos[0].id : "";
          if (derniere) commencer(derniere);
          else
            choisirPhotoColo((id) => {
              p.photos.push({ id, date: aujourdhuiEnTexte() });
              commencer(id);
            });
        }),
      ),
    );
    zone.appendChild(carte);
    return;
  }
  resume.textContent = `${nomPageColo(loisir, page)} · ${m.faites.length} case${m.faites.length > 1 ? "s" : ""} sur ${m.decoupe}`;

  // La case du jour : une nouvelle chaque jour, tant que la précédente est finie
  const aujourdhui = aujourdhuiEnTexte();
  const enCours = m.tirees.filter((i) => !m.faites.includes(i));
  if (!enCours.length && m.jour !== aujourdhui && m.faites.length < m.decoupe) tirerCaseColo(m);
  const caseDuJour = m.tirees.filter((i) => !m.faites.includes(i)).slice(-1)[0];

  const cote = Math.round(Math.sqrt(m.decoupe));
  const cadre = elColo("div", "morceaux-colo");
  cadre.appendChild(imagePhotoColo(m.photoId, "Ta page"));
  const grille = elColo("div", "grille-morceaux-colo");
  grille.style.gridTemplateColumns = `repeat(${cote}, 1fr)`;
  grille.style.gridTemplateRows = `repeat(${cote}, 1fr)`;
  for (let i = 0; i < m.decoupe; i++) {
    const c = elColo("span", "case-morceau-colo");
    if (m.faites.includes(i)) c.classList.add("faite");
    else if (i === caseDuJour) c.classList.add("du-jour");
    else c.textContent = String(i + 1);
    grille.appendChild(c);
  }
  cadre.appendChild(grille);
  zone.appendChild(cadre);

  if (m.faites.length >= m.decoupe) {
    const fin = elColo("div", "carte explication-colo");
    fin.append(elColo("strong", "", "Toutes les cases sont faites ✦"), elColo("p", "", "Une photo de ta page entière, pour la galerie ?"));
    fin.appendChild(
      boutonColo("Ma page finie", true, () =>
        choisirPhotoColo((id) => {
          page.photos.push({ id, date: aujourdhuiEnTexte() });
          page.fini = aujourdhuiEnTexte();
          page.defi = "La page en morceaux";
          loisir.defiColo.morceaux = null;
          sauverColo();
          montrerPetitMessage("Défi réussi, bravo ✦");
          ouvrirVueColo({ vue: "page", id: page.id }, true);
        }), "camera"),
    );
    zone.appendChild(fin);
  } else if (caseDuJour !== undefined) {
    const carte = elColo("div", "carte jour-morceaux-colo");
    carte.appendChild(elColo("p", "etiquette-colo rose", `AUJOURD'HUI · CASE ${caseDuJour + 1}`));
    carte.appendChild(elColo("p", "", "Colorie seulement cette case. Tu découvres le reste petit à petit."));
    const boutons = elColo("div", "boutons-colo");
    boutons.append(
      boutonColo("Case finie ✦", true, () => {
        m.faites.push(caseDuJour);
        sauverColo();
        montrerPetitMessage(m.faites.length >= m.decoupe ? "Dernière case, bravo ✦" : "Case finie ✦ La suivante, demain");
        afficherVueColo();
      }),
      boutonColo("Je colorie", false, () => ouvrirJeColorie(page.id), "pencil"),
    );
    if (m.tirees.length < m.decoupe)
      boutons.appendChild(
        boutonColo("Une autre case", false, () => {
          m.tirees = m.tirees.filter((i) => i !== caseDuJour);
          m.ordre.push(caseDuJour);
          tirerCaseColo(m);
          sauverColo();
          afficherVueColo();
        }, "refresh-cw"),
      );
    carte.appendChild(boutons);
    zone.appendChild(carte);
  } else {
    const carte = elColo("div", "carte jour-morceaux-colo");
    carte.append(elColo("p", "", "La case d'aujourd'hui est faite ✦ La prochaine se tire demain."));
    carte.appendChild(
      boutonColo("J'en veux une autre aujourd'hui", false, () => {
        tirerCaseColo(m);
        sauverColo();
        afficherVueColo();
      }),
    );
    zone.appendChild(carte);
  }

  // La découpe ne se change qu'au début
  if (!m.faites.length) {
    const decoupe = elColo("div", "filtres-colo");
    decoupe.appendChild(elColo("span", "sous-titre petit", "Découpe :"));
    [4, 9, 16].forEach((n) =>
      decoupe.appendChild(
        pastilleColo(`en ${n}`, m.decoupe === n, () => {
          Object.assign(m, { decoupe: n, ordre: melangerColo(n), tirees: [], faites: [], jour: "" });
          sauverColo();
          afficherVueColo();
        }),
      ),
    );
    zone.appendChild(decoupe);
  }
  zone.appendChild(
    boutonColo("Arrêter ce défi", false, () =>
      agirAvecAnnuler({
        tiroir: atelier,
        message: "Défi arrêté (ta page reste là)",
        action: () => {
          loisir.defiColo.morceaux = null;
          sauverColo();
        },
        apres: () => afficherVueColo(),
      }),
    ),
  );
}
function melangerColo(n) {
  const ordre = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return ordre;
}
function tirerCaseColo(m) {
  const restantes = m.ordre.filter((i) => !m.tirees.includes(i));
  if (!restantes.length) return;
  m.tirees.push(restantes[0]);
  m.ordre = m.ordre.filter((i) => i !== restantes[0]);
  m.jour = aujourdhuiEnTexte();
}

// ---------- C9 · À l'aveugle ----------
let aveugleColo = { nombre: 4, retournees: 0 };
function vueAveugleColo(loisir, vue, zone, titre, resume) {
  titre.textContent = "À l'aveugle";
  resume.textContent = "Les yeux fermés, la main dans la boîte";
  const etape = (n, nom, texte) => {
    const c = elColo("div", "carte etape-aveugle-colo");
    c.append(elColo("p", "etiquette-colo", `${n} · ${nom}`), elColo("p", "", texte));
    return c;
  };
  zone.appendChild(etape(1, "PIOCHE", `Pioche ${aveugleColo.nombre} feutres sans regarder et mets-les dans un verre. Interdit de tricher !`));
  const nombres = elColo("div", "filtres-colo");
  [3, 4, 5, 6].forEach((n) =>
    nombres.appendChild(
      pastilleColo(`${n} feutres`, aveugleColo.nombre === n, () => {
        aveugleColo = { nombre: n, retournees: Math.min(aveugleColo.retournees, n) };
        afficherVueColo();
      }),
    ),
  );
  zone.appendChild(nombres);
  const cartes = elColo("div", "cartes-aveugle-colo");
  for (let i = 0; i < aveugleColo.nombre; i++) {
    const b = elColo("button", "carte-aveugle-colo" + (i < aveugleColo.retournees ? " retournee" : ""));
    b.type = "button";
    b.textContent = i < aveugleColo.retournees ? `✓ ${i === 0 ? "1re" : `${i + 1}e`}` : "?";
    b.setAttribute("aria-label", i < aveugleColo.retournees ? `Couleur ${i + 1} découverte` : `Découvrir la couleur ${i + 1}`);
    b.addEventListener("click", () => {
      if (i === aveugleColo.retournees) {
        aveugleColo.retournees += 1;
        montrerPetitMessage("Sors un feutre du verre : surprise ✦");
        afficherVueColo();
      }
    });
    cartes.appendChild(b);
  }
  zone.appendChild(cartes);
  zone.appendChild(etape(2, "COLORIE", "Une couleur à la fois : tu la découvres en la sortant du verre. Touche une carte pour la retourner."));
  zone.appendChild(etape(3, "LA SURPRISE", "Une photo à la fin. Souvent, les plus jolies pages viennent des couleurs qu'on n'aurait jamais choisies ✦"));
  zone.appendChild(
    boutonColo("Ma page finie", true, () =>
      choisirPhotoColo((id) => {
        const page = creerPageColo(loisir, { nom: `À l'aveugle · ${formaterDate(aujourdhuiEnTexte(), false)}`, defi: "À l'aveugle" });
        page.photos.push({ id, date: aujourdhuiEnTexte() });
        page.fini = aujourdhuiEnTexte();
        aveugleColo = { nombre: aveugleColo.nombre, retournees: 0 };
        sauverColo();
        montrerPetitMessage("Défi réussi, bravo ✦");
        ouvrirVueColo({ vue: "page", id: page.id }, true);
      }), "camera"),
  );
}

// =====================================================
// C6 · « Je colorie » : l'écran doux
// =====================================================

let verrouColo = null;
let seanceColo = null; // { pageId, debut, cumul (ms), pause, minutes (compte à rebours), minuteur }

async function garderLEcranColo() {
  try {
    if ("wakeLock" in navigator) verrouColo = await navigator.wakeLock.request("screen");
  } catch (e) {
    verrouColo = null;
  }
}
function lacherLEcranColo() {
  if (verrouColo) verrouColo.release().catch(() => {});
  verrouColo = null;
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && document.getElementById("je-colorie")) garderLEcranColo();
});

function ouvrirJeColorie(pageId, options = {}) {
  const loisir = loisirDe(loisirOuvert);
  const page = loisir && estColoriage(loisir) && pageColoDe(preparerColo(loisir), pageId);
  if (!page) return;
  fermerJeColorie(true);
  seanceColo = { pageId, debut: Date.now(), cumul: 0, pause: false, minutes: options.minutes || 0, sonne: false };
  const ecran = elColo("div");
  ecran.id = "je-colorie";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-label", `Je colorie : ${nomPageColo(loisir, page)}`);
  document.body.appendChild(ecran);
  document.body.classList.add("sans-defilement");
  garderLEcranColo();
  dessinerJeColorie();
  seanceColo.minuteur = setInterval(majTempsColo, 1000);
}

function tempsSeanceColo() {
  if (!seanceColo) return 0;
  return seanceColo.cumul + (seanceColo.pause ? 0 : Date.now() - seanceColo.debut);
}
function texteMinuteurColo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, "0")}` : `${m}:${String(s % 60).padStart(2, "0")}`;
}
function majTempsColo() {
  const temps = document.getElementById("temps-je-colorie");
  if (!temps || !seanceColo) return;
  const ecoule = tempsSeanceColo();
  if (seanceColo.minutes) {
    const reste = seanceColo.minutes * 60000 - ecoule;
    temps.textContent = texteMinuteurColo(reste);
    if (reste <= 0 && !seanceColo.sonne) {
      seanceColo.sonne = true;
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      document.getElementById("sous-temps-je-colorie").textContent = "C'est l'heure, tu t'arrêtes où tu en es ✦";
      montrerPetitMessage("Le quart d'heure est passé ✦");
    }
  } else temps.textContent = texteMinuteurColo(ecoule);
}

function dessinerJeColorie() {
  const ecran = document.getElementById("je-colorie");
  const loisir = loisirDe(loisirOuvert);
  if (!ecran || !seanceColo || !loisir) return;
  const page = pageColoDe(preparerColo(loisir), seanceColo.pageId);
  if (!page) return fermerJeColorie();
  ecran.replaceChildren();
  const haut = elColo("div", "haut-je-colorie");
  const retour = elColo("button", "retour-je-colorie");
  retour.type = "button";
  retour.append(creerIcone("chevron-left"), ` ${nomPageColo(loisir, page)}`);
  retour.addEventListener("click", () => finirSeanceColo());
  haut.append(retour, elColo("span", "", "l'écran reste allumé"));
  ecran.appendChild(haut);

  const centre = elColo("div", "centre-je-colorie");
  const rond = vignetteColo(page, "rond-je-colorie");
  const temps = elColo("b", "temps-je-colorie");
  temps.id = "temps-je-colorie";
  const sous = elColo("span", "sous-temps-je-colorie", seanceColo.minutes ? `encore, sur ${seanceColo.minutes} minutes` : "de douceur aujourd'hui");
  sous.id = "sous-temps-je-colorie";
  centre.append(rond, temps, sous);
  if (page.defi) centre.appendChild(elColo("p", "defi-je-colorie", `✦ ${page.defi}`));
  ecran.appendChild(centre);

  if (page.palette.length) {
    const pal = elColo("div", "palette-je-colorie");
    pal.appendChild(elColo("p", "etiquette-colo", "MA PALETTE"));
    const ronds = elColo("div", "ronds-colo");
    page.palette.forEach((c) => ronds.appendChild(rondCouleur(c.couleur, c.nom)));
    pal.appendChild(ronds);
    ecran.appendChild(pal);
  }

  const boutons = elColo("div", "boutons-je-colorie");
  const pause = boutonColo(seanceColo.pause ? "Reprendre" : "Pause", false, () => {
    if (seanceColo.pause) {
      seanceColo.debut = Date.now();
      seanceColo.pause = false;
    } else {
      seanceColo.cumul = tempsSeanceColo();
      seanceColo.pause = true;
    }
    dessinerJeColorie();
  }, seanceColo.pause ? "play" : "pause");
  boutons.append(pause, boutonColo("Fini pour aujourd'hui ✦", true, () => finirSeanceColo()));
  ecran.appendChild(boutons);
  majTempsColo();
}

// « Fini pour aujourd'hui » : on garde la séance, et une photo si tu veux
function finirSeanceColo() {
  const loisir = loisirDe(loisirOuvert);
  if (!seanceColo || !loisir) return fermerJeColorie();
  const page = pageColoDe(preparerColo(loisir), seanceColo.pageId);
  const minutes = Math.round(tempsSeanceColo() / 60000);
  if (!page || minutes < 1) {
    fermerJeColorie();
    if (page && minutes < 1) montrerPetitMessage("Moins d'une minute : rien de noté, à tout à l'heure ✦");
    return;
  }
  seanceColo.cumul = tempsSeanceColo();
  seanceColo.pause = true;
  const ecran = document.getElementById("je-colorie");
  ecran.replaceChildren();
  const fin = elColo("div", "fin-je-colorie");
  fin.append(elColo("b", "temps-je-colorie", texteDureeColo(minutes)), elColo("p", "", "de douceur aujourd'hui ✦"));
  let photoId = "";
  let finie = false;
  const photo = boutonColo("Une photo de l'avancée", false, () =>
    choisirPhotoColo((id) => {
      photoId = id;
      photo.replaceChildren(creerIcone("check"), " Photo gardée");
    }), "camera");
  const caseFinie = elColo("button", "bouton-doux");
  caseFinie.type = "button";
  caseFinie.textContent = "☐ La page est finie";
  caseFinie.addEventListener("click", () => {
    finie = !finie;
    caseFinie.textContent = finie ? "☑ La page est finie ✦" : "☐ La page est finie";
  });
  const garder = boutonColo("Garder la séance", true, () => {
    page.minutes = (page.minutes || 0) + minutes;
    page.seances = (page.seances || 0) + 1;
    page.touche = new Date().toISOString();
    if (photoId) page.photos.push({ id: photoId, date: aujourdhuiEnTexte() });
    if (finie) page.fini = aujourdhuiEnTexte();
    loisir.essais.push({ id: String(nouvelId()), date: aujourdhuiEnTexte(), ressenti: "", note: nomPageColo(loisir, page), duree: minutes, photoId, projetId: "", pageColoId: page.id, appris: "" });
    if (loisir.etape === "envie") {
      loisir.etape = "test";
      loisir.dateDebut = aujourdhuiEnTexte();
    }
    sauverColo();
    fermerJeColorie();
    montrerPetitMessage(finie ? (page.defi ? "Défi réussi, bravo ✦" : "Une page de plus dans ta galerie ✦") : `${texteDureeColo(minutes)} de coloriage gardées ✦`);
  });
  const continuer = boutonColo("Je continue encore un peu", false, () => {
    seanceColo.debut = Date.now();
    seanceColo.pause = false;
    dessinerJeColorie();
  });
  fin.append(photo, caseFinie, garder, continuer);
  ecran.appendChild(fin);
}

function fermerJeColorie(sansRedessiner) {
  const ecran = document.getElementById("je-colorie");
  if (seanceColo && seanceColo.minuteur) clearInterval(seanceColo.minuteur);
  seanceColo = null;
  if (!ecran) return;
  ecran.remove();
  document.body.classList.remove("sans-defilement");
  lacherLEcranColo();
  if (!sansRedessiner) rafraichirColo();
}
