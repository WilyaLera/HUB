// =====================================================
// Mes voyages (maquette Voyage.dc.html, validée le 12 déc.)
//   V1 · l'accueil : le prochain voyage, mes envies d'ailleurs, mes souvenirs
//   V2 · un voyage, onglet Préparer : réservations, valise, papiers, budget
//   V3 · ma valise : ma liste de base + ce qui est propre à ce voyage, mes astuces
//   V4 · un voyage, onglet Mon guide : mes adresses, « Y aller » ouvre Google Maps
//   V5 · « Garder un post » : un lien Instagram/TikTok, une capture, un mot
//   V6 · un voyage, onglet Souvenirs : le journal jour par jour, « on y retourne ? »
//
// Tiroir « voyage » (personnel, jamais dans le foyer) :
//   { voyages: [{ id, nom, debut, fin, photoId, etoiles,
//                 reservations: [{ id, sorte, nom, detail, ref, date, heure, statut }],
//                 papiers: [{ id, nom, fait }],
//                 budget: { prevu, depense },
//                 valise: { coches: [id], retires: [id], ajouts: [{ id, nom, categorie, sous, fait }] },
//                 adresses: [{ id, nom, sorte, lieu, note, lien, photoId, star, fait, avis }],
//                 jours: [{ id, date, titre, texte, photoId }] }],
//     valiseBase: [{ id, nom, categorie }],
//     astuces: [{ id, texte, lien, photoId }],
//     reglages: { agenda: true } }
// =====================================================

const CATEGORIES_VALISE = ["Vêtements", "Toilette", "Électronique", "Divers"];
const VALISE_DE_DEPART = [
  ["T-shirts", "Vêtements"],
  ["Pantalon ou short", "Vêtements"],
  ["Sous-vêtements", "Vêtements"],
  ["Chaussettes", "Vêtements"],
  ["Pyjama", "Vêtements"],
  ["Maillot de bain", "Vêtements"],
  ["Une petite veste", "Vêtements"],
  ["Chaussures confortables", "Vêtements"],
  ["Brosse à dents et dentifrice", "Toilette"],
  ["Déodorant", "Toilette"],
  ["Shampoing", "Toilette"],
  ["Crème solaire", "Toilette"],
  ["Petite trousse à pharmacie", "Toilette"],
  ["Chargeur de téléphone", "Électronique"],
  ["Batterie externe", "Électronique"],
  ["Écouteurs", "Électronique"],
  ["Lunettes de soleil", "Divers"],
  ["Gourde", "Divers"],
  ["Un livre", "Divers"],
  ["Un sac pour le linge sale", "Divers"],
];
const PAPIERS_DE_DEPART = ["Pièce d'identité", "Billets", "Réservation du logement"];
const SORTES_ADRESSE = {
  voir: { nom: "À voir", icone: "eye" },
  manger: { nom: "À manger", icone: "utensils" },
  faire: { nom: "À faire", icone: "footprints" },
  shopping: { nom: "Shopping", icone: "shopping-bag" },
  dormir: { nom: "Dormir", icone: "bed-double" },
  idee: { nom: "Idée", icone: "lightbulb" },
};
const SORTES_RESA = {
  vol: { nom: "Vol / transport", icone: "plane", fond: "#E6EEFB" },
  logement: { nom: "Logement", icone: "bed-double", fond: "#FBE3EA" },
  location: { nom: "Location", icone: "bike", fond: "#FDEFD9" },
  activite: { nom: "Activité", icone: "ticket", fond: "#E4F3EA" },
  autre: { nom: "Autre", icone: "bookmark", fond: "#EFE8FD" },
};
// Les petites vignettes sans photo : deux couleurs du ciel
const DEGRADES_VOYAGE = [
  ["#9FB4EE", "#F6B69A"],
  ["#8FC5A6", "#9FB4EE"],
  ["#F4A7C2", "#CDBDF5"],
  ["#F4C95D", "#F6B69A"],
  ["#CDBDF5", "#9FB4EE"],
  ["#8FC5A6", "#F4C95D"],
];

const idVoy = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

let voyage = charger("voyage", null);
if (!voyage || typeof voyage !== "object") voyage = {};
if (!Array.isArray(voyage.voyages)) voyage.voyages = [];
if (!Array.isArray(voyage.valiseBase)) voyage.valiseBase = VALISE_DE_DEPART.map(([nom, categorie]) => ({ id: idVoy(), nom, categorie }));
if (!Array.isArray(voyage.astuces)) voyage.astuces = [];
if (!voyage.reglages) voyage.reglages = { agenda: true };

function voyageDAplomb(v) {
  ["reservations", "papiers", "adresses", "jours"].forEach((k) => {
    if (!Array.isArray(v[k])) v[k] = [];
  });
  if (!v.budget) v.budget = { prevu: 0, depense: 0 };
  if (!v.valise) v.valise = { coches: [], retires: [], ajouts: [] };
  ["coches", "retires", "ajouts"].forEach((k) => {
    if (!Array.isArray(v.valise[k])) v.valise[k] = [];
  });
  if (typeof v.etoiles !== "number") v.etoiles = 0;
  return v;
}
voyage.voyages.forEach(voyageDAplomb);

function sauvegarderVoyage() {
  sauvegarder("voyage", voyage);
}
const trouverVoyage = (id) => voyage.voyages.find((v) => v.id === id) || null;

// ---------- Les dates ----------
const joursEntreVoy = (a, b) => Math.round((texteEnDate(b) - texteEnDate(a)) / 86400000);
function etatVoyage(v) {
  if (!v.debut) return "envie";
  const auj = aujourdhuiEnTexte();
  const fin = v.fin || v.debut;
  if (fin < auj) return "passe";
  if (v.debut <= auj) return "encours";
  return "avenir";
}
function texteDatesVoy(v) {
  if (!v.debut) return "Une envie d'ailleurs";
  if (!v.fin || v.fin === v.debut) return formaterDate(v.debut, false);
  const nuits = joursEntreVoy(v.debut, v.fin);
  return `${formaterDate(v.debut, false)} → ${formaterDate(v.fin, false)} · ${nuits} nuit${nuits > 1 ? "s" : ""}`;
}
function texteMoisVoy(v) {
  const d = texteEnDate(v.debut);
  return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}
const nbJoursVoy = (v) => (v.debut ? joursEntreVoy(v.debut, v.fin || v.debut) + 1 : 0);
function compteAReboursVoy(v) {
  const etat = etatVoyage(v);
  if (etat === "encours") return `C'EST PARTI · JOUR ${joursEntreVoy(v.debut, aujourdhuiEnTexte()) + 1}`;
  const n = joursEntreVoy(aujourdhuiEnTexte(), v.debut);
  if (n === 1) return "C'EST DEMAIN ✦";
  return `DANS ${n} JOURS ✦`;
}
const prochainsVoyages = () =>
  voyage.voyages.filter((v) => ["avenir", "encours"].includes(etatVoyage(v))).sort((a, b) => a.debut.localeCompare(b.debut));
const enviesVoyage = () => voyage.voyages.filter((v) => etatVoyage(v) === "envie");
const souvenirsVoyage = () => voyage.voyages.filter((v) => etatVoyage(v) === "passe").sort((a, b) => b.debut.localeCompare(a.debut));

// ---------- La valise ----------
function lignesValise(v) {
  const base = voyage.valiseBase
    .filter((b) => !v.valise.retires.includes(b.id))
    .map((b) => ({ id: b.id, nom: b.nom, categorie: b.categorie, fait: v.valise.coches.includes(b.id), base: true }));
  const ajouts = v.valise.ajouts.map((a) => ({ ...a, base: false }));
  return [...base, ...ajouts];
}
function compteValise(v) {
  const l = lignesValise(v);
  return [l.filter((x) => x.fait).length, l.length];
}

// ---------- Les liens ----------
function sourceDuLien(lien) {
  if (!lien) return "";
  if (/instagram\.com/i.test(lien)) return "Instagram";
  if (/tiktok\.com/i.test(lien)) return "TikTok";
  if (/youtu\.?be/i.test(lien)) return "YouTube";
  if (/pinterest\./i.test(lien) || /pin\.it/i.test(lien)) return "Pinterest";
  if (/facebook\.com|fb\.watch/i.test(lien)) return "Facebook";
  if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/i.test(lien)) return "Maps";
  return "Lien";
}
const COULEURS_SOURCES = { Instagram: "#EFE8FD", TikTok: "#FBE3EA", YouTube: "#FDE4E1", Pinterest: "#FBE3EA", Facebook: "#E6EEFB", Maps: "#E4F3EA", Lien: "#EFE8FD" };
const premierLienVoy = (texte) => (String(texte || "").match(/https?:\/\/\S+/) || [""])[0];
const estUnLienVoy = (texte) => /^https?:\/\//i.test(String(texte || "").trim());

// « Y aller » : Google Maps directement en itinéraire
//  · un lien Google Maps avec des coordonnées (@-22.6,167.4 ou ?q=…) → on les reprend
//  · un lien court (maps.app.goo.gl) → on l'ouvre tel quel (c'est Maps qui sait où c'est)
//  · sinon : l'adresse écrite, ou le nom du lieu + la destination
function lienItineraireVoy(adresse, v) {
  const lieu = String(adresse.lieu || "").trim();
  const base = "https://www.google.com/maps/dir/?api=1&destination=";
  if (estUnLienVoy(lieu)) {
    const coords = lieu.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || lieu.match(/[?&](?:q|query|destination|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
    if (coords) return `${base}${coords[1]},${coords[2]}`;
    const q = lieu.match(/[?&](?:q|query|destination)=([^&]+)/i);
    if (q) return `${base}${q[1]}`;
    const place = lieu.match(/\/maps\/place\/([^/@?]+)/i);
    if (place) return `${base}${place[1]}`;
    return lieu;
  }
  const texte = lieu || [adresse.nom, v && v.nom].filter(Boolean).join(", ");
  return `${base}${encodeURIComponent(texte)}`;
}

// ---------- L'agenda : le départ, le retour et les réservations datées ----------
function majAgendaVoy(v) {
  if (typeof agenda === "undefined" || !agenda.elements) return;
  const prefixe = `voyage-${v.id}-`;
  agenda.elements = agenda.elements.filter((el) => !String(el.id).startsWith(prefixe));
  const supprime = !voyage.voyages.includes(v);
  if (!supprime && voyage.reglages.agenda !== false && v.debut) {
    const ev = (suffixe, titre, date, heure) =>
      agenda.elements.push({ id: prefixe + suffixe, type: "evenement", titre, date, heure: heure || "", categorie: "sorties", recurrence: "", finRepetition: "", faitLes: [] });
    ev("depart", `Départ : ${v.nom}`, v.debut);
    if (v.fin && v.fin !== v.debut) ev("retour", `Retour : ${v.nom}`, v.fin);
    v.reservations.filter((r) => r.date).forEach((r) => ev(`resa-${r.id}`, `${r.nom} (${v.nom})`, r.date, r.heure));
  }
  sauvegarderAgenda();
  if (typeof rafraichirAgenda === "function") {
    try {
      rafraichirAgenda();
    } catch (e) {
      /* l'agenda se redessinera à la prochaine ouverture */
    }
  }
}

// ---------- Les petits morceaux ----------
function elVoy(balise, classes, texte) {
  const e = document.createElement(balise);
  if (classes) e.className = classes;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function boutonVoy(texte, plein, action, icone) {
  const b = elVoy("button", plein ? "bouton" : "bouton-doux");
  b.type = "button";
  if (icone) b.append(creerIcone(icone), " ");
  b.append(texte);
  b.addEventListener("click", action);
  return b;
}
function pastilleVoy(texte, choisie, action) {
  const b = elVoy("button", "pastille-temps" + (choisie ? " choisie" : ""), texte);
  b.type = "button";
  b.setAttribute("aria-pressed", choisie);
  b.addEventListener("click", action);
  return b;
}
function titreVoy(texte, droite, action) {
  const ligne = elVoy("div", "titre-voyage");
  ligne.appendChild(elVoy("h2", "", texte));
  if (action) {
    const b = elVoy("button", "lien-titre-voyage");
    b.type = "button";
    b.append(creerIcone("plus"), droite || "");
    if (!droite) b.setAttribute("aria-label", `Ajouter : ${texte}`);
    b.addEventListener("click", action);
    ligne.appendChild(b);
  }
  return ligne;
}
function etiquetteVoy(texte) {
  return elVoy("p", "etiquette-voyage", texte);
}
function vignetteVoy(photoId, indice, classe) {
  const v = elVoy("span", classe || "vignette-voyage");
  const [a, b] = DEGRADES_VOYAGE[Math.abs(indice || 0) % DEGRADES_VOYAGE.length];
  v.style.background = `linear-gradient(135deg, ${a}, ${b})`;
  if (photoId) {
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, photoId);
    v.appendChild(img);
  }
  return v;
}
const indiceDe = (texte) => [...String(texte || "")].reduce((s, c) => s + c.charCodeAt(0), 0);
function puceSourceVoy(lien) {
  const source = sourceDuLien(lien);
  const a = elVoy("a", "puce-voyage", `${source} ↗`);
  a.href = lien;
  a.target = "_blank";
  a.rel = "noopener";
  a.style.background = COULEURS_SOURCES[source] || "#EFE8FD";
  a.addEventListener("click", (e) => e.stopPropagation());
  return a;
}
function caseVoy(fait, etiquette, action) {
  const b = elVoy("button", "case-voyage" + (fait ? " faite" : ""));
  b.type = "button";
  b.setAttribute("aria-pressed", fait);
  b.setAttribute("aria-label", etiquette);
  if (fait) b.appendChild(creerIcone("check"));
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    action();
  });
  return b;
}
function choisirPhotoVoy(quandCestGarde) {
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
// Une petite feuille de choix : [[icone, texte, action], …]
function actionsVoy(titre, actions) {
  const liste = elVoy("div", "actions-voyage");
  actions.forEach(([icone, texte, action]) =>
    liste.appendChild(
      boutonVoy(texte, false, () => {
        fermerFeuilleLivre();
        action();
      }, icone),
    ),
  );
  ouvrirFeuilleLivre(titre, liste, "feuille-voyage");
}
function retirerAvecAnnulerVoy(message, action) {
  agirAvecAnnuler({
    tiroir: voyage,
    message,
    action,
    apres: () => {
      sauvegarderVoyage();
      afficherVueVoy();
    },
  });
}

// =====================================================
// L'écran « voyage » et ses vues, avec leur propre « retour »
// =====================================================

let pileVuesVoy = [{ vue: "accueil" }];
let navigationInterneVoy = false;

function ouvrirVueVoy(vue, remplacer) {
  if (remplacer && pileVuesVoy.length) pileVuesVoy[pileVuesVoy.length - 1] = vue;
  else pileVuesVoy.push(vue);
  const ecran = document.getElementById("voyage");
  if (ecran.classList.contains("actif")) afficherVueVoy();
  else {
    navigationInterneVoy = true;
    afficherEcran("voyage");
    navigationInterneVoy = false;
  }
  window.scrollTo(0, 0);
}
document.getElementById("voyage-retour").addEventListener("click", () => {
  pileVuesVoy.pop();
  if (pileVuesVoy.length) {
    afficherVueVoy();
    window.scrollTo(0, 0);
  } else {
    pileVuesVoy = [{ vue: "accueil" }];
    afficherEcran("moi");
  }
});

function afficherVueVoy() {
  const zone = document.getElementById("voyage-page");
  if (!pileVuesVoy.length) pileVuesVoy = [{ vue: "accueil" }];
  const vue = pileVuesVoy[pileVuesVoy.length - 1];
  const precedente = pileVuesVoy[pileVuesVoy.length - 2];
  const nomDe = (p) => {
    if (!p) return "Moi";
    if (p.vue === "accueil") return "Mes voyages";
    if (p.vue === "valise") return "Ma valise";
    const v = trouverVoyage(p.id);
    return v ? v.nom : "Mes voyages";
  };
  document.getElementById("voyage-retour-texte").textContent = nomDe(precedente);
  const titre = document.getElementById("voyage-titre");
  const resume = document.getElementById("voyage-resume");
  zone.replaceChildren();
  try {
    const dessiner = { accueil: vueAccueilVoy, voyage: vueVoyageVoy, valise: vueValiseVoy, base: vueBaseVoy }[vue.vue];
    if ((vue.vue === "voyage" || vue.vue === "valise") && !trouverVoyage(vue.id)) {
      pileVuesVoy = [{ vue: "accueil" }];
      return afficherVueVoy();
    }
    dessiner(vue, zone, titre, resume);
  } catch (erreur) {
    console.error("Voyage :", erreur);
    zone.replaceChildren(elVoy("p", "sous-titre petit", `Petit souci d'affichage (${erreur.message}).`));
  }
  if (window.lucide) lucide.createIcons();
}

// ---------- V1 · Mes voyages ----------
function vueAccueilVoy(vue, zone, titre, resume) {
  titre.textContent = "Mes voyages";
  resume.textContent = "Préparer, découvrir, se souvenir";
  const prochains = prochainsVoyages();
  const envies = enviesVoyage();
  const souvenirs = souvenirsVoyage();

  if (!voyage.voyages.length) {
    const vide = elVoy("div", "carte vide-voyage");
    vide.append(
      elVoy("strong", "", "Ton premier voyage, ou juste une envie d'ailleurs"),
      elVoy("p", "sous-titre petit", "Ajoute un voyage avec ses dates, ou seulement une destination qui te fait rêver. Les posts des réseaux sociaux viendront s'y ranger ✈️"),
    );
    zone.appendChild(vide);
  }

  prochains.forEach((v, i) => zone.appendChild(i === 0 ? grandeCarteVoy(v) : petiteCarteVoy(v, `${compteAReboursVoy(v).replace(" ✦", "").toLowerCase()} · ${texteDatesVoy(v)}`)));

  zone.appendChild(titreVoy("Mes envies d'ailleurs", "", () => nouvelleEnvieVoy()));
  if (envies.length) {
    const rangee = elVoy("div", "envies-voyage");
    envies.forEach((v) => {
      const b = elVoy("button", "carte-envie-voyage");
      b.type = "button";
      b.appendChild(vignetteVoy(v.photoId, indiceDe(v.nom), "vignette-envie-voyage"));
      const t = elVoy("span", "texte-envie-voyage");
      t.append(elVoy("b", "", v.nom), elVoy("span", "", `${v.adresses.length} idée${v.adresses.length > 1 ? "s" : ""}`));
      b.appendChild(t);
      b.addEventListener("click", () => ouvrirVueVoy({ vue: "voyage", id: v.id, onglet: "guide" }));
      rangee.appendChild(b);
    });
    zone.appendChild(rangee);
  } else {
    zone.appendChild(elVoy("p", "sous-titre petit doux-voyage", "Les destinations qui te font rêver, sans date : tu y ranges les idées en attendant."));
  }

  if (souvenirs.length) {
    zone.appendChild(titreVoy("Mes souvenirs"));
    souvenirs.forEach((v) => {
      const faites = v.adresses.filter((a) => a.fait).length;
      const detail = `${texteMoisVoy(v)} · ${nbJoursVoy(v)} jour${nbJoursVoy(v) > 1 ? "s" : ""}${faites ? ` · ${faites} adresse${faites > 1 ? "s" : ""} testée${faites > 1 ? "s" : ""}` : ""}`;
      zone.appendChild(petiteCarteVoy(v, detail, v.etoiles ? "★".repeat(v.etoiles) : ""));
    });
  }

  const boutons = elVoy("div", "boutons-voyage");
  boutons.append(boutonVoy("Un voyage", true, () => nouveauVoyageVoy(), "plus"), boutonVoy("Garder un post", false, () => ouvrirGarderPostVoy({}), "bookmark-plus"));
  zone.appendChild(boutons);
}
function grandeCarteVoy(v) {
  const carte = elVoy("button", "carte carte-prochain-voyage");
  carte.type = "button";
  const haut = elVoy("span", "haut-prochain-voyage");
  haut.appendChild(vignetteVoy(v.photoId, indiceDe(v.nom), "vignette-voyage grande"));
  const t = elVoy("span", "texte-prochain-voyage");
  t.append(elVoy("small", "", compteAReboursVoy(v)), elVoy("b", "", v.nom), elVoy("span", "", texteDatesVoy(v)));
  haut.appendChild(t);
  const [faits, total] = compteValise(v);
  const reserves = v.reservations.filter((r) => r.statut !== "afaire").length;
  const chiffres = elVoy("span", "chiffres-voyage");
  [
    [`${faits}/${total}`, "valise"],
    [`${reserves}/${v.reservations.length}`, "réservé"],
    [String(v.adresses.length), "adresses"],
  ].forEach(([valeur, nom]) => {
    const c = elVoy("span", "chiffre-voyage");
    c.append(elVoy("b", "", valeur), elVoy("span", "", nom));
    chiffres.appendChild(c);
  });
  carte.append(haut, chiffres);
  carte.addEventListener("click", () => ouvrirVueVoy({ vue: "voyage", id: v.id }));
  return carte;
}
function petiteCarteVoy(v, detail, droite) {
  const carte = elVoy("button", "carte carte-petit-voyage");
  carte.type = "button";
  carte.appendChild(vignetteVoy(v.photoId, indiceDe(v.nom)));
  const t = elVoy("span", "texte-petit-voyage");
  t.append(elVoy("b", "", v.nom), elVoy("span", "", detail));
  carte.appendChild(t);
  if (droite) carte.appendChild(elVoy("span", "etoiles-voyage", droite));
  carte.addEventListener("click", () => ouvrirVueVoy({ vue: "voyage", id: v.id }));
  return carte;
}

function champsVoyage(v) {
  return [
    { cle: "nom", nom: "La destination", valeur: v ? v.nom : "" },
    { cle: "debut", nom: "Départ (vide = juste une envie)", type: "date", valeur: v ? v.debut : "" },
    { cle: "fin", nom: "Retour", type: "date", valeur: v ? v.fin : "" },
  ];
}
function datesPropres(valeurs) {
  let { debut, fin } = valeurs;
  if (!debut) fin = "";
  if (debut && fin && fin < debut) [debut, fin] = [fin, debut];
  return { debut, fin };
}
function nouveauVoyageVoy() {
  ouvrirEdition({
    titre: "Un voyage",
    champs: champsVoyage(null),
    enregistrer: (valeurs) => {
      if (!valeurs.nom) return;
      const v = voyageDAplomb({ id: idVoy(), nom: valeurs.nom, ...datesPropres(valeurs), photoId: "" });
      v.papiers = PAPIERS_DE_DEPART.map((nom) => ({ id: idVoy(), nom, fait: false }));
      voyage.voyages.push(v);
      sauvegarderVoyage();
      majAgendaVoy(v);
      ouvrirVueVoy({ vue: "voyage", id: v.id });
    },
  });
}
function nouvelleEnvieVoy() {
  ouvrirEdition({
    titre: "Une envie d'ailleurs",
    champs: [{ cle: "nom", nom: "La destination qui te fait rêver", valeur: "" }],
    enregistrer: (valeurs) => {
      if (!valeurs.nom) return;
      const v = voyageDAplomb({ id: idVoy(), nom: valeurs.nom, debut: "", fin: "", photoId: "" });
      v.papiers = PAPIERS_DE_DEPART.map((nom) => ({ id: idVoy(), nom, fait: false }));
      voyage.voyages.push(v);
      sauvegarderVoyage();
      afficherVueVoy();
    },
  });
}
function modifierVoyageVoy(v) {
  ouvrirEdition({
    titre: "Mon voyage",
    champs: champsVoyage(v),
    enregistrer: (valeurs) => {
      if (valeurs.nom) v.nom = valeurs.nom;
      Object.assign(v, datesPropres(valeurs));
      sauvegarderVoyage();
      majAgendaVoy(v);
      afficherVueVoy();
    },
  });
}

// ---------- Un voyage : les trois onglets ----------
function vueVoyageVoy(vue, zone, titre, resume) {
  const v = voyageDAplomb(trouverVoyage(vue.id));
  const etat = etatVoyage(v);
  if (!vue.onglet) vue.onglet = etat === "passe" ? "souvenirs" : "preparer";
  titre.textContent = v.nom;
  resume.textContent =
    etat === "envie" ? "Une envie d'ailleurs" : etat === "passe" ? `${texteMoisVoy(v)} · ${nbJoursVoy(v)} jour${nbJoursVoy(v) > 1 ? "s" : ""}` : `${texteDatesVoy(v).split(" · ")[0]} · ${compteAReboursVoy(v).replace(" ✦", "").toLowerCase()}`;

  const onglets = elVoy("div", "onglets-livres onglets-voyage");
  onglets.setAttribute("role", "tablist");
  [
    ["preparer", "Préparer"],
    ["guide", "Mon guide"],
    ["souvenirs", "Souvenirs"],
  ].forEach(([code, nom]) => {
    const b = elVoy("button", "onglet-livres" + (vue.onglet === code ? " choisi" : ""), nom);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", vue.onglet === code);
    b.addEventListener("click", () => {
      vue.onglet = code;
      afficherVueVoy();
    });
    onglets.appendChild(b);
  });
  zone.appendChild(onglets);
  ({ preparer: ongletPreparerVoy, guide: ongletGuideVoy, souvenirs: ongletSouvenirsVoy })[vue.onglet](v, zone, resume);
}

// ---------- V2 · Préparer ----------
function ongletPreparerVoy(v, zone) {
  if (!v.debut) {
    const carte = elVoy("div", "carte carte-voyage");
    carte.append(elVoy("strong", "", "Pas encore de dates"), elVoy("p", "sous-titre petit", "Pour l'instant c'est une envie : tu peux déjà ranger des idées dans Mon guide."));
    carte.appendChild(boutonVoy("Choisir les dates", false, () => modifierVoyageVoy(v), "calendar"));
    zone.appendChild(carte);
  }

  // Mes réservations
  const resas = elVoy("div", "carte carte-voyage");
  const haut = elVoy("div", "haut-carte-voyage");
  haut.appendChild(etiquetteVoy("MES RÉSERVATIONS"));
  const ajout = elVoy("button", "lien-titre-voyage");
  ajout.type = "button";
  ajout.append(creerIcone("plus"), "Une réservation");
  ajout.addEventListener("click", () => modifierResaVoy(v, null));
  haut.appendChild(ajout);
  resas.appendChild(haut);
  if (!v.reservations.length) resas.appendChild(elVoy("p", "sous-titre petit", "Le vol, le logement, une location… avec la référence et l'heure, pour tout avoir sous la main."));
  [...v.reservations]
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || (a.heure || "").localeCompare(b.heure || ""))
    .forEach((r) => {
      const sorte = SORTES_RESA[r.sorte] || SORTES_RESA.autre;
      const ligne = elVoy("button", "ligne-resa-voyage");
      ligne.type = "button";
      const icone = elVoy("span", "icone-resa-voyage");
      icone.style.background = sorte.fond;
      icone.appendChild(creerIcone(sorte.icone));
      const t = elVoy("span", "texte-resa-voyage");
      t.append(elVoy("b", "", r.nom), elVoy("span", "", [r.detail, r.ref && `réf. ${r.ref}`].filter(Boolean).join(" · ")));
      const droite = r.date ? `${formaterDate(r.date, false).replace(/^(\d+) (\S{4})\S+/, "$1 $2.")}${r.heure ? ` ${r.heure.replace(":", " h ")}` : ""}` : r.statut === "afaire" ? "à faire" : "réservé ✓";
      ligne.append(icone, t, elVoy("span", "droite-resa-voyage" + (r.statut === "afaire" ? " a-faire" : ""), droite));
      ligne.addEventListener("click", () =>
        actionsVoy(r.nom, [
          ["pencil", "Modifier", () => modifierResaVoy(v, r)],
          [r.statut === "afaire" ? "check" : "rotate-ccw", r.statut === "afaire" ? "C'est réservé" : "Pas encore réservé", () => {
            r.statut = r.statut === "afaire" ? "reserve" : "afaire";
            sauvegarderVoyage();
            afficherVueVoy();
          }],
          ["trash-2", "Retirer", () =>
            retirerAvecAnnulerVoy(`« ${r.nom} » est retiré`, () => {
              v.reservations = v.reservations.filter((x) => x.id !== r.id);
              majAgendaVoy(v);
            })],
        ]),
      );
      resas.appendChild(ligne);
    });
  zone.appendChild(resas);

  // Ma valise
  const [faits, total] = compteValise(v);
  const valise = elVoy("button", "carte carte-valise-voyage");
  valise.type = "button";
  const l1 = elVoy("span", "haut-carte-voyage");
  l1.append(elVoy("b", "", "Ma valise"), elVoy("span", "doux-voyage", `${faits} / ${total} ›`));
  const barre = elVoy("span", "barre-voyage");
  const plein = elVoy("span", "");
  plein.style.width = `${total ? Math.round((faits / total) * 100) : 0}%`;
  barre.appendChild(plein);
  valise.append(l1, barre);
  valise.addEventListener("click", () => ouvrirVueVoy({ vue: "valise", id: v.id }));
  zone.appendChild(valise);

  // Papiers
  const papiers = elVoy("div", "carte carte-voyage");
  const hautP = elVoy("div", "haut-carte-voyage");
  hautP.appendChild(etiquetteVoy("PAPIERS"));
  const modif = elVoy("button", "lien-titre-voyage");
  modif.type = "button";
  modif.append(creerIcone("pencil"), "Modifier");
  modif.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Mes papiers",
      champs: [{ cle: "liste", nom: "Un papier par ligne", type: "textarea", valeur: v.papiers.map((p) => p.nom).join("\n") }],
      enregistrer: (valeurs) => {
        const anciens = v.papiers;
        v.papiers = valeurs.liste
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((nom) => anciens.find((p) => p.nom === nom) || { id: idVoy(), nom, fait: false });
        sauvegarderVoyage();
        afficherVueVoy();
      },
    }),
  );
  hautP.appendChild(modif);
  papiers.appendChild(hautP);
  v.papiers.forEach((p) => papiers.appendChild(ligneCaseVoy(p.nom, p.fait, "", "", () => {
    p.fait = !p.fait;
    sauvegarderVoyage();
    afficherVueVoy();
  })));
  zone.appendChild(papiers);

  // Budget
  const budget = elVoy("button", "carte carte-budget-voyage");
  budget.type = "button";
  budget.append(
    elVoy("b", "", "Budget"),
    elVoy("span", "doux-voyage", v.budget.prevu || v.budget.depense ? `${formaterMontant(v.budget.prevu)} prévus · ${formaterMontant(v.budget.depense)} dépensés` : "Combien tu prévois ?"),
  );
  budget.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Le budget du voyage",
      champs: [
        { cle: "prevu", nom: "Prévu", type: "number", valeur: v.budget.prevu || "" },
        { cle: "depense", nom: "Dépensé", type: "number", valeur: v.budget.depense || "" },
      ],
      enregistrer: (valeurs) => {
        v.budget = { prevu: valeurs.prevu, depense: valeurs.depense };
        sauvegarderVoyage();
        afficherVueVoy();
      },
    }),
  );
  zone.appendChild(budget);

  zone.appendChild(boutonsVoyageVoy(v));
}
function boutonsVoyageVoy(v) {
  const boutons = elVoy("div", "boutons-voyage");
  boutons.append(
    boutonVoy("Modifier", false, () => modifierVoyageVoy(v), "pencil"),
    boutonVoy(v.photoId ? "Changer la photo" : "Une photo", false, () =>
      choisirPhotoVoy((id) => {
        v.photoId = id;
        sauvegarderVoyage();
        afficherVueVoy();
      }), "camera"),
    boutonVoy("Retirer", false, () =>
      agirAvecAnnuler({
        tiroir: voyage,
        message: `« ${v.nom} » est retiré`,
        action: () => {
          voyage.voyages = voyage.voyages.filter((x) => x.id !== v.id);
          majAgendaVoy(v);
        },
        apres: () => {
          sauvegarderVoyage();
          // après l'annulation, le voyage revient : on remet aussi ses dates dans l'agenda
          const revenu = trouverVoyage(v.id);
          if (revenu) majAgendaVoy(revenu);
          if (!revenu) pileVuesVoy = [{ vue: "accueil" }];
          afficherVueVoy();
        },
      }), "trash-2"),
  );
  return boutons;
}
function ligneCaseVoy(nom, fait, sous, tag, action, retirer) {
  const ligne = elVoy("div", "ligne-case-voyage" + (fait ? " faite" : ""));
  const b = elVoy("button", "corps-case-voyage");
  b.type = "button";
  b.setAttribute("aria-pressed", fait);
  const rond = elVoy("span", "case-voyage" + (fait ? " faite" : ""));
  if (fait) rond.appendChild(creerIcone("check"));
  const t = elVoy("span", "texte-case-voyage");
  t.appendChild(elVoy("span", "nom-case-voyage", nom));
  if (sous) t.appendChild(elVoy("small", "", sous));
  b.append(rond, t);
  if (tag) b.appendChild(elVoy("span", "tag-voyage", tag));
  b.addEventListener("click", action);
  ligne.appendChild(b);
  if (retirer) {
    const x = elVoy("button", "bouton-supprimer retirer-case-voyage");
    x.type = "button";
    x.setAttribute("aria-label", `Retirer ${nom}`);
    x.appendChild(creerIcone("x"));
    x.addEventListener("click", retirer);
    ligne.appendChild(x);
  }
  return ligne;
}
function modifierResaVoy(v, r) {
  ouvrirEdition({
    titre: r ? "La réservation" : "Une réservation",
    champs: [
      { cle: "sorte", nom: "C'est…", type: "select", options: Object.entries(SORTES_RESA).map(([c, s]) => [c, s.nom]), valeur: r ? r.sorte : "vol" },
      { cle: "nom", nom: "Le nom (ex. Vol Air Calédonie)", valeur: r ? r.nom : "" },
      { cle: "detail", nom: "Le détail (ex. 4 nuits · arrivée 14 h)", valeur: r ? r.detail : "" },
      { cle: "ref", nom: "La référence", valeur: r ? r.ref : "" },
      { cle: "date", nom: "Le jour", type: "date", valeur: r ? r.date : "" },
      { cle: "heure", nom: "L'heure", type: "time", valeur: r ? r.heure : "" },
      { cle: "statut", nom: "C'est réservé ?", type: "select", options: [["reserve", "Oui, c'est réservé"], ["afaire", "Pas encore, à faire"]], valeur: r ? r.statut : "reserve" },
    ],
    enregistrer: (valeurs) => {
      if (!valeurs.nom) return;
      if (r) Object.assign(r, valeurs);
      else v.reservations.push({ id: idVoy(), ...valeurs });
      sauvegarderVoyage();
      majAgendaVoy(v);
      afficherVueVoy();
    },
  });
}

// ---------- V3 · Ma valise ----------
let ajusterValiseVoy = false;
function vueValiseVoy(vue, zone, titre, resume) {
  const v = voyageDAplomb(trouverVoyage(vue.id));
  const lignes = lignesValise(v);
  const faits = lignes.filter((l) => l.fait).length;
  titre.textContent = "Ma valise";
  resume.textContent = `${faits} sur ${lignes.length} · ta liste de base + ce voyage`;

  const categories = [...CATEGORIES_VALISE];
  lignes.forEach((l) => l.categorie && !categories.includes(l.categorie) && categories.push(l.categorie));
  categories.forEach((cat) => {
    const dansCat = lignes.filter((l) => (l.categorie || "Divers") === cat);
    if (!dansCat.length) return;
    const carte = elVoy("div", "carte carte-voyage");
    carte.appendChild(etiquetteVoy(cat.toUpperCase()));
    dansCat.forEach((l) => {
      const basculer = () => {
        if (l.base) {
          v.valise.coches = l.fait ? v.valise.coches.filter((id) => id !== l.id) : [...v.valise.coches, l.id];
        } else {
          const a = v.valise.ajouts.find((x) => x.id === l.id);
          if (a) a.fait = !a.fait;
        }
        sauvegarderVoyage();
        afficherVueVoy();
      };
      const retirer = ajusterValiseVoy
        ? () =>
            retirerAvecAnnulerVoy(l.base ? `« ${l.nom} » est retiré pour ce voyage (il reste dans ta liste de base)` : `« ${l.nom} » est retiré`, () => {
              if (l.base) v.valise.retires.push(l.id);
              else v.valise.ajouts = v.valise.ajouts.filter((x) => x.id !== l.id);
            })
        : null;
      carte.appendChild(ligneCaseVoy(l.nom, l.fait, l.sous || "", l.base ? "" : "ce voyage", basculer, retirer));
    });
    zone.appendChild(carte);
  });
  if (v.valise.retires.length && ajusterValiseVoy) {
    const remettre = boutonVoy(`Remettre les ${v.valise.retires.length} retirés`, false, () => {
      v.valise.retires = [];
      sauvegarderVoyage();
      afficherVueVoy();
    }, "rotate-ccw");
    zone.appendChild(remettre);
  }

  zone.appendChild(carteAstucesVoy());

  const puces = elVoy("div", "puces-voyage");
  puces.append(
    pastilleVoy("＋ Pour ce voyage", false, () => ajouterValiseVoy(v)),
    pastilleVoy("Ma liste de base ✎", false, () => ouvrirVueVoy({ vue: "base" })),
    pastilleVoy(ajusterValiseVoy ? "C'est bon" : "Ajuster", ajusterValiseVoy, () => {
      ajusterValiseVoy = !ajusterValiseVoy;
      afficherVueVoy();
    }),
  );
  zone.appendChild(puces);
}
function optionsCategoriesValise() {
  const cats = [...CATEGORIES_VALISE];
  voyage.valiseBase.forEach((b) => b.categorie && !cats.includes(b.categorie) && cats.push(b.categorie));
  return cats.map((c) => [c, c]);
}
function ajouterValiseVoy(v) {
  ouvrirEdition({
    titre: "Pour ce voyage",
    champs: [
      { cle: "nom", nom: "Quoi ? (ex. Chaussures d'eau)", valeur: "" },
      { cle: "sous", nom: "Pourquoi (si tu veux)", valeur: "" },
      { cle: "categorie", nom: "Rangé dans", type: "select", options: optionsCategoriesValise(), valeur: "Divers" },
    ],
    enregistrer: (valeurs) => {
      if (!valeurs.nom) return;
      v.valise.ajouts.push({ id: idVoy(), nom: valeurs.nom, sous: valeurs.sous, categorie: valeurs.categorie, fait: false });
      sauvegarderVoyage();
      afficherVueVoy();
    },
  });
}
function carteAstucesVoy() {
  const carte = elVoy("div", "carte carte-astuces-voyage");
  carte.appendChild(etiquetteVoy("MES ASTUCES VALISE"));
  if (!voyage.astuces.length) {
    carte.appendChild(elVoy("p", "sous-titre petit", "Une astuce vue sur TikTok ou Instagram ? Garde-la avec « Garder un post » : elle t'attendra ici à chaque voyage."));
  }
  voyage.astuces.forEach((a) => {
    const ligne = elVoy("button", "ligne-astuce-voyage");
    ligne.type = "button";
    if (a.photoId) ligne.appendChild(vignetteVoy(a.photoId, 0, "vignette-astuce-voyage"));
    const t = elVoy("span", "texte-astuce-voyage");
    t.appendChild(elVoy("span", "", a.texte));
    if (a.lien) {
      const p = elVoy("span", "puces-ligne-voyage");
      p.appendChild(puceSourceVoy(a.lien));
      t.appendChild(p);
    }
    ligne.appendChild(t);
    ligne.addEventListener("click", () =>
      actionsVoy("Mon astuce", [
        ["pencil", "Modifier", () =>
          ouvrirEdition({
            titre: "Mon astuce",
            champs: [
              { cle: "texte", nom: "L'astuce", type: "textarea", valeur: a.texte },
              { cle: "lien", nom: "Le lien du post", type: "url", valeur: a.lien },
            ],
            enregistrer: (valeurs) => {
              Object.assign(a, valeurs);
              sauvegarderVoyage();
              afficherVueVoy();
            },
          })],
        ["trash-2", "Retirer", () => retirerAvecAnnulerVoy("L'astuce est retirée", () => (voyage.astuces = voyage.astuces.filter((x) => x.id !== a.id)))],
      ]),
    );
    carte.appendChild(ligne);
  });
  return carte;
}

// ---------- Ma liste de base ----------
function vueBaseVoy(vue, zone, titre, resume) {
  titre.textContent = "Ma liste de base";
  resume.textContent = "Tes essentiels, repris à chaque nouveau voyage";
  const categories = optionsCategoriesValise().map(([c]) => c);
  categories.forEach((cat) => {
    const dansCat = voyage.valiseBase.filter((b) => (b.categorie || "Divers") === cat);
    if (!dansCat.length) return;
    const carte = elVoy("div", "carte carte-voyage");
    carte.appendChild(etiquetteVoy(cat.toUpperCase()));
    dansCat.forEach((b) => {
      const ligne = elVoy("button", "ligne-base-voyage");
      ligne.type = "button";
      ligne.append(elVoy("span", "", b.nom), creerIcone("pencil"));
      ligne.addEventListener("click", () =>
        actionsVoy(b.nom, [
          ["pencil", "Modifier", () =>
            ouvrirEdition({
              titre: "Un essentiel",
              champs: [
                { cle: "nom", nom: "Quoi ?", valeur: b.nom },
                { cle: "categorie", nom: "Rangé dans", type: "select", options: optionsCategoriesValise(), valeur: b.categorie },
              ],
              enregistrer: (valeurs) => {
                if (valeurs.nom) Object.assign(b, valeurs);
                sauvegarderVoyage();
                afficherVueVoy();
              },
            })],
          ["trash-2", "Retirer de ma liste", () => retirerAvecAnnulerVoy(`« ${b.nom} » n'est plus dans ta liste de base`, () => (voyage.valiseBase = voyage.valiseBase.filter((x) => x.id !== b.id)))],
        ]),
      );
      carte.appendChild(ligne);
    });
    zone.appendChild(carte);
  });
  zone.appendChild(
    boutonVoy("Un essentiel", true, () =>
      ouvrirEdition({
        titre: "Un essentiel",
        champs: [
          { cle: "nom", nom: "Quoi ?", valeur: "" },
          { cle: "categorie", nom: "Rangé dans", type: "select", options: optionsCategoriesValise(), valeur: "Divers" },
          { cle: "nouvelle", nom: "…ou une nouvelle catégorie", valeur: "" },
        ],
        enregistrer: (valeurs) => {
          if (!valeurs.nom) return;
          voyage.valiseBase.push({ id: idVoy(), nom: valeurs.nom, categorie: valeurs.nouvelle || valeurs.categorie });
          sauvegarderVoyage();
          afficherVueVoy();
        },
      }), "plus"),
  );
}

// ---------- V4 · Mon guide ----------
let filtreGuideVoy = "tout";
function ongletGuideVoy(v, zone, resume) {
  const stars = v.adresses.filter((a) => a.star).length;
  if (v.adresses.length) resume.textContent = `${v.adresses.length} adresse${v.adresses.length > 1 ? "s" : ""}${stars ? ` · ${stars} à ne pas manquer` : ""}`;
  const presentes = Object.keys(SORTES_ADRESSE).filter((s) => v.adresses.some((a) => a.sorte === s));
  if (!presentes.includes(filtreGuideVoy)) filtreGuideVoy = "tout";
  if (presentes.length > 1) {
    const filtres = elVoy("div", "filtres-voyage");
    filtres.appendChild(pastilleVoy("Tout", filtreGuideVoy === "tout", () => {
      filtreGuideVoy = "tout";
      afficherVueVoy();
    }));
    presentes.forEach((s) =>
      filtres.appendChild(pastilleVoy(SORTES_ADRESSE[s].nom, filtreGuideVoy === s, () => {
        filtreGuideVoy = s;
        afficherVueVoy();
      })),
    );
    zone.appendChild(filtres);
  }
  if (!v.adresses.length) {
    const vide = elVoy("div", "carte vide-voyage");
    vide.append(
      elVoy("strong", "", "Ton guide, fait de tes trouvailles"),
      elVoy("p", "sous-titre petit", "Un endroit à ne pas manquer, une bonne adresse vue sur Instagram ou TikTok : colle le lien avec « Garder un post », ou ajoute-la à la main."),
    );
    zone.appendChild(vide);
  }
  v.adresses
    .filter((a) => filtreGuideVoy === "tout" || a.sorte === filtreGuideVoy)
    .map((a, i) => [a, i])
    .sort(([a, i], [b, j]) => (b.star ? 1 : 0) - (a.star ? 1 : 0) || i - j)
    .forEach(([a]) => zone.appendChild(carteAdresseVoy(v, a)));

  const boutons = elVoy("div", "boutons-voyage");
  boutons.append(boutonVoy("Garder un post", true, () => ouvrirGarderPostVoy({ voyageId: v.id }), "bookmark-plus"), boutonVoy("Une adresse", false, () => modifierAdresseVoy(v, null), "plus"));
  zone.appendChild(boutons);
}
function carteAdresseVoy(v, a) {
  const carte = elVoy("div", "carte carte-adresse-voyage" + (a.fait ? " faite" : ""));
  const corps = elVoy("button", "corps-adresse-voyage");
  corps.type = "button";
  corps.appendChild(vignetteVoy(a.photoId, indiceDe(a.nom)));
  const t = elVoy("span", "texte-adresse-voyage");
  const nom = elVoy("b", "");
  if (a.star) nom.appendChild(elVoy("span", "etoile-voyage", "★ "));
  nom.append(a.nom);
  t.appendChild(nom);
  const lieuCourt = estUnLienVoy(a.lieu) ? "" : a.lieu;
  t.appendChild(elVoy("span", "doux-voyage", [(SORTES_ADRESSE[a.sorte] || SORTES_ADRESSE.voir).nom, lieuCourt].filter(Boolean).join(" · ")));
  if (a.note) t.appendChild(elVoy("span", "manuscrit-voyage", a.note));
  corps.appendChild(t);
  corps.addEventListener("click", () =>
    actionsVoy(a.nom, [
      ["pencil", "Modifier", () => modifierAdresseVoy(v, a)],
      ["star", a.star ? "Plus « à ne pas manquer »" : "À ne pas manquer", () => {
        a.star = !a.star;
        sauvegarderVoyage();
        afficherVueVoy();
      }],
      ["camera", a.photoId ? "Changer la capture" : "Une capture", () =>
        choisirPhotoVoy((id) => {
          a.photoId = id;
          sauvegarderVoyage();
          afficherVueVoy();
        })],
      ["trash-2", "Retirer", () => retirerAvecAnnulerVoy(`« ${a.nom} » est retiré du guide`, () => (v.adresses = v.adresses.filter((x) => x.id !== a.id)))],
    ]),
  );
  const puces = elVoy("span", "puces-ligne-voyage");
  if (a.lien) puces.appendChild(puceSourceVoy(a.lien));
  else if (a.photoId) puces.appendChild(elVoy("span", "puce-voyage capture", "capture"));
  if (a.sorte !== "idee") {
    const yAller = elVoy("a", "puce-voyage y-aller", "Y aller ↗");
    yAller.href = lienItineraireVoy(a, v);
    yAller.target = "_blank";
    yAller.rel = "noopener";
    yAller.setAttribute("aria-label", `Y aller : itinéraire vers ${a.nom} dans Google Maps`);
    puces.appendChild(yAller);
  }
  t.appendChild(puces);
  carte.append(corps, caseVoy(a.fait, a.fait ? `${a.nom} : fait` : `${a.nom} : pas encore fait`, () => {
    a.fait = !a.fait;
    sauvegarderVoyage();
    afficherVueVoy();
  }));
  return carte;
}
function modifierAdresseVoy(v, a) {
  ouvrirEdition({
    titre: a ? a.nom : "Une adresse",
    champs: [
      { cle: "nom", nom: "Le nom", valeur: a ? a.nom : "" },
      { cle: "sorte", nom: "C'est…", type: "select", options: Object.entries(SORTES_ADRESSE).map(([c, s]) => [c, s.nom]), valeur: a ? a.sorte : "voir" },
      { cle: "lieu", nom: "L'adresse, ou un lien Google Maps (pour « Y aller »)", valeur: a ? a.lieu : "" },
      { cle: "note", nom: "Mon petit mot", valeur: a ? a.note : "" },
      { cle: "lien", nom: "Le lien du post (Instagram, TikTok…)", type: "url", valeur: a ? a.lien : "" },
    ],
    enregistrer: (valeurs) => {
      if (!valeurs.nom) return;
      if (a) Object.assign(a, valeurs);
      else v.adresses.push({ id: idVoy(), ...valeurs, photoId: "", star: false, fait: false, avis: "" });
      sauvegarderVoyage();
      afficherVueVoy();
    },
  });
}

// ---------- V6 · Souvenirs ----------
function ongletSouvenirsVoy(v, zone) {
  const etat = etatVoyage(v);
  if (etat === "envie" || etat === "avenir") {
    zone.appendChild(elVoy("p", "sous-titre petit doux-voyage", "Les souvenirs se remplissent pendant et après le voyage : une photo, deux lignes, et ce que tu as aimé 🌙"));
  }
  const faites = v.adresses.filter((a) => a.fait);
  const photos = v.jours.filter((j) => j.photoId).length;
  if (v.debut) {
    const chiffres = elVoy("div", "chiffres-voyage");
    [
      [String(nbJoursVoy(v)), "jours"],
      [String(faites.length), "adresses"],
      [String(photos), "photos"],
    ].forEach(([valeur, nom]) => {
      const c = elVoy("span", "chiffre-voyage carte-chiffre-voyage");
      c.append(elVoy("b", "", valeur), elVoy("span", "", nom));
      chiffres.appendChild(c);
    });
    zone.appendChild(chiffres);
  }
  if (etat === "passe" || etat === "encours") {
    const note = elVoy("div", "carte note-voyage");
    note.appendChild(elVoy("span", "", "Mon voyage"));
    const etoiles = elVoy("span", "etoiles-choix-voyage");
    for (let n = 1; n <= 5; n++) {
      const b = elVoy("button", "etoile-choix-voyage" + (n <= v.etoiles ? " allumee" : ""), n <= v.etoiles ? "★" : "☆");
      b.type = "button";
      b.setAttribute("aria-label", `${n} étoile${n > 1 ? "s" : ""}`);
      b.addEventListener("click", () => {
        v.etoiles = v.etoiles === n ? 0 : n;
        sauvegarderVoyage();
        afficherVueVoy();
      });
      etoiles.appendChild(b);
    }
    note.appendChild(etoiles);
    zone.appendChild(note);
  }

  [...v.jours]
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
    .forEach((j) => {
      const carte = elVoy("button", "carte carte-jour-voyage");
      carte.type = "button";
      carte.appendChild(vignetteVoy(j.photoId, indiceDe(j.texte), "vignette-voyage moyenne"));
      const t = elVoy("span", "texte-jour-voyage");
      const k = v.debut && j.date ? joursEntreVoy(v.debut, j.date) + 1 : 0;
      const etiquette = [k > 0 ? `JOUR ${k}` : j.date ? formaterDate(j.date, false).toUpperCase() : "", (j.titre || "").toUpperCase()].filter(Boolean).join(" · ");
      t.append(elVoy("small", "", etiquette), elVoy("span", "manuscrit-voyage", j.texte));
      carte.appendChild(t);
      carte.addEventListener("click", () =>
        actionsVoy(etiquette || "Ce jour-là", [
          ["pencil", "Modifier", () => modifierJourVoy(v, j)],
          ["camera", j.photoId ? "Changer la photo" : "Une photo", () =>
            choisirPhotoVoy((id) => {
              j.photoId = id;
              sauvegarderVoyage();
              afficherVueVoy();
            })],
          ["trash-2", "Retirer", () => retirerAvecAnnulerVoy("Ce jour est retiré", () => (v.jours = v.jours.filter((x) => x.id !== j.id)))],
        ]),
      );
      zone.appendChild(carte);
    });
  if (v.debut) zone.appendChild(boutonVoy("Un jour", false, () => modifierJourVoy(v, null), "plus"));

  if (faites.length) {
    const carte = elVoy("div", "carte carte-voyage");
    carte.appendChild(etiquetteVoy("ON Y RETOURNE ?"));
    faites.forEach((a) => {
      const ligne = elVoy("button", "ligne-retour-voyage");
      ligne.type = "button";
      const avis = { oui: "♥ oui", bof: "bof", "": "…" }[a.avis || ""];
      ligne.append(elVoy("span", "", a.nom), elVoy("span", "avis-voyage " + (a.avis || "rien"), avis));
      ligne.setAttribute("aria-label", `${a.nom} : ${a.avis === "oui" ? "on y retourne" : a.avis === "bof" ? "bof" : "pas encore d'avis"}`);
      ligne.addEventListener("click", () => {
        a.avis = { "": "oui", oui: "bof", bof: "" }[a.avis || ""];
        sauvegarderVoyage();
        afficherVueVoy();
      });
      carte.appendChild(ligne);
    });
    zone.appendChild(carte);
  } else if (etat === "passe" || etat === "encours") {
    zone.appendChild(elVoy("p", "sous-titre petit doux-voyage", "Coche les adresses testées dans Mon guide : tu pourras dire si tu y retournerais."));
  }
}
function modifierJourVoy(v, j) {
  const auj = aujourdhuiEnTexte();
  const parDefaut = v.debut && auj >= v.debut && auj <= (v.fin || v.debut) ? auj : v.debut;
  ouvrirEdition({
    titre: j ? "Ce jour-là" : "Un jour",
    champs: [
      { cle: "date", nom: "Le jour", type: "date", valeur: j ? j.date : parDefaut },
      { cle: "titre", nom: "Un petit titre (ex. Arrivée)", valeur: j ? j.titre : "" },
      { cle: "texte", nom: "Deux lignes", type: "textarea", valeur: j ? j.texte : "" },
    ],
    enregistrer: (valeurs) => {
      if (!valeurs.texte && !valeurs.titre) return;
      if (j) Object.assign(j, valeurs);
      else {
        const nouveau = { id: idVoy(), ...valeurs, photoId: "" };
        v.jours.push(nouveau);
        sauvegarderVoyage();
        afficherVueVoy();
        montrerPetitMessage("Gardé ✨ Touche-le pour ajouter une photo");
        return;
      }
      sauvegarderVoyage();
      afficherVueVoy();
    },
  });
}

// =====================================================
// V5 · Garder un post
// =====================================================

function ouvrirGarderPostVoy({ voyageId, lien, texte }) {
  const etat = {
    lien: lien || "",
    photoId: "",
    quoi: "adresse",
    sorte: "voir",
    voyageId: voyageId || (prochainsVoyages()[0] || enviesVoyage()[0] || {}).id || "",
    nouvelle: "",
  };
  const zone = elVoy("div", "garder-post-voyage");

  // Le lien
  const champLien = elVoy("label", "champ-lien-voyage");
  const puce = elVoy("span", "puce-voyage");
  const inputLien = elVoy("input", "champ-note");
  inputLien.type = "url";
  inputLien.placeholder = "Colle le lien du post";
  inputLien.value = etat.lien;
  const majPuce = () => {
    const s = sourceDuLien(inputLien.value.trim());
    puce.textContent = s || "Lien";
    puce.style.background = COULEURS_SOURCES[s] || "#EFE8FD";
    puce.hidden = !s;
  };
  inputLien.addEventListener("input", majPuce);
  majPuce();
  champLien.append(puce, inputLien);
  zone.appendChild(champLien);

  // La capture
  const capture = elVoy("div", "capture-voyage");
  const dessinerCapture = () => {
    capture.replaceChildren();
    const b = elVoy("button", "vignette-capture-voyage");
    b.type = "button";
    b.setAttribute("aria-label", etat.photoId ? "Changer la capture" : "Ajouter une capture");
    if (etat.photoId) {
      const img = document.createElement("img");
      img.alt = "";
      afficherPhoto(img, etat.photoId);
      b.appendChild(img);
    } else b.appendChild(creerIcone("image-plus"));
    b.addEventListener("click", () =>
      choisirPhotoVoy((id) => {
        etat.photoId = id;
        dessinerCapture();
        if (window.lucide) lucide.createIcons();
      }),
    );
    capture.append(b, elVoy("span", "sous-titre petit", "La capture du post, pour le garder même s'il disparaît."));
  };
  dessinerCapture();
  zone.appendChild(capture);

  // C'est quoi ?
  zone.appendChild(etiquetteVoy("C'EST QUOI ?"));
  const quoi = elVoy("div", "puces-voyage");
  const sortes = elVoy("div", "puces-voyage sortes-post-voyage");
  const blocNom = elVoy("input", "champ-note");
  blocNom.placeholder = "Le nom du lieu (si tu le sais)";
  const blocVoyage = elVoy("div", "bloc-voyage-post");
  const dessinerQuoi = () => {
    quoi.replaceChildren();
    [
      ["adresse", "Une adresse"],
      ["activite", "Une activité"],
      ["astuce", "Une astuce valise"],
      ["idee", "Une idée"],
    ].forEach(([code, nom]) =>
      quoi.appendChild(pastilleVoy(nom, etat.quoi === code, () => {
        etat.quoi = code;
        dessinerQuoi();
      })),
    );
    sortes.replaceChildren();
    sortes.hidden = etat.quoi !== "adresse";
    ["voir", "manger", "shopping", "dormir"].forEach((s) =>
      sortes.appendChild(pastilleVoy(SORTES_ADRESSE[s].nom, etat.sorte === s, () => {
        etat.sorte = s;
        dessinerQuoi();
      })),
    );
    blocNom.hidden = etat.quoi === "astuce";
    blocNom.placeholder = etat.quoi === "activite" ? "L'activité (ex. Pirogue dans la baie)" : etat.quoi === "idee" ? "L'idée, en quelques mots" : "Le nom du lieu (si tu le sais)";
    blocVoyage.hidden = etat.quoi === "astuce";
  };
  zone.append(quoi, sortes, blocNom);

  // Pour quel voyage ?
  blocVoyage.appendChild(etiquetteVoy("POUR QUEL VOYAGE ?"));
  const choixVoyage = elVoy("div", "puces-voyage");
  const inputNouvelle = elVoy("input", "champ-note");
  inputNouvelle.placeholder = "La destination";
  inputNouvelle.hidden = true;
  const dessinerVoyages = () => {
    choixVoyage.replaceChildren();
    [...prochainsVoyages(), ...enviesVoyage()].forEach((v) =>
      choixVoyage.appendChild(pastilleVoy(v.nom, !etat.nouvelle && etat.voyageId === v.id, () => {
        etat.voyageId = v.id;
        etat.nouvelle = "";
        inputNouvelle.hidden = true;
        dessinerVoyages();
      })),
    );
    choixVoyage.appendChild(pastilleVoy("＋ Une destination", !!etat.nouvelle, () => {
      etat.nouvelle = "oui";
      inputNouvelle.hidden = false;
      dessinerVoyages();
      inputNouvelle.focus();
    }));
  };
  dessinerVoyages();
  if (!voyage.voyages.some((v) => etatVoyage(v) !== "passe")) {
    etat.nouvelle = "oui";
    inputNouvelle.hidden = false;
    dessinerVoyages();
  }
  blocVoyage.append(choixVoyage, inputNouvelle);
  zone.appendChild(blocVoyage);

  // Un petit mot
  const note = elVoy("textarea", "champ-note manuscrit-champ-voyage");
  note.rows = 2;
  note.placeholder = "Un petit mot (ex. café avec vue, à tester le matin)";
  note.value = texte || "";
  zone.appendChild(note);
  dessinerQuoi();

  zone.appendChild(
    boutonVoy("Garder ✦", true, () => {
      const lienPost = inputLien.value.trim();
      const mot = note.value.trim();
      const nomLieu = blocNom.value.trim();
      if (etat.quoi === "astuce") {
        if (!mot && !lienPost && !etat.photoId) return montrerPetitMessage("Écris l'astuce, ou colle son lien");
        voyage.astuces.push({ id: idVoy(), texte: mot || nomLieu || `Une astuce ${sourceDuLien(lienPost) || ""}`.trim(), lien: lienPost, photoId: etat.photoId });
      } else {
        let v = trouverVoyage(etat.voyageId);
        if (etat.nouvelle) {
          const nom = inputNouvelle.value.trim();
          if (!nom) return montrerPetitMessage("Pour quelle destination ?");
          v = voyageDAplomb({ id: idVoy(), nom, debut: "", fin: "", photoId: "" });
          v.papiers = PAPIERS_DE_DEPART.map((n) => ({ id: idVoy(), nom: n, fait: false }));
          voyage.voyages.push(v);
        }
        if (!v) return montrerPetitMessage("Pour quel voyage ?");
        const sorte = { adresse: etat.sorte, activite: "faire", idee: "idee" }[etat.quoi];
        const source = sourceDuLien(lienPost);
        const nom = nomLieu || (mot ? mot.split(/[,.!\n]/)[0].slice(0, 40) : "") || `Trouvé sur ${source && source !== "Lien" ? source : "un post"}`;
        v.adresses.push({ id: idVoy(), nom, sorte, lieu: "", note: nomLieu || mot !== nom ? mot : "", lien: lienPost, photoId: etat.photoId, star: false, fait: false, avis: "" });
        etat.voyageId = v.id;
      }
      sauvegarderVoyage();
      fermerFeuilleLivre();
      montrerPetitMessage("C'est gardé ✨");
      if (document.getElementById("voyage").classList.contains("actif")) afficherVueVoy();
    }),
  );
  ouvrirFeuilleLivre("Garder un post", zone, "feuille-voyage");
}

// ---------- Le menu « Partager » d'Android (share_target du manifeste) ----------
window.addEventListener("load", () => {
  const params = new URLSearchParams(location.search);
  if (!params.has("lien-partage") && !params.has("texte-partage") && !params.has("titre-partage")) return;
  const texteBrut = params.get("texte-partage") || "";
  const lien = params.get("lien-partage") || premierLienVoy(texteBrut);
  history.replaceState(null, "", location.pathname);
  if (!moduleActif("voyage")) return;
  setTimeout(() => {
    pileVuesVoy = [{ vue: "accueil" }];
    navigationInterneVoy = true;
    afficherEcran("voyage");
    navigationInterneVoy = false;
    afficherVueVoy();
    ouvrirGarderPostVoy({ lien });
  }, 350);
});

// ---------- Moi : le petit résumé sous « Mes voyages » ----------
function afficherResumeMoiVoyage() {
  const zone = document.getElementById("moi-voyage-resume");
  if (!zone) return;
  const v = prochainsVoyages()[0];
  zone.textContent = v ? `${v.nom} · ${compteAReboursVoy(v).replace(" ✦", "").toLowerCase()}` : "Préparer, découvrir, se souvenir";
}

// Les photos des voyages ne partent pas au ménage des photos
document.addEventListener("DOMContentLoaded", () => {
  if (typeof photosEnUsage !== "function") return;
  const photosEnUsageAvantVoyage = photosEnUsage;
  photosEnUsage = function () {
    const ids = photosEnUsageAvantVoyage();
    voyage.voyages.forEach((v) => {
      if (v.photoId) ids.push(v.photoId);
      (v.adresses || []).forEach((a) => a.photoId && ids.push(a.photoId));
      (v.jours || []).forEach((j) => j.photoId && ids.push(j.photoId));
    });
    voyage.astuces.forEach((a) => a.photoId && ids.push(a.photoId));
    return ids;
  };
});

// Réglages : les dates de voyage dans l'agenda
(function reglageAgendaVoyage() {
  const champ = document.getElementById("reglage-voyage-agenda");
  if (!champ) return;
  champ.checked = voyage.reglages.agenda !== false;
  champ.addEventListener("change", () => {
    voyage.reglages.agenda = champ.checked;
    sauvegarderVoyage();
    voyage.voyages.forEach(majAgendaVoy);
  });
})();

const afficherEcranAvantVoyage = afficherEcran;
afficherEcran = function (id, ...reste) {
  if (id === "voyage") {
    if (!navigationInterneVoy) pileVuesVoy = [{ vue: "accueil" }];
    afficherVueVoy();
  }
  if (id === "moi") afficherResumeMoiVoyage();
  return afficherEcranAvantVoyage(id, ...reste);
};
afficherResumeMoiVoyage();
