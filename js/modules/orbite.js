// =====================================================
// Le menu + en orbite
//   Sur téléphone, le + ouvre un petit arc de 5 raccourcis (les premiers au choix
//   dans Réglages › Le bouton +). On le fait tourner pour voir les autres.
//   Sur ordinateur, on garde la liste (il y a la place).
//   Chaque raccourci « appuie » sur le vrai bouton de la liste :
//   comme ça, tout ce qu'il fait déjà continue de marcher.
//   Tiroir « orbite » : { choix: ["tache", "evenement", …] }
// =====================================================

// [code, nom court, bouton de la liste, icône Lucide, couleur de la bulle, module]
const RACCOURCIS_PLUS = [
  ["tache", "Tâche", "plus-tache", "square-check", "#CDBDF5", null],
  ["evenement", "Événement", "plus-evenement", "clock", "#9FB4EE", null],
  ["anniversaire", "Anniversaire", "plus-anniversaire", "cake", "#F4A7C2", null],
  ["note", "Note", "plus-note", "sticky-note", "#F4C95D", "notes"],
  ["souvenir", "Souvenir", "plus-souvenir", "camera", "#F6B69A", "journal"],
  ["courses", "Courses", "plus-courses", "shopping-basket", "#8FC5A6", "courses"],
  ["depense", "Dépense", "plus-depense", "wallet", "#B9A6EE", "budget"],
];
const MAX_ORBITE = 5;

const orbite = charger("orbite", { choix: ["tache", "evenement", "note", "souvenir", "courses"] });

function raccourcisDisponibles() {
  return RACCOURCIS_PLUS.filter(([, , , , , module]) => !module || typeof moduleActif !== "function" || moduleActif(module));
}

// Les raccourcis de l'arc : ceux choisis, puis on complète si un module est éteint
function raccourcisDeLOrbite() {
  const dispo = raccourcisDisponibles();
  const choisis = orbite.choix.map((code) => dispo.find((r) => r[0] === code)).filter(Boolean);
  return choisis.slice(0, MAX_ORBITE);
}

// ---------- L'arc ----------

const zoneOrbite = document.createElement("div");
zoneOrbite.id = "orbite-plus";
zoneOrbite.classList.add("orbite-plus");
zoneOrbite.hidden = true;
document.body.appendChild(zoneOrbite);


function surOrdinateur() {
  return window.matchMedia("(min-width: 900px)").matches;
}

// L'arc tourne : tous les raccourcis sont sur un anneau, 5 se voient à la fois.
// On glisse à gauche ou à droite (ou les petites flèches) pour en faire apparaître d'autres.
const PAS_ANGLE = 37.5; // l'écart entre deux bulles
const RAYON_ORBITE = 150;
let tourOrbite = 0; // de combien de crans l'anneau a tourné (à virgule pendant qu'on glisse)
let bullesOrbite = [];

// Les 5 choisis d'abord (dans l'arc à l'ouverture), puis les autres
function anneauOrbite() {
  const dispo = raccourcisDisponibles();
  const choisis = raccourcisDeLOrbite();
  return [...choisis, ...dispo.filter((r) => !choisis.includes(r))];
}

function placerBulles(enDouceur) {
  const n = bullesOrbite.length;
  bullesOrbite.forEach((bouton, i) => {
    // place sur l'arc : 0 à gauche … 4 à droite ; au-delà, la bulle passe sous l'horizon
    let place = i - tourOrbite;
    if (n > MAX_ORBITE) place = ((((place + 1) % n) + n) % n) - 1;
    const angle = 165 - PAS_ANGLE * place;
    const x = Math.cos((angle * Math.PI) / 180) * RAYON_ORBITE;
    const y = Math.sin((angle * Math.PI) / 180) * RAYON_ORBITE;
    const visible = Math.max(0, Math.min(1, 3 - Math.abs(place - 2)));
    bouton.style.setProperty("--x", `${x.toFixed(1)}px`);
    bouton.style.setProperty("--y", `${(-y).toFixed(1)}px`);
    bouton.style.opacity = visible;
    bouton.style.pointerEvents = visible > 0.6 ? "" : "none";
    bouton.tabIndex = visible > 0.6 ? 0 : -1;
    bouton.classList.toggle("en-douceur", enDouceur);
  });
}

function tournerOrbite(crans) {
  tourOrbite = Math.round(tourOrbite + crans);
  placerBulles(true);
}

function dessinerOrbite() {
  zoneOrbite.replaceChildren();
  tourOrbite = 0;
  const liste = anneauOrbite();
  const tourne = liste.length > MAX_ORBITE;

  // La piste invisible où l'on glisse le doigt
  const piste = document.createElement("div");
  piste.classList.add("orbite-piste");
  zoneOrbite.appendChild(piste);

  bullesOrbite = liste.map(([code, nom, idBouton, icone, couleur], i) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("orbite-choix");
    bouton.style.setProperty("--delai", `${Math.min(i, 4) * 30}ms`);
    const bulle = document.createElement("span");
    bulle.classList.add("orbite-bulle");
    bulle.style.background = couleur;
    bulle.appendChild(creerIcone(icone));
    const texte = document.createElement("span");
    texte.classList.add("orbite-nom");
    texte.textContent = nom;
    bouton.append(bulle, texte);
    // l'apparition finie, on laisse la main au placement (pour pouvoir tourner)
    bouton.addEventListener("animationend", () => (bouton.style.animation = "none"), { once: true });
    bouton.addEventListener("click", (e) => {
      if (aGlisse) {
        e.preventDefault();
        return;
      }
      fermerOrbite();
      // datePourLePlus est déjà réglé : le vrai bouton fait le reste
      document.getElementById(idBouton).click();
    });
    zoneOrbite.appendChild(bouton);
    return bouton;
  });
  placerBulles(false);

  // Au centre : les petites flèches pour faire tourner (s'il y a plus de 5 raccourcis)
  if (tourne) {
    const fleches = document.createElement("div");
    fleches.classList.add("orbite-fleches");
    const gauche = document.createElement("button");
    gauche.type = "button";
    gauche.setAttribute("aria-label", "Faire tourner vers la gauche");
    gauche.appendChild(creerIcone("chevron-left"));
    gauche.addEventListener("click", () => tournerOrbite(-1));
    const texte = document.createElement("span");
    texte.classList.add("orbite-fleches-point");
    texte.setAttribute("aria-hidden", "true");
    const droite = document.createElement("button");
    droite.type = "button";
    droite.setAttribute("aria-label", "Faire tourner vers la droite");
    droite.appendChild(creerIcone("chevron-right"));
    droite.addEventListener("click", () => tournerOrbite(1));
    fleches.append(gauche, texte, droite);
    zoneOrbite.appendChild(fleches);
  }
}

// Glisser le doigt sur l'arc pour le faire tourner
let departGlisse = null;
let aGlisse = false;
zoneOrbite.addEventListener("pointerdown", (e) => {
  if (bullesOrbite.length <= MAX_ORBITE || e.target.closest(".orbite-fleches")) return;
  departGlisse = { x: e.clientX, tour: tourOrbite };
  aGlisse = false;
});
window.addEventListener("pointermove", (e) => {
  if (!departGlisse) return;
  const dx = e.clientX - departGlisse.x;
  if (Math.abs(dx) > 8) aGlisse = true;
  if (!aGlisse) return;
  tourOrbite = departGlisse.tour - dx / 70; // glisser vers la droite fait venir ceux de gauche
  placerBulles(false);
});
window.addEventListener("pointerup", () => {
  if (!departGlisse) return;
  departGlisse = null;
  if (aGlisse) {
    tournerOrbite(0); // on se cale sur le cran le plus proche
    setTimeout(() => (aGlisse = false), 50); // le clic qui suit le glissé ne compte pas
  }
});

function ouvrirOrbite(dateTexte) {
  datePourLePlus = dateTexte || aujourdhuiEnTexte();
  dessinerOrbite();
  zoneOrbite.hidden = false;
  voile.hidden = false;
  document.body.classList.add("orbite-ouverte");
}

function fermerOrbite() {
  if (zoneOrbite.hidden) return;
  zoneOrbite.hidden = true;
  voile.hidden = true;
  document.body.classList.remove("orbite-ouverte");
}

// Le + : sur téléphone l'arc, sur ordinateur la liste.
// Les autres « ajouter » (carte Demain…) gardent la liste, plus claire pour un jour précis.
const boutonPlusBarre = document.querySelector(".barre-nav .bouton-plus");
boutonPlusBarre.addEventListener(
  "click",
  (e) => {
    if (surOrdinateur()) return; // l'ancien comportement s'en charge
    e.stopImmediatePropagation();
    if (!zoneOrbite.hidden) {
      fermerOrbite();
      return;
    }
    const dansLAgenda = document.getElementById("agenda").classList.contains("actif");
    ouvrirOrbite(dansLAgenda ? jourChoisi : aujourdhuiEnTexte());
  },
  true, // avant l'écouteur d'agenda-feuille.js
);
voile.addEventListener("click", fermerOrbite);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") fermerOrbite();
});

// ---------- Réglages › Le bouton + ----------

function afficherReglagesOrbite() {
  const zone = document.getElementById("choix-orbite");
  if (!zone) return;
  zone.replaceChildren();
  const dispo = raccourcisDisponibles();
  dispo.forEach(([code, nom, , icone]) => {
    const label = document.createElement("label");
    label.classList.add("pastille", "pastille-orbite");
    const caseACocher = document.createElement("input");
    caseACocher.type = "checkbox";
    caseACocher.checked = orbite.choix.includes(code);
    caseACocher.addEventListener("change", () => {
      if (caseACocher.checked) {
        if (orbite.choix.filter((c) => dispo.some((r) => r[0] === c)).length >= MAX_ORBITE) {
          caseACocher.checked = false;
          montrerPetitMessage(`${MAX_ORBITE} raccourcis maximum : enlève-en un d'abord`);
          return;
        }
        // On garde l'ordre de la liste
        orbite.choix = RACCOURCIS_PLUS.map((r) => r[0]).filter((c) => c === code || orbite.choix.includes(c));
      } else {
        orbite.choix = orbite.choix.filter((c) => c !== code);
      }
      sauvegarder("orbite", orbite);
      afficherReglagesOrbite();
    });
    label.append(caseACocher, creerIcone(icone), nom);
    zone.appendChild(label);
  });
  const compte = document.getElementById("compte-orbite");
  if (compte) {
    const n = raccourcisDeLOrbite().length;
    compte.textContent = `${n} sur ${MAX_ORBITE}`;
  }
}

afficherReglagesOrbite();
