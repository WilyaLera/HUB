// =====================================================
// Ma soirée douce (maquette DouceurMaison.dc.html, piste D3 validée le 8 déc.)
//   Un petit rituel du soir, de 3 à 7 étapes que tu choisis.
//   Chaque étape faite allume une étoile d'une VRAIE constellation, à sa vraie forme
//   (js/donnees/constellations.js) : le nombre d'étapes choisit la famille
//   (3 : Triangle, Bélier, ceinture d'Orion · 4 : Croix du Sud, Flèche ·
//    5 : Cassiopée, Dauphin · 6 : Lyre · 7 : Grande Ourse).
//   Un soir complet range la constellation dans ta collection.
//
// Rangé dans le tiroir « soin » :
//   soin.rituel = { etapes: [{ id, nom, detail }], soirs: { "AAAA-MM-JJ": [ids faites] },
//                   collection: [{ date, code }] }
// Rien ne se perd si on saute un soir : pas de série, pas de reproche.
// =====================================================

const ETAPES_SOIREE_DE_DEPART = [
  ["Une tisane", "5 min"],
  ["Ranger mon téléphone", "un peu avant de dormir"],
  ["Quelques pages de mon livre", "même deux, ça compte"],
  ["3 lignes dans mon journal", "ce qui était bien aujourd'hui"],
  ["M'étirer", "quelques minutes"],
];
const MIN_ETAPES_SOIREE = 3;
const MAX_ETAPES_SOIREE = 7;

if (!soin.rituel) {
  soin.rituel = {
    etapes: ETAPES_SOIREE_DE_DEPART.map(([nom, detail], i) => ({ id: `r${i}-${nouvelId()}`, nom, detail })),
    soirs: {},
    collection: [],
  };
}
if (!soin.rituel.soirs) soin.rituel.soirs = {};
if (!Array.isArray(soin.rituel.collection)) soin.rituel.collection = [];

// La constellation de ce soir : une famille selon le nombre d'étapes, une constellation selon le jour
function constellationDuSoir(date = aujourdhuiEnTexte()) {
  const n = Math.min(MAX_ETAPES_SOIREE, Math.max(MIN_ETAPES_SOIREE, soin.rituel.etapes.length));
  const famille = CONSTELLATIONS.filter((c) => c.etoiles.length === n);
  const liste = famille.length ? famille : CONSTELLATIONS;
  // Un soir déjà complet garde sa constellation
  const gardee = soin.rituel.collection.find((x) => x.date === date);
  if (gardee) return CONSTELLATIONS.find((c) => c.code === gardee.code) || liste[0];
  const jour = Math.floor(texteEnDate(date).getTime() / 86400000);
  return liste[jour % liste.length];
}
const etapesFaitesCeSoir = () => soin.rituel.soirs[aujourdhuiEnTexte()] || [];

// Le dessin d'une constellation : ses traits, puis ses étoiles (les allumées en or)
function dessinerCielDuSoir(c, allumees, taille, avecFond) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", taille);
  svg.setAttribute("height", taille);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `${c.nom} : ${Math.min(allumees, c.etoiles.length)} étoile${allumees > 1 ? "s" : ""} sur ${c.etoiles.length}`);
  svg.classList.add("constellation");
  if (avecFond) {
    const fond = document.createElementNS(ns, "rect");
    fond.setAttribute("width", "100");
    fond.setAttribute("height", "100");
    fond.setAttribute("rx", "22");
    fond.classList.add("fond-constellation");
    svg.appendChild(fond);
  }
  const marge = avecFond ? 0.82 : 0.92;
  const decal = (100 - 100 * marge) / 2;
  const pos = c.etoiles.map(([x, y, m]) => [decal + x * marge, decal + y * marge, m]);
  c.traits.forEach(([i, j]) => {
    const l = document.createElementNS(ns, "line");
    l.setAttribute("x1", pos[i][0]);
    l.setAttribute("y1", pos[i][1]);
    l.setAttribute("x2", pos[j][0]);
    l.setAttribute("y2", pos[j][1]);
    l.classList.add("trait-constellation");
    if (i < allumees && j < allumees) l.classList.add("allume");
    svg.appendChild(l);
  });
  pos.forEach(([x, y, m], k) => {
    const r = Math.max(2.6, 5.6 - m * 0.55) * (k < allumees ? 1.25 : 1);
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = ((-90 + i * 36) * Math.PI) / 180;
      const rr = i % 2 === 0 ? r : r * 0.48;
      pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
    }
    const e = document.createElementNS(ns, "polygon");
    e.setAttribute("points", pts.join(" "));
    e.classList.add("etoile-constellation");
    if (k < allumees) e.classList.add("allumee");
    svg.appendChild(e);
  });
  return svg;
}

// ---------- La carte « Ma soirée douce », en haut du coin douceur ----------
const carteSoiree = document.createElement("article");
carteSoiree.id = "carte-soiree";
carteSoiree.className = "carte carte-soiree";
(function poserLaSoiree() {
  const ecran = document.getElementById("soin");
  const premiere = ecran.querySelector(".bocal-envie");
  if (premiere) premiere.before(carteSoiree);
  else ecran.appendChild(carteSoiree);
})();

function afficherSoiree() {
  const c = constellationDuSoir();
  const faites = etapesFaitesCeSoir();
  const etapes = soin.rituel.etapes.slice(0, MAX_ETAPES_SOIREE);
  const allumees = etapes.filter((e) => faites.includes(e.id)).length;
  const resume = document.getElementById("moi-soin-resume");
  if (resume) resume.textContent = allumees ? `Ce soir : ${c.nom} · ${allumees} / ${c.etoiles.length}` : `Ce soir : ${c.nom}`;
  carteSoiree.replaceChildren();

  const titre = document.createElement("h2");
  titre.textContent = "Ma soirée douce";
  const sous = document.createElement("p");
  sous.className = "sous-titre petit";
  sous.textContent = "Un petit rituel, une étoile à la fois.";
  carteSoiree.append(titre, sous);

  const ciel = document.createElement("div");
  ciel.className = "ciel-soiree";
  ciel.appendChild(dessinerCielDuSoir(c, allumees, 220, false));
  const legende = document.createElement("p");
  legende.className = "legende-soiree";
  legende.textContent = allumees >= c.etoiles.length ? `${c.nom} brille ce soir ✦` : `Ce soir : ${c.nom} · ${allumees} / ${c.etoiles.length}`;
  ciel.appendChild(legende);
  carteSoiree.appendChild(ciel);

  if (etapes.length < MIN_ETAPES_SOIREE) {
    const p = document.createElement("p");
    p.className = "sous-titre petit";
    p.textContent = `Il faut au moins ${MIN_ETAPES_SOIREE} petites étapes pour dessiner une constellation.`;
    carteSoiree.appendChild(p);
  }

  const liste = document.createElement("div");
  liste.className = "etapes-soiree";
  etapes.forEach((etape) => {
    const faite = faites.includes(etape.id);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "etape-soiree" + (faite ? " faite" : "");
    b.setAttribute("aria-pressed", faite);
    const rond = document.createElement("span");
    rond.className = "rond-etape-soiree";
    if (faite) rond.appendChild(creerIcone("star"));
    const texte = document.createElement("span");
    texte.className = "texte-etape-soiree";
    const nom = document.createElement("strong");
    nom.textContent = etape.nom;
    texte.appendChild(nom);
    if (etape.detail) {
      const d = document.createElement("small");
      d.textContent = etape.detail;
      texte.appendChild(d);
    }
    b.append(rond, texte);
    b.addEventListener("click", () => basculerEtapeSoiree(etape));
    liste.appendChild(b);
  });
  carteSoiree.appendChild(liste);

  const boutons = document.createElement("div");
  boutons.className = "boutons-soiree";
  const rituel = document.createElement("button");
  rituel.type = "button";
  rituel.className = "pastille-temps";
  rituel.append(creerIcone("pencil"), " Mon rituel");
  rituel.addEventListener("click", ouvrirMonRituel);
  boutons.appendChild(rituel);
  const difficile = document.createElement("button");
  difficile.type = "button";
  difficile.className = "pastille-temps";
  difficile.textContent = "Journée difficile";
  difficile.addEventListener("click", () => document.getElementById("ouvrir-journee").click());
  boutons.appendChild(difficile);
  if (typeof ouvrirModeCalme === "function") {
    const calme = document.createElement("button");
    calme.type = "button";
    calme.className = "pastille-temps";
    calme.textContent = "Mode calme";
    calme.addEventListener("click", ouvrirModeCalme);
    boutons.appendChild(calme);
  }
  carteSoiree.appendChild(boutons);

  // Ma collection
  if (soin.rituel.collection.length) {
    const etiquette = document.createElement("p");
    etiquette.className = "etiquette";
    const n = soin.rituel.collection.length;
    etiquette.textContent = `Mes constellations · ${n} soir${n > 1 ? "s" : ""}`;
    const rangee = document.createElement("div");
    rangee.className = "collection-soiree";
    // La plus récente d'abord ; chaque constellation une seule fois, avec son nombre de soirs
    const vues = new Map();
    [...soin.rituel.collection].reverse().forEach((x) => vues.set(x.code, (vues.get(x.code) || 0) + 1));
    vues.forEach((fois, code) => {
      const cst = CONSTELLATIONS.find((k) => k.code === code);
      if (!cst) return;
      const tuile = document.createElement("div");
      tuile.className = "tuile-constellation";
      tuile.appendChild(dessinerCielDuSoir(cst, 99, 64, true));
      const nom = document.createElement("small");
      nom.textContent = cst.nom.replace(/^(La |Le |L')/, "") + (fois > 1 ? ` ×${fois}` : "");
      tuile.appendChild(nom);
      rangee.appendChild(tuile);
    });
    carteSoiree.append(etiquette, rangee);
  }
}

function basculerEtapeSoiree(etape) {
  const date = aujourdhuiEnTexte();
  const faites = [...etapesFaitesCeSoir()];
  const i = faites.indexOf(etape.id);
  if (i >= 0) faites.splice(i, 1);
  else faites.push(etape.id);
  soin.rituel.soirs[date] = faites;
  const c = constellationDuSoir(date);
  const etapes = soin.rituel.etapes.slice(0, MAX_ETAPES_SOIREE);
  const complet = etapes.length >= MIN_ETAPES_SOIREE && etapes.every((e) => faites.includes(e.id));
  const dejaRangee = soin.rituel.collection.some((x) => x.date === date);
  if (complet && !dejaRangee) {
    soin.rituel.collection.push({ date, code: c.code });
    montrerPetitMessage(`${c.nom} rejoint ta collection ✦`);
  } else if (!complet && dejaRangee) {
    soin.rituel.collection = soin.rituel.collection.filter((x) => x.date !== date);
  }
  // On ne garde que les 60 derniers soirs (la collection, elle, reste)
  const dates = Object.keys(soin.rituel.soirs).sort();
  dates.slice(0, Math.max(0, dates.length - 60)).forEach((d) => delete soin.rituel.soirs[d]);
  sauvegarderSoin();
  afficherSoiree();
}

// ---------- Mon rituel : choisir ses étapes (3 à 7) ----------
function ouvrirMonRituel() {
  const contenu = document.createElement("div");
  contenu.className = "mon-rituel";
  const dessiner = () => {
    contenu.replaceChildren();
    const aide = document.createElement("p");
    aide.className = "sous-titre petit";
    const n = soin.rituel.etapes.length;
    const famille = CONSTELLATIONS.filter((c) => c.etoiles.length === Math.min(MAX_ETAPES_SOIREE, Math.max(MIN_ETAPES_SOIREE, n)));
    aide.textContent = `${n} étape${n > 1 ? "s" : ""} : ${famille.map((c) => c.nom).join(", ") || "—"}. De ${MIN_ETAPES_SOIREE} à ${MAX_ETAPES_SOIREE} étapes.`;
    contenu.appendChild(aide);
    soin.rituel.etapes.forEach((etape, i) => {
      const ligne = document.createElement("div");
      ligne.className = "ligne-rituel";
      const texte = document.createElement("button");
      texte.type = "button";
      texte.className = "texte-ligne-rituel";
      texte.innerHTML = "";
      const nom = document.createElement("strong");
      nom.textContent = etape.nom;
      texte.appendChild(nom);
      if (etape.detail) {
        const d = document.createElement("small");
        d.textContent = etape.detail;
        texte.appendChild(d);
      }
      texte.addEventListener("click", () => modifierEtapeSoiree(etape, dessiner));
      const monter = document.createElement("button");
      monter.type = "button";
      monter.className = "bouton-supprimer";
      monter.setAttribute("aria-label", `Monter ${etape.nom}`);
      monter.appendChild(creerIcone("chevron-up"));
      monter.disabled = i === 0;
      monter.addEventListener("click", () => {
        const e = soin.rituel.etapes;
        [e[i - 1], e[i]] = [e[i], e[i - 1]];
        sauvegarderSoin();
        dessiner();
        afficherSoiree();
      });
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.className = "bouton-supprimer";
      retirer.setAttribute("aria-label", `Retirer ${etape.nom}`);
      retirer.appendChild(creerIcone("x"));
      retirer.disabled = soin.rituel.etapes.length <= MIN_ETAPES_SOIREE;
      retirer.addEventListener("click", () =>
        agirAvecAnnuler({
          tiroir: soin,
          message: `« ${etape.nom} » retirée du rituel`,
          action: () => {
            soin.rituel.etapes = soin.rituel.etapes.filter((x) => x.id !== etape.id);
          },
          apres: () => {
            sauvegarderSoin();
            dessiner();
            afficherSoiree();
          },
        }),
      );
      ligne.append(texte, monter, retirer);
      contenu.appendChild(ligne);
    });
    if (soin.rituel.etapes.length < MAX_ETAPES_SOIREE) {
      const ajouter = document.createElement("button");
      ajouter.type = "button";
      ajouter.className = "bouton-doux";
      ajouter.textContent = "＋ Une étape";
      ajouter.addEventListener("click", () => modifierEtapeSoiree(null, dessiner));
      contenu.appendChild(ajouter);
    }
  };
  dessiner();
  ouvrirFeuilleLivre("Mon rituel du soir", contenu);
}

function modifierEtapeSoiree(etape, apres) {
  fermerFeuilleLivre();
  ouvrirEdition({
    titre: etape ? "Cette étape" : "Une nouvelle étape",
    champs: [
      { cle: "nom", nom: "L'étape (ex. : une tisane)", valeur: etape ? etape.nom : "" },
      { cle: "detail", nom: "Un petit détail (facultatif)", valeur: etape ? etape.detail || "" : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      if (etape) Object.assign(etape, { nom: v.nom, detail: v.detail });
      else soin.rituel.etapes.push({ id: `r-${nouvelId()}-${Math.random().toString(36).slice(2, 5)}`, nom: v.nom, detail: v.detail });
      sauvegarderSoin();
      afficherSoiree();
      ouvrirMonRituel();
    },
  });
}

// Le résumé dans Moi suit la soirée
const afficherSoinAvantSoiree = afficherSoin;
afficherSoin = function () {
  afficherSoinAvantSoiree();
  afficherSoiree();
};
afficherSoin();
