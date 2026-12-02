// =====================================================
// Module Journal : un petit carnet de souvenirs
//   1. le tiroir « journal », les questions, la météo intérieure
//   2. l'objectif doux (des fleurs, rien ne casse)
//   3. le rappel photo (une sortie aujourd'hui dans l'agenda)
//   4. « Des souvenirs t'attendent » (proposés par le reste du hub)
//   5. « Il y a un an »
//   6. le carnet (une page par jour) et le mur de polaroïds
//   7. la feuille d'un souvenir (ajouter, modifier, supprimer)
//   8. le petit code (facultatif)
//   9. les réglages et la carte de l'accueil
// =====================================================

// ---------- 1. Le tiroir ----------
// entrees : [{ id, date, photo (id IndexedDB) ou "", texte, meteo, question, reponse,
//              visibilite ("souvenir" | "moi"), source ("manuel" | "envie" | "achat" | "agenda" | "atelier"), sourceId }]

const METEOS = [
  ["soleil", "Soleil", "sun"],
  ["eclaircie", "Éclaircie", "cloud-sun"],
  ["nuage", "Nuageux", "cloud"],
  ["pluie", "Pluie", "cloud-rain"],
  ["orage", "Orage", "cloud-lightning"],
];

const QUESTIONS_DE_DEPART = [
  "Qu'est-ce qui t'a fait sourire ?",
  "Une petite victoire ?",
  "3 choses pour lesquelles tu es reconnaissante",
  "Ce que tu te dis de doux ce soir",
  "Un moment que tu veux garder ?",
  "Qu'est-ce qui t'a fait du bien aujourd'hui ?",
  "Une chose que tu as apprise ?",
  "Avec qui as-tu passé un bon moment ?",
];

let journal = charger("journal", null);
if (!journal) {
  journal = {
    entrees: [],
    reglages: { objectif: 1, rappelsPhoto: true, code: "", questions: [...QUESTIONS_DE_DEPART] },
    proposesVus: [],
    rappelsMasques: [],
    vue: "carnet",
  };
}
if (!journal.proposesVus) journal.proposesVus = [];
if (!journal.rappelsMasques) journal.rappelsMasques = [];

function sauvegarderJournal() {
  sauvegarder("journal", journal);
}

function idJournal() {
  return String(nouvelId()) + Math.random().toString(36).slice(2, 6);
}

function meteoDe(code) {
  return METEOS.find(([c]) => c === code) || null;
}

function questionAuHasard(sauf) {
  const liste = journal.reglages.questions.filter((q) => q !== sauf);
  return liste.length ? liste[Math.floor(Math.random() * liste.length)] : sauf || "";
}

function entreesTriees() {
  return [...journal.entrees].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

function joursDuCarnet() {
  return [...new Set(entreesTriees().map((e) => e.date))];
}

// « Dimanche 29 novembre 2026 »
function texteDateJournal(date, avecAnnee) {
  const options = { weekday: "long", day: "numeric", month: "long" };
  if (avecAnnee) options.year = "numeric";
  return majuscule(texteEnDate(date).toLocaleDateString("fr-FR", options));
}

// ---------- 2. L'objectif doux ----------
// Une étoile allumée par semaine réussie : les 8 dernières semaines forment
// une petite constellation. Une semaine sans souvenir ne casse rien.

function souvenirsDeLaSemaine(lundi) {
  const dimanche = ajouterJours(lundi, 6);
  return journal.entrees.filter((e) => e.date >= lundi && e.date <= dimanche).length;
}

function afficherObjectifJournal(zone) {
  const objectif = Number(journal.reglages.objectif) || 0;
  if (!objectif) return;
  const bloc = document.createElement("div");
  bloc.classList.add("carte", "objectif-journal");
  const lundi = lundiDe(aujourdhuiEnTexte());
  const cetteSemaine = souvenirsDeLaSemaine(lundi);
  const titre = document.createElement("p");
  titre.classList.add("objectif-texte");
  titre.textContent =
    cetteSemaine >= objectif
      ? `Cette semaine : ${cetteSemaine} souvenir${cetteSemaine > 1 ? "s" : ""}, une étoile de plus 🌟`
      : `Cette semaine : ${cetteSemaine} souvenir${cetteSemaine > 1 ? "s" : ""} sur ${objectif}`;
  // Les 8 dernières semaines, de gauche à droite, reliées comme une constellation
  const NB = 8;
  const largeur = 320;
  const pas = largeur / NB;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", `0 0 ${largeur} 56`);
  svg.classList.add("etoiles-journal");
  svg.setAttribute("role", "img");
  let reussies = 0;
  const points = [];
  for (let i = NB - 1; i >= 0; i--) {
    const l = ajouterJours(lundi, -7 * i);
    const reussie = souvenirsDeLaSemaine(l) >= objectif;
    if (reussie) reussies++;
    const rang = NB - 1 - i;
    // une petite vague, pour que ça ressemble à une constellation
    points.push({ x: pas * rang + pas / 2, y: 28 + (rang % 2 ? 9 : -9) * (rang % 3 ? 1 : 0.4), reussie, cetteSemaine: i === 0, lundi: l });
  }
  let dessin = "";
  for (let i = 1; i < points.length; i++) {
    const a1 = points[i - 1];
    const b1 = points[i];
    const allume = a1.reussie && b1.reussie;
    dessin += `<line x1="${a1.x}" y1="${a1.y}" x2="${b1.x}" y2="${b1.y}" class="${allume ? "trait-allume" : "trait-eteint"}"/>`;
  }
  points.forEach((p) => {
    if (p.cetteSemaine) dessin += `<circle cx="${p.x}" cy="${p.y}" r="15" class="halo-semaine"/>`;
    if (p.reussie) {
      dessin += `<circle cx="${p.x}" cy="${p.y}" r="11" class="lueur"/><polygon points="${pointsEtoile(p.x, p.y, 10, 4.5)}" class="etoile-allumee"><title>Semaine du ${formaterDate(p.lundi, false)} : réussie</title></polygon>`;
    } else {
      dessin += `<circle cx="${p.x}" cy="${p.y}" r="4.5" class="etoile-eteinte"><title>Semaine du ${formaterDate(p.lundi, false)}</title></circle>`;
    }
  });
  svg.innerHTML = dessin;
  svg.setAttribute("aria-label", `${reussies} semaine${reussies > 1 ? "s" : ""} réussie${reussies > 1 ? "s" : ""} sur les 8 dernières`);
  const fleurs = svg;
  bloc.append(titre, fleurs);
  zone.appendChild(bloc);
}

// ---------- 3. Le rappel photo ----------
// Une sortie ou un événement aujourd'hui : « pense à une photo ». On peut le masquer.

function rappelPhotoDuJour() {
  if (!journal.reglages.rappelsPhoto || typeof evenementsDuJour !== "function") return null;
  const aujourdhui = aujourdhuiEnTexte();
  const evenement = evenementsDuJour(aujourdhui).find(
    (e) => !e.estFerie && e.categorie !== "anniversaire" && !journal.rappelsMasques.includes(`${e.id}|${aujourdhui}`) && (e.categorie === "sorties" || e.categorie === "perso"),
  );
  if (!evenement) return null;
  // Déjà un souvenir aujourd'hui : rien à rappeler
  if (journal.entrees.some((x) => x.date === aujourdhui)) return null;
  return evenement;
}

function creerRappelPhoto() {
  const evenement = rappelPhotoDuJour();
  if (!evenement) return null;
  const bloc = document.createElement("div");
  bloc.classList.add("carte", "rappel-photo");
  const texte = document.createElement("p");
  texte.append(creerIcone("camera"), `Aujourd'hui : ${evenement.titre}. Pense à une photo !`);
  const boutons = document.createElement("div");
  boutons.classList.add("envie-boutons");
  boutons.append(
    creerBoutonEnvie("Ajouter un souvenir", () => ouvrirSouvenir(null, { source: "agenda", sourceId: evenement.id, texte: evenement.titre }), true),
    creerBoutonEnvie("Masquer", () => {
      journal.rappelsMasques.push(`${evenement.id}|${aujourdhuiEnTexte()}`);
      journal.rappelsMasques = journal.rappelsMasques.slice(-50);
      sauvegarderJournal();
      afficherJournal();
    }),
  );
  bloc.append(texte, boutons);
  return bloc;
}

// ---------- 4. Des souvenirs t'attendent ----------
// Proposés automatiquement depuis le reste du hub ; un tap suffit pour les garder.

function souvenirsProposes() {
  const limite = ajouterJours(aujourdhuiEnTexte(), -60);
  const deja = (cle) => journal.proposesVus.includes(cle) || journal.entrees.some((e) => `${e.source}:${e.sourceId}` === cle);
  const propositions = [];
  if (typeof envies !== "undefined" && moduleActif("envies")) {
    envies.envies.forEach((e) => {
      if (e.type === "vivre" && e.statut === "vecue" && e.vecueLe >= limite) {
        propositions.push({ cle: `envie:${e.id}`, source: "envie", sourceId: e.id, date: e.vecueLe, texte: e.nom, detail: "Une idée vécue" });
      }
      if (e.statut === "eue" && e.eueLe && e.eueLe >= limite) {
        propositions.push({ cle: `achat:${e.id}`, source: "achat", sourceId: e.id, date: e.eueLe, texte: `${e.nom}, enfin !`, detail: "Une envie réalisée" });
      }
    });
  }
  if (typeof agenda !== "undefined") {
    // Les sorties des deux dernières semaines
    for (let i = 1; i <= 14; i++) {
      const jour = ajouterJours(aujourdhuiEnTexte(), -i);
      evenementsDuJour(jour)
        .filter((e) => e.categorie === "sorties")
        .forEach((e) => propositions.push({ cle: `agenda:${e.id}|${jour}`, source: "agenda", sourceId: `${e.id}|${jour}`, date: jour, texte: e.titre, detail: "Une sortie" }));
    }
  }
  return propositions.filter((p) => !deja(p.cle)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
}

function afficherProposes(zone) {
  const propositions = souvenirsProposes();
  if (!propositions.length) return;
  const bloc = document.createElement("details");
  bloc.classList.add("carte", "carte-repliable", "souvenirs-attendent");
  const titre = document.createElement("summary");
  const h2 = document.createElement("h2");
  h2.textContent = `Des souvenirs t'attendent (${propositions.length})`;
  titre.appendChild(h2);
  bloc.appendChild(titre);
  propositions.forEach((p) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-propose");
    const texte = document.createElement("span");
    texte.classList.add("ligne-tache-texte");
    const fort = document.createElement("strong");
    fort.textContent = p.texte;
    const detail = document.createElement("span");
    detail.classList.add("sous-titre", "petit");
    detail.textContent = `${p.detail} · ${formaterDate(p.date, false)}`;
    texte.append(fort, detail);
    const garder = document.createElement("button");
    garder.type = "button";
    garder.classList.add("bouton", "bouton-petit");
    garder.textContent = "Garder";
    garder.addEventListener("click", () => ouvrirSouvenir(null, { date: p.date, texte: p.texte, source: p.source, sourceId: p.sourceId }));
    const non = document.createElement("button");
    non.type = "button";
    non.classList.add("bouton-supprimer");
    non.setAttribute("aria-label", `Ne pas garder ${p.texte}`);
    non.appendChild(creerIcone("x"));
    non.addEventListener("click", () => {
      journal.proposesVus.push(p.cle);
      sauvegarderJournal();
      afficherJournal();
    });
    ligne.append(texte, garder, non);
    bloc.appendChild(ligne);
  });
  zone.appendChild(bloc);
}

// ---------- 5. Il y a un an ----------
// Un souvenir d'il y a un an (à 3 jours près), sinon un ancien qui remonte de temps en temps

function souvenirQuiRemonte() {
  const aujourdhui = aujourdhuiEnTexte();
  const ilYAUnAn = ajouterJours(aujourdhui, -365);
  const souvenirs = journal.entrees.filter((e) => e.visibilite !== "moi");
  const anniversaire = souvenirs.find((e) => Math.abs(texteEnDate(e.date) - texteEnDate(ilYAUnAn)) <= 3 * 86400000);
  if (anniversaire) return { entree: anniversaire, titre: "Il y a un an" };
  // Un jour sur trois, un souvenir de plus de 2 mois remonte (toujours le même dans la journée)
  const anciens = souvenirs.filter((e) => e.date <= ajouterJours(aujourdhui, -60));
  const numeroDuJour = Math.floor(texteEnDate(aujourdhui) / 86400000);
  if (!anciens.length || numeroDuJour % 3 !== 0) return null;
  return { entree: anciens[numeroDuJour % anciens.length], titre: "Tu te souviens ?" };
}

function creerSouvenirQuiRemonte() {
  const remonte = souvenirQuiRemonte();
  if (!remonte) return null;
  const bloc = document.createElement("button");
  bloc.type = "button";
  bloc.classList.add("carte", "souvenir-remonte");
  const etiquette = document.createElement("p");
  etiquette.classList.add("etiquette");
  etiquette.textContent = `${remonte.titre} · ${formaterDate(remonte.entree.date)}`;
  bloc.appendChild(etiquette);
  if (remonte.entree.photo) {
    const img = document.createElement("img");
    img.alt = "";
    afficherPhoto(img, remonte.entree.photo);
    bloc.appendChild(img);
  }
  const texte = document.createElement("p");
  texte.classList.add("ecriture-main");
  texte.textContent = remonte.entree.texte || remonte.entree.reponse || "";
  bloc.appendChild(texte);
  bloc.addEventListener("click", () => {
    afficherEcran("journal");
    allerALaPage(remonte.entree.date);
  });
  return bloc;
}

// ---------- 6. Le carnet et le mur ----------

let pageCarnet = null; // la date de la page ouverte
let moisMur = null; // "2026-11"

function allerALaPage(date) {
  journal.vue = "carnet";
  pageCarnet = date;
  afficherJournal();
}

document.querySelectorAll("[data-vue-journal]").forEach((b) =>
  b.addEventListener("click", () => {
    journal.vue = b.dataset.vueJournal;
    sauvegarderJournal();
    afficherJournal();
  }),
);

function creerPolaroid(entree, petit) {
  const polaroid = document.createElement("figure");
  polaroid.classList.add("polaroid");
  if (petit) polaroid.classList.add("polaroid-petit");
  const scotch = document.createElement("span");
  scotch.classList.add("washi");
  const img = document.createElement("img");
  img.alt = entree.texte || "Photo du souvenir";
  img.loading = "lazy";
  afficherPhoto(img, entree.photo);
  polaroid.append(scotch, img);
  if (petit && entree.texte) {
    const legende = document.createElement("figcaption");
    legende.textContent = entree.texte;
    polaroid.appendChild(legende);
  }
  return polaroid;
}

function creerPostit(texte, question) {
  const postit = document.createElement("div");
  postit.classList.add("postit");
  if (question) {
    const q = document.createElement("p");
    q.classList.add("postit-question");
    q.textContent = question;
    postit.appendChild(q);
  }
  const r = document.createElement("p");
  r.textContent = texte;
  postit.appendChild(r);
  return postit;
}

function afficherCarnetJournal(zone) {
  const jours = joursDuCarnet();
  const page = document.createElement("article");
  page.classList.add("page-carnet");
  if (!jours.length) {
    page.appendChild(creerPageVide({ icone: "photo", titre: "Ton carnet attend", texte: "Son premier souvenir : une photo ou une phrase suffit 🌱" }));
    zone.appendChild(page);
    return;
  }
  if (!pageCarnet || !jours.includes(pageCarnet)) pageCarnet = jours[jours.length - 1];
  const index = jours.indexOf(pageCarnet);
  const entrees = entreesTriees().filter((e) => e.date === pageCarnet);

  const entete = document.createElement("div");
  entete.classList.add("page-entete");
  const date = document.createElement("h2");
  date.classList.add("ecriture-main", "page-date");
  date.textContent = texteDateJournal(pageCarnet, true);
  entete.appendChild(date);
  const meteo = entrees.map((e) => meteoDe(e.meteo)).find(Boolean);
  if (meteo) {
    const sticker = document.createElement("span");
    sticker.classList.add("sticker-meteo", `meteo-${meteo[0]}`);
    sticker.title = meteo[1];
    sticker.appendChild(creerIcone(meteo[2]));
    entete.appendChild(sticker);
  }
  page.appendChild(entete);

  entrees.forEach((entree) => {
    const bloc = document.createElement("section");
    bloc.classList.add("bloc-souvenir");
    if (entree.photo) bloc.appendChild(creerPolaroid(entree));
    if (entree.texte) {
      const texte = document.createElement("p");
      texte.classList.add("ecriture-main", "texte-souvenir");
      texte.textContent = entree.texte;
      bloc.appendChild(texte);
    }
    if (entree.reponse) bloc.appendChild(creerPostit(entree.reponse, entree.question));
    const pied = document.createElement("div");
    pied.classList.add("pied-souvenir");
    if (entree.visibilite === "moi") {
      const moi = document.createElement("span");
      moi.classList.add("sous-titre", "petit", "pour-moi");
      moi.append(creerIcone("lock"), "Pour moi");
      pied.appendChild(moi);
    }
    pied.appendChild(creerBoutonModifier("Modifier ce souvenir", () => ouvrirSouvenir(entree.id)));
    bloc.appendChild(pied);
    page.appendChild(bloc);
  });
  zone.appendChild(page);

  const navigation = document.createElement("div");
  navigation.classList.add("nav-semaine-repas", "nav-carnet");
  const precedent = document.createElement("button");
  precedent.type = "button";
  precedent.classList.add("bouton-rond");
  precedent.setAttribute("aria-label", "Page précédente");
  precedent.appendChild(creerIcone("chevron-left"));
  precedent.disabled = index === 0;
  precedent.addEventListener("click", () => {
    pageCarnet = jours[index - 1];
    afficherJournal();
  });
  const compteur = document.createElement("p");
  compteur.textContent = `Page ${index + 1} sur ${jours.length}`;
  const suivant = document.createElement("button");
  suivant.type = "button";
  suivant.classList.add("bouton-rond");
  suivant.setAttribute("aria-label", "Page suivante");
  suivant.appendChild(creerIcone("chevron-right"));
  suivant.disabled = index === jours.length - 1;
  suivant.addEventListener("click", () => {
    pageCarnet = jours[index + 1];
    afficherJournal();
  });
  navigation.append(precedent, compteur, suivant);
  zone.appendChild(navigation);
}

// v77 · « Mon ciel » : chaque souvenir du mois devient une étoile, reliées en constellation
let moisCielJournal = null;
function afficherCielJournal(zone) {
  const souvenirs = entreesTriees().filter((e) => e.visibilite !== "moi");
  if (!moisCielJournal) moisCielJournal = aujourdhuiEnTexte().slice(0, 7);
  const navigation = document.createElement("div");
  navigation.classList.add("nav-semaine-repas");
  const changerMois = (pas) => {
    const d = texteEnDate(`${moisCielJournal}-01`);
    d.setMonth(d.getMonth() + pas);
    moisCielJournal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    afficherJournal();
  };
  const precedent = document.createElement("button");
  precedent.type = "button";
  precedent.classList.add("bouton-rond");
  precedent.setAttribute("aria-label", "Mois précédent");
  precedent.appendChild(creerIcone("chevron-left"));
  precedent.addEventListener("click", () => changerMois(-1));
  const nom = document.createElement("p");
  nom.textContent = majuscule(texteEnDate(`${moisCielJournal}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  const suivant = document.createElement("button");
  suivant.type = "button";
  suivant.classList.add("bouton-rond");
  suivant.setAttribute("aria-label", "Mois suivant");
  suivant.appendChild(creerIcone("chevron-right"));
  suivant.addEventListener("click", () => changerMois(1));
  suivant.disabled = moisCielJournal >= aujourdhuiEnTexte().slice(0, 7);
  navigation.append(precedent, nom, suivant);
  zone.appendChild(navigation);

  const duMois = souvenirs.filter((e) => e.date.startsWith(moisCielJournal)).sort((a, b) => a.date.localeCompare(b.date));
  const ciel = document.createElement("div");
  ciel.classList.add("ciel-journal");
  const largeur = 340;
  const hauteur = 260;
  const nbJours = new Date(Number(moisCielJournal.slice(0, 4)), Number(moisCielJournal.slice(5, 7)), 0).getDate();
  const points = duMois.map((e, i) => {
    const jour = Number(e.date.slice(8, 10));
    const graine = [...`${e.id}${e.date}`].reduce((s, c, k) => s + c.charCodeAt(0) * (k + 1), 0);
    const hasard = Math.abs(Math.sin(graine) * 10000) % 1;
    return {
      e,
      x: 24 + ((jour - 1) / Math.max(1, nbJours - 1)) * (largeur - 48),
      y: 36 + hasard * (hauteur - 72),
      r: e.photo ? 11 : 8,
    };
  });
  let traits = "";
  for (let i = 1; i < points.length; i++) traits += `<line x1="${points[i - 1].x}" y1="${points[i - 1].y}" x2="${points[i].x}" y2="${points[i].y}"/>`;
  const fond = Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 97) % largeur}" cy="${(i * 61) % hauteur}" r="${i % 3 ? 0.9 : 1.4}"/>`).join("");
  const etoile = (x, y, r) => `M${x} ${y - r}C${x + r * 0.15} ${y - r * 0.15} ${x + r * 0.15} ${y - r * 0.15} ${x + r} ${y}C${x + r * 0.15} ${y + r * 0.15} ${x + r * 0.15} ${y + r * 0.15} ${x} ${y + r}C${x - r * 0.15} ${y + r * 0.15} ${x - r * 0.15} ${y + r * 0.15} ${x - r} ${y}C${x - r * 0.15} ${y - r * 0.15} ${x - r * 0.15} ${y - r * 0.15} ${x} ${y - r}Z`;
  ciel.innerHTML = `<svg viewBox="0 0 ${largeur} ${hauteur}" role="img" aria-label="${duMois.length} souvenir${duMois.length > 1 ? "s" : ""} ce mois-ci"><g class="poussiere-ciel">${fond}</g><g class="traits-ciel">${traits}</g></svg>`;
  const svg = ciel.querySelector("svg");
  points.forEach(({ e, x, y, r }) => {
    const lien = document.createElementNS("http://www.w3.org/2000/svg", "g");
    lien.classList.add("etoile-souvenir");
    lien.setAttribute("tabindex", "0");
    lien.setAttribute("role", "button");
    lien.setAttribute("aria-label", `${texteDateJournal(e.date)} : ${e.texte || e.reponse || "un souvenir"}`);
    lien.innerHTML = `<circle cx="${x}" cy="${y}" r="${r + 10}" fill="transparent"/><path d="${etoile(x, y, r)}"/>`;
    const ouvrir = () => ouvrirSouvenir(e.id);
    lien.addEventListener("click", ouvrir);
    lien.addEventListener("keydown", (ev) => ev.key === "Enter" && ouvrir());
    svg.appendChild(lien);
  });
  zone.appendChild(ciel);
  const legende = document.createElement("p");
  legende.classList.add("sous-titre", "petit", "legende-ciel-journal");
  legende.textContent = duMois.length
    ? `${duMois.length} souvenir${duMois.length > 1 ? "s" : ""}, ${duMois.length} étoile${duMois.length > 1 ? "s" : ""}. Touche une étoile pour retrouver son souvenir.`
    : "Ton ciel de ce mois attend sa première étoile : un souvenir suffit.";
  zone.appendChild(legende);
}

function afficherMurJournal(zone) {
  const souvenirs = entreesTriees().filter((e) => e.visibilite !== "moi").reverse();
  if (!moisMur) moisMur = souvenirs.length ? souvenirs[0].date.slice(0, 7) : aujourdhuiEnTexte().slice(0, 7);
  const navigation = document.createElement("div");
  navigation.classList.add("nav-semaine-repas");
  const changerMois = (pas) => {
    const d = texteEnDate(`${moisMur}-01`);
    d.setMonth(d.getMonth() + pas);
    moisMur = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    afficherJournal();
  };
  const precedent = document.createElement("button");
  precedent.type = "button";
  precedent.classList.add("bouton-rond");
  precedent.setAttribute("aria-label", "Mois précédent");
  precedent.appendChild(creerIcone("chevron-left"));
  precedent.addEventListener("click", () => changerMois(-1));
  const nom = document.createElement("p");
  nom.textContent = majuscule(texteEnDate(`${moisMur}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  const suivant = document.createElement("button");
  suivant.type = "button";
  suivant.classList.add("bouton-rond");
  suivant.setAttribute("aria-label", "Mois suivant");
  suivant.appendChild(creerIcone("chevron-right"));
  suivant.addEventListener("click", () => changerMois(1));
  navigation.append(precedent, nom, suivant);
  zone.appendChild(navigation);

  const duMois = souvenirs.filter((e) => e.date.startsWith(moisMur));
  const mur = document.createElement("div");
  mur.classList.add("mur-polaroids");
  if (!duMois.length) {
    const vide = document.createElement("p");
    vide.classList.add("sous-titre", "mur-vide");
    vide.textContent = "Pas encore de souvenir ce mois-ci.";
    zone.appendChild(vide);
    return;
  }
  duMois.forEach((entree, i) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("souvenir-mur");
    bouton.style.setProperty("--penche", `${[-3, 2, -1, 3, -2, 1][i % 6]}deg`);
    bouton.setAttribute("aria-label", `${formaterDate(entree.date)} : ${entree.texte || "souvenir"}`);
    if (entree.photo) bouton.appendChild(creerPolaroid(entree, true));
    else bouton.appendChild(creerPostit(entree.texte || entree.reponse || "…", entree.reponse && !entree.texte ? entree.question : ""));
    bouton.addEventListener("click", () => allerALaPage(entree.date));
    mur.appendChild(bouton);
  });
  zone.appendChild(mur);
}

// ---------- 7. La feuille d'un souvenir ----------

const feuilleSouvenir = document.getElementById("feuille-souvenir");
let brouillon = null; // le souvenir en cours d'écriture
let souvenirOuvert = null; // son id s'il existe déjà
let photoAvant = "";

function ouvrirSouvenir(id, depart) {
  const existant = id ? journal.entrees.find((e) => e.id === id) : null;
  souvenirOuvert = existant ? existant.id : null;
  brouillon = existant
    ? { ...existant }
    : {
        id: idJournal(),
        date: aujourdhuiEnTexte(),
        photo: "",
        texte: "",
        meteo: "",
        question: questionAuHasard(),
        reponse: "",
        visibilite: "souvenir",
        source: "manuel",
        sourceId: "",
        ...(depart || {}),
      };
  photoAvant = brouillon.photo;
  document.getElementById("titre-souvenir").textContent = existant ? "Modifier le souvenir" : "Un petit souvenir";
  afficherFeuilleSouvenir();
  feuilleSouvenir.hidden = false;
  voile.hidden = false;
}

function fermerSouvenir() {
  // Une photo ajoutée puis abandonnée : le rangement s'en occupera à la prochaine ouverture
  feuilleSouvenir.hidden = true;
  voile.hidden = true;
  brouillon = null;
  souvenirOuvert = null;
}

document.getElementById("fermer-souvenir").addEventListener("click", fermerSouvenir);
voile.addEventListener("click", () => {
  if (!feuilleSouvenir.hidden) fermerSouvenir();
});

function afficherFeuilleSouvenir() {
  const zone = document.getElementById("souvenir-contenu");
  zone.replaceChildren();

  // La photo (facultative)
  const blocPhoto = document.createElement("div");
  blocPhoto.classList.add("bloc-photo-souvenir");
  // Deux portes : l'appareil photo (capture) ou la galerie
  const creerChoixPhoto = (appareil) => {
    const champ = document.createElement("input");
    champ.type = "file";
    champ.accept = "image/*";
    if (appareil) champ.setAttribute("capture", "environment");
    champ.hidden = true;
    champ.addEventListener("change", async () => {
      if (!champ.files.length) return;
      try {
        montrerPetitMessage("La photo arrive…");
        brouillon.photo = await enregistrerPhoto(champ.files[0]);
        afficherFeuilleSouvenir();
      } catch (e) {
        montrerPetitMessage("Cette photo n'a pas pu être lue");
      }
    });
    return champ;
  };
  const appareil = creerChoixPhoto(true);
  const choisir = creerChoixPhoto(false);
  if (brouillon.photo) {
    blocPhoto.appendChild(creerPolaroid(brouillon));
    const actions = document.createElement("div");
    actions.classList.add("envie-boutons");
    actions.append(
      creerBoutonEnvie("Reprendre une photo", () => appareil.click()),
      creerBoutonEnvie("Depuis la galerie", () => choisir.click()),
      creerBoutonEnvie("Retirer la photo", () => {
        brouillon.photo = "";
        afficherFeuilleSouvenir();
      }),
    );
    blocPhoto.appendChild(actions);
  } else {
    const deux = document.createElement("div");
    deux.classList.add("choix-photo");
    const prendre = document.createElement("button");
    prendre.type = "button";
    prendre.classList.add("bouton-ajout-photo");
    prendre.append(creerIcone("camera"), "Prendre une photo");
    prendre.addEventListener("click", () => appareil.click());
    const galerie = document.createElement("button");
    galerie.type = "button";
    galerie.classList.add("bouton-ajout-photo");
    galerie.append(creerIcone("image"), "Depuis la galerie");
    galerie.addEventListener("click", () => choisir.click());
    deux.append(prendre, galerie);
    const facultatif = document.createElement("p");
    facultatif.classList.add("sous-titre", "petit");
    facultatif.textContent = "La photo est facultative : quelques mots suffisent aussi.";
    blocPhoto.append(deux, facultatif);
  }
  blocPhoto.append(appareil, choisir);
  zone.appendChild(blocPhoto);

  // Quelques mots
  const mots = document.createElement("label");
  mots.classList.add("champ");
  mots.append("Quelques mots");
  const texte = document.createElement("textarea");
  texte.classList.add("champ-note", "ecriture-main");
  texte.rows = 3;
  texte.placeholder = "Ce que tu veux garder de ce moment";
  texte.value = brouillon.texte;
  texte.addEventListener("input", () => (brouillon.texte = texte.value));
  mots.appendChild(texte);
  zone.appendChild(mots);

  // La météo intérieure (facultative)
  const titreMeteo = document.createElement("p");
  titreMeteo.classList.add("etiquette");
  titreMeteo.textContent = "Ta météo intérieure";
  const meteos = document.createElement("div");
  meteos.classList.add("choix-meteo");
  METEOS.forEach(([code, nom, icone]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("bouton-meteo", `meteo-${code}`);
    bouton.classList.toggle("choisie", brouillon.meteo === code);
    bouton.setAttribute("aria-label", nom);
    bouton.setAttribute("aria-pressed", brouillon.meteo === code);
    bouton.appendChild(creerIcone(icone));
    bouton.addEventListener("click", () => {
      brouillon.meteo = brouillon.meteo === code ? "" : code;
      afficherFeuilleSouvenir();
    });
    meteos.appendChild(bouton);
  });
  zone.append(titreMeteo, meteos);

  // La petite question (facultative)
  const blocQuestion = document.createElement("div");
  blocQuestion.classList.add("postit", "postit-feuille");
  const ligneQuestion = document.createElement("div");
  ligneQuestion.classList.add("ligne-question");
  const question = document.createElement("p");
  question.classList.add("postit-question");
  question.textContent = brouillon.question;
  const autre = document.createElement("button");
  autre.type = "button";
  autre.classList.add("bouton-rond");
  autre.setAttribute("aria-label", "Une autre question");
  autre.appendChild(creerIcone("refresh-cw"));
  autre.addEventListener("click", () => {
    brouillon.question = questionAuHasard(brouillon.question);
    question.textContent = brouillon.question;
  });
  ligneQuestion.append(question, autre);
  const reponse = document.createElement("textarea");
  reponse.classList.add("champ-note", "ecriture-main");
  reponse.rows = 2;
  reponse.placeholder = "Si tu as envie d'y répondre";
  reponse.value = brouillon.reponse;
  reponse.addEventListener("input", () => (brouillon.reponse = reponse.value));
  blocQuestion.append(ligneQuestion, reponse);
  zone.appendChild(blocQuestion);

  // La date
  const quand = document.createElement("label");
  quand.classList.add("champ");
  quand.append("Le jour");
  const date = document.createElement("input");
  date.type = "date";
  date.classList.add("champ-note");
  date.max = aujourdhuiEnTexte();
  date.value = brouillon.date;
  date.addEventListener("change", () => {
    if (date.value) brouillon.date = date.value;
  });
  quand.appendChild(date);
  zone.appendChild(quand);

  // Un souvenir (carnet et mur) ou Pour moi (carnet seulement)
  const visibilite = document.createElement("div");
  visibilite.classList.add("choix-visibilite");
  [
    ["souvenir", "Un souvenir", "Dans le carnet et sur le mur"],
    ["moi", "Pour moi", "Dans le carnet seulement"],
  ].forEach(([code, nom, detail]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("choix-visibilite-bouton");
    bouton.classList.toggle("choisie", brouillon.visibilite === code);
    bouton.setAttribute("aria-pressed", brouillon.visibilite === code);
    const fort = document.createElement("strong");
    fort.textContent = nom;
    const petit = document.createElement("span");
    petit.classList.add("sous-titre", "petit");
    petit.textContent = detail;
    bouton.append(fort, petit);
    bouton.addEventListener("click", () => {
      brouillon.visibilite = code;
      afficherFeuilleSouvenir();
    });
    visibilite.appendChild(bouton);
  });
  zone.appendChild(visibilite);

  const garder = document.createElement("button");
  garder.type = "button";
  garder.classList.add("bouton", "bouton-large");
  garder.textContent = souvenirOuvert ? "Enregistrer" : "Garder ce souvenir";
  garder.addEventListener("click", enregistrerSouvenir);
  zone.appendChild(garder);

  if (souvenirOuvert) {
    const supprimer = document.createElement("button");
    supprimer.type = "button";
    supprimer.classList.add("lien", "lien-vider-repas");
    supprimer.textContent = "Supprimer ce souvenir";
    supprimer.addEventListener("click", () => {
      const id = souvenirOuvert;
      fermerSouvenir();
      agirAvecAnnuler({
        tiroir: journal,
        message: "Souvenir supprimé",
        action: () => {
          journal.entrees = journal.entrees.filter((e) => e.id !== id);
        },
        apres: () => {
          sauvegarderJournal();
          afficherJournal();
        },
      });
    });
    zone.appendChild(supprimer);
  }
}

function enregistrerSouvenir() {
  const b = brouillon;
  b.texte = b.texte.trim();
  b.reponse = b.reponse.trim();
  if (!b.photo && !b.texte && !b.reponse) {
    montrerPetitMessage("Une photo ou quelques mots suffisent 🌱");
    return;
  }
  const nouveau = !souvenirOuvert;
  if (nouveau) journal.entrees.push(b);
  else journal.entrees = journal.entrees.map((e) => (e.id === b.id ? b : e));
  sauvegarderJournal();
  fermerSouvenir();
  pageCarnet = b.date;
  moisMur = b.date.slice(0, 7);
  afficherJournal();
  if (nouveau) {
    const lundi = lundiDe(aujourdhuiEnTexte());
    const fleur = Number(journal.reglages.objectif) && souvenirsDeLaSemaine(lundi) === Number(journal.reglages.objectif);
    montrerPetitMessage(fleur ? "Une fleur de plus cette semaine 🌸" : "Souvenir gardé 🌱");
  } else {
    montrerPetitMessage("C'est modifié 🌱");
  }
}

// Une météo grise aujourd'hui : le coin douceur se propose (sans insister)
function creerPropositionDouceur() {
  if (typeof moduleActif !== "function" || !moduleActif("soin")) return null;
  if (typeof journeeDifficile === "function" && journeeDifficile()) return null;
  const aujourdhui = aujourdhuiEnTexte();
  const gris = journal.entrees.some((e) => e.date === aujourdhui && (e.meteo === "pluie" || e.meteo === "orage"));
  if (!gris || journal.rappelsMasques.includes(`douceur|${aujourdhui}`)) return null;
  const bloc = document.createElement("div");
  bloc.classList.add("carte", "rappel-photo");
  const texte = document.createElement("p");
  texte.append(creerIcone("flower-2"), "Une journée un peu grise ? Le coin douceur est là si tu veux.");
  const boutons = document.createElement("div");
  boutons.classList.add("envie-boutons");
  boutons.append(
    creerBoutonEnvie("Une douceur", () => afficherEcran("soin"), true),
    creerBoutonEnvie("Ça va, merci", () => {
      journal.rappelsMasques.push(`douceur|${aujourdhui}`);
      sauvegarderJournal();
      afficherJournal();
    }),
  );
  bloc.append(texte, boutons);
  return bloc;
}

// ---------- 8. Le petit code (facultatif) ----------
// Une simple porte : il évite qu'on tombe sur le journal en passant, ce n'est pas un coffre-fort.

function journalVerrouille() {
  return Boolean(journal.reglages.code) && sessionStorage.getItem("journal-ouvert") !== "oui";
}

function afficherCadenas(zone) {
  const bloc = document.createElement("form");
  bloc.classList.add("carte", "cadenas-journal");
  const icone = creerIcone("lock");
  const texte = document.createElement("p");
  texte.textContent = "Ton journal est fermé par un petit code.";
  const champ = document.createElement("input");
  champ.type = "password";
  champ.inputMode = "numeric";
  champ.autocomplete = "off";
  champ.maxLength = 8;
  champ.classList.add("champ-note", "champ-code");
  champ.setAttribute("aria-label", "Ton code");
  const ouvrir = document.createElement("button");
  ouvrir.type = "submit";
  ouvrir.classList.add("bouton");
  ouvrir.textContent = "Ouvrir";
  bloc.append(icone, texte, champ, ouvrir);
  bloc.addEventListener("submit", (e) => {
    e.preventDefault();
    if (champ.value === journal.reglages.code) {
      sessionStorage.setItem("journal-ouvert", "oui");
      afficherJournal();
    } else {
      champ.value = "";
      montrerPetitMessage("Ce n'est pas ce code-là");
    }
  });
  zone.appendChild(bloc);
  setTimeout(() => champ.focus(), 50);
}

// ---------- Tout afficher ----------

function afficherJournal() {
  const zone = document.getElementById("contenu-journal");
  zone.replaceChildren();
  const ferme = journalVerrouille();
  document.getElementById("barre-journal").hidden = ferme;
  const nombre = journal.entrees.length;
  const resume = nombre ? `${nombre} souvenir${nombre > 1 ? "s" : ""} gardé${nombre > 1 ? "s" : ""}` : "Une photo ou une phrase suffit";
  document.getElementById("journal-resume").textContent = resume;
  document.getElementById("moi-journal-resume").textContent = resume;
  afficherCarteJournal();
  if (ferme) {
    afficherCadenas(zone);
    return;
  }
  document.querySelectorAll("[data-vue-journal]").forEach((b) => b.classList.toggle("choisie", b.dataset.vueJournal === journal.vue));
  [creerRappelPhoto(), creerPropositionDouceur()].forEach((bloc) => bloc && zone.appendChild(bloc));
  afficherObjectifJournal(zone);
  const remonte = creerSouvenirQuiRemonte();
  if (remonte) zone.appendChild(remonte);
  afficherProposes(zone);
  if (journal.vue === "mur") afficherMurJournal(zone);
  else if (journal.vue === "ciel") afficherCielJournal(zone);
  else afficherCarnetJournal(zone);
}

document.getElementById("nouveau-souvenir").addEventListener("click", () => ouvrirSouvenir(null));
document.getElementById("plus-souvenir").addEventListener("click", () => {
  fermerMenuPlus(); // agenda-feuille.js
  afficherEcran("journal");
  if (!journalVerrouille()) ouvrirSouvenir(null);
});

// ---------- 9. Les réglages et la carte de l'accueil ----------

function afficherReglagesJournal() {
  const objectif = document.getElementById("journal-objectif");
  objectif.value = String(journal.reglages.objectif || 0);
  document.getElementById("journal-rappels").checked = journal.reglages.rappelsPhoto;
  document.getElementById("journal-code-etat").textContent = journal.reglages.code ? "Un code protège ton journal." : "Pas de code.";
  document.getElementById("journal-retirer-code").hidden = !journal.reglages.code;
  const liste = document.getElementById("journal-questions");
  liste.replaceChildren();
  journal.reglages.questions.forEach((q, i) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-question-reglage");
    const texte = document.createElement("span");
    texte.textContent = q;
    ligne.appendChild(texte);
    ligne.appendChild(
      creerBoutonModifier(`Modifier la question ${q}`, () =>
        ouvrirEdition({
          titre: "Modifier la question",
          champs: [{ cle: "q", nom: "Question", valeur: q }],
          enregistrer: (v) => {
            if (v.q.trim()) journal.reglages.questions[i] = v.q.trim();
            sauvegarderJournal();
            afficherReglagesJournal();
          },
        }),
      ),
    );
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("bouton-supprimer");
    retirer.setAttribute("aria-label", `Retirer ${q}`);
    retirer.appendChild(creerIcone("x"));
    retirer.addEventListener("click", () =>
      agirAvecAnnuler({
        tiroir: journal,
        message: "Question retirée",
        action: () => journal.reglages.questions.splice(i, 1),
        apres: () => {
          sauvegarderJournal();
          afficherReglagesJournal();
        },
      }),
    );
    ligne.appendChild(retirer);
    liste.appendChild(ligne);
  });
}

document.getElementById("journal-objectif").addEventListener("change", (e) => {
  journal.reglages.objectif = Number(e.target.value);
  sauvegarderJournal();
  afficherJournal();
});
document.getElementById("journal-rappels").addEventListener("change", (e) => {
  journal.reglages.rappelsPhoto = e.target.checked;
  sauvegarderJournal();
  afficherJournal();
});
document.getElementById("form-journal-question").addEventListener("submit", (e) => {
  e.preventDefault();
  const champ = document.getElementById("journal-nouvelle-question");
  if (!champ.value.trim()) return;
  journal.reglages.questions.push(champ.value.trim());
  champ.value = "";
  sauvegarderJournal();
  afficherReglagesJournal();
  montrerPetitMessage("Question ajoutée 🌱");
});
document.getElementById("form-journal-code").addEventListener("submit", (e) => {
  e.preventDefault();
  const champ = document.getElementById("journal-code");
  const code = champ.value.trim();
  if (code.length < 4) {
    montrerPetitMessage("Au moins 4 chiffres");
    return;
  }
  journal.reglages.code = code;
  sessionStorage.setItem("journal-ouvert", "oui");
  champ.value = "";
  sauvegarderJournal();
  afficherReglagesJournal();
  montrerPetitMessage("Ton journal a son code. Garde-le bien en tête 🌱");
});
document.getElementById("journal-retirer-code").addEventListener("click", () => {
  if (journalVerrouille()) {
    montrerPetitMessage("Ouvre d'abord ton journal avec ton code");
    return;
  }
  journal.reglages.code = "";
  sauvegarderJournal();
  afficherReglagesJournal();
  montrerPetitMessage("Le code est retiré");
});

// La carte de l'accueil : le rappel photo, ou un souvenir qui remonte (jamais si le journal a un code)
function afficherCarteJournal() {
  const carte = document.querySelector('[data-carte="journal"]');
  if (!carte) return;
  const zone = document.getElementById("accueil-journal");
  zone.replaceChildren();
  let contenu = null;
  const evenement = rappelPhotoDuJour();
  if (evenement) {
    const texte = document.createElement("p");
    texte.classList.add("sous-titre");
    texte.textContent = `Aujourd'hui : ${evenement.titre}. Pense à une photo !`;
    contenu = texte;
  } else if (!journal.reglages.code) {
    const remonte = souvenirQuiRemonte();
    if (remonte) {
      const texte = document.createElement("p");
      texte.classList.add("ecriture-main");
      texte.textContent = `${remonte.titre} : ${remonte.entree.texte || remonte.entree.reponse || "un souvenir en photo"}`;
      contenu = texte;
    }
  }
  if (!contenu) {
    const aujourdhui = aujourdhuiEnTexte();
    contenu = document.createElement("p");
    contenu.classList.add("sous-titre");
    contenu.textContent = journal.entrees.some((e) => e.date === aujourdhui)
      ? "Un souvenir gardé aujourd'hui 🌸 Un autre ?"
      : "Un petit moment à garder aujourd'hui ?";
  }
  zone.appendChild(contenu);
  carte.dataset.vide = "false";
  if (typeof placerCartesAccueil === "function") placerCartesAccueil();
}

// « Prendre une photo » depuis l'accueil : l'appareil photo s'ouvre tout de suite,
// puis la feuille du souvenir arrive avec la photo déjà posée
const photoDirecte = document.getElementById("photo-directe");
document.getElementById("accueil-photo").addEventListener("click", (e) => {
  e.stopPropagation();
  photoDirecte.click();
});
photoDirecte.addEventListener("change", async () => {
  if (!photoDirecte.files.length) return;
  try {
    montrerPetitMessage("La photo arrive…");
    const photo = await enregistrerPhoto(photoDirecte.files[0]);
    const evenement = rappelPhotoDuJour();
    afficherEcran("journal");
    ouvrirSouvenir(null, evenement ? { photo, source: "agenda", sourceId: evenement.id, texte: evenement.titre } : { photo });
  } catch (erreur) {
    montrerPetitMessage("Cette photo n'a pas pu être lue");
  }
  photoDirecte.value = "";
});

document.getElementById("accueil-souvenir").addEventListener("click", (e) => {
  e.stopPropagation();
  const evenement = rappelPhotoDuJour();
  afficherEcran("journal");
  if (!journalVerrouille()) ouvrirSouvenir(null, evenement ? { source: "agenda", sourceId: evenement.id, texte: evenement.titre } : null);
});

afficherReglagesJournal();
afficherJournal();
// On range les photos qui ne servent plus (souvenirs supprimés)
setTimeout(() => nettoyerPhotos(photosEnUsage()), 3000); // photos.js : journal + atelier
