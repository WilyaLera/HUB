// =====================================================
// Module Agenda — partie 3 : ajouter et modifier
//   1. le menu du + (une tâche, un événement, un anniversaire, une dépense)
//   2. la feuille « tâche / événement / anniversaire » : ouvrir, adapter, enregistrer
// =====================================================

// ---------- 1. Le menu du + ----------

const feuillePlus = document.getElementById("feuille-plus");
let datePourLePlus = null; // la date proposée (le jour choisi dans l'Agenda)

// Ouvre le petit menu. dateTexte : le jour à proposer (sinon, aujourd'hui)
function ouvrirMenuPlus(dateTexte) {
  datePourLePlus = dateTexte || aujourdhuiEnTexte();
  feuillePlus.hidden = false;
  voile.hidden = false;
}

function fermerMenuPlus() {
  feuillePlus.hidden = true;
  voile.hidden = true;
}

// Le + de la barre du bas : dans l'Agenda, il propose le jour choisi
document.querySelector(".bouton-plus").addEventListener("click", () => {
  const dansLAgenda = document.getElementById("agenda").classList.contains("actif");
  ouvrirMenuPlus(dansLAgenda ? jourChoisi : aujourdhuiEnTexte());
});

document.getElementById("fermer-plus").addEventListener("click", fermerMenuPlus);
document.getElementById("plus-tache").addEventListener("click", () => {
  fermerMenuPlus();
  ouvrirFeuilleElement(null, { type: "tache", date: datePourLePlus });
});
document.getElementById("plus-evenement").addEventListener("click", () => {
  fermerMenuPlus();
  ouvrirFeuilleElement(null, { type: "evenement", date: datePourLePlus });
});
document.getElementById("plus-anniversaire").addEventListener("click", () => {
  fermerMenuPlus();
  ouvrirFeuilleElement(null, { type: "anniversaire", date: datePourLePlus });
});
document.getElementById("plus-depense").addEventListener("click", () => {
  fermerMenuPlus();
  ouvrirFeuilleDepense(null); // dans budget-mois.js
});

// ---------- 2. La feuille « tâche / événement » ----------

const feuilleElement = document.getElementById("feuille-element");
const formElement = document.getElementById("form-element");
const elementTitre = document.getElementById("element-titre");
const elementDate = document.getElementById("element-date");
const elementSansDate = document.getElementById("element-sans-date");
const elementHeure = document.getElementById("element-heure");
const elementJournee = document.getElementById("element-journee");
const elementFin = document.getElementById("element-fin");

// "10:30" + 90 → "12:00" (on s'arrête à 23:59 : pas de rendez-vous sur deux jours ici)
function ajouterMinutes(heure, minutes) {
  const [h, m] = heure.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Les petites durées rapides : remplissent l'heure de fin à partir du début
document.querySelectorAll(".choix-duree [data-duree]").forEach((bouton) => {
  bouton.addEventListener("click", () => {
    elementFin.value = ajouterMinutes(elementHeure.value || "09:00", Number(bouton.dataset.duree));
  });
});
// Si on avance le début, la fin suit (la durée reste la même)
let ancienDebut = "";
elementHeure.addEventListener("focus", () => (ancienDebut = elementHeure.value));
elementHeure.addEventListener("change", () => {
  if (!elementFin.value || !ancienDebut || !elementHeure.value) return;
  const [h1, m1] = ancienDebut.split(":").map(Number);
  const [h2, m2] = elementFin.value.split(":").map(Number);
  const duree = h2 * 60 + m2 - (h1 * 60 + m1);
  if (duree > 0) elementFin.value = ajouterMinutes(elementHeure.value, duree);
  ancienDebut = elementHeure.value;
});
const elementUrgent = document.getElementById("element-urgent");
const elementLimite = document.getElementById("element-limite");
const elementNaissance = document.getElementById("element-naissance");
const elementRepetition = document.getElementById("element-repetition");
const elementFinRepetition = document.getElementById("element-fin-repetition");

let elementEnModification = null;

// Le type choisi : "tache", "evenement" ou "anniversaire".
// (Dans le tiroir, un anniversaire reste un événement avec anniversaire: true :
// comme ça, ceux que tu as déjà notés continuent de marcher.)
function typeElementChoisi() {
  return formElement.querySelector('input[name="element-type"]:checked').value;
}

// Les pastilles des catégories, chacune avec sa couleur
function afficherChoixCategories(codeChoisi) {
  const zone = document.getElementById("element-categories");
  zone.replaceChildren();
  agenda.categories.forEach((categorie) => {
    const pastille = document.createElement("label");
    pastille.classList.add("pastille", "pastille-categorie");
    // La couleur de la catégorie, gardée dans une « variable CSS » de la pastille
    pastille.style.setProperty("--couleur-categorie", categorie.couleur);
    const bouton = document.createElement("input");
    bouton.type = "radio";
    bouton.name = "element-categorie";
    bouton.value = categorie.code;
    bouton.checked = categorie.code === codeChoisi;
    pastille.append(bouton, creerPastilleCategorie(categorie.code), categorie.nom);
    zone.appendChild(pastille);
  });
}

// Montre ou cache les champs selon le type et les cases cochées
// « On mange dehors » : cochée toute seule si le titre ressemble à un repas (repas.js),
// sauf si tu l'as touchée toi-même
const elementDehors = document.getElementById("element-dehors");
let dehorsTouche = false;
elementDehors.addEventListener("change", () => (dehorsTouche = true));
function devinerDehors() {
  if (dehorsTouche || typeof detecterRepasDehors !== "function") return;
  elementDehors.checked = detecterRepasDehors(elementTitre.value, elementJournee.checked ? "" : elementHeure.value);
}
elementTitre.addEventListener("input", devinerDehors);
elementHeure.addEventListener("change", devinerDehors);

function adapterFeuilleElement() {
  const tache = typeElementChoisi() === "tache";
  const anniversaire = typeElementChoisi() === "anniversaire";
  document.getElementById("bloc-dehors").hidden = tache || anniversaire;
  const enModification = Boolean(elementEnModification);

  let titre = tache ? "Nouvelle tâche" : "Nouvel événement";
  if (anniversaire) titre = "Nouvel anniversaire";
  if (enModification) titre = tache ? "Modifier la tâche" : "Modifier l'événement";
  if (enModification && anniversaire) titre = "Modifier l'anniversaire";
  document.getElementById("element-feuille-titre").textContent = titre;
  formElement.querySelector('button[type="submit"]').textContent = enModification
    ? "Enregistrer"
    : "Ajouter";
  elementTitre.placeholder = tache ? "Ex. : Appeler le garage" : "Ex. : Dentiste";
  if (anniversaire) elementTitre.placeholder = "Son prénom (ex. : Léa)";

  // Un anniversaire : chaque année, toute la journée, sa propre catégorie.
  // On cache donc l'heure, la répétition et les catégories.
  elementNaissance.hidden = !anniversaire;
  document.getElementById("etiquette-quand").textContent = anniversaire
    ? "Le jour de l'anniversaire"
    : "Quand ?";
  document.getElementById("bloc-categories").hidden = anniversaire;

  // La répétition : pas pour le pense-bête ni pour un anniversaire
  const sansDate = tache && elementSansDate.checked;
  document.getElementById("bloc-repetition").hidden = anniversaire || sansDate;
  document.getElementById("bloc-fin-repetition").hidden = elementRepetition.value === "";
  document.getElementById("note-repetition").hidden =
    !enModification || elementRepetition.value === "";

  // Tâche : « sans date » (pense-bête), urgent, échéance
  document.getElementById("bloc-element-urgent").hidden = !tache;
  // Événement : l'heure, ou « toute la journée »
  document.getElementById("bloc-element-heure").hidden = tache || anniversaire;

  elementHeure.hidden = elementJournee.checked;
  document.getElementById("bloc-element-fin").hidden = elementJournee.checked;
  document.getElementById("supprimer-element").hidden = !enModification;

  // Les dates rapides (pas pour un anniversaire : on choisit sa vraie date)
  document.getElementById("choix-dates").hidden = anniversaire;
  document.querySelector(".pastille-pense-bete").hidden = !tache;
  document.getElementById("bloc-sans-date").hidden = true; // remplacé par « Un jour »
  marquerDateChoisie();
  elementDate.hidden = !anniversaire && !dateLibre;
  if (tache && elementSansDate.checked) elementDate.hidden = true;

  // « Plus d'options » : répétition (pas pour un anniversaire), urgent et échéance (tâches)
  document.getElementById("element-options").hidden = anniversaire;
  document.getElementById("bloc-limite").hidden = !tache;
}

// ---------- Les dates rapides ----------

let dateLibre = false; // true : on a touché « Choisir… », le calendrier reste ouvert

// Le prochain samedi (ou aujourd'hui, si on est déjà le week-end)
function prochainWeekend() {
  const aujourdhui = aujourdhuiEnTexte();
  const jour = texteEnDate(aujourdhui).getDay(); // 0 = dimanche, 6 = samedi
  if (jour === 6 || jour === 0) return aujourdhui;
  return ajouterJours(aujourdhui, 6 - jour);
}

// Quelle pastille correspond à la date du formulaire ?
function quandActuel() {
  if (typeElementChoisi() === "tache" && elementSansDate.checked) return "pense-bete";
  if (dateLibre) return "choisir";
  const aujourdhui = aujourdhuiEnTexte();
  if (elementDate.value === aujourdhui) return "aujourdhui";
  if (elementDate.value === ajouterJours(aujourdhui, 1)) return "demain";
  if (elementDate.value === prochainWeekend()) return "weekend";
  return "choisir";
}

function marquerDateChoisie() {
  const quand = quandActuel();
  // Une autre date que les raccourcis : on montre le calendrier
  if (quand === "choisir") dateLibre = true;
  document.querySelectorAll(".pastille-date").forEach((pastille) => {
    pastille.classList.toggle("choisie", pastille.dataset.quand === quand);
  });
}

document.querySelectorAll(".pastille-date").forEach((pastille) => {
  pastille.addEventListener("click", () => {
    const quand = pastille.dataset.quand;
    const aujourdhui = aujourdhuiEnTexte();
    elementSansDate.checked = quand === "pense-bete";
    dateLibre = quand === "choisir";
    if (quand === "aujourdhui") elementDate.value = aujourdhui;
    if (quand === "demain") elementDate.value = ajouterJours(aujourdhui, 1);
    if (quand === "weekend") elementDate.value = prochainWeekend();
    adapterFeuilleElement();
    if (quand === "choisir") elementDate.focus();
  });
});

document.querySelectorAll('input[name="element-type"]').forEach((bouton) => {
  bouton.addEventListener("change", adapterFeuilleElement);
});
elementSansDate.addEventListener("change", adapterFeuilleElement);
elementJournee.addEventListener("change", adapterFeuilleElement);

// ---------- La saisie rapide : « dentiste jeudi 10h » ----------
// En écrivant le titre d'un nouvel élément, l'appli remplit la date, l'heure,
// le type et la catégorie. Ce que tu touches toi-même, elle ne le change plus.
const saisieComprise = document.getElementById("saisie-comprise");
let departSaisie = null; // les valeurs à l'ouverture (si on efface les mots, on y revient)
let saisieTouchee = {};
let derniereSaisie = null;

function preparerSaisieRapide() {
  departSaisie = {
    type: typeElementChoisi(),
    date: elementDate.value,
    sansDate: elementSansDate.checked,
    heure: elementHeure.value,
    fin: elementFin.value,
    categorie: (formElement.querySelector('input[name="element-categorie"]:checked') || {}).value,
  };
  saisieTouchee = {};
  derniereSaisie = null;
  montrerAstuceSaisie();
}

function montrerAstuceSaisie() {
  if (elementEnModification) {
    saisieComprise.hidden = true;
    return;
  }
  saisieComprise.hidden = false;
  saisieComprise.classList.remove("comprise");
  saisieComprise.textContent = "Astuce : écris « dentiste jeudi 10h », je remplis le reste ✦";
}

function appliquerSaisieRapide() {
  if (elementEnModification || !departSaisie) return;
  const r = comprendreSaisie(elementTitre.value);
  derniereSaisie = r;
  // Le type
  if (!saisieTouchee.type) {
    const type = r.type || departSaisie.type;
    const radio = document.querySelector(`input[name="element-type"][value="${type}"]`);
    if (radio && !radio.checked) radio.checked = true;
  }
  // La date
  if (!saisieTouchee.date) {
    if (r.date) {
      elementDate.value = r.date;
      elementSansDate.checked = false;
    } else {
      elementDate.value = departSaisie.date;
      elementSansDate.checked = departSaisie.sansDate;
    }
    dateLibre = false;
  }
  // L'heure (et la fin)
  if (!saisieTouchee.heure) {
    elementHeure.value = r.heure || departSaisie.heure;
    elementFin.value = r.heureFin || departSaisie.fin;
    if (r.heure) elementJournee.checked = false;
  }
  // La catégorie (seulement si tu l'as gardée)
  if (!saisieTouchee.categorie) {
    const code = r.categorie && agenda.categories.some((c) => c.code === r.categorie) ? r.categorie : departSaisie.categorie;
    const radio = formElement.querySelector(`input[name="element-categorie"][value="${code}"]`);
    if (radio) radio.checked = true;
  }
  adapterFeuilleElement();
  // Ce qu'on a compris, en une ligne
  const morceaux = [];
  if (r.type === "anniversaire") morceaux.push("Anniversaire");
  if (r.date) morceaux.push(texteEnDate(r.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
  if (r.heure) morceaux.push(r.heureFin ? `${r.heure}–${r.heureFin}` : r.heure);
  if (r.categorie) {
    const categorie = agenda.categories.find((c) => c.code === r.categorie);
    if (categorie) morceaux.push(categorie.nom);
  }
  if (!morceaux.length) {
    if (elementTitre.value.trim()) saisieComprise.hidden = true;
    else montrerAstuceSaisie();
    return;
  }
  saisieComprise.hidden = false;
  saisieComprise.classList.add("comprise");
  saisieComprise.textContent = `✦ Compris : « ${r.titre} » · ${morceaux.join(" · ")}`;
}

// Le titre à garder : sans les mots de date et d'heure qu'on a compris
function titreFinalSaisie() {
  const brut = elementTitre.value.trim();
  if (elementEnModification || !derniereSaisie || !derniereSaisie.trouve.length) return brut;
  return derniereSaisie.titre || brut;
}

elementTitre.addEventListener("input", appliquerSaisieRapide);
// Ce que tu choisis toi-même reste ton choix
document.querySelectorAll(".pastille-date").forEach((p) => p.addEventListener("click", () => (saisieTouchee.date = true)));
elementDate.addEventListener("change", () => (saisieTouchee.date = true));
elementSansDate.addEventListener("change", () => (saisieTouchee.date = true));
elementHeure.addEventListener("change", () => (saisieTouchee.heure = true));
elementFin.addEventListener("change", () => (saisieTouchee.heure = true));
elementJournee.addEventListener("change", () => (saisieTouchee.heure = true));
document.querySelectorAll('input[name="element-type"]').forEach((b) => b.addEventListener("change", () => (saisieTouchee.type = true)));
formElement.addEventListener("change", (e) => {
  if (e.target.name === "element-categorie") saisieTouchee.categorie = true;
});
elementRepetition.addEventListener("change", adapterFeuilleElement);

// Ouvre la feuille. Avec un élément : on le modifie.
// Sans : on en crée un, avec les valeurs proposées (type, date).
function ouvrirFeuilleElement(element, propose = {}) {
  formElement.reset();
  elementEnModification = element ? element.id : null;

  const valeurs = element || {
    type: propose.type || "tache",
    titre: "",
    date: propose.date === undefined ? aujourdhuiEnTexte() : propose.date,
    heure: "",
    categorie: agenda.categories[0].code,
    urgent: false,
    dateLimite: "",
    recurrence: "",
    finRepetition: "",
    anniversaire: false,
    anneeNaissance: "",
  };

  let type = valeurs.type;
  if (valeurs.anniversaire || type === "anniversaire") type = "anniversaire";
  document.querySelector(`input[name="element-type"][value="${type}"]`).checked = true;
  elementTitre.value = valeurs.titre;
  elementSansDate.checked = valeurs.date === "";
  elementDate.value = valeurs.date || aujourdhuiEnTexte();
  // « Toute la journée » : seulement pour un événement existant sans heure
  elementJournee.checked = Boolean(element) && element.type === "evenement" && !element.heure;
  elementHeure.value = valeurs.heure || "09:00";
  elementFin.value = valeurs.heureFin || "";
  elementDehors.checked = Boolean(element && element.repasDehors);
  dehorsTouche = Boolean(element); // un événement existant garde ton choix
  elementUrgent.checked = Boolean(valeurs.urgent);
  elementLimite.value = valeurs.dateLimite || "";
  // « Plus d'options » s'ouvre tout seul si l'élément en a déjà
  document.getElementById("element-options").open = Boolean(
    valeurs.dateLimite || valeurs.urgent || (valeurs.recurrence && !valeurs.anniversaire),
  );
  dateLibre = false;
  elementNaissance.value = valeurs.anneeNaissance || "";
  elementRepetition.value = valeurs.recurrence || "";
  elementFinRepetition.value = valeurs.finRepetition || "";
  afficherChoixCategories(valeurs.categorie);
  adapterFeuilleElement();
  // Les notes liées à cet événement (notes.js)
  if (typeof afficherNotesDeLEvenement === "function") afficherNotesDeLEvenement(element);

  feuilleElement.hidden = false;
  voile.hidden = false;
  preparerSaisieRapide();
  elementTitre.focus();
}

function fermerFeuilleElement() {
  feuilleElement.hidden = true;
  voile.hidden = true;
  elementEnModification = null;
}

document.getElementById("fermer-element").addEventListener("click", fermerFeuilleElement);

// Toucher le voile sombre ferme aussi le menu et cette feuille
voile.addEventListener("click", () => {
  if (!feuillePlus.hidden) fermerMenuPlus();
  if (!feuilleElement.hidden) fermerFeuilleElement();
});

// Supprimer
document.getElementById("supprimer-element").addEventListener("click", () => {
  const element = agenda.elements.find((el) => el.id === elementEnModification);
  if (!element) return;
  fermerFeuilleElement();
  agirAvecAnnuler({
    tiroir: agenda,
    message: `« ${element.titre} » supprimé`,
    action: () => {
      agenda.elements = agenda.elements.filter((el) => el.id !== element.id);
      if (typeof quandEvenementSupprime === "function") quandEvenementSupprime(element);
    },
    apres: () => {
      sauvegarderAgenda();
      rafraichirAgenda();
    },
  });
});

// Enregistrer
formElement.addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const titre = titreFinalSaisie(); // sans « jeudi 10h » si on l'a compris
  if (!titre) return;

  const tache = typeElementChoisi() === "tache";
  const categorieCochee = formElement.querySelector('input[name="element-categorie"]:checked');
  const anniversaire = typeElementChoisi() === "anniversaire";
  const sansDate = tache && elementSansDate.checked;

  const valeurs = {
    type: tache ? "tache" : "evenement",
    titre: titre,
    // Une tâche « sans date » va dans le pense-bête
    date: tache && elementSansDate.checked ? "" : elementDate.value,
    heure: !tache && !elementJournee.checked ? elementHeure.value : "",
    // La fin n'a de sens qu'après le début
    heureFin:
      !tache && !elementJournee.checked && elementFin.value && elementFin.value > elementHeure.value ? elementFin.value : "",
    categorie: categorieCochee ? categorieCochee.value : agenda.categories[0].code,
    urgent: tache && elementUrgent.checked,
    dateLimite: tache ? elementLimite.value : "",
    recurrence: sansDate ? "" : elementRepetition.value,
    finRepetition: sansDate || !elementRepetition.value ? "" : elementFinRepetition.value,
    anniversaire: anniversaire,
    anneeNaissance: anniversaire && elementNaissance.value ? Number(elementNaissance.value) : "",
    repasDehors: !tache && !anniversaire && elementDehors.checked,
  };

  // Une fin avant le début : on ne la garde pas, et on le dit gentiment
  if (!tache && !anniversaire && !elementJournee.checked && elementFin.value && !valeurs.heureFin) {
    setTimeout(() => montrerPetitMessage("L'heure de fin était avant le début : je l'ai laissée de côté"), 400);
  }

  // Un anniversaire : chaque année, toute la journée, sa couleur à lui
  if (anniversaire) {
    valeurs.recurrence = "annee";
    valeurs.finRepetition = "";
    valeurs.heure = "";
    valeurs.heureFin = "";
    valeurs.categorie = ANNIVERSAIRE.code;
  }

  const etaitUneModification = Boolean(elementEnModification);
  let enregistre;
  if (elementEnModification) {
    enregistre = agenda.elements.find((el) => el.id === elementEnModification);
    Object.assign(enregistre, valeurs);
  } else {
    enregistre = { id: nouvelId(), ...valeurs, fait: false };
    agenda.elements.push(enregistre);
  }

  sauvegarderAgenda();
  fermerFeuilleElement();
  rafraichirAgenda();
  montrerPetitMessage(etaitUneModification ? "C'est modifié 🌱" : "C'est noté 🌱");
  // Un repas dehors ? Les Repas proposent d'ajuster le planning (repas.js)
  if (typeof quandEvenementEnregistre === "function") quandEvenementEnregistre(enregistre);
});
