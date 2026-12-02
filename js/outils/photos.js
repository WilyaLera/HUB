// =====================================================
// Les photos : rangées à part, dans IndexedDB (le localStorage est trop petit)
//   On les réduit à l'enregistrement (1280 px, JPEG) pour qu'elles prennent peu de place.
//   enregistrerPhoto(fichier) → id · afficherPhoto(img, id) · supprimerPhoto(id)
//   La sauvegarde (sauvegarde.js) les emporte aussi, en texte.
// =====================================================

let basePhotos = null;

function ouvrirBasePhotos() {
  if (basePhotos) return basePhotos;
  basePhotos = new Promise((resoudre, rejeter) => {
    const demande = indexedDB.open("mon-hub-photos", 1);
    demande.onupgradeneeded = () => demande.result.createObjectStore("photos");
    demande.onsuccess = () => resoudre(demande.result);
    demande.onerror = () => rejeter(demande.error);
  });
  return basePhotos;
}

async function transactionPhotos(mode, faire) {
  const base = await ouvrirBasePhotos();
  return new Promise((resoudre, rejeter) => {
    const t = base.transaction("photos", mode);
    const resultat = faire(t.objectStore("photos"));
    t.oncomplete = () => resoudre(resultat && "result" in resultat ? resultat.result : undefined);
    t.onerror = () => rejeter(t.error);
  });
}

// Réduit une image (la photo du téléphone fait souvent 4 Mo) : environ 150 Ko
function reduireImage(fichier, tailleMax = 1280, qualite = 0.8) {
  return new Promise((resoudre, rejeter) => {
    const image = new Image();
    const adresse = URL.createObjectURL(fichier);
    image.onload = () => {
      const echelle = Math.min(1, tailleMax / Math.max(image.naturalWidth, image.naturalHeight));
      const toile = document.createElement("canvas");
      toile.width = Math.round(image.naturalWidth * echelle);
      toile.height = Math.round(image.naturalHeight * echelle);
      toile.getContext("2d").drawImage(image, 0, 0, toile.width, toile.height);
      URL.revokeObjectURL(adresse);
      toile.toBlob((blob) => (blob ? resoudre(blob) : rejeter(new Error("image"))), "image/jpeg", qualite);
    };
    image.onerror = () => {
      URL.revokeObjectURL(adresse);
      rejeter(new Error("image"));
    };
    image.src = adresse;
  });
}

async function enregistrerPhoto(fichier) {
  const blob = await reduireImage(fichier);
  const id = `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await transactionPhotos("readwrite", (store) => store.put(blob, id));
  return id;
}

const adressesPhotos = {};

async function adressePhoto(id) {
  if (adressesPhotos[id]) return adressesPhotos[id];
  const blob = await transactionPhotos("readonly", (store) => store.get(id));
  if (!blob) return null;
  adressesPhotos[id] = URL.createObjectURL(blob);
  return adressesPhotos[id];
}

// Pose la photo dans une balise <img> (elle arrive un tout petit peu après)
// « secours » : une adresse web à utiliser si la photo n'est pas sur cet appareil
// (ex. une couverture rangée sur le téléphone, vue depuis l'ordinateur)
function afficherPhoto(img, id, secours) {
  const perdue = () => {
    if (secours) img.src = secours;
    else img.classList.add("photo-perdue");
  };
  adressePhoto(id)
    .then((adresse) => (adresse ? (img.src = adresse) : perdue()))
    .catch(perdue);
}

async function supprimerPhoto(id) {
  await transactionPhotos("readwrite", (store) => store.delete(id));
}

async function toutesLesPhotos() {
  const cles = await transactionPhotos("readonly", (store) => store.getAllKeys());
  return cles || [];
}

// On range : les photos qui ne servent plus à rien (souvenir supprimé) s'en vont
// Toutes les photos encore utilisées quelque part (journal, atelier…)
function photosEnUsage() {
  const ids = [];
  if (typeof journal !== "undefined") journal.entrees.forEach((e) => e.photo && ids.push(e.photo));
  if (typeof atelier !== "undefined") {
    atelier.loisirs.forEach((l) => {
      (l.essais || []).forEach((e) => e.photoId && ids.push(e.photoId));
      (l.projets || []).forEach((p) => p.photoId && ids.push(p.photoId));
    });
  }
  if (typeof sante !== "undefined") Object.values(sante.rdv).forEach((r) => r.photoId && ids.push(r.photoId));
  if (typeof envies !== "undefined") envies.envies.forEach((e) => e.photoId && ids.push(e.photoId));
  if (typeof livres !== "undefined") {
    livres.liste.forEach((l) => {
      if (l.couvertureId) ids.push(l.couvertureId);
      ((l.fiche && l.fiche.photos) || []).forEach((id) => ids.push(id));
    });
  }
  return ids;
}

async function nettoyerPhotos(utilisees = photosEnUsage()) {
  try {
    const cles = await toutesLesPhotos();
    for (const cle of cles) {
      // Une photo de moins d'un jour peut être dans un souvenir en cours d'écriture : on la laisse
      const creeLe = Number(String(cle).split("-")[1]) || 0;
      if (!utilisees.includes(cle) && Date.now() - creeLe > 86400000) await supprimerPhoto(cle);
    }
  } catch (e) {
    // pas grave : on réessaiera à la prochaine ouverture
  }
}

// ---------- Pour la sauvegarde ----------

function blobEnTexte(blob) {
  return new Promise((resoudre) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(lecteur.result);
    lecteur.readAsDataURL(blob);
  });
}

async function photosPourSauvegarde() {
  const resultat = {};
  try {
    const cles = await toutesLesPhotos();
    for (const cle of cles) {
      const blob = await transactionPhotos("readonly", (store) => store.get(cle));
      if (blob) resultat[cle] = await blobEnTexte(blob);
    }
  } catch (e) {
    // sans IndexedDB : la sauvegarde part sans les photos
  }
  return resultat;
}

async function remettrePhotos(photos) {
  for (const [cle, texte] of Object.entries(photos || {})) {
    const blob = await (await fetch(texte)).blob();
    await transactionPhotos("readwrite", (store) => store.put(blob, cle));
  }
}
