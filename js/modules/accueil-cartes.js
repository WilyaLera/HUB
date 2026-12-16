// =====================================================
// Écran Accueil : choisir ses cartes et leur ordre
// Rangé dans le tiroir « accueil » : { ordre: [...], masquees: [...] }
// =====================================================

const CARTES_ACCUEIL = [
  { code: "aujourdhui", nom: "Aujourd'hui", detail: "Tes rendez-vous et tâches du jour" },
  { code: "notes", nom: "Notes du jour", detail: "Les notes de tes rendez-vous d'aujourd'hui" },
  { code: "repas", nom: "Ce soir", detail: "Le repas prévu, et le mode cuisine" },
  { code: "demain", nom: "Demain", detail: "L'aperçu du lendemain, le soir à partir de 17 h" },
  { code: "idee", nom: "Une idée du pense-bête", detail: "Une tâche sans date, piochée au hasard" },
  { code: "budget", nom: "Mon mois", detail: "Ce qu'il te reste pour vivre" },
  { code: "livres", nom: "Mes livres", detail: "Ton livre du moment et Mon marque-page, en un tap" },
  { code: "journal", nom: "Mon journal", detail: "Prendre une photo en un tap, le rappel d'une sortie, un souvenir qui remonte" },
  { code: "jardin", nom: "Ton prochain petit pas", detail: "Un petit pas d'un objectif de ton ciel" },
  { code: "bingo", nom: "Mon bingo de l'année", detail: "Une case de ta grille pour cette semaine" },
  { code: "maison", nom: "La maison", detail: "Les pièces qui attendent, et « J'ai 15 minutes »" },
  { code: "courses", nom: "Courses", detail: "Ce qu'il reste à prendre" },
  { code: "cadeaux", nom: "Cadeaux", detail: "Quand une occasion approche (Noël, anniversaires)" },
  { code: "vivre", nom: "Et si…", detail: "Une idée À vivre quand ton week-end est libre" },
];

let reglagesAccueil = charger("accueil", {
  ordre: CARTES_ACCUEIL.map((c) => c.code),
  masquees: ["bingo"],
});
// Une carte arrivée dans une nouvelle version : on l'ajoute à la fin
CARTES_ACCUEIL.forEach((c) => {
  if (reglagesAccueil.ordre.includes(c.code)) return;
  // Le bingo de l'année : une carte au choix, cachée au départ
  if (c.code === "bingo" && !reglagesAccueil.masquees.includes("bingo")) reglagesAccueil.masquees.push("bingo");
  // « Ce soir » se range juste après « Aujourd'hui », les autres à la fin
  const apres = c.code === "repas" ? reglagesAccueil.ordre.indexOf("aujourdhui") : c.code === "livres" ? reglagesAccueil.ordre.indexOf("repas") : -1;
  if (apres >= 0) reglagesAccueil.ordre.splice(apres + 1, 0, c.code);
  else reglagesAccueil.ordre.push(c.code);
});

function nomCarte(code) {
  return CARTES_ACCUEIL.find((c) => c.code === code);
}

// Range les cartes dans l'ordre choisi, et cache les masquées
function placerCartesAccueil() {
  const leSoir = new Date().getHours() >= 17;
  reglagesAccueil.ordre.forEach((code, position) => {
    const carte = document.querySelector(`.carte-accueil[data-carte="${code}"]`);
    if (!carte) return;
    // « order » : la place de la carte dans la colonne (ou la grille, sur ordinateur)
    carte.style.order = position + 1;
    let cachee = reglagesAccueil.masquees.includes(code);
    if (code === "demain" && !leSoir) cachee = true; // Demain : seulement le soir
    if (carte.dataset.vide === "true") cachee = true; // une carte qui n'a rien à dire (ex. Cadeaux)
    // Journée difficile : l'accueil ne montre que la carte douceur (soin.js)
    if (typeof journeeDifficile === "function" && journeeDifficile()) cachee = true;
    carte.hidden = cachee;
  });
}

// ---------- La feuille « Mon accueil » ----------

const feuilleAccueil = document.getElementById("feuille-accueil");
const listeCartesAccueil = document.getElementById("liste-cartes-accueil");

function enregistrerAccueil() {
  sauvegarder("accueil", reglagesAccueil);
  placerCartesAccueil();
  afficherListeCartesAccueil();
}

// Monte (-1) ou descend (+1) une carte dans la liste
function deplacerCarte(code, sens) {
  const ordre = reglagesAccueil.ordre;
  const i = ordre.indexOf(code);
  const j = i + sens;
  if (j < 0 || j >= ordre.length) return;
  [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; // on échange les deux places
  enregistrerAccueil();
}

function creerFleche(texte, etiquette, desactive, quandOnTouche) {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.classList.add("bouton-rond", "bouton-rond-petit");
  bouton.textContent = texte;
  bouton.setAttribute("aria-label", etiquette);
  bouton.disabled = desactive;
  bouton.addEventListener("click", quandOnTouche);
  return bouton;
}

// La poignée : on attrape la ligne et on la glisse à sa place.
// (Au clavier : la poignée prend le focus, et les flèches ↑ ↓ déplacent la carte.)
function creerPoignee(ligne, code, nom) {
  const poignee = document.createElement("button");
  poignee.type = "button";
  poignee.classList.add("poignee-carte");
  poignee.setAttribute("aria-label", `Déplacer ${nom} (glisse, ou flèches haut et bas)`);
  poignee.appendChild(creerIcone("grip-vertical"));
  poignee.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    deplacerCarte(code, e.key === "ArrowUp" ? -1 : 1);
    const meme = listeCartesAccueil.querySelector(`[data-code="${code}"] .poignee-carte`);
    if (meme) meme.focus();
  });
  poignee.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    poignee.setPointerCapture(e.pointerId);
    const lignes = [...listeCartesAccueil.querySelectorAll(".ligne-carte-accueil")];
    const depart = lignes.indexOf(ligne);
    const hauteur = ligne.getBoundingClientRect().height;
    const y0 = e.clientY;
    let arrivee = depart;
    ligne.classList.add("en-deplacement");
    const bouger = (ev) => {
      const dy = ev.clientY - y0;
      ligne.style.transform = `translateY(${dy}px)`;
      arrivee = Math.max(0, Math.min(lignes.length - 1, depart + Math.round(dy / hauteur)));
      // les autres lignes se poussent pour faire la place
      lignes.forEach((autre, k) => {
        if (autre === ligne) return;
        let decalage = 0;
        if (depart < arrivee && k > depart && k <= arrivee) decalage = -hauteur;
        if (depart > arrivee && k < depart && k >= arrivee) decalage = hauteur;
        autre.style.transform = decalage ? `translateY(${decalage}px)` : "";
      });
    };
    const lacher = () => {
      poignee.removeEventListener("pointermove", bouger);
      poignee.removeEventListener("pointerup", lacher);
      poignee.removeEventListener("pointercancel", lacher);
      lignes.forEach((l) => (l.style.transform = ""));
      ligne.classList.remove("en-deplacement");
      if (arrivee === depart) return;
      // l'ordre suit les lignes affichées (les cartes de modules éteints gardent leur place à la fin)
      const visibles = lignes.map((l) => l.dataset.code);
      visibles.splice(arrivee, 0, visibles.splice(depart, 1)[0]);
      reglagesAccueil.ordre = [...visibles, ...reglagesAccueil.ordre.filter((c) => !visibles.includes(c))];
      enregistrerAccueil();
      montrerPetitMessage("C'est rangé ✦");
    };
    poignee.addEventListener("pointermove", bouger);
    poignee.addEventListener("pointerup", lacher);
    poignee.addEventListener("pointercancel", lacher);
  });
  return poignee;
}

function afficherListeCartesAccueil() {
  listeCartesAccueil.replaceChildren();
  const ordre = reglagesAccueil.ordre;
  ordre.forEach((code, i) => {
    const carte = nomCarte(code);
    if (!carte) return;
    const ligne = document.createElement("div");
    ligne.classList.add("ligne-carte-accueil");

    const caseACocher = document.createElement("input");
    caseACocher.type = "checkbox";
    caseACocher.classList.add("interrupteur");
    caseACocher.checked = !reglagesAccueil.masquees.includes(code);
    caseACocher.setAttribute("aria-label", `Afficher ${carte.nom}`);
    caseACocher.addEventListener("change", () => {
      reglagesAccueil.masquees = reglagesAccueil.masquees.filter((c) => c !== code);
      if (!caseACocher.checked) reglagesAccueil.masquees.push(code);
      enregistrerAccueil();
    });

    const texte = document.createElement("span");
    texte.classList.add("ligne-carte-accueil-texte");
    const nom = document.createElement("strong");
    nom.textContent = carte.nom;
    const detail = document.createElement("span");
    detail.classList.add("sous-titre", "petit");
    detail.textContent = carte.detail;
    texte.append(nom, detail);

    ligne.dataset.code = code;
    ligne.append(creerPoignee(ligne, code, carte.nom), caseACocher, texte);
    listeCartesAccueil.appendChild(ligne);
  });
}

function fermerFeuilleAccueil() {
  feuilleAccueil.hidden = true;
  voile.hidden = true;
}

document.getElementById("modifier-accueil").addEventListener("click", () => {
  afficherListeCartesAccueil();
  feuilleAccueil.hidden = false;
  voile.hidden = false;
});
document.getElementById("fermer-accueil").addEventListener("click", fermerFeuilleAccueil);
voile.addEventListener("click", () => {
  if (!feuilleAccueil.hidden) fermerFeuilleAccueil();
});

placerCartesAccueil();
