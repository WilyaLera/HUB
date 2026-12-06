// =====================================================
// Bouger, retravaillé (maquette BougerSante.dc.html, validée le 6 déc.)
//   1. d'autres activités, au choix (et l'épée devient « Cardio épée »)
//   2. mes pas du jour (à la main, ou envoyés par un raccourci du téléphone)
//   3. mon voyage : des étapes, des kilomètres
//   4. mes séances : une vidéo, ou une routine pas à pas avec un grand minuteur
//
//   bouger.activites = [codes en plus] · bouger.activitesPerso = [{ code, nom, icone }]
//   bouger.pas = { "AAAA-MM-JJ": nombre }
//   bouger.voyage = { code, nom, etapes: [[nom, km]], debut, notes: {}, atteintes } · bouger.voyagesFinis = []
//   bouger.routines = [{ id, nom, type: routine|video, activite, video, exercices: [{ nom, consigne, duree }] }]
// =====================================================

if (!Array.isArray(bouger.activites)) bouger.activites = [];
if (!Array.isArray(bouger.activitesPerso)) bouger.activitesPerso = [];
if (!bouger.pas || typeof bouger.pas !== "object") bouger.pas = {};
if (!Array.isArray(bouger.voyagesFinis)) bouger.voyagesFinis = [];

// ---------- 1. Les activités ----------
const CATALOGUE_ACTIVITES = [
  ["yoga", "flower", "Yoga"],
  ["pilates", "activity", "Pilates"],
  ["danse", "music", "Danse"],
  ["course", "zap", "Course"],
  ["randonnee", "mountain", "Randonnée"],
  ["natation", "waves", "Natation"],
  ["fitness", "dumbbell", "Fitness"],
  ["renfo", "biceps-flexed", "Renforcement"],
  ["badminton", "feather", "Badminton"],
  ["tennis", "circle-dot", "Tennis"],
  ["escalade", "mountain-snow", "Escalade"],
  ["boxe", "hand", "Boxe"],
  ["jardinage", "shovel", "Jardinage"],
  ["menage", "sparkles", "Grand ménage"],
];
// Les marches et la course font avancer le voyage (km par heure)
const VITESSES_KM = { promenade: 4.5, marche: 5, randonnee: 4, course: 9 };

activitesBouger = function () {
  const animal = nomAnimal();
  const base = [
    ["promenade", "dog", animal ? `Promenade avec ${animal}` : "Promenade du chien"],
    ["marche", "footprints", "Marche"],
    ["maison", "house", "Séance à la maison"],
    ["epee", "swords", "Cardio épée"],
    ["velo", "bike", "Vélo"],
    ["etirements", "flower-2", "Étirements"],
  ];
  const plus = bouger.activites.map((c) => CATALOGUE_ACTIVITES.find(([x]) => x === c)).filter(Boolean);
  const perso = bouger.activitesPerso.map((a) => [a.code, a.icone || "sparkles", a.nom]);
  return [...base, ...plus, ...perso, ["autre", "sparkles", "Autre"]];
};

function choisirAutresActivites(apres) {
  const contenu = document.createElement("div");
  contenu.classList.add("jai-bouge");
  const p = document.createElement("p");
  p.classList.add("sous-titre", "petit");
  p.textContent = "Touche les activités que tu pratiques : elles s'ajoutent à ta liste.";
  const choix = document.createElement("div");
  choix.classList.add("choix");
  const dessiner = () => {
    choix.replaceChildren();
    CATALOGUE_ACTIVITES.forEach(([code, , nom]) =>
      choix.appendChild(
        creerPastilleChoix(nom, bouger.activites.includes(code), () => {
          if (bouger.activites.includes(code)) bouger.activites = bouger.activites.filter((x) => x !== code);
          else bouger.activites.push(code);
          sauvegarderBouger();
          dessiner();
        }),
      ),
    );
    bouger.activitesPerso.forEach((a) =>
      choix.appendChild(
        creerPastilleChoix(`${a.nom} ✕`, true, () => {
          bouger.activitesPerso = bouger.activitesPerso.filter((x) => x !== a);
          sauvegarderBouger();
          dessiner();
        }),
      ),
    );
  };
  dessiner();
  const perso = creerBoutonLivre("＋ La mienne", false, () =>
    ouvrirEdition({
      titre: "Une activité à moi",
      champs: [{ cle: "nom", nom: "Son nom (ex. : aquagym)", valeur: "" }],
      enregistrer: (v) => {
        if (!v.nom) return;
        bouger.activitesPerso.push({ code: `perso-${nouvelId()}`, nom: v.nom, icone: "sparkles" });
        sauvegarderBouger();
        dessiner();
      },
    }),
  );
  const ok = creerBoutonLivre("C'est bon ✦", true, () => {
    fermerFeuilleLivre();
    if (apres) apres();
  });
  ok.classList.add("bouton-large");
  contenu.append(p, choix, perso, ok);
  ouvrirFeuilleLivre("Mes activités", contenu);
}

// ---------- 2. Les pas ----------
const KM_PAR_PAS = 0.00072;
function kmSeance(s) {
  if (typeof s.km === "number" && s.km > 0) return s.km;
  const v = VITESSES_KM[s.activite];
  return v ? ((s.duree || 0) / 60) * v : 0;
}
function kmDuJour(date) {
  const parPas = (bouger.pas[date] || 0) * KM_PAR_PAS;
  const parSeances = bouger.seances.filter((s) => s.date === date).reduce((t, s) => t + kmSeance(s), 0);
  return Math.max(parPas, parSeances);
}
function noterPas(date = aujourdhuiEnTexte()) {
  ouvrirEdition({
    titre: "Mes pas",
    champs: [
      { cle: "pas", nom: `Combien de pas ${date === aujourdhuiEnTexte() ? "aujourd'hui" : `le ${formaterDate(date, false)}`} ?`, type: "number", valeur: bouger.pas[date] || "" },
      { cle: "date", nom: "Le jour", type: "date", valeur: date },
    ],
    enregistrer: (v) => {
      const jour = v.date || date;
      const n = Math.max(0, Math.round(Number(v.pas) || 0));
      if (n) bouger.pas[jour] = n;
      else delete bouger.pas[jour];
      sauvegarderBouger();
      afficherBouger();

    },
  });
}
// Un raccourci du téléphone peut ouvrir l'appli avec « ?pas=8432 » (et « &date=AAAA-MM-JJ ») : c'est noté tout seul
(function pasDepuisLAdresse() {
  try {
    const params = new URLSearchParams(location.search);
    const pas = Math.round(Number(params.get("pas")));
    if (!pas || pas < 0) return;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") || "") ? params.get("date") : aujourdhuiEnTexte();
    bouger.pas[date] = pas;
    sauvegarderBouger();
    params.delete("pas");
    params.delete("date");
    history.replaceState(null, "", `${location.pathname}${params.toString() ? `?${params}` : ""}${location.hash}`);
    setTimeout(() => montrerPetitMessage(`${pas.toLocaleString("fr-FR")} pas notés ✦`), 800);
  } catch (e) {
    // pas grave
  }
})();

// ---------- 3. Le voyage ----------
const VOYAGES = [
  { code: "lanternes", nom: "Le chemin des lanternes", etapes: [["Le village du départ", 0], ["La forêt aux lucioles", 8], ["Le pont des brumes", 16], ["La tour de l'astronome", 28], ["Le phare des lanternes", 40]] },
  { code: "marais", nom: "La route des marais d'argent", etapes: [["La cabane du passeur", 0], ["Les roseaux qui chantent", 12], ["L'île aux hérons", 26], ["Le moulin oublié", 42], ["La cité d'argent", 60]] },
  { code: "monts", nom: "La traversée des Monts Étoilés", etapes: [["Le refuge du berger", 0], ["Le lac miroir", 18], ["Le col des chouettes", 40], ["L'observatoire", 70], ["Le sommet des étoiles", 100]] },
];
function kmDuVoyage(v) {
  if (!v) return 0;
  const auj = aujourdhuiEnTexte();
  const jours = new Set([...bouger.seances.map((s) => s.date), ...Object.keys(bouger.pas)]);
  let total = 0;
  jours.forEach((d) => {
    if (d >= v.debut && d <= auj) total += kmDuJour(d);
  });
  return Math.round(total * 10) / 10;
}
function choisirVoyage() {
  const contenu = document.createElement("div");
  contenu.classList.add("jai-bouge");
  VOYAGES.forEach((v) => {
    const b = creerBoutonLivre(`${v.nom} · ${v.etapes[v.etapes.length - 1][1]} km`, bouger.voyage && bouger.voyage.code === v.code, () => {
      fermerFeuilleLivre();
      commencerVoyage({ code: v.code, nom: v.nom, etapes: v.etapes.map((e) => [...e]) });
    });
    b.classList.add("bouton-large");
    contenu.appendChild(b);
  });
  const perso = creerBoutonLivre("✎ Mon propre voyage (ou celui de mon livre)", false, () => {
    fermerFeuilleLivre();
    ouvrirEdition({
      titre: "Mon propre voyage",
      champs: [
        { cle: "nom", nom: "Son nom (ex. : le voyage de la Communauté)", valeur: "" },
        { cle: "etapes", nom: "Les étapes, une par ligne : nom = km (ex. : La Comté = 0)", type: "textarea", valeur: "Le départ = 0\nUne étape = 15\nL'arrivée = 50" },
      ],
      enregistrer: (v) => {
        const etapes = String(v.etapes || "")
          .split("\n")
          .map((l) => l.split("="))
          .filter((x) => x[0] && x[0].trim())
          .map(([n, km]) => [n.trim(), Math.max(0, Number(String(km || "0").replace(",", ".")) || 0)])
          .sort((a, b) => a[1] - b[1]);
        if (etapes.length < 2) return montrerPetitMessage("Il faut au moins un départ et une arrivée");
        commencerVoyage({ code: "perso", nom: v.nom || "Mon voyage", etapes });
      },
    });
  });
  perso.classList.add("bouton-large");
  contenu.appendChild(perso);
  if (bouger.voyage) {
    const arreter = creerBoutonLivre("Ranger ce voyage pour l'instant", false, () => {
      fermerFeuilleLivre();
      agirAvecAnnuler({ tiroir: bouger, message: "Voyage rangé", action: () => (bouger.voyage = null), apres: () => (sauvegarderBouger(), afficherBouger()) });
    });
    arreter.classList.add("lien", "lien-petit");
    arreter.classList.remove("bouton-doux");
    contenu.appendChild(arreter);
  }
  ouvrirFeuilleLivre("Mon voyage", contenu);
}
function commencerVoyage(v) {
  bouger.voyage = { ...v, debut: aujourdhuiEnTexte(), notes: {}, atteintes: 1 };
  sauvegarderBouger();
  afficherBouger();
  montrerPetitMessage("En route ! Chaque pas compte ✦");
}
// Une étape atteinte : un petit message (une seule fois)
function verifierEtapes() {
  const v = bouger.voyage;
  if (!v) return;
  const km = kmDuVoyage(v);
  const atteintes = v.etapes.filter((e) => km >= e[1]).length;
  if (atteintes > (v.atteintes || 1)) {
    v.atteintes = atteintes;
    const etape = v.etapes[atteintes - 1];
    if (atteintes === v.etapes.length) {
      bouger.voyagesFinis.push({ nom: v.nom, debut: v.debut, fin: aujourdhuiEnTexte(), km: etape[1] });
      montrerPetitMessage(`Tu es arrivée : ${etape[0]} 🌟 Voyage terminé !`);
    } else montrerPetitMessage(`Nouvelle étape : ${etape[0]} ✦`);
    sauvegarderBouger();
  }
}

function creerCarteVoyage() {
  const v = bouger.voyage;
  const carte = document.createElement("article");
  carte.classList.add("carte", "carte-voyage");
  if (!v) {
    const p = document.createElement("p");
    p.textContent = "Un voyage de marche : chaque promenade te fait avancer d'étape en étape.";
    const b = creerBoutonLivre("Choisir un voyage", true, choisirVoyage);
    carte.append(p, b);
    return carte;
  }
  const km = kmDuVoyage(v);
  const total = v.etapes[v.etapes.length - 1][1] || 1;
  const haut = document.createElement("div");
  haut.classList.add("haut-voyage");
  haut.append(Object.assign(document.createElement("strong"), { textContent: v.nom }), Object.assign(document.createElement("span"), { textContent: `${String(Math.min(km, total)).replace(".", ",")} / ${total} km` }));
  carte.appendChild(haut);
  // Le chemin
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 320 70");
  svg.classList.add("chemin-voyage");
  const chemin = "M10 52 Q60 8 120 38 T230 26 T310 18";
  svg.innerHTML = `<path d="${chemin}" fill="none" stroke="#E3DEF3" stroke-width="6" stroke-linecap="round"/><path class="fait" d="${chemin}" fill="none" stroke="#8FC5A6" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(100, (km / total) * 100).toFixed(1)} 100"/>`;
  carte.appendChild(svg);
  const prochaine = v.etapes.find((e) => e[1] > km);
  const p = document.createElement("p");
  p.classList.add("prochaine-etape");
  if (prochaine) {
    p.append("Prochaine étape : ", Object.assign(document.createElement("b"), { textContent: prochaine[0] }), ` dans ${String(Math.round((prochaine[1] - km) * 10) / 10).replace(".", ",")} km`);
  } else p.textContent = "Voyage terminé, bravo 🌟 Un autre ?";
  carte.appendChild(p);
  carte.addEventListener("click", ouvrirVoyage);
  carte.setAttribute("role", "button");
  carte.tabIndex = 0;
  return carte;
}

function ouvrirVoyage() {
  const v = bouger.voyage;
  if (!v) return choisirVoyage();
  const km = kmDuVoyage(v);
  const contenu = document.createElement("div");
  contenu.classList.add("voyage-detail");
  const total = v.etapes[v.etapes.length - 1][1] || 1;
  const resume = document.createElement("p");
  resume.classList.add("sous-titre");
  resume.textContent = `${String(km).replace(".", ",")} km sur ${total} · depuis le ${formaterDate(v.debut, false)}`;
  contenu.appendChild(resume);
  const liste = document.createElement("div");
  liste.classList.add("etapes-voyage");
  v.etapes.forEach((e, i) => {
    const atteinte = km >= e[1];
    const ici = atteinte && (!v.etapes[i + 1] || km < v.etapes[i + 1][1]);
    const ligne = document.createElement("button");
    ligne.type = "button";
    ligne.classList.add("etape-voyage");
    ligne.classList.toggle("atteinte", atteinte);
    ligne.classList.toggle("ici", ici);
    const rond = document.createElement("span");
    rond.classList.add("rond-etape-voyage");
    const texte = document.createElement("span");
    texte.classList.add("texte-etape-voyage");
    texte.append(Object.assign(document.createElement("b"), { textContent: e[0] }), Object.assign(document.createElement("small"), { textContent: ` · ${e[1]} km` }));
    if (v.notes[i]) texte.appendChild(Object.assign(document.createElement("span"), { className: "note-etape-voyage", textContent: v.notes[i] }));
    ligne.append(rond, texte);
    ligne.addEventListener("click", () => {
      if (!atteinte) return montrerPetitMessage(`Encore ${String(Math.round((e[1] - km) * 10) / 10).replace(".", ",")} km ✦`);
      ouvrirEdition({
        titre: e[0],
        champs: [{ cle: "note", nom: "Un petit mot pour cette étape", valeur: v.notes[i] || "" }],
        enregistrer: (val) => {
          v.notes[i] = val.note || "";
          sauvegarderBouger();
          fermerFeuilleLivre();
          ouvrirVoyage();
        },
      });
    });
    liste.appendChild(ligne);
  });
  contenu.appendChild(liste);
  const aide = document.createElement("p");
  aide.classList.add("sous-titre", "petit");
  aide.textContent = "Une marche de 30 min ≈ 2,5 km, une course de 30 min ≈ 4,5 km. Si tu notes tes pas, ce sont eux qui comptent.";
  contenu.appendChild(aide);
  contenu.appendChild(creerBoutonLivre("Changer de voyage", false, () => (fermerFeuilleLivre(), choisirVoyage())));
  ouvrirFeuilleLivre("Mon voyage", contenu);
}

// ---------- 4. Les séances ----------
function routinesDeDepart() {
  return [
    {
      id: "routine-reveil",
      nom: "Réveil doux",
      type: "routine",
      activite: "maison",
      exercices: [
        { nom: "Rotations des épaules", consigne: "10 vers l'avant, 10 vers l'arrière", duree: 30 },
        { nom: "Cercles des bras", consigne: "Grands cercles, tout doucement", duree: 30 },
        { nom: "Flexions sur le côté", consigne: "Un bras au-dessus de la tête, on penche", duree: 30 },
        { nom: "Fente avant, jambe droite", consigne: "Le genou ne dépasse pas le pied", duree: 30 },
        { nom: "Fente avant, jambe gauche", consigne: "On respire, on tient", duree: 30 },
        { nom: "Le chat et la vache", consigne: "À quatre pattes, on creuse puis on arrondit le dos", duree: 45 },
      ],
    },
    {
      id: "routine-etirements",
      nom: "Étirements du soir",
      type: "routine",
      activite: "etirements",
      exercices: [
        { nom: "La nuque", consigne: "L'oreille vers l'épaule, de chaque côté", duree: 40 },
        { nom: "Les épaules", consigne: "Un bras tendu contre la poitrine", duree: 40 },
        { nom: "Le papillon", consigne: "Assise, plantes des pieds jointes", duree: 45 },
        { nom: "La pince", consigne: "Jambes tendues, on descend sans forcer", duree: 45 },
        { nom: "La posture de l'enfant", consigne: "Front au sol, bras devant, on relâche", duree: 60 },
      ],
    },
    { id: "video-epee", nom: "Cardio épée", type: "video", activite: "epee", video: "", duree: 25, exercices: [] },
  ];
}
if (!Array.isArray(bouger.routines)) {
  bouger.routines = routinesDeDepart();
  sauvegarderBouger();
}
const dureeRoutine = (r) => (r.type === "video" ? r.duree || 20 : Math.max(1, Math.round(r.exercices.reduce((t, e) => t + (e.duree || 0), 0) / 60)));

function creerSeances() {
  const zone = document.createElement("div");
  zone.classList.add("seances-bouger");
  bouger.routines.forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("carte-seance-bouger", r.type);
    const image = document.createElement("span");
    image.classList.add("image-seance");
    const icone = activitesBouger().find(([c]) => c === r.activite);
    image.appendChild(creerIcone(r.type === "video" ? "play" : icone ? icone[1] : "timer"));
    b.append(image, Object.assign(document.createElement("strong"), { textContent: r.nom }), Object.assign(document.createElement("small"), { textContent: `${r.type === "video" ? "vidéo" : "routine"} · ${dureeRoutine(r)} min` }));
    b.addEventListener("click", () => ouvrirSeanceBouger(r));
    zone.appendChild(b);
  });
  const plus = document.createElement("button");
  plus.type = "button";
  plus.classList.add("carte-seance-bouger", "ajout");
  plus.append(Object.assign(document.createElement("span"), { className: "image-seance", textContent: "＋" }), Object.assign(document.createElement("strong"), { textContent: "Une séance" }), Object.assign(document.createElement("small"), { textContent: "routine ou vidéo" }));
  plus.addEventListener("click", () => modifierRoutine(null));
  zone.appendChild(plus);
  return zone;
}

function ouvrirSeanceBouger(r) {
  const contenu = document.createElement("div");
  contenu.classList.add("jai-bouge");
  if (r.type === "video") {
    const id = typeof idYoutube === "function" ? idYoutube(r.video) : "";
    if (id) contenu.appendChild(creerBoutonLivre("▶ Lancer la vidéo", true, () => (fermerFeuilleLivre(), ouvrirLecteur({ video: id, titre: r.nom }))));
    else contenu.appendChild(Object.assign(document.createElement("p"), { className: "sous-titre petit", textContent: "Ajoute le lien YouTube de ta vidéo avec « Modifier »." }));
    const fait = creerBoutonLivre(`✦ C'est fait (${r.duree || 20} min)`, !id, () => {
      fermerFeuilleLivre();
      ajouterSeanceFaite(r, r.duree || 20);
    });
    contenu.appendChild(fait);
  } else {
    const liste = document.createElement("ol");
    liste.classList.add("liste-exercices");
    r.exercices.forEach((e) => {
      const li = document.createElement("li");
      li.append(Object.assign(document.createElement("strong"), { textContent: e.nom }), ` · ${e.duree} s`);
      liste.appendChild(li);
    });
    contenu.append(liste, creerBoutonLivre(`▶ Commencer (${dureeRoutine(r)} min)`, true, () => (fermerFeuilleLivre(), lancerRoutine(r))));
  }
  const modifier = creerBoutonLivre("Modifier", false, () => (fermerFeuilleLivre(), modifierRoutine(r)));
  contenu.appendChild(modifier);
  contenu.querySelectorAll("button").forEach((b) => b.classList.add("bouton-large"));
  ouvrirFeuilleLivre(r.nom, contenu);
}

function ajouterSeanceFaite(r, minutes) {
  bouger.seances.push({ id: nouvelId(), activite: r.activite || "maison", duree: minutes, date: aujourdhuiEnTexte(), note: r.nom });
  sauvegarderBouger();
  afficherBouger();
  montrerPetitMessage("Bravo, une étoile de plus ✦");
}

function modifierRoutine(r) {
  const lignes = r && r.type === "routine" ? r.exercices.map((e) => `${e.nom} | ${e.duree} | ${e.consigne || ""}`).join("\n") : "Rotations des épaules | 30 | 10 vers l'avant, 10 vers l'arrière\nSquats | 40 | Tout doucement";
  ouvrirEdition({
    titre: r ? r.nom : "Une séance",
    champs: [
      { cle: "nom", nom: "Son nom", valeur: r ? r.nom : "" },
      { cle: "type", nom: "C'est…", type: "select", valeur: r ? r.type : "routine", options: [["routine", "Une routine avec minuteur"], ["video", "Une vidéo (YouTube)"]] },
      { cle: "activite", nom: "Elle compte comme", type: "select", valeur: r ? r.activite : "maison", options: activitesBouger().map(([c, , n]) => [c, n]) },
      { cle: "video", nom: "Le lien de la vidéo (si c'est une vidéo)", valeur: r ? r.video || "" : "" },
      { cle: "duree", nom: "Sa durée en minutes (si c'est une vidéo)", type: "number", valeur: r ? r.duree || "" : 20 },
      { cle: "exercices", nom: "Les exercices, un par ligne : nom | secondes | consigne", type: "textarea", valeur: lignes },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = r || { id: String(nouvelId()) };
      cible.nom = v.nom;
      cible.type = v.type || "routine";
      cible.activite = v.activite || "maison";
      cible.video = v.video || "";
      cible.duree = Math.max(1, Math.round(Number(v.duree) || 20));
      cible.exercices = String(v.exercices || "")
        .split("\n")
        .map((l) => l.split("|").map((x) => x.trim()))
        .filter((x) => x[0])
        .map(([nom, duree, consigne]) => ({ nom, duree: Math.max(5, Math.round(Number(duree) || 30)), consigne: consigne || "" }));
      if (cible.type === "routine" && !cible.exercices.length) return montrerPetitMessage("Ajoute au moins un exercice");
      if (!r) bouger.routines.push(cible);
      sauvegarderBouger();
      afficherBouger();
    },
  });
  if (r) {
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.classList.add("lien", "lien-petit", "lien-danger");
    retirer.textContent = "Retirer cette séance";
    retirer.addEventListener("click", () => {
      fermerEdition();
      agirAvecAnnuler({ tiroir: bouger, message: `${r.nom} retirée`, action: () => (bouger.routines = bouger.routines.filter((x) => x !== r)), apres: () => (sauvegarderBouger(), afficherBouger()) });
    });
    document.getElementById("modifier-champs").appendChild(retirer);
  }
}

// La routine pas à pas : un grand minuteur, le suivant en dessous
let routineEnCours = null;
function petitBip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.15);
    setTimeout(() => ctx.close(), 400);
  } catch (e) {
    // pas de son, pas grave
  }
  if (navigator.vibrate) navigator.vibrate(60);
}
function lancerRoutine(r) {
  arreterRoutine();
  routineEnCours = { r, i: 0, reste: r.exercices[0].duree, pause: false, minuteur: null, debut: Date.now() };
  const ecran = document.createElement("div");
  ecran.id = "seance-bouger";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-label", `Séance : ${r.nom}`);
  document.body.appendChild(ecran);
  document.body.classList.add("sans-defilement");
  if (typeof garderLEcranCrochet === "function") garderLEcranCrochet();
  routineEnCours.minuteur = setInterval(() => {
    const e = routineEnCours;
    if (!e || e.pause) return;
    e.reste -= 1;
    if (e.reste <= 0) {
      petitBip();
      if (e.i >= e.r.exercices.length - 1) return finirRoutine();
      e.i += 1;
      e.reste = e.r.exercices[e.i].duree;
    }
    dessinerRoutine();
  }, 1000);
  dessinerRoutine();
}
function dessinerRoutine() {
  const ecran = document.getElementById("seance-bouger");
  const e = routineEnCours;
  if (!ecran || !e) return;
  const ex = e.r.exercices[e.i];
  ecran.replaceChildren();
  const haut = document.createElement("div");
  haut.classList.add("haut-seance");
  const retour = document.createElement("button");
  retour.type = "button";
  retour.classList.add("retour-je-crochete");
  retour.textContent = `‹ ${e.r.nom}`;
  retour.addEventListener("click", arreterRoutine);
  haut.append(retour, Object.assign(document.createElement("span"), { textContent: `${e.i + 1} / ${e.r.exercices.length}` }));
  const barre = document.createElement("div");
  barre.classList.add("progression-seance");
  e.r.exercices.forEach((_, k) => barre.appendChild(Object.assign(document.createElement("span"), { className: k < e.i ? "faite" : k === e.i ? "en-cours" : "" })));
  const centre = document.createElement("div");
  centre.classList.add("centre-seance");
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 230 230");
  svg.classList.add("anneau-seance");
  const L = 2 * Math.PI * 100;
  const fait = 1 - e.reste / ex.duree;
  svg.innerHTML = `<circle cx="115" cy="115" r="100" fill="#fff" stroke="#E3DEF3" stroke-width="14"/><circle cx="115" cy="115" r="100" fill="none" stroke="#8FC5A6" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(L * fait).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 115 115)"/><text x="115" y="122" text-anchor="middle" font-size="52" class="chiffre-seance">${Math.floor(e.reste / 60)}:${String(e.reste % 60).padStart(2, "0")}</text><text x="115" y="152" text-anchor="middle" font-size="14" font-weight="800" class="sur-seance">sur ${Math.floor(ex.duree / 60)}:${String(ex.duree % 60).padStart(2, "0")}</text>`;
  centre.append(svg, Object.assign(document.createElement("strong"), { textContent: ex.nom }), Object.assign(document.createElement("span"), { textContent: ex.consigne || "" }));
  const suivant = e.r.exercices[e.i + 1];
  const ensuite = document.createElement("div");
  ensuite.classList.add("ensuite-seance");
  if (suivant) ensuite.append("Ensuite : ", Object.assign(document.createElement("b"), { textContent: suivant.nom }), ` · ${suivant.duree} s`);
  else ensuite.textContent = "Dernier exercice, courage ✦";
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-seance");
  const avant = creerBoutonLivre("‹", false, () => {
    if (e.i > 0) e.i -= 1;
    e.reste = e.r.exercices[e.i].duree;
    dessinerRoutine();
  });
  avant.setAttribute("aria-label", "Exercice précédent");
  const pause = creerBoutonLivre(e.pause ? "▶ Reprendre" : "❚❚ Pause", true, () => {
    e.pause = !e.pause;
    dessinerRoutine();
  });
  const apres = creerBoutonLivre("Suivant ›", false, () => {
    if (e.i >= e.r.exercices.length - 1) return finirRoutine();
    e.i += 1;
    e.reste = e.r.exercices[e.i].duree;
    dessinerRoutine();
  });
  boutons.append(avant, pause, apres);
  ecran.append(haut, barre, centre, ensuite, boutons);
}
function arreterRoutine() {
  if (routineEnCours) clearInterval(routineEnCours.minuteur);
  routineEnCours = null;
  const ecran = document.getElementById("seance-bouger");
  if (ecran) ecran.remove();
  document.body.classList.remove("sans-defilement");
  if (typeof lacherLEcranCrochet === "function") lacherLEcranCrochet();
}
function finirRoutine() {
  const e = routineEnCours;
  if (!e) return;
  const minutes = Math.max(1, Math.round((Date.now() - e.debut) / 60000)) || dureeRoutine(e.r);
  arreterRoutine();
  ajouterSeanceFaite(e.r, Math.max(minutes, 1));
}

// ---------- La page : la semaine, puis mes pas, mon voyage, mes séances ----------
const afficherBougerAvant = afficherBouger;
afficherBouger = function () {
  afficherBougerAvant();
  const page = document.getElementById("bouger-page");
  if (!page) return;
  verifierEtapes();
  const bouton = page.querySelector(".bouton-jai-bouge");
  const apres = bouton ? bouton.nextSibling : null;
  const bloc = document.createDocumentFragment();
  // Mes pas du jour
  const auj = aujourdhuiEnTexte();
  const pas = document.createElement("button");
  pas.type = "button";
  pas.classList.add("carte", "carte-pas");
  const n = bouger.pas[auj] || 0;
  pas.append(creerIcone("footprints"), Object.assign(document.createElement("span"), { textContent: n ? `${n.toLocaleString("fr-FR")} pas aujourd'hui` : "Mes pas d'aujourd'hui" }), Object.assign(document.createElement("small"), { textContent: n ? `≈ ${String(Math.round(n * KM_PAR_PAS * 10) / 10).replace(".", ",")} km ✎` : "les noter ✎" }));
  pas.addEventListener("click", () => noterPas());
  bloc.appendChild(pas);
  // Mon voyage
  const t1 = document.createElement("div");
  t1.classList.add("titre-section-atelier");
  t1.append(Object.assign(document.createElement("h2"), { textContent: "Mon voyage" }));
  if (bouger.voyage) {
    const changer = document.createElement("button");
    changer.type = "button";
    changer.classList.add("lien", "lien-petit");
    changer.textContent = "changer ›";
    changer.addEventListener("click", choisirVoyage);
    t1.appendChild(changer);
  }
  bloc.append(t1, creerCarteVoyage());
  // Mes séances
  const t2 = document.createElement("div");
  t2.classList.add("titre-section-atelier");
  const autres = document.createElement("button");
  autres.type = "button";
  autres.classList.add("lien", "lien-petit");
  autres.textContent = "mes sports ›";
  autres.addEventListener("click", () => choisirAutresActivites(afficherBouger));
  t2.append(Object.assign(document.createElement("h2"), { textContent: "Mes séances" }), autres);
  bloc.append(t2, creerSeances());
  page.insertBefore(bloc, apres);
  if (window.lucide) lucide.createIcons();
};
afficherBouger();

// ---------- Réglages › Bouger ----------
function remplirReglagesBouger() {
  const zone = document.getElementById("reglages-bouger");
  if (!zone) return;
  zone.replaceChildren();
  const e1 = Object.assign(document.createElement("p"), { className: "etiquette", textContent: "Mon objectif doux (fois par semaine)" });
  const choix = document.createElement("div");
  choix.classList.add("choix");
  [1, 2, 3, 4, 5, 6, 7].forEach((n) =>
    choix.appendChild(
      creerPastilleChoix(String(n), bouger.objectif === n, () => {
        bouger.objectif = n;
        sauvegarderBouger();
        afficherBouger();
        remplirReglagesBouger();
      }),
    ),
  );
  const e2 = Object.assign(document.createElement("p"), { className: "etiquette", textContent: "Mes sports" });
  const sports = Object.assign(document.createElement("p"), { className: "sous-titre petit", textContent: activitesBouger().map((a) => a[2]).filter((n) => n !== "Autre").join(" · ") });
  const bouton = creerBoutonLivre("Choisir mes sports", false, () => choisirAutresActivites(() => (afficherBouger(), remplirReglagesBouger())));
  zone.append(e1, choix, e2, sports, bouton);
}
remplirReglagesBouger();
