// =====================================================
// Ma santé : sans charge mentale
//   1. le tiroir « sante »
//   2. pour qui ? (moi, et la petite famille, animaux compris)
//   3. les prochains rendez-vous (ceux de l'agenda en catégorie Santé)
//   4. la fiche d'un rendez-vous : questions, après, revenir, ordonnance
//   5. les suivis réguliers (dentiste tous les 6 mois…) et leur rappel doux
//   6. les contacts
// =====================================================

// ---------- 1. Le tiroir « sante » ----------
// suivis   : [{ id, nom, pour, rythme (en mois), derniere ("AAAA-MM" ou "") }]
// contacts : [{ id, nom, role, tel, adresse }]
// rdv      : { [id de l'événement]: { pour, questions: [{ id, texte, fait }], apres, revenir, photoId } }
let sante = charger("sante", { suivis: [], contacts: [], rdv: {} });
if (!sante.suivis) sante.suivis = [];
if (!sante.contacts) sante.contacts = [];
if (!sante.rdv) sante.rdv = {};

function sauvegarderSante() {
  sauvegarder("sante", sante);
}

const MODELES_SUIVI = [
  ["Dentiste", 6],
  ["Ophtalmo", 24],
  ["Généraliste", 12],
  ["Gynéco", 12],
  ["Dermato", 12],
  ["Vaccin (rappel)", 120],
  ["Vétérinaire", 12],
];
const RYTHMES_SUIVI = [
  [3, "3 mois"],
  [6, "6 mois"],
  [12, "1 an"],
  [24, "2 ans"],
  [36, "3 ans"],
  [60, "5 ans"],
  [120, "10 ans"],
];

// ---------- 2. Pour qui ? ----------

function personnesSante() {
  const liste = [["moi", "Moi"]];
  if (typeof famille !== "undefined") {
    famille.personnes.forEach((p) => liste.push([p.id, p.nom]));
    famille.animaux.forEach((a) => liste.push([a.id, a.nom]));
  }
  return liste;
}

function nomPour(code) {
  const trouve = personnesSante().find(([c]) => c === code);
  return trouve ? trouve[1] : "Moi";
}

let filtreSante = ""; // "" = tout le monde

function creerChoixPour(zone, choisi, quandOnChoisit, avecTous) {
  zone.replaceChildren();
  const liste = avecTous ? [["", "Tout le monde"], ...personnesSante()] : personnesSante();
  if (!avecTous && liste.length === 1) {
    zone.hidden = true;
    if (zone.previousElementSibling && zone.previousElementSibling.classList.contains("etiquette")) zone.previousElementSibling.hidden = true;
    return;
  }
  zone.hidden = false;
  if (zone.previousElementSibling && zone.previousElementSibling.classList.contains("etiquette")) zone.previousElementSibling.hidden = false;
  liste.forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("pastille-temps");
    b.classList.toggle("choisie", choisi === code);
    b.setAttribute("aria-pressed", choisi === code);
    b.textContent = nom;
    b.addEventListener("click", () => quandOnChoisit(code));
    zone.appendChild(b);
  });
}

// ---------- 3. Les prochains rendez-vous ----------

function rdvSante() {
  const aujourdhui = aujourdhuiEnTexte();
  return agenda.elements
    .filter((e) => e.type === "evenement" && e.categorie === "sante" && e.date && e.date >= aujourdhui)
    .sort((a, b) => (a.date + (a.heure || "")).localeCompare(b.date + (b.heure || "")));
}

function infosRdv(evenement) {
  if (!sante.rdv[evenement.id]) sante.rdv[evenement.id] = { pour: "moi", questions: [], apres: "", revenir: 0, photoId: "" };
  return sante.rdv[evenement.id];
}

function afficherRdvSante() {
  const zone = document.getElementById("sante-rdv");
  zone.replaceChildren();
  const liste = rdvSante().filter((e) => !filtreSante || (sante.rdv[e.id] ? sante.rdv[e.id].pour : "moi") === filtreSante);
  if (!liste.length) {
    const vide = document.createElement("article");
    vide.classList.add("carte");
    vide.appendChild(creerMessageVide("Pas de rendez-vous prévu. Un rendez-vous en catégorie « Santé » dans l'agenda apparaît ici."));
    zone.appendChild(vide);
    return;
  }
  liste.slice(0, 6).forEach((evenement) => {
    const infos = sante.rdv[evenement.id];
    const carte = document.createElement("button");
    carte.type = "button";
    carte.classList.add("carte", "carte-rdv-sante");
    const d = texteEnDate(evenement.date);
    const pave = document.createElement("span");
    pave.classList.add("pave-date");
    pave.innerHTML = `<span>${d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")}</span><strong>${d.getDate()}</strong><span>${d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span>`;
    const texte = document.createElement("span");
    texte.classList.add("carte-pratique-texte");
    const nom = document.createElement("strong");
    nom.textContent = evenement.titre;
    const detail = document.createElement("span");
    detail.textContent = [evenement.heure, infos ? nomPour(infos.pour) : "Moi"].filter(Boolean).join(" · ");
    texte.append(nom, detail);
    const nbQuestions = infos ? infos.questions.filter((q) => !q.fait).length : 0;
    if (nbQuestions) {
      const q = document.createElement("span");
      q.classList.add("questions-a-poser");
      q.textContent = `✓ ${nbQuestions} question${nbQuestions > 1 ? "s" : ""} à poser`;
      texte.appendChild(q);
    }
    carte.append(pave, texte, creerIcone("chevron-right"));
    carte.addEventListener("click", () => ouvrirRdvSante(evenement.id));
    zone.appendChild(carte);
  });
}

// Un nouveau rendez-vous : la feuille de l'agenda, déjà en « Santé »
document.getElementById("ajouter-rdv-sante").addEventListener("click", () => {
  ouvrirFeuilleElement(null, { type: "evenement" });
  const radio = document.querySelector('input[name="element-categorie"][value="sante"]');
  if (radio) radio.checked = true;
});

// ---------- 4. La fiche d'un rendez-vous ----------

const feuilleRdvSante = document.getElementById("feuille-rdv-sante");
let rdvOuvert = null;

function ouvrirRdvSante(idEvenement) {
  const evenement = agenda.elements.find((e) => e.id === idEvenement);
  if (!evenement) return;
  rdvOuvert = idEvenement;
  infosRdv(evenement);
  afficherRdvOuvert();
  feuilleRdvSante.hidden = false;
  voile.hidden = false;
}

function afficherRdvOuvert() {
  const evenement = agenda.elements.find((e) => e.id === rdvOuvert);
  if (!evenement) return;
  const infos = infosRdv(evenement);
  document.getElementById("rdv-sante-titre").textContent = evenement.titre;
  const d = texteEnDate(evenement.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  document.getElementById("rdv-sante-infos").textContent = [majuscule(d), evenement.heure].filter(Boolean).join(" · ");
  creerChoixPour(document.getElementById("rdv-sante-pour"), infos.pour, (code) => {
    infos.pour = code;
    sauvegarderSante();
    afficherRdvOuvert();
    afficherSante();
  });
  // Les questions
  const zone = document.getElementById("rdv-sante-questions");
  zone.replaceChildren();
  infos.questions.forEach((question) => {
    const ligne = document.createElement("label");
    ligne.classList.add("ligne-question");
    const caseACocher = document.createElement("input");
    caseACocher.type = "checkbox";
    caseACocher.checked = question.fait;
    caseACocher.addEventListener("change", () => {
      question.fait = caseACocher.checked;
      sauvegarderSante();
      ligne.classList.toggle("posee", question.fait);
      afficherRdvSante();
    });
    const texte = document.createElement("span");
    texte.textContent = question.texte;
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("bouton-supprimer");
    retirer.setAttribute("aria-label", "Retirer la question");
    retirer.appendChild(creerIcone("x"));
    retirer.addEventListener("click", (e) => {
      e.preventDefault();
      infos.questions = infos.questions.filter((q) => q !== question);
      sauvegarderSante();
      afficherRdvOuvert();
      afficherRdvSante();
    });
    ligne.classList.toggle("posee", question.fait);
    ligne.append(caseACocher, texte, retirer);
    zone.appendChild(ligne);
  });
  document.getElementById("rdv-sante-apres").value = infos.apres || "";
  // Revenir dans…
  const revenir = document.getElementById("rdv-sante-revenir");
  revenir.replaceChildren();
  [[3, "3 mois"], [6, "6 mois"], [12, "1 an"], [24, "2 ans"]].forEach(([mois, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("pastille-temps");
    b.classList.toggle("choisie", infos.revenir === mois);
    b.textContent = nom;
    b.addEventListener("click", () => {
      infos.revenir = infos.revenir === mois ? 0 : mois;
      sauvegarderSante();
      afficherRdvOuvert();
    });
    revenir.appendChild(b);
  });
  // L'ordonnance
  const apercu = document.getElementById("rdv-sante-photo-apercu");
  apercu.hidden = !infos.photoId;
  document.getElementById("rdv-sante-photo-texte").hidden = Boolean(infos.photoId);
  if (infos.photoId) afficherPhoto(apercu, infos.photoId);
  if (window.lucide) lucide.createIcons();
}

document.getElementById("form-question-sante").addEventListener("submit", (e) => {
  e.preventDefault();
  const champ = document.getElementById("question-sante");
  const texte = champ.value.trim();
  const evenement = agenda.elements.find((x) => x.id === rdvOuvert);
  if (!texte || !evenement) return;
  infosRdv(evenement).questions.push({ id: String(nouvelId()), texte, fait: false });
  champ.value = "";
  sauvegarderSante();
  afficherRdvOuvert();
  afficherRdvSante();
  champ.focus();
});

document.getElementById("rdv-sante-apres").addEventListener("input", (e) => {
  const evenement = agenda.elements.find((x) => x.id === rdvOuvert);
  if (!evenement) return;
  infosRdv(evenement).apres = e.target.value;
  sauvegarderSante();
});

document.getElementById("rdv-sante-photo").addEventListener("change", async (e) => {
  const fichier = e.target.files[0];
  const evenement = agenda.elements.find((x) => x.id === rdvOuvert);
  if (!fichier || !evenement) return;
  try {
    infosRdv(evenement).photoId = await enregistrerPhoto(fichier);
    sauvegarderSante();
    afficherRdvOuvert();
  } catch (erreur) {
    montrerPetitMessage("La photo n'a pas pu être gardée");
  }
  e.target.value = "";
});

// « Revenir dans 6 mois » : un suivi régulier se crée (ou se met à jour) tout seul
function noterRevenir(evenement) {
  const infos = sante.rdv[evenement.id];
  if (!infos || !infos.revenir) return;
  const cle = simplifierSaisie(evenement.titre); // saisie-rapide.js
  let suivi = sante.suivis.find((s) => s.pour === infos.pour && (cle.includes(simplifierSaisie(s.nom)) || simplifierSaisie(s.nom).includes(cle)));
  if (!suivi) {
    suivi = { id: String(nouvelId()), nom: evenement.titre, pour: infos.pour, rythme: infos.revenir, derniere: "" };
    sante.suivis.push(suivi);
  }
  suivi.rythme = infos.revenir;
  suivi.derniere = evenement.date.slice(0, 7);
}

function fermerRdvSante() {
  const evenement = agenda.elements.find((x) => x.id === rdvOuvert);
  if (evenement) noterRevenir(evenement);
  sauvegarderSante();
  feuilleRdvSante.hidden = true;
  voile.hidden = true;
  rdvOuvert = null;
  afficherSante();
}

document.getElementById("rdv-sante-ok").addEventListener("click", () => {
  fermerRdvSante();
  montrerPetitMessage("C'est noté 🌱");
});
document.getElementById("fermer-rdv-sante").addEventListener("click", fermerRdvSante);
document.getElementById("rdv-sante-agenda").addEventListener("click", () => {
  const evenement = agenda.elements.find((x) => x.id === rdvOuvert);
  fermerRdvSante();
  if (evenement) ouvrirFeuilleElement(evenement);
});
voile.addEventListener("click", () => {
  if (!feuilleRdvSante.hidden) fermerRdvSante();
  if (!feuilleSuivi.hidden) fermerSuivi();
});

// ---------- 5. Les suivis réguliers ----------

// « 2026-06 » + 6 mois → « 2026-12 »
function moisPlus(mois, n) {
  const [a, m] = mois.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

// à jour, bientôt (moins d'un mois), ou à prendre
function etatSuivi(suivi) {
  const ceMois = aujourdhuiEnTexte().slice(0, 7);
  if (!suivi.derniere) return { code: "rdv", texte: "Jamais noté" };
  const prochain = moisPlus(suivi.derniere, suivi.rythme);
  if (prochain <= ceMois) return { code: "rdv", texte: `À prévoir depuis ${texteMois(prochain)}`, prochain };
  if (moisPlus(ceMois, 1) >= prochain) return { code: "bientot", texte: `Dans 1 mois (${texteMois(prochain)})`, prochain };
  return { code: "ok", texte: `Prochain vers ${texteMois(prochain)}`, prochain };
}

function texteMois(mois) {
  const [a, m] = mois.split("-").map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

function texteRythmeSuivi(mois) {
  const trouve = RYTHMES_SUIVI.find(([n]) => n === mois);
  return trouve ? trouve[1] : `${mois} mois`;
}

function suivisAPrendre() {
  return sante.suivis.filter((s) => etatSuivi(s).code !== "ok");
}

function afficherSuivis() {
  const zone = document.getElementById("sante-suivis");
  zone.replaceChildren();
  const liste = sante.suivis.filter((s) => !filtreSante || s.pour === filtreSante);
  if (!liste.length) {
    zone.appendChild(creerMessageVide("Dentiste, ophtalmo, vaccins… Ajoute un suivi avec le + : l'appli s'en souviendra pour toi."));
    return;
  }
  const ordre = { rdv: 0, bientot: 1, ok: 2 };
  [...liste]
    .sort((a, b) => ordre[etatSuivi(a).code] - ordre[etatSuivi(b).code])
    .forEach((suivi) => {
      const etat = etatSuivi(suivi);
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-suivi");
      const texte = document.createElement("button");
      texte.type = "button";
      texte.classList.add("ligne-suivi-texte");
      const nom = document.createElement("strong");
      nom.textContent = personnesSante().length > 1 ? `${suivi.nom} · ${nomPour(suivi.pour)}` : suivi.nom;
      const detail = document.createElement("span");
      detail.textContent = `Tous les ${texteRythmeSuivi(suivi.rythme)} · ${suivi.derniere ? `dernière fois en ${texteMois(suivi.derniere)}` : "dernière fois inconnue"}`;
      texte.append(nom, detail);
      texte.addEventListener("click", () => ouvrirSuivi(suivi));
      ligne.appendChild(texte);
      if (etat.code === "rdv") {
        const prendre = document.createElement("button");
        prendre.type = "button";
        prendre.classList.add("bouton", "bouton-petit");
        prendre.textContent = "Prendre RDV";
        prendre.addEventListener("click", () => prendreRdv(suivi));
        ligne.appendChild(prendre);
      } else {
        const etiquette = document.createElement("span");
        etiquette.classList.add("etat-suivi", `etat-${etat.code}`);
        etiquette.textContent = etat.code === "ok" ? "à jour" : "bientôt";
        etiquette.title = etat.texte;
        ligne.appendChild(etiquette);
      }
      zone.appendChild(ligne);
    });
}

// « Prendre RDV » : une tâche toute prête pour aujourd'hui
function prendreRdv(suivi) {
  ouvrirFeuilleElement(null, { type: "tache" });
  elementTitre.value = `Prendre RDV : ${suivi.nom.toLowerCase()}${suivi.pour !== "moi" ? ` (${nomPour(suivi.pour)})` : ""}`;
  const radio = document.querySelector('input[name="element-categorie"][value="sante"]');
  if (radio) radio.checked = true;
  if (typeof montrerAstuceSaisie === "function") document.getElementById("saisie-comprise").hidden = true;
}

// La feuille d'un suivi
const feuilleSuivi = document.getElementById("feuille-suivi");
let suiviOuvert = null;
let pourSuivi = "moi";

function ouvrirSuivi(suivi) {
  suiviOuvert = suivi ? suivi.id : null;
  document.getElementById("suivi-titre").textContent = suivi ? suivi.nom : "Un suivi régulier";
  document.getElementById("suivi-nom").value = suivi ? suivi.nom : "";
  const rythme = document.getElementById("suivi-rythme");
  rythme.replaceChildren();
  RYTHMES_SUIVI.forEach(([n, nom]) => {
    const option = document.createElement("option");
    option.value = n;
    option.textContent = nom;
    rythme.appendChild(option);
  });
  rythme.value = suivi ? suivi.rythme : 12;
  pourSuivi = suivi ? suivi.pour : filtreSante || "moi";
  dessinerPourSuivi();
  document.getElementById("suivi-derniere").value = suivi ? suivi.derniere : "";
  document.getElementById("suivi-sais-plus").checked = Boolean(suivi && !suivi.derniere);
  document.getElementById("suivi-retirer").hidden = !suivi;
  // Les modèles : seulement pour un nouveau suivi
  const modeles = document.getElementById("suivi-modeles");
  modeles.replaceChildren();
  modeles.hidden = Boolean(suivi);
  modeles.previousElementSibling.hidden = Boolean(suivi);
  MODELES_SUIVI.forEach(([nom, mois]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("pastille-temps");
    b.textContent = `${nom} · ${texteRythmeSuivi(mois)}`;
    b.addEventListener("click", () => {
      document.getElementById("suivi-nom").value = nom;
      rythme.value = mois;
      modeles.querySelectorAll("button").forEach((x) => x.classList.toggle("choisie", x === b));
    });
    modeles.appendChild(b);
  });
  feuilleSuivi.hidden = false;
  voile.hidden = false;
}

function dessinerPourSuivi() {
  creerChoixPour(document.getElementById("suivi-pour"), pourSuivi, (code) => {
    pourSuivi = code;
    dessinerPourSuivi();
  });
}

function fermerSuivi() {
  feuilleSuivi.hidden = true;
  voile.hidden = true;
  suiviOuvert = null;
}

document.getElementById("suivi-sais-plus").addEventListener("change", (e) => {
  if (e.target.checked) document.getElementById("suivi-derniere").value = "";
});
document.getElementById("suivi-derniere").addEventListener("change", () => {
  document.getElementById("suivi-sais-plus").checked = false;
});

document.getElementById("suivi-ok").addEventListener("click", () => {
  const nom = document.getElementById("suivi-nom").value.trim();
  if (!nom) {
    document.getElementById("suivi-nom").focus();
    return;
  }
  const valeurs = {
    nom: majuscule(nom),
    rythme: Number(document.getElementById("suivi-rythme").value),
    pour: pourSuivi,
    derniere: document.getElementById("suivi-sais-plus").checked ? "" : document.getElementById("suivi-derniere").value,
  };
  const existant = sante.suivis.find((s) => s.id === suiviOuvert);
  if (existant) Object.assign(existant, valeurs);
  else sante.suivis.push({ id: String(nouvelId()), ...valeurs });
  sauvegarderSante();
  fermerSuivi();
  afficherSante();
  montrerPetitMessage(existant ? "C'est modifié 🌱" : `${valeurs.nom} : suivi ✦`);
});

document.getElementById("suivi-retirer").addEventListener("click", () => {
  const id = suiviOuvert;
  fermerSuivi();
  agirAvecAnnuler({
    tiroir: sante,
    message: "Suivi retiré",
    action: () => {
      sante.suivis = sante.suivis.filter((s) => s.id !== id);
    },
    apres: () => {
      sauvegarderSante();
      afficherSante();
    },
  });
});

document.getElementById("fermer-suivi").addEventListener("click", fermerSuivi);
document.getElementById("ajouter-suivi").addEventListener("click", () => ouvrirSuivi(null));

// ---------- 6. Les contacts ----------

function afficherContacts() {
  const zone = document.getElementById("sante-contacts");
  zone.replaceChildren();
  if (!sante.contacts.length) {
    zone.appendChild(creerMessageVide("Médecin, dentiste, pharmacie, véto… Leurs numéros, à un tap."));
    return;
  }
  sante.contacts.forEach((contact) => {
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-suivi");
    const texte = document.createElement("button");
    texte.type = "button";
    texte.classList.add("ligne-suivi-texte");
    const nom = document.createElement("strong");
    nom.textContent = contact.role ? `${contact.nom} · ${contact.role}` : contact.nom;
    const detail = document.createElement("span");
    detail.textContent = [contact.tel, contact.adresse].filter(Boolean).join(" · ") || "Touche pour compléter";
    texte.append(nom, detail);
    texte.addEventListener("click", () => modifierContact(contact));
    ligne.appendChild(texte);
    if (contact.tel) {
      const appeler = document.createElement("a");
      appeler.href = `tel:${contact.tel.replace(/[^\d+]/g, "")}`;
      appeler.classList.add("bouton-rond");
      appeler.setAttribute("aria-label", `Appeler ${contact.nom}`);
      appeler.appendChild(creerIcone("phone"));
      ligne.appendChild(appeler);
    }
    zone.appendChild(ligne);
  });
}

const CHAMPS_CONTACT = (c = {}) => [
  { cle: "nom", nom: "Nom", valeur: c.nom || "" },
  { cle: "role", nom: "C'est… (dentiste, pharmacie, véto…)", valeur: c.role || "" },
  { cle: "tel", nom: "Téléphone", valeur: c.tel || "" },
  { cle: "adresse", nom: "Adresse (si tu veux)", valeur: c.adresse || "" },
];

function modifierContact(contact) {
  ouvrirEdition({
    titre: "Modifier le contact",
    champs: CHAMPS_CONTACT(contact),
    enregistrer: (v) => {
      if (!v.nom) {
        agirAvecAnnuler({
          tiroir: sante,
          message: "Contact retiré",
          action: () => (sante.contacts = sante.contacts.filter((c) => c.id !== contact.id)),
          apres: () => {
            sauvegarderSante();
            afficherSante();
          },
        });
        return;
      }
      Object.assign(contact, v);
      sauvegarderSante();
      afficherSante();
    },
  });
}

document.getElementById("ajouter-contact-sante").addEventListener("click", () =>
  ouvrirEdition({
    titre: "Un contact santé",
    champs: CHAMPS_CONTACT(),
    enregistrer: (v) => {
      if (!v.nom) return;
      sante.contacts.push({ id: String(nouvelId()), ...v });
      sauvegarderSante();
      afficherSante();
    },
  }),
);

// ---------- Tout afficher ----------

function afficherSante() {
  // les fiches des rendez-vous effacés de l'agenda s'en vont aussi
  Object.keys(sante.rdv).forEach((id) => {
    if (!agenda.elements.some((e) => e.id === id)) delete sante.rdv[id];
  });
  creerChoixPour(
    document.getElementById("filtre-sante"),
    filtreSante,
    (code) => {
      filtreSante = code;
      afficherSante();
    },
    true,
  );
  document.getElementById("filtre-sante").hidden = personnesSante().length < 2;
  afficherRdvSante();
  afficherSuivis();
  afficherContacts();
  // Les résumés (en haut de la page, et sur la carte dans Moi)
  const prochains = rdvSante();
  const aPrendre = suivisAPrendre();
  const morceaux = [];
  if (prochains.length) morceaux.push(`Prochain : ${prochains[0].titre.toLowerCase()} le ${formaterDate(prochains[0].date, false)}`);
  if (aPrendre.length) morceaux.push(`${aPrendre.length} rendez-vous à prévoir`);
  const resume = morceaux.join(" · ");
  document.getElementById("sante-resume").textContent = resume || "Prendre soin de soi, sans y penser tout le temps";
  document.getElementById("moi-sante-resume").textContent = resume || "Rendez-vous, questions et suivis";
}

// Pour la petite bulle de l'accueil (ciel.js) : un rappel doux, un seul
function rappelSante() {
  if (!moduleActif("sante")) return "";
  const suivi = suivisAPrendre()[0];
  if (!suivi) return "";
  const pour = suivi.pour !== "moi" ? ` pour ${nomPour(suivi.pour)}` : "";
  return `Pense à prendre rendez-vous : ${suivi.nom.toLowerCase()}${pour}`;
}

afficherSante();
