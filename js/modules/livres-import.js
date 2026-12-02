// =====================================================
// Mes livres : importer depuis une autre appli
//   Bookmory : le fichier .zip de l'export (ou ses deux CSV : livres + notes)
//   Goodreads : le CSV « Export Library »
//   1. lire un CSV (guillemets, retours à la ligne dans les cellules…)
//   2. ouvrir un .zip directement (sans rien installer)
//   3. comprendre Bookmory · comprendre Goodreads
//   4. l'aperçu, puis l'import (avec « Annuler »)
// =====================================================

// ---------- 1. Lire un CSV ----------

function lireCSV(texte) {
  texte = texte.replace(/^﻿/, "");
  const lignes = [];
  let ligne = [];
  let cellule = "";
  let entreGuillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (entreGuillemets) {
      if (c === '"' && texte[i + 1] === '"') {
        cellule += '"';
        i++;
      } else if (c === '"') entreGuillemets = false;
      else cellule += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ",") {
      ligne.push(cellule);
      cellule = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texte[i + 1] === "\n") i++;
      ligne.push(cellule);
      lignes.push(ligne);
      ligne = [];
      cellule = "";
    } else cellule += c;
  }
  if (cellule || ligne.length) {
    ligne.push(cellule);
    lignes.push(ligne);
  }
  const entetes = (lignes.shift() || []).map((e) => e.trim());
  return lignes
    .filter((l) => l.some((x) => x.trim()))
    .map((l) => Object.fromEntries(entetes.map((e, i) => [e, (l[i] || "").trim()])));
}

// ---------- 2. Ouvrir un .zip ----------

async function lireZip(fichier) {
  const octets = new Uint8Array(await fichier.arrayBuffer());
  const vue = new DataView(octets.buffer);
  // La fin du zip : le « répertoire central » liste les fichiers
  let fin = -1;
  for (let i = octets.length - 22; i >= Math.max(0, octets.length - 65558); i--) {
    if (vue.getUint32(i, true) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error("zip");
  const nombre = vue.getUint16(fin + 10, true);
  let position = vue.getUint32(fin + 16, true);
  const fichiers = {};
  for (let n = 0; n < nombre; n++) {
    const methode = vue.getUint16(position + 10, true);
    const taille = vue.getUint32(position + 20, true);
    const longNom = vue.getUint16(position + 28, true);
    const longExtra = vue.getUint16(position + 30, true);
    const longCommentaire = vue.getUint16(position + 32, true);
    const debutLocal = vue.getUint32(position + 42, true);
    const nom = new TextDecoder().decode(octets.slice(position + 46, position + 46 + longNom));
    position += 46 + longNom + longExtra + longCommentaire;
    const debutDonnees = debutLocal + 30 + vue.getUint16(debutLocal + 26, true) + vue.getUint16(debutLocal + 28, true);
    const brut = octets.slice(debutDonnees, debutDonnees + taille);
    let contenu;
    if (methode === 0) contenu = brut;
    else if (methode === 8 && "DecompressionStream" in window) {
      const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      contenu = new Uint8Array(await new Response(flux).arrayBuffer());
    } else continue;
    fichiers[nom.split("/").pop()] = new TextDecoder().decode(contenu);
  }
  return fichiers;
}

// ---------- 3. Comprendre les exports ----------

// "20/12/2023" → "2023-12-20" · "2024/01/12" → "2024-01-12"
function dateImportee(texte) {
  if (!texte) return "";
  let m = texte.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = texte.match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  return "";
}

const TROPES_CONNUS = ["EnemiesToLovers", "FriendsToLovers", "ForcedProximity", "FakeDating", "SlowBurn", "SecondChance", "GrumpySunshine", "FoundFamily", "OnlyOneBed", "MarriageOfConvenience", "BrothersBestFriend", "SmallTownRomance", "AgeGap", "RivalsToLovers", "LoveTriangle", "ChosenOne"];
const TAGS_IGNORES = ["Fiction", "Audiobook", "Adult", "BookClub", "Novels", "Audiobooks", "Books", "Kindle", "Ebook"];

// "#ContemporaryRomance" → "contemporary romance"
function motDuTag(tag) {
  return tag.replace(/^#/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

function trierTags(texte) {
  const tags = (texte || "").split(/\s+/).map((t) => t.replace(/^#/, "")).filter(Boolean);
  return {
    genres: tags.filter((t) => !TAGS_IGNORES.includes(t) && !TROPES_CONNUS.includes(t)).slice(0, 5).map(motDuTag),
    tropes: tags.filter((t) => TROPES_CONNUS.includes(t)).map(motDuTag),
  };
}

// Le titre de l'export : on enlève les espaces invisibles, et la saga entre parenthèses
function titreImporte(brut) {
  const titre = brut.replace(/[​‌‍⁠]/g, "").replace(/\s+/g, " ").trim();
  let saga = devinerSaga(titre);
  if (!saga) {
    const m = titre.match(/^(.+?)\s*[-–]\s*(?:tome|book|livre)\s*(\d+)/i);
    if (m) saga = { nom: m[1].trim(), tome: m[2] };
  }
  const propre = nettoyerTitre(titre).replace(/\s*\(([^()]*?)\s*#\s*\d+(?:\.\d+)?\)\s*$/, "").replace(/\s*[-–]\s*(?:tome|book|livre)\s*\d+\s*$/i, "").trim();
  return { titre: propre || titre, saga };
}

function versLivreBookmory(r) {
  const { titre, saga } = titreImporte(r["Titre"] || "");
  const type = r["Type de livre"] || "";
  const format = /audio/i.test(type) ? "audio" : /électronique|ebook|numérique/i.test(type) ? "numerique" : "papier";
  const total = r["Nombre total de pages"] || "";
  let suivi = format === "audio" ? "minutes" : "pages";
  let valeurTotal = 0;
  let m;
  if ((m = total.match(/p\.\s*(\d+)/))) {
    suivi = "pages";
    valeurTotal = Number(m[1]);
  } else if ((m = total.match(/(?:Épisode|Chapitre|Ch\.)\s*(\d+)/i))) {
    suivi = "chapitres";
    valeurTotal = Number(m[1]);
  } else if (/%/.test(total)) suivi = "pourcent";
  const { genres, tropes } = trierTags(r["Tags utilisés"]);
  const statutBrut = r["Statut de lecture"] || "";
  const statut = /tout lu|^lu/i.test(statutBrut) ? "lu" : /pause/i.test(statutBrut) ? "pause" : /abandon/i.test(statutBrut) ? "abandon" : /en cours/i.test(statutBrut) ? "encours" : "pile";
  // Les lectures (Bookmory en garde plusieurs)
  const lectures = [];
  let etoiles = 0;
  const avis = [];
  for (let n = 1; n <= 9; n++) {
    const periode = r[`Historique de la lecture n° ${n} - Période de lecture`];
    if (periode === undefined) break;
    const [debut, fin] = periode.split("~").map((x) => dateImportee(x.trim()));
    const note = Number(r[`Historique de la lecture n° ${n} - Évaluation (étoiles)`]) || 0;
    if (note) etoiles = note;
    const commentaire = r[`Historique de la lecture n° ${n} - Commentaire`];
    if (commentaire) avis.push(commentaire);
    if (debut || fin) lectures.push({ debut: debut || fin, fin: fin || "", pauses: [] });
  }
  const derniere = lectures[lectures.length - 1];
  if (statut === "pause" && derniere) {
    derniere.fin = "";
    derniere.pauses.push({ debut: derniere.debut, fin: "" });
  }
  if (statut === "encours" && derniere) derniere.fin = "";
  if (statut === "abandon") {
    if (derniere) derniere.fin = derniere.fin || derniere.debut;
    else lectures.push({ debut: aujourdhuiEnTexte(), fin: aujourdhuiEnTexte(), pauses: [] });
    lectures[lectures.length - 1].abandonPage = "?";
  }
  if (statut === "lu" && derniere && !derniere.fin) derniere.fin = derniere.debut;
  const lieu = r["Historique d'achats #1 - Lieu d'achat"] || "";
  const origine = /audible/i.test(lieu) ? "audio" : /kindle/i.test(lieu) ? "kindle" : lieu ? "moi" : "";
  return nouveauLivre({
    titre,
    auteur: r["Auteurs"] || "",
    format,
    suivi,
    total: valeurTotal,
    actuel: statut === "lu" ? (suivi === "pourcent" ? 100 : valeurTotal) : 0,
    statut,
    langue: { English: "Anglais", Anglais: "Anglais", Français: "Français", French: "Français" }[r["Langue"]] || r["Langue"] || "",
    genres,
    saga,
    isbn: r["ISBN"] || "",
    editeur: r["Éditeur"] || "",
    parution: r["Date de publication"] || "",
    origine,
    achat: lieu ? { date: dateImportee(r["Historique d'achats #1 - Date d'achat"]), lieu, prix: r["Historique d'achats #1 - Prix"] || "" } : null,
    ajoute: (lectures[0] && lectures[0].debut) || aujourdhuiEnTexte(),
    lectures,
    fiche: { etoiles, avis: avis.join("\n\n"), tropes, citations: [] },
    importe: "bookmory",
  });
}

function versLivreGoodreads(r) {
  const { titre, saga } = titreImporte(r["Title"] || "");
  const etagere = r["Exclusive Shelf"] || "";
  const statut = etagere === "read" ? "lu" : etagere === "currently-reading" ? "encours" : "pile";
  const fin = dateImportee(r["Date Read"]);
  const ajoute = dateImportee(r["Date Added"]) || aujourdhuiEnTexte();
  const lectures = [];
  if (statut === "lu") lectures.push({ debut: fin || ajoute, fin: fin || ajoute, pauses: [] });
  if (statut === "encours") lectures.push({ debut: ajoute, fin: "", pauses: [] });
  const binding = r["Binding"] || "";
  const format = /audio/i.test(binding) ? "audio" : /kindle|ebook/i.test(binding) ? "numerique" : "papier";
  const pages = Number(r["Number of Pages"]) || 0;
  return nouveauLivre({
    titre,
    auteur: r["Author"] || "",
    format,
    suivi: format === "audio" ? "pourcent" : "pages",
    total: format === "audio" ? 0 : pages,
    actuel: statut === "lu" ? pages : 0,
    statut,
    saga,
    isbn: (r["ISBN13"] || r["ISBN"] || "").replace(/[="]/g, ""),
    editeur: r["Publisher"] || "",
    parution: r["Original Publication Year"] || r["Year Published"] || "",
    ajoute,
    lectures,
    genres: (r["Bookshelves"] || "").split(",").map((x) => x.trim()).filter((x) => x && !["to-read", "read", "currently-reading", "favorites"].includes(x)).slice(0, 5),
    fiche: { etoiles: Number(r["My Rating"]) || 0, avis: (r["My Review"] || "").replace(/<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, ""), citations: [] },
    importe: "goodreads",
  });
}

// Les notes Bookmory : les extraits deviennent des citations, les pensées rejoignent l'avis
function ajouterNotesBookmory(nouveaux, notes) {
  let nombre = 0;
  notes.forEach((n) => {
    const { titre } = titreImporte(n["Titre"] || "");
    const livre = nouveaux.find((l) => (n["ISBN"] && l.isbn === n["ISBN"]) || cleLivre(l) === cleLivre({ titre, auteur: l.auteur }));
    if (!livre || !n["Contenu"]) return;
    if (/pensée/i.test(n["Type de note"])) livre.fiche.avis = [livre.fiche.avis, n["Contenu"]].filter(Boolean).join("\n\n");
    else livre.fiche.citations.push({ texte: n["Contenu"], page: (n["Page"] || "").replace(/^p\.\s*/, "") });
    nombre++;
  });
  return nombre;
}

function cleLivre(l) {
  return `${(l.titre || "").toLowerCase().replace(/[^a-z0-9àâäéèêëïîôöùûüç]/g, "")}|${(l.auteur || "").toLowerCase().split(",")[0].replace(/[^a-z]/g, "")}`;
}

// ---------- 4. L'aperçu, puis l'import ----------

function ouvrirImportLivres() {
  const contenu = document.createElement("div");
  contenu.classList.add("import-livres");
  const texte = document.createElement("p");
  texte.classList.add("sous-titre");
  texte.textContent = "Choisis le fichier exporté : le .zip de Bookmory (ou ses fichiers .csv), ou le .csv de Goodreads.";
  const choix = document.createElement("label");
  choix.classList.add("bouton", "bouton-large", "choix-fichier-import");
  const entree = document.createElement("input");
  entree.type = "file";
  entree.accept = ".zip,.csv,text/csv,application/zip";
  entree.multiple = true;
  entree.hidden = true;
  choix.append(entree, "Choisir le fichier");
  const zone = document.createElement("div");
  zone.classList.add("apercu-import");
  entree.addEventListener("change", async () => {
    zone.replaceChildren(creerMessageVide("Je lis le fichier…"));
    try {
      const resultat = await preparerImport([...entree.files]);
      afficherApercuImport(zone, resultat);
    } catch (e) {
      zone.replaceChildren(creerMessageVide("Je n'arrive pas à lire ce fichier. Envoie-le à Claude, il adaptera l'import 🌙"));
    }
  });
  contenu.append(texte, choix, zone);
  ouvrirFeuilleLivre("Importer mes livres", contenu);
}

async function preparerImport(fichiersChoisis) {
  const textes = {};
  for (const f of fichiersChoisis) {
    if (/\.zip$/i.test(f.name)) Object.assign(textes, await lireZip(f));
    else textes[f.name] = await f.text();
  }
  let livresLus = [];
  let notes = [];
  let source = "";
  Object.entries(textes).forEach(([nom, contenu]) => {
    if (!/\.csv$/i.test(nom)) return;
    const lignes = lireCSV(contenu);
    if (!lignes.length) return;
    const colonnes = Object.keys(lignes[0]);
    if (colonnes.includes("Type de note") || colonnes.includes("Note type")) notes = notes.concat(lignes);
    else if (colonnes.includes("Titre") && colonnes.includes("Statut de lecture")) {
      source = "Bookmory";
      livresLus = livresLus.concat(lignes.map(versLivreBookmory));
    } else if (colonnes.includes("Title") && colonnes.includes("Exclusive Shelf")) {
      source = "Goodreads";
      livresLus = livresLus.concat(lignes.map(versLivreGoodreads));
    }
  });
  if (!livresLus.length) throw new Error("format");
  const nbNotes = notes.length ? ajouterNotesBookmory(livresLus, notes) : 0;
  const existants = new Set(livres.liste.map(cleLivre));
  const isbnExistants = new Set(livres.liste.map((l) => l.isbn).filter(Boolean));
  const nouveaux = livresLus.filter((l) => !(l.isbn && isbnExistants.has(l.isbn)) && !existants.has(cleLivre(l)));
  return { source, tous: livresLus, nouveaux, doublons: livresLus.length - nouveaux.length, nbNotes };
}

function afficherApercuImport(zone, { source, nouveaux, doublons, nbNotes }) {
  zone.replaceChildren();
  const compte = (s) => nouveaux.filter((l) => l.statut === s).length;
  const carte = document.createElement("div");
  carte.classList.add("carte-apercu-import");
  const titre = document.createElement("p");
  titre.classList.add("titre-fini");
  titre.textContent = `${nouveaux.length} livre${nouveaux.length > 1 ? "s" : ""}`;
  const detail = document.createElement("p");
  detail.textContent = [
    compte("lu") && `${compte("lu")} lus`,
    compte("encours") && `${compte("encours")} en cours`,
    compte("pause") && `${compte("pause")} en pause`,
    compte("abandon") && `${compte("abandon")} laissés de côté`,
    compte("pile") && `${compte("pile")} dans la pile`,
  ].filter(Boolean).join(" · ");
  const plus = document.createElement("p");
  plus.classList.add("sous-titre", "petit");
  const sagas = new Set(nouveaux.filter((l) => l.saga).map((l) => l.saga.nom)).size;
  const avecEtoiles = nouveaux.filter((l) => l.fiche.etoiles).length;
  plus.textContent = [
    `Depuis ${source}`,
    nbNotes && nouveaux.length && `${nbNotes} note${nbNotes > 1 ? "s" : ""} (citations et pensées)`,
    avecEtoiles && `${avecEtoiles} avec tes étoiles`,
    sagas && `${sagas} saga${sagas > 1 ? "s" : ""} reconnue${sagas > 1 ? "s" : ""}`,
    doublons && `${doublons} déjà dans ta bibliothèque (gardé${doublons > 1 ? "s" : ""} tel${doublons > 1 ? "s" : ""} quel${doublons > 1 ? "s" : ""})`,
  ].filter(Boolean).join(" · ");
  carte.append(titre, detail, plus);
  zone.appendChild(carte);
  const exemples = document.createElement("div");
  exemples.classList.add("exemples-import");
  nouveaux.slice(0, 8).forEach((l) => exemples.appendChild(creerCouverture(l, "mini")));
  zone.appendChild(exemples);
  const note = document.createElement("p");
  note.classList.add("sous-titre", "petit");
  note.textContent = "Les couvertures ne sont pas dans l'export : tu pourras les ajouter depuis la fiche ⓘ. Les jours lus n'y sont pas non plus, seulement les dates de début et de fin.";
  zone.appendChild(note);
  if (!nouveaux.length) return;
  zone.appendChild(
    creerBoutonLivre(`Importer les ${nouveaux.length} livres ✦`, true, () => {
      fermerFeuilleLivre();
      agirAvecAnnuler({
        tiroir: livres,
        message: `${nouveaux.length} livres importés ✦`,
        action: () => livres.liste.push(...nouveaux),
        apres: rafraichirLivres,
      });
    }),
  );
}
