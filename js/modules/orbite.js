// =====================================================
// Le menu + en orbite
//   Sur téléphone, le + ouvre un petit arc de 5 raccourcis (au choix dans
//   Réglages › Le bouton +). « Tout voir » ouvre la liste complète.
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

const ouvrirListePlus = ouvrirMenuPlus; // la liste complète (agenda-feuille.js)

function surOrdinateur() {
  return window.matchMedia("(min-width: 900px)").matches;
}

function dessinerOrbite() {
  zoneOrbite.replaceChildren();
  const liste = raccourcisDeLOrbite();
  const n = liste.length;
  liste.forEach(([code, nom, idBouton, icone, couleur], i) => {
    // De gauche à droite, sur un demi-cercle au-dessus du +
    const angle = n === 1 ? 90 : 165 - (150 * i) / (n - 1);
    const rayon = 150;
    const x = Math.cos((angle * Math.PI) / 180) * rayon;
    const y = Math.sin((angle * Math.PI) / 180) * rayon;
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("orbite-choix");
    bouton.style.setProperty("--x", `${x.toFixed(1)}px`);
    bouton.style.setProperty("--y", `${(-y).toFixed(1)}px`);
    bouton.style.setProperty("--delai", `${i * 30}ms`);
    const bulle = document.createElement("span");
    bulle.classList.add("orbite-bulle");
    bulle.style.background = couleur;
    bulle.appendChild(creerIcone(icone));
    const texte = document.createElement("span");
    texte.classList.add("orbite-nom");
    texte.textContent = nom;
    bouton.append(bulle, texte);
    bouton.addEventListener("click", () => {
      fermerOrbite();
      // datePourLePlus est déjà réglé : le vrai bouton fait le reste
      document.getElementById(idBouton).click();
    });
    zoneOrbite.appendChild(bouton);
  });
  const tout = document.createElement("button");
  tout.type = "button";
  tout.classList.add("orbite-tout");
  tout.textContent = "Tout voir…";
  tout.addEventListener("click", () => {
    fermerOrbite();
    ouvrirListePlus(datePourLePlus);
  });
  zoneOrbite.appendChild(tout);
}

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
