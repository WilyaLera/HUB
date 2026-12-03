// =====================================================
// Les photos voyagent aussi (Supabase Storage)
//   Chaque photo reste rangée sur l'appareil (IndexedDB, photos.js) ET part
//   dans ton compte : seau privé « photos », dossier = ton identifiant.
//   Un autre appareil la télécharge la première fois qu'il doit l'afficher.
//   Tiroir de l'appareil « photos-synchro » : { envoyees: [ids], coupee: false }
//   (rien de tout ça n'est synchronisé : chaque appareil sait ce qu'il a envoyé)
// =====================================================

const SEAU_PHOTOS = "photos";
const etatPhotos = Object.assign({ envoyees: [], coupee: false, aEnvoyer: 0 }, JSON.parse(localStorage.getItem("photos-synchro") || "{}"));
let envoiPhotosEnCours = false;
let envoiPhotosPrevu = null;
let erreurPhotos = "";

function ecrireEtatPhotos() {
  try {
    localStorage.setItem("photos-synchro", JSON.stringify({ envoyees: etatPhotos.envoyees, coupee: etatPhotos.coupee, pour: etatPhotos.pour }));
  } catch (e) {
    // pas de place : on renverra, ce n'est pas grave
  }
}

function photosVoyagent() {
  if (!(clientSupabase && utilisateur && estLie() && !etatPhotos.coupee)) return false;
  // Un autre compte sur cet appareil : on repart de zéro
  if (etatPhotos.pour !== utilisateur.id) {
    etatPhotos.pour = utilisateur.id;
    etatPhotos.envoyees = [];
    ecrireEtatPhotos();
  }
  return true;
}
const cheminPhoto = (id) => `${utilisateur.id}/${id}.jpg`;
const photoEnvoyee = (id) => etatPhotos.envoyees.includes(id);
function noterEnvoyee(id) {
  if (!photoEnvoyee(id)) etatPhotos.envoyees.push(id);
}

// ---------- 1. Envoyer ce qui n'est pas encore parti ----------

function programmerEnvoiPhotos(delai = 3000) {
  clearTimeout(envoiPhotosPrevu);
  envoiPhotosPrevu = setTimeout(envoyerPhotosEnAttente, delai);
}

async function envoyerPhotosEnAttente() {
  if (!photosVoyagent() || envoiPhotosEnCours || !navigator.onLine) return;
  envoiPhotosEnCours = true;
  try {
    // Seulement les photos qui servent encore (pas les brouillons abandonnés)
    const utilisees = new Set(photosEnUsage());
    const ici = await toutesLesPhotos();
    const reste = ici.filter((id) => utilisees.has(id) && !photoEnvoyee(id));
    etatPhotos.aEnvoyer = reste.length;
    afficherEtatCompte();
    for (const id of reste) {
      if (!photosVoyagent()) break;
      const blob = await transactionPhotos("readonly", (store) => store.get(id));
      if (!blob) continue;
      const { error } = await clientSupabase.storage.from(SEAU_PHOTOS).upload(cheminPhoto(id), blob, { upsert: true, contentType: blob.type || "image/jpeg" });
      if (error) {
        // Le seau n'existe pas encore (SQL pas lancé) : on s'arrête sans insister
        erreurPhotos = /bucket|not found|404/i.test(error.message || "") ? "Il reste à lancer astaree-photos.sql dans Supabase pour que les photos voyagent." : "";
        break;
      }
      erreurPhotos = "";
      noterEnvoyee(id);
      etatPhotos.aEnvoyer = Math.max(0, etatPhotos.aEnvoyer - 1);
      ecrireEtatPhotos();
    }
  } catch (e) {
    // le réseau a lâché : on réessaiera
  } finally {
    envoiPhotosEnCours = false;
    afficherEtatCompte();
  }
}

// Une nouvelle photo part toute seule, quelques secondes après
const enregistrerPhotoIci = enregistrerPhoto;
enregistrerPhoto = async function (fichier) {
  const id = await enregistrerPhotoIci(fichier);
  programmerEnvoiPhotos();
  return id;
};

// ---------- 2. Recevoir une photo qui n'est pas sur cet appareil ----------

const adressePhotoIci = adressePhoto;
const telechargements = {};
adressePhoto = async function (id) {
  const locale = await adressePhotoIci(id).catch(() => null);
  if (locale || !id || !photosVoyagent()) return locale;
  // Un seul téléchargement par photo, même si elle est affichée trois fois
  if (!telechargements[id]) {
    telechargements[id] = (async () => {
      const { data, error } = await clientSupabase.storage.from(SEAU_PHOTOS).download(cheminPhoto(id));
      if (error || !data) return null;
      await transactionPhotos("readwrite", (store) => store.put(data, id));
      noterEnvoyee(id); // elle est déjà dans le compte
      ecrireEtatPhotos();
      return adressePhotoIci(id);
    })().catch(() => null);
  }
  const adresse = await telechargements[id];
  if (!adresse) delete telechargements[id]; // on retentera plus tard
  return adresse;
};

// ---------- 3. Une photo supprimée l'est aussi dans le compte ----------
// Prudence : seulement si cet appareil est bien à jour (sinon une photo
// encore utilisée ailleurs pourrait sembler inutile ici)

const supprimerPhotoIci = supprimerPhoto;
supprimerPhoto = async function (id) {
  await supprimerPhotoIci(id);
  const ajour = etatSynchro.derniere && Date.now() - etatSynchro.derniere < 10 * 60000 && !Object.keys(etatSynchro.sale).length;
  if (!photosVoyagent() || !photoEnvoyee(id) || !ajour) return;
  try {
    const { error } = await clientSupabase.storage.from(SEAU_PHOTOS).remove([cheminPhoto(id)]);
    if (!error) {
      etatPhotos.envoyees = etatPhotos.envoyees.filter((x) => x !== id);
      ecrireEtatPhotos();
    }
  } catch (e) {
    // tant pis : elle restera dans le compte
  }
};

// ---------- 4. Dans Réglages › Mon compte ----------

function texteEtatPhotos() {
  if (etatPhotos.coupee) return "Les photos restent sur cet appareil (tu l'as choisi).";
  if (erreurPhotos) return erreurPhotos;
  if (envoiPhotosEnCours && etatPhotos.aEnvoyer) return `J'envoie tes photos… encore ${etatPhotos.aEnvoyer}`;
  return "Tes photos voyagent aussi ✦";
}

function creerReglagePhotos() {
  const ligne = document.createElement("label");
  ligne.classList.add("ligne-reglage-photos");
  const texte = document.createElement("span");
  const titre = document.createElement("strong");
  titre.textContent = "Mes photos dans mon compte";
  const detail = document.createElement("span");
  detail.classList.add("sous-titre", "petit", "etat-photos");
  detail.textContent = texteEtatPhotos();
  texte.append(titre, detail);
  const caseACocher = document.createElement("input");
  caseACocher.type = "checkbox";
  caseACocher.classList.add("interrupteur");
  caseACocher.checked = !etatPhotos.coupee;
  caseACocher.addEventListener("change", () => {
    etatPhotos.coupee = !caseACocher.checked;
    ecrireEtatPhotos();
    if (!etatPhotos.coupee) programmerEnvoiPhotos(200);
    afficherEtatCompte();
  });
  ligne.append(texte, caseACocher);
  return ligne;
}

// Au démarrage (une fois la synchro lancée) et au retour du réseau
setTimeout(() => programmerEnvoiPhotos(0), 5000);
window.addEventListener("online", () => programmerEnvoiPhotos(1000));
