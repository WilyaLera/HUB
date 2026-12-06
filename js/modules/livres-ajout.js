// =====================================================
// Mes livres : ajouter un livre
//   1. chercher dans les bases de livres (Google Books, Open Library en secours)
//   2. scanner le code-barres (si le téléphone sait le faire)
//   3. le formulaire (pré-rempli par la recherche, ou à la main)
//   Tout reste modifiable ensuite dans la fiche ⓘ.
// =====================================================

// ---------- 1. Chercher ----------

const LANGUES_LIVRES = { en: "Anglais", eng: "Anglais", fr: "Français", fre: "Français", fra: "Français", es: "Espagnol", spa: "Espagnol", de: "Allemand", ger: "Allemand", it: "Italien", ita: "Italien", ja: "Japonais", jpn: "Japonais" };

// « Fourth Wing (The Empyrean, #1) », « Iron Flame: Empyrean Book 2 », « Tome 2 »…
function devinerSaga(titre, sousTitre = "") {
  const essayer = (texte) => {
    let m = texte.match(/\(([^()]+?),?\s*#\s*(\d+(?:\.\d+)?)\)/);
    if (m) return { nom: m[1].replace(/^the\s+/i, "").replace(/\s+(saga|series|série)$/i, "").trim(), tome: m[2] };
    m = texte.match(/^(?:the\s+)?([^,:()]{2,40}?)\s*[,:-]?\s*(?:book|tome|volume|vol\.|livre)\s*(\d+(?:[.,]\d+)?)\s*$/i);
    if (m) return { nom: m[1].replace(/\s*(series|saga|série)$/i, "").trim(), tome: m[2] };
    m = texte.match(/(?:book|tome|volume|livre)\s*(\d+(?:[.,]\d+)?)\s*(?:of|de|du|des)\s+(?:the\s+|la\s+|le\s+)?([^,:()]{2,40})/i);
    if (m) return { nom: m[2].replace(/\s*(series|saga|série)$/i, "").trim(), tome: m[1] };
    return null;
  };
  return (sousTitre && essayer(sousTitre)) || essayer(titre) || null;
}

function nettoyerTitre(titre) {
  return titre.replace(/\s*\([^()]*#\s*\d+[^()]*\)\s*$/, "").trim();
}

// Roman, manga ou BD, d'après ce que dit la base
function devinerCategorie(titre, genres) {
  const t = `${titre} ${(genres || []).join(" ")}`.toLowerCase();
  if (/manga|manhwa|webtoon|shonen|shōnen|shojo|shōjo|seinen/.test(t)) return "manga";
  if (/comics|graphic novel|bande dessin|bandes dessin|\bbd\b|roman graphique/.test(t)) return "bd";
  return "";
}

async function chercherGoogleBooks(requete, langue) {
  const reponse = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(requete)}&maxResults=20&printType=books${langue ? `&langRestrict=${langue}` : ""}`);
  if (!reponse.ok) throw new Error("google");
  const donnees = await reponse.json();
  return (donnees.items || []).map((item) => {
    const v = item.volumeInfo || {};
    const isbn = (v.industryIdentifiers || []).find((x) => x.type === "ISBN_13") || (v.industryIdentifiers || [])[0];
    let image = (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail)) || "";
    image = image.replace("http://", "https://").replace("&edge=curl", "");
    return {
      source: "google",
      titre: nettoyerTitre(v.title || ""),
      sousTitre: v.subtitle || "",
      auteur: (v.authors || []).join(", "),
      pages: v.pageCount || 0,
      langue: LANGUES_LIVRES[v.language] || v.language || "",
      couvertureUrl: image,
      isbn: isbn ? isbn.identifier : "",
      editeur: v.publisher || "",
      parution: v.publishedDate || "",
      resume: (v.description || "").replace(/<[^>]+>/g, ""),
      genres: (v.categories || []).slice(0, 3),
      saga: devinerSaga(v.title || "", v.subtitle || ""),
      categorie: devinerCategorie(`${v.title || ""} ${v.subtitle || ""}`, v.categories),
    };
  });
}

async function chercherOpenLibrary(requete) {
  const isbn = requete.match(/^isbn:(\d{10,13})$/);
  const parametre = isbn ? `isbn=${isbn[1]}` : `q=${encodeURIComponent(requete)}`;
  const reponse = await fetch(`https://openlibrary.org/search.json?${parametre}&limit=10&fields=key,title,subtitle,author_name,first_publish_year,number_of_pages_median,cover_i,isbn,language,publisher,subject`);
  if (!reponse.ok) throw new Error("openlibrary");
  const donnees = await reponse.json();
  return (donnees.docs || []).map((d) => ({
    source: "openlibrary",
    titre: nettoyerTitre(d.title || ""),
    sousTitre: d.subtitle || "",
    auteur: (d.author_name || []).slice(0, 2).join(", "),
    pages: d.number_of_pages_median || 0,
    langue: LANGUES_LIVRES[(d.language || [])[0]] || "",
    couvertureUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : "",
    isbn: (d.isbn || [])[0] || "",
    editeur: (d.publisher || [])[0] || "",
    parution: d.first_publish_year ? String(d.first_publish_year) : "",
    resume: "",
    genres: (d.subject || []).slice(0, 3),
    saga: devinerSaga(d.title || "", d.subtitle || ""),
    categorie: devinerCategorie(d.title || "", d.subject),
  }));
}

// Les mangas : AniList connaît les séries (titre, autrice, couverture, nombre de tomes)
async function chercherAniList(requete) {
  const tome = (requete.match(/(?:tome|t\.|vol\.?|volume)\s*(\d+)/i) || requete.match(/\s(\d{1,3})\s*$/) || [])[1] || "";
  const nom = requete.replace(/(?:tome|t\.|vol\.?|volume)\s*\d+/i, "").replace(/\s\d{1,3}\s*$/, "").trim();
  const requeteGraphQL = `query ($q: String) { Page(perPage: 8) { media(search: $q, type: MANGA, sort: SEARCH_MATCH) { title { romaji english native } coverImage { large } volumes chapters genres description(asHtml: false) startDate { year } staff(perPage: 3) { edges { role node { name { full } } } } } } }`;
  const reponse = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: requeteGraphQL, variables: { q: nom || requete } }),
  });
  if (!reponse.ok) throw new Error("anilist");
  const donnees = await reponse.json();
  return ((donnees.data && donnees.data.Page && donnees.data.Page.media) || []).map((m) => {
    const titreSerie = m.title.english || m.title.romaji || m.title.native || "";
    const auteurs = (m.staff && m.staff.edges ? m.staff.edges : []).filter((e) => /story|art|original/i.test(e.role || "")).map((e) => e.node.name.full);
    return {
      source: "anilist",
      titre: tome ? `${titreSerie}, tome ${tome}` : titreSerie,
      sousTitre: m.title.romaji && m.title.romaji !== titreSerie ? m.title.romaji : "",
      auteur: [...new Set(auteurs)].slice(0, 2).join(", "),
      pages: 0,
      langue: "",
      couvertureUrl: (m.coverImage && m.coverImage.large) || "",
      isbn: "",
      editeur: "",
      parution: m.startDate && m.startDate.year ? String(m.startDate.year) : "",
      resume: (m.description || "").replace(/<[^>]+>/g, "").replace(/\(Source:[^)]*\)/i, "").trim(),
      genres: (m.genres || []).slice(0, 3),
      saga: { nom: titreSerie, tome: tome || "1" },
      categorie: "manga",
      volumes: m.volumes || 0,
    };
  });
}

// Toutes les bases en même temps (Google en français, Google partout, Open Library, et AniList pour les mangas),
// puis on garde le meilleur : le titre qui colle, le français, une couverture, les pages
const sansAccentLivre = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
async function chercherLivres(requete, categorie) {
  const isbn = /^isbn:/.test(requete);
  const sources = [chercherGoogleBooks(requete, isbn ? "" : "fr"), chercherOpenLibrary(requete)];
  if (!isbn) sources.push(chercherGoogleBooks(requete, ""));
  if (!isbn && categorie === "manga") sources.push(chercherAniList(requete));
  const reponses = await Promise.allSettled(sources);
  if (reponses.every((r) => r.status === "rejected")) throw new Error("bases injoignables");
  const tous = reponses.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).filter((r) => r.titre);
  // Un même livre trouvé deux fois : on fusionne (la couverture, les pages, le résumé de l'un ou de l'autre)
  const parCle = new Map();
  tous.forEach((r) => {
    const cle = r.isbn && r.source !== "anilist" ? `isbn:${r.isbn}` : `${sansAccentLivre(r.titre)}|${sansAccentLivre((r.auteur || "").split(",")[0])}`;
    const deja = parCle.get(cle);
    if (!deja) return parCle.set(cle, { ...r });
    ["couvertureUrl", "pages", "resume", "editeur", "langue", "isbn", "parution", "categorie"].forEach((k) => {
      if (!deja[k] && r[k]) deja[k] = r[k];
    });
  });
  const mots = sansAccentLivre(requete.replace(/^isbn:/, "")).split(/\s+/).filter((m) => m.length > 1);
  const score = (r) => {
    const t = sansAccentLivre(`${r.titre} ${r.sousTitre} ${r.auteur}`);
    let n = mots.filter((m) => t.includes(m)).length * 2;
    if (mots.length && mots.every((m) => t.includes(m))) n += 4;
    if (r.langue === "Français") n += 3;
    if (r.couvertureUrl) n += 2;
    if (r.pages) n += 1;
    // Google range les mangas dans « Comics » : pour un manga, une BD/comic compte aussi
    if (categorie && categorie !== "roman" && (r.categorie === categorie || (categorie === "manga" && r.categorie === "bd"))) n += 4;
    if (r.isbn) n += 1;
    if (r.resume) n += 1;
    if (r.source === "anilist" && categorie === "manga") n += 3;
    return n;
  };
  return [...parCle.values()].map((r, i) => ({ r, s: score(r), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.r);
}

// La couverture est rangée dans le téléphone (pour l'avoir sans réseau). Si la base refuse, on garde l'adresse.
// La couverture reste en ligne (la même sur tous tes appareils) : on prend juste la plus nette
async function rangerCouverture(livre, silencieux) {
  if (!livre.couvertureUrl || livre.couvertureId) return;
  let adresse = livre.couvertureUrl;
  if (adresse.includes("books.google")) adresse = adresse.replace(/zoom=\d/, "zoom=1").replace(/&fife=w\d+/, "") + "&fife=w480";
  if (adresse === livre.couvertureUrl) return;
  livre.couvertureUrl = adresse;
  if (!silencieux) {
    sauvegarderLivres();
    afficherLivres();
  }
}

// ---------- La feuille « Un nouveau livre » ----------

let ajoutLivre = null; // { options, mode, requete, resultats, etat, brouillon }

function ouvrirAjoutLivre(options = {}) {
  ajoutLivre = { options, mode: "chercher", requete: options.recherche || "", resultats: null, etat: "", brouillon: null, categorie: options.categorie || "roman" };
  dessinerAjoutLivre();
  if (ajoutLivre.requete) lancerRecherche(ajoutLivre.requete);
}

function dessinerAjoutLivre() {
  const contenu = document.createElement("div");
  contenu.classList.add("ajout-livre");
  if (ajoutLivre.brouillon) {
    contenu.appendChild(creerFormulaireLivre());
    ouvrirFeuilleLivre("Un nouveau livre", contenu);
    return;
  }
  // Les façons d'ajouter
  const facons = document.createElement("div");
  facons.classList.add("facons-ajout");
  const liste = [
    ["chercher", "search", "Chercher"],
    ["scanner", "scan-barcode", "Scanner"],
    ["importer", "download", "Importer"],
    ["main", "pencil", "À la main"],
  ];
  liste.forEach(([code, icone, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("facon-ajout");
    b.classList.toggle("choisie", ajoutLivre.mode === code);
    b.append(creerIcone(icone), nom);
    b.addEventListener("click", () => {
      arreterScan();
      if (code === "importer") {
        ajoutLivre = null;
        ouvrirImportLivres();
        return;
      }
      if (code === "main") {
        ajoutLivre.brouillon = nouveauLivre({ titre: ajoutLivre.requete && !/^isbn:/.test(ajoutLivre.requete) ? majuscule(ajoutLivre.requete) : "", categorie: ajoutLivre.categorie || "roman" });
      } else {
        ajoutLivre.mode = code;
      }
      dessinerAjoutLivre();
    });
    facons.appendChild(b);
  });
  contenu.appendChild(facons);

  if (ajoutLivre.mode === "scanner") {
    contenu.appendChild(creerZoneScan());
  } else {
    // Je cherche un roman, un manga ou une BD : la recherche s'adapte (AniList pour les mangas)
    const categories = document.createElement("div");
    categories.classList.add("categories-ajout");
    Object.entries(TL.categories).forEach(([code, nom]) =>
      categories.appendChild(
        creerPastilleChoix(nom, ajoutLivre.categorie === code, () => {
          ajoutLivre.categorie = code;
          dessinerAjoutLivre();
          if (ajoutLivre.requete) lancerRecherche(ajoutLivre.requete);
        }),
      ),
    );
    contenu.appendChild(categories);
    const form = document.createElement("form");
    form.classList.add("recherche-livre");
    const champ = document.createElement("input");
    champ.type = "search";
    champ.classList.add("champ-note");
    champ.placeholder = ajoutLivre.categorie === "manga" ? "Série et tome (ex. : Frieren 3)…" : "Titre, auteur·ice ou ISBN…";
    champ.value = ajoutLivre.requete.replace(/^isbn:/, "");
    champ.setAttribute("aria-label", "Chercher un livre");
    form.appendChild(champ);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const texte = champ.value.trim();
      if (!texte) return;
      lancerRecherche(/^\d{10,13}$/.test(texte.replace(/-/g, "")) ? `isbn:${texte.replace(/-/g, "")}` : texte);
    });
    let minuteur = null;
    champ.addEventListener("input", () => {
      clearTimeout(minuteur);
      const texte = champ.value.trim();
      if (texte.length < 3) return;
      minuteur = setTimeout(() => lancerRecherche(texte), 700);
    });
    contenu.appendChild(form);
    if (!ajoutLivre.requete) setTimeout(() => champ.focus(), 80);
  }

  const zone = document.createElement("div");
  zone.classList.add("resultats-livres");
  ajoutLivre.zoneResultats = zone;
  dessinerResultatsAjout();
  contenu.appendChild(zone);
  ouvrirFeuilleLivre("Un nouveau livre", contenu);
}

// Seuls les résultats se redessinent : le champ garde le clavier et la page ne bouge plus
function dessinerResultatsAjout() {
  const zone = ajoutLivre && ajoutLivre.zoneResultats;
  if (!zone) return;
  zone.replaceChildren();
  if (ajoutLivre.etat === "cherche" && !(ajoutLivre.resultats && ajoutLivre.resultats.length)) zone.appendChild(creerMessageVide("Je cherche…"));
  else if (ajoutLivre.etat === "erreur") zone.appendChild(creerMessageVide("Je n'arrive pas à joindre les bases de livres (pas de réseau ?). Tu peux l'ajouter à la main."));
  else if (ajoutLivre.resultats && !ajoutLivre.resultats.length) zone.appendChild(creerMessageVide("Rien trouvé. Essaie avec l'auteur·ice, ou ajoute-le à la main."));
  (ajoutLivre.resultats || []).slice(0, 14).forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("resultat-livre");
    b.appendChild(creerCouverture({ titre: r.titre, couvertureUrl: r.couvertureUrl }, "mini"));
    const t = document.createElement("span");
    t.classList.add("carte-livre-texte");
    const s = document.createElement("strong");
    s.textContent = r.titre;
    const a = document.createElement("span");
    a.classList.add("sous-titre", "petit");
    a.textContent = [r.auteur, r.parution.slice(0, 4), r.pages ? `${r.pages} p.` : ""].filter(Boolean).join(" · ");
    const l = document.createElement("span");
    l.classList.add("sous-titre", "petit");
    l.textContent = [r.categorie && r.categorie !== "roman" ? TL.categories[r.categorie] : "", r.langue, r.source === "anilist" ? (r.volumes ? `${r.volumes} tomes` : "série en cours") : r.saga ? `${r.saga.nom}, tome ${texteTome(r.saga.tome)}` : "", r.editeur].filter(Boolean).join(" · ");
    t.append(s, a, l);
    b.appendChild(t);
    b.addEventListener("click", () => {
      ajoutLivre.brouillon = nouveauLivre({
        titre: r.titre,
        auteur: r.auteur,
        couvertureUrl: r.couvertureUrl,
        total: r.pages || 0,
        totaux: r.pages ? { pages: r.pages } : {},
        langue: r.langue,
        isbn: r.isbn,
        editeur: r.editeur,
        parution: r.parution,
        resume: r.resume,
        genres: r.genres,
        saga: r.saga,
        categorie: ajoutLivre.categorie !== "roman" ? ajoutLivre.categorie : r.categorie || "roman",
      });
      // Un manga ou une BD sans saga : « Frieren 3 », « One Piece vol. 12 » → la série et son tome
      const b = ajoutLivre.brouillon;
      if (!b.saga && b.categorie !== "roman") {
        const m = b.titre.match(/^(.*?)[\s,:–-]*(?:tome|t\.|vol\.?|volume)?\s*(\d+(?:[.,]5)?)$/i);
        if (m && m[1].trim().length > 1) b.saga = { nom: m[1].trim(), tome: m[2].replace(",", ".") };
      }
      dessinerAjoutLivre();
    });
    zone.appendChild(b);
  });
  if (ajoutLivre.resultats && ajoutLivre.resultats.length) {
    const note = document.createElement("p");
    note.classList.add("sous-titre", "petit");
    note.textContent = "Couverture, pages, langue et saga se remplissent toutes seules. Tout reste modifiable ensuite.";
    zone.appendChild(note);
  }
}

let rechercheNumero = 0;
async function lancerRecherche(requete) {
  const numero = ++rechercheNumero;
  const depuisScan = ajoutLivre.mode !== "chercher" || !ajoutLivre.zoneResultats || !ajoutLivre.zoneResultats.isConnected;
  ajoutLivre.mode = "chercher";
  ajoutLivre.requete = requete;
  ajoutLivre.etat = "cherche";
  if (depuisScan) ajoutLivre.resultats = null;
  if (depuisScan) dessinerAjoutLivre();
  else dessinerResultatsAjout();
  let resultats;
  try {
    resultats = await chercherLivres(requete, ajoutLivre.categorie);
  } catch (e) {
    resultats = null;
  }
  if (numero !== rechercheNumero || !ajoutLivre || ajoutLivre.brouillon) return;
  ajoutLivre.etat = resultats === null ? "erreur" : "";
  ajoutLivre.resultats = resultats || [];
  dessinerResultatsAjout();
}

// ---------- 2. Scanner le code-barres ----------

let fluxScan = null;
let boucleScan = null;

function scanPossible() {
  return "BarcodeDetector" in window && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
}

function creerZoneScan() {
  const zone = document.createElement("div");
  zone.classList.add("zone-scan");
  if (!scanPossible()) {
    zone.appendChild(creerMessageVide("Ton navigateur ne sait pas lire les codes-barres. Tape l'ISBN (les chiffres sous le code-barres) dans « Chercher »."));
    return zone;
  }
  const video = document.createElement("video");
  video.setAttribute("playsinline", "");
  video.muted = true;
  const cadre = document.createElement("span");
  cadre.classList.add("cadre-scan");
  const aide = document.createElement("p");
  aide.classList.add("sous-titre", "petit", "centre");
  aide.textContent = "Vise le code-barres au dos du livre.";
  zone.append(video, cadre, aide);
  demarrerScan(video, aide);
  return zone;
}

async function demarrerScan(video, aide) {
  try {
    const detecteur = new BarcodeDetector({ formats: ["ean_13"] });
    fluxScan = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.srcObject = fluxScan;
    await video.play();
    const regarder = async () => {
      if (!fluxScan) return;
      try {
        const codes = await detecteur.detect(video);
        const isbn = codes.map((c) => c.rawValue).find((v) => /^97[89]\d{10}$/.test(v));
        if (isbn) {
          arreterScan();
          if (navigator.vibrate) navigator.vibrate(40);
          ajoutLivre.mode = "scanner";
          lancerRecherche(`isbn:${isbn}`);
          return;
        }
      } catch (e) {
        // une image ratée : on réessaie
      }
      boucleScan = setTimeout(regarder, 250);
    };
    regarder();
  } catch (e) {
    aide.textContent = "Je n'ai pas accès à l'appareil photo. Tu peux taper l'ISBN dans « Chercher ».";
    arreterScan();
  }
}

function arreterScan() {
  clearTimeout(boucleScan);
  if (fluxScan) fluxScan.getTracks().forEach((t) => t.stop());
  fluxScan = null;
}

// ---------- 3. Le formulaire ----------

function creerFormulaireLivre() {
  const livre = ajoutLivre.brouillon;
  const form = document.createElement("form");
  form.classList.add("formulaire-livre");

  // La couverture : celle de la base, ou une photo
  const haut = document.createElement("div");
  haut.classList.add("haut-formulaire-livre");
  const photo = document.createElement("label");
  photo.classList.add("choix-couverture");
  const entree = document.createElement("input");
  entree.type = "file";
  entree.accept = "image/*";
  entree.hidden = true;
  photo.appendChild(entree);
  const dessinerCouv = () => {
    photo.querySelectorAll(".couverture-livre, .vide-couverture").forEach((x) => x.remove());
    if (livre.couvertureId || livre.couvertureUrl) photo.appendChild(creerCouverture(livre, "moyenne"));
    else {
      const vide = document.createElement("span");
      vide.classList.add("vide-couverture");
      vide.append(creerIcone("camera"), "couverture");
      photo.appendChild(vide);
    }
  };
  dessinerCouv();
  entree.addEventListener("change", async () => {
    const fichier = entree.files[0];
    if (!fichier) return;
    try {
      livre.couvertureId = await enregistrerPhoto(fichier);
      livre.couvertureUrl = "";
      dessinerCouv();
    } catch (e) {
      montrerPetitMessage("Cette image n'a pas pu être lue");
    }
  });
  const champs = document.createElement("div");
  champs.classList.add("champs-formulaire-livre");
  const champ = (nom, cle, type = "text", aide = "") => {
    const label = document.createElement("label");
    label.classList.add("champ");
    label.append(nom);
    const input = document.createElement("input");
    input.type = type;
    input.classList.add("champ-note");
    input.value = livre[cle] || "";
    if (type === "number") input.inputMode = "numeric";
    if (aide) input.placeholder = aide;
    input.addEventListener("input", () => {
      livre[cle] = type === "number" ? Number(input.value) || 0 : input.value;
    });
    label.appendChild(input);
    return label;
  };
  champs.append(champ("Titre", "titre"), champ("Auteur·ice", "auteur"));
  haut.append(photo, champs);
  form.appendChild(haut);

  // Format, puis la façon de le suivre
  const zoneFormat = document.createElement("div");
  const zoneSuivi = document.createElement("div");
  const zoneTotal = document.createElement("div");
  const dessinerChoix = () => {
    zoneFormat.replaceChildren();
    const e1 = document.createElement("p");
    e1.classList.add("etiquette");
    e1.textContent = "Format";
    const c1 = document.createElement("div");
    c1.classList.add("choix");
    Object.entries(TL.formats).forEach(([code, nom]) => {
      c1.appendChild(
        creerPastilleChoix(nom, livre.format === code, () => {
          livre.format = code;
          livre.formats = [code];
          if (!suivisPourFormat(code).includes(livre.suivi)) livre.suivi = code === "audio" ? "minutes" : "pages";
          if (livre.totaux) livre.total = totalPour(livre, livre.suivi) || 0;
          else if (code === "audio" && livre.suivi === "minutes") livre.total = 0;
          dessinerChoix();
        }),
      );
    });
    zoneFormat.append(e1, c1);

    zoneSuivi.replaceChildren();
    const e2 = document.createElement("p");
    e2.classList.add("etiquette");
    e2.textContent = "Comment je le suis ?";
    const c2 = document.createElement("div");
    c2.classList.add("choix");
    suivisPourFormat(livre.format).forEach((code) => {
      c2.appendChild(
        creerPastilleChoix(TL.suivis[code], livre.suivi === code, () => {
          rangerTotalLivre(livre);
          livre.suivi = code;
          if (code !== "pourcent" && code !== "jailu") livre.total = totalPour(livre, code) || 0;
          dessinerChoix();
        }),
      );
    });
    const n = document.createElement("p");
    n.classList.add("sous-titre", "petit");
    n.textContent = "Ça se change à tout moment, depuis Mon marque-page.";
    zoneSuivi.append(e2, c2, n);

    zoneTotal.replaceChildren();
    zoneTotal.classList.add("ligne-champs-livre");
    if (livre.suivi === "pages" || livre.suivi === "chapitres" || livre.suivi === "minutes") {
      const label = document.createElement("label");
      label.classList.add("champ");
      label.append({ pages: "Nombre de pages", chapitres: "Nombre de chapitres", minutes: "Durée totale (9h30, 9:30…)" }[livre.suivi]);
      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.classList.add("champ-note");
      if (livre.suivi === "minutes") {
        input.inputMode = "text";
        input.placeholder = "9h30";
      }
      input.value = livre.suivi === "minutes" ? dureeCourte(livre.total) : livre.total || "";
      input.addEventListener("input", () => {
        livre.total = livre.suivi === "minutes" ? lireDuree(input.value) : Math.round(Number(String(input.value).replace(",", ".")) || 0);
        rangerTotalLivre(livre);
      });
      label.appendChild(input);
      zoneTotal.appendChild(label);
    }
    const genre = document.createElement("label");
    genre.classList.add("champ");
    genre.append("Genre");
    const g = document.createElement("input");
    g.classList.add("champ-note");
    g.value = (livre.genres || []).join(", ");
    g.placeholder = "romantasy, polar…";
    g.addEventListener("input", () => {
      livre.genres = g.value.split(",").map((x) => x.trim()).filter(Boolean);
    });
    genre.appendChild(g);
    zoneTotal.appendChild(genre);
  };
  dessinerChoix();
  form.append(zoneFormat, zoneSuivi, zoneTotal);

  // Langue
  const eL = document.createElement("p");
  eL.classList.add("etiquette");
  eL.textContent = "Langue";
  const cL = document.createElement("div");
  cL.classList.add("choix");
  const dessinerLangue = () => {
    cL.replaceChildren();
    ["Anglais", "Français"].forEach((nom) => cL.appendChild(creerPastilleChoix(nom === "Anglais" ? "VO anglais" : nom, livre.langue === nom, () => {
      livre.langue = livre.langue === nom ? "" : nom;
      dessinerLangue();
    })));
    if (livre.langue && !["Anglais", "Français"].includes(livre.langue)) cL.appendChild(creerPastilleChoix(livre.langue, true, () => {
      livre.langue = "";
      dessinerLangue();
    }));
  };
  dessinerLangue();
  form.append(eL, cL);

  // Saga
  const eS = document.createElement("p");
  eS.classList.add("etiquette");
  eS.textContent = "Fait partie d'une saga ?";
  const ligneSaga = document.createElement("div");
  ligneSaga.classList.add("ligne-champs-livre");
  const nomsSagas = [...new Set(livres.liste.filter((l) => l.saga && l.saga.nom).map((l) => l.saga.nom))];
  const listeSagas = document.createElement("datalist");
  listeSagas.id = "sagas-connues";
  nomsSagas.forEach((n) => {
    const o = document.createElement("option");
    o.value = n;
    listeSagas.appendChild(o);
  });
  const nomSaga = document.createElement("input");
  nomSaga.classList.add("champ-note");
  nomSaga.placeholder = "Nom de la saga";
  nomSaga.setAttribute("list", "sagas-connues");
  nomSaga.setAttribute("aria-label", "Nom de la saga");
  nomSaga.value = livre.saga ? livre.saga.nom : "";
  const tome = document.createElement("input");
  tome.classList.add("champ-note", "champ-tome");
  tome.type = "text";
  tome.inputMode = "decimal";
  tome.placeholder = "Tome (1,5…)";
  tome.setAttribute("aria-label", "Numéro du tome");
  tome.value = livre.saga ? livre.saga.tome : "";
  const majSaga = () => {
    livre.saga = nomSaga.value.trim() ? { nom: nomSaga.value.trim(), tome: tome.value.trim().replace(",", ".") } : null;
  };
  nomSaga.addEventListener("input", majSaga);
  tome.addEventListener("input", majSaga);
  ligneSaga.append(nomSaga, tome, listeSagas);
  form.append(eS, ligneSaga);

  // Où le ranger ?
  const mois = moisEnCours();
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-feuille-livre");
  const ranger = (statut) => {
    if (!livre.titre.trim()) {
      montrerPetitMessage("Il lui faut au moins un titre ✎");
      return;
    }
    if (statut === "preco" && livre.statut !== "preco") {
      const options = ajoutLivre.options;
      demanderPrecommande(livre, () => {
        ajoutLivre = { options, brouillon: livre };
        ranger("preco");
      });
      return;
    }
    if (statut === "lu" && !livre.statut_lu_pret) {
      // Déjà lu : quand (si tu t'en souviens) et tes étoiles
      ouvrirEdition({
        titre: "Déjà lu",
        champs: [
          { cle: "debut", nom: "Commencé le (si tu t'en souviens)", type: "date", valeur: "" },
          { cle: "fin", nom: "Fini le (si tu t'en souviens)", type: "date", valeur: "" },
          { cle: "etoiles", nom: "Tes étoiles", type: "select", valeur: "", options: [["", "Plus tard"], ...[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map((n) => [String(n), `${"★".repeat(Math.floor(n))}${n % 1 ? "½" : ""} (${String(n).replace(".", ",")})`])] },
        ],
        enregistrer: (v) => {
          const fin = v.fin && v.fin <= aujourdhuiEnTexte() ? v.fin : "";
          const debut = v.debut && v.debut <= (fin || aujourdhuiEnTexte()) ? v.debut : fin;
          livre.lectures = fin || debut ? [{ debut: debut || fin, fin: fin || debut, pauses: [] }] : [];
          if (v.etoiles) {
            livre.fiche = livre.fiche || {};
            livre.fiche.etoiles = Number(v.etoiles);
          }
          livre.statut_lu_pret = true;
          ranger("lu");
        },
      });
      return;
    }
    delete livre.statut_lu_pret;
    rangerTotalLivre(livre);
    livre.titre = livre.titre.trim();
    livre.auteur = (livre.auteur || "").trim();
    if (statut === "lu") livre.statut = "lu";
    else if (statut === "encours") commencerLivre(livre);
    else if (statut === "preco") livre.statut = "preco";
    else {
      livre.statut = "pile";
      if (statut === "mois") livre.pileMois = mois;
    }
    if (ajoutLivre.options.pileMois) livre.pileMois = ajoutLivre.options.pileMois;
    const ajoute = livre;
    agirAvecAnnuler({
      tiroir: livres,
      message: statut === "lu" ? `${ajoute.titre} rejoint tes lus ✦` : statut === "encours" ? `${ajoute.titre} : bonne lecture ✦` : statut === "preco" ? `${ajoute.titre} : précommandé ✦` : `${ajoute.titre} rejoint ta pile ✦`,
      action: () => livres.liste.push(ajoute),
      apres: rafraichirLivres,
    });
    ajoutLivre = null;
    fermerFeuilleLivre();
    rangerCouverture(ajoute);
  };
  const statutVoulu = ajoutLivre.options.statut;
  boutons.append(
    creerBoutonLivre("Dans ma pile", statutVoulu === "pile" && !ajoutLivre.options.pileMois, () => ranger("pile")),
    creerBoutonLivre(`Pile de ${nomDuMois(mois)}`, !!ajoutLivre.options.pileMois, () => ranger("mois")),
    creerBoutonLivre("Je le commence ✦", !statutVoulu, () => ranger("encours")),
    creerBoutonLivre("Déjà lu", statutVoulu === "lu", () => ranger("lu")),
    creerBoutonLivre("Précommandé", false, () => ranger("preco")),
  );
  form.appendChild(boutons);
  const retour = document.createElement("button");
  retour.type = "button";
  retour.classList.add("lien", "petit", "centre");
  retour.textContent = "‹ Revenir à la recherche";
  retour.addEventListener("click", () => {
    ajoutLivre.brouillon = null;
    dessinerAjoutLivre();
  });
  form.appendChild(retour);
  form.addEventListener("submit", (e) => e.preventDefault());
  return form;
}
