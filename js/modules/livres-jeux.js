// =====================================================
// Mes livres : sagas, collections, jeux et cimetière
//   1. les sagas en cours
//   2. les collections (proposées + les miennes, et deux automatiques)
//   3. la roulette (tirer le prochain livre dans la pile)
//   4. le bingo (une grille surprise par an, une case par livre)
//   5. le cimetière des abandons (et sa fiche « Ci-gît… »)
//   6. les précommandes (date de sortie, agenda au choix)
// =====================================================

if (!Array.isArray(livres.collections)) {
  livres.collections = [
    { id: "biblio", nom: "Ma bibliothèque" },
    { id: "kindle", nom: "Liseuse" },
    { id: "emprunte", nom: "Empruntés" },
    { id: "offert", nom: "Offerts" },
    { id: "saison", nom: "Lectures de saison" },
  ];
}
if (!livres.bingo) livres.bingo = {};
livres.collections.forEach((c) => c.id === "kindle" && c.nom === "Kindle" && (c.nom = "Liseuse"));
if (typeof livres.reglages.cimetiere !== "boolean") livres.reglages.cimetiere = true;
if (typeof livres.reglages.bingo !== "boolean") livres.reglages.bingo = true;

// ---------- 1. Les sagas en cours ----------

function sagasDeLaBibliotheque() {
  const sagas = {};
  livres.liste.forEach((l) => {
    if (!l.saga || !l.saga.nom) return;
    (sagas[l.saga.nom] = sagas[l.saga.nom] || []).push(l);
  });
  return Object.entries(sagas).map(([nom, tomes]) => {
    tomes.sort((a, b) => (numeroTome(a.saga.tome) || 0) - (numeroTome(b.saga.tome) || 0));
    const lus = tomes.filter((t) => t.statut === "lu").length;
    const enCours = tomes.some((t) => t.statut === "encours" || t.statut === "pause");
    const prochain = tomes.find((t) => t.statut === "pile" || t.statut === "preco");
    return { nom, tomes, lus, enCours, prochain };
  });
}

// En cours : au moins un tome lu ou commencé, et pas tous lus (ou un tome qui attend)
function sagasEnCours() {
  return sagasDeLaBibliotheque()
    .filter((s) => (s.lus || s.enCours) && (s.lus < s.tomes.length || s.prochain))
    .sort((a, b) => b.enCours - a.enCours || b.lus - a.lus);
}

function afficherListeSagas(zone) {
  const sagas = sagasEnCours();
  document.getElementById("livres-liste-resume").textContent = sagas.length ? `${sagas.length} saga${sagas.length > 1 ? "s" : ""} commencée${sagas.length > 1 ? "s" : ""}` : "";
  if (!sagas.length) {
    zone.appendChild(carteVideLivres("Aucune saga en cours. Indique la saga d'un livre dans sa fiche ⓘ."));
    return;
  }
  sagas.forEach((s) => {
    const carte = document.createElement("article");
    carte.classList.add("carte", "carte-saga");
    const titre = document.createElement("strong");
    titre.textContent = s.nom;
    const detail = document.createElement("p");
    detail.classList.add("sous-titre", "petit");
    detail.textContent = `${s.lus} lu${s.lus > 1 ? "s" : ""} sur ${s.tomes.length} dans ta bibliothèque`;
    const rangee = document.createElement("div");
    rangee.classList.add("couvertures-saga");
    s.tomes.forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("tome-saga");
      b.classList.toggle("lu", l.statut === "lu");
      b.classList.toggle("actuel", l.statut === "encours");
      b.setAttribute("aria-label", `Tome ${texteTome(l.saga.tome)} : ${l.titre}`);
      b.appendChild(creerCouverture(l, "mini"));
      b.addEventListener("click", () => ouvrirFicheLecture(l.id));
      rangee.appendChild(b);
    });
    carte.append(titre, detail, rangee);
    if (s.prochain && !s.enCours) {
      carte.appendChild(
        creerBoutonLivre(`Commencer le tome ${s.prochain.saga.tome || "suivant"}`, true, () => {
          commencerLivre(s.prochain);
          rafraichirLivres();
          montrerPetitMessage("Bonne lecture ✦");
        }),
      );
    }
    zone.appendChild(carte);
  });
}

function carteVideLivres(texte) {
  const vide = document.createElement("article");
  vide.classList.add("carte");
  vide.appendChild(creerMessageVide(texte));
  return vide;
}

// ---------- 2. Les collections ----------

const COLLECTIONS_AUTO = [
  { id: "coeurs", nom: "Coups de cœur", auto: (l) => l.fiche && l.fiche.coeur },
  { id: "relire", nom: "À relire", auto: (l) => l.fiche && l.fiche.relire === "oui" },
];

function livresDeLaCollection(id) {
  const auto = COLLECTIONS_AUTO.find((c) => c.id === id);
  return livres.liste.filter((l) => (auto ? auto.auto(l) : (l.collections || []).includes(id)));
}

function afficherListeCollections(zone) {
  document.getElementById("livres-liste-resume").textContent = "Pour regrouper tes livres comme tu veux";
  const carte = document.createElement("article");
  carte.classList.add("carte", "listes-livres");
  [...COLLECTIONS_AUTO, ...livres.collections].forEach((c) => {
    const n = livresDeLaCollection(c.id).length;
    const ligne = document.createElement("button");
    ligne.type = "button";
    ligne.classList.add("ligne-liste-livres");
    const texte = document.createElement("span");
    texte.classList.add("ligne-module-texte");
    const fort = document.createElement("strong");
    fort.textContent = c.nom;
    const sous = document.createElement("span");
    sous.classList.add("sous-titre", "petit");
    sous.textContent = `${n} livre${n > 1 ? "s" : ""}${c.auto ? " · se remplit tout seul" : ""}`;
    texte.append(fort, sous);
    ligne.append(texte, creerIcone("chevron-right"));
    ligne.addEventListener("click", () => ouvrirListeLivres(`collection:${c.id}`));
    carte.appendChild(ligne);
  });
  zone.appendChild(carte);
  const ajouter = creerBoutonLivre("＋ Une collection", false, () =>
    ouvrirEdition({
      titre: "Une nouvelle collection",
      champs: [{ cle: "nom", nom: "Son nom", valeur: "" }],
      enregistrer: (v) => {
        if (!v.nom) return;
        livres.collections.push({ id: `c${nouvelId()}`, nom: v.nom });
        rafraichirLivres();
      },
    }),
  );
  ajouter.classList.add("bouton-ajout-liste-livres");
  zone.appendChild(ajouter);
}

// Dans la fiche ⓘ : les collections d'un livre, à cocher
function creerChoixCollections(livre) {
  const zone = document.createElement("div");
  zone.classList.add("collections-livre");
  const e = document.createElement("p");
  e.classList.add("etiquette");
  e.textContent = "Mes collections";
  const choix = document.createElement("div");
  choix.classList.add("choix");
  const dessiner = () => {
    choix.replaceChildren();
    if (!livre.collections) livre.collections = [];
    livres.collections.forEach((c) =>
      choix.appendChild(
        creerPastilleChoix(c.nom, livre.collections.includes(c.id), () => {
          livre.collections = livre.collections.includes(c.id) ? livre.collections.filter((x) => x !== c.id) : [...livre.collections, c.id];
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
  };
  dessiner();
  zone.append(e, choix);
  return zone;
}

// ---------- 3. La roulette ----------

const FILTRES_ROULETTE = [
  ["mois", "Pile du mois", (l) => l.pileMois === moisEnCours()],
  ["tout", "Toute ma pile", () => true],
  ["audio", "Audio", (l) => l.format === "audio"],
  ["court", "< 300 p.", (l) => l.suivi === "pages" && l.total && l.total < 300],
  ["vo", "VO", (l) => l.langue === "Anglais"],
];

function ouvrirRoulette() {
  const pile = livres.liste.filter((l) => l.statut === "pile");
  const etat = { filtres: new Set([pile.some((l) => l.pileMois === moisEnCours()) ? "mois" : "tout"]), choisi: null, angle: 0 };
  const contenu = document.createElement("div");
  contenu.classList.add("roulette");
  const candidats = () =>
    pile.filter((l) => [...etat.filtres].every((code) => (FILTRES_ROULETTE.find((f) => f[0] === code) || [0, 0, () => true])[2](l)));
  const dessiner = () => {
    contenu.replaceChildren();
    const choix = document.createElement("div");
    choix.classList.add("choix");
    FILTRES_ROULETTE.forEach(([code, nom]) =>
      choix.appendChild(
        creerPastilleChoix(nom, etat.filtres.has(code), () => {
          if (code === "mois" || code === "tout") {
            etat.filtres.delete("mois");
            etat.filtres.delete("tout");
            etat.filtres.add(code);
          } else if (etat.filtres.has(code)) etat.filtres.delete(code);
          else etat.filtres.add(code);
          etat.choisi = null;
          dessiner();
        }),
      ),
    );
    contenu.appendChild(choix);
    const liste = candidats();
    const roue = document.createElement("div");
    roue.classList.add("roue-roulette");
    roue.innerHTML = dessinRoue(liste);
    const disque = roue.querySelector(".disque-roue");
    disque.style.transform = `rotate(${etat.angle}deg)`;
    contenu.appendChild(roue);
    const resultat = document.createElement("div");
    resultat.classList.add("resultat-roulette");
    contenu.appendChild(resultat);
    const montrer = () => {
      resultat.replaceChildren();
      if (!etat.choisi) {
        resultat.appendChild(
          liste.length
            ? creerBoutonLivre(`Tourner ✦ (${liste.length} livre${liste.length > 1 ? "s" : ""})`, true, tourner)
            : creerMessageVide("Aucun livre de ta pile ne correspond à ces filtres."),
        );
        return;
      }
      const carte = document.createElement("div");
      carte.classList.add("carte-resultat-roulette");
      carte.appendChild(creerCouverture(etat.choisi, "petite"));
      const t = document.createElement("span");
      t.classList.add("carte-livre-texte");
      const e = document.createElement("span");
      e.classList.add("etiquette");
      e.textContent = "La roulette a choisi";
      const s = document.createElement("strong");
      s.textContent = etat.choisi.titre;
      const a = document.createElement("span");
      a.classList.add("sous-titre", "petit");
      a.textContent = [etat.choisi.auteur, etat.choisi.saga && etat.choisi.saga.nom ? `${etat.choisi.saga.nom}, tome ${etat.choisi.saga.tome}` : "", etat.choisi.total && etat.choisi.suivi === "pages" ? `${etat.choisi.total} p.` : ""].filter(Boolean).join(" · ");
      t.append(e, s, a);
      carte.appendChild(t);
      const boutons = document.createElement("div");
      boutons.classList.add("boutons-livre");
      boutons.append(
        creerBoutonLivre("↻ Encore", false, tourner),
        creerBoutonLivre("Je le commence", true, () => {
          commencerLivre(etat.choisi);
          fermerFeuilleLivre();
          rafraichirLivres();
          montrerPetitMessage("Bonne lecture ✦");
        }),
      );
      resultat.append(carte, boutons);
    };
    function tourner() {
      const index = Math.floor(Math.random() * liste.length);
      etat.choisi = liste[index];
      const secteurs = Math.min(liste.length, 8);
      const part = 360 / secteurs;
      const cible = (index % secteurs) * part + part / 2;
      etat.angle += 360 * 4 + ((360 - cible - (etat.angle % 360)) % 360 + 360) % 360;
      const calme = document.documentElement.hasAttribute("data-calme");
      disque.style.transition = calme ? "none" : "transform 2.4s cubic-bezier(0.17, 0.67, 0.2, 1)";
      disque.style.transform = `rotate(${etat.angle}deg)`;
      resultat.replaceChildren();
      setTimeout(montrer, calme ? 0 : 2450);
    }
    montrer();
  };
  dessiner();
  ouvrirFeuilleLivre("La roulette", contenu, "feuille-roulette");
}

// La roue : jusqu'à 8 parts, aux couleurs des couvertures
function dessinRoue(liste) {
  const n = Math.max(1, Math.min(liste.length, 8));
  const couleurs = ["#9b8fe0", "#f2b8a8", "#8fc5a6", "#9fb4ee", "#f4c95d", "#f4a7c2", "#cdbdf5", "#f6b69a"];
  let parts = "";
  for (let i = 0; i < n; i++) {
    const a0 = ((i * 360) / n - 90) * (Math.PI / 180);
    const a1 = (((i + 1) * 360) / n - 90) * (Math.PI / 180);
    const grand = 360 / n > 180 ? 1 : 0;
    parts += n === 1
      ? `<circle cx="120" cy="120" r="110" fill="${couleurs[0]}"/>`
      : `<path d="M120 120L${120 + 110 * Math.cos(a0)} ${120 + 110 * Math.sin(a0)}A110 110 0 ${grand} 1 ${120 + 110 * Math.cos(a1)} ${120 + 110 * Math.sin(a1)}z" fill="${couleurs[i]}" stroke="#fff" stroke-width="3"/>`;
  }
  return `<svg viewBox="0 0 240 256" aria-hidden="true"><path d="M108 0h24l-12 20z" fill="var(--texte)"/><g transform="translate(0 16)"><g class="disque-roue" style="transform-origin: 120px 120px">${parts}</g><circle cx="120" cy="120" r="20" fill="var(--carte)" stroke="var(--texte)" stroke-width="3"/><path transform="translate(109 109) scale(0.92)" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="var(--or)"/></g></svg>`;
}

// ---------- 4. Le bingo ----------
// livres.bingo[annee] = { cases: [25 textes], coches: { index: idLivre } }

const genre = (...mots) => (l) => (l.genres || []).some((g) => mots.some((m) => g.toLowerCase().includes(m)));
const BANQUE_BINGO = [
  ["Plus de 500 pages", (l) => l.suivi === "pages" && l.total > 500],
  ["Moins de 200 pages", (l) => l.suivi === "pages" && l.total && l.total < 200],
  ["En audio", (l) => l.format === "audio"],
  ["En VO anglais", (l) => l.langue === "Anglais"],
  ["En VF", (l) => l.langue === "Français"],
  ["Un tome 1", (l) => l.saga && numeroTome(l.saga.tome) === 1],
  ["Un one-shot", (l) => !l.saga],
  ["Finir une saga", null],
  ["Lu en un jour", (l) => l.lectures.some((x) => x.fin && !x.abandonPage && dureeLecture(x) <= 1)],
  ["Une relecture", (l) => nombreDeLectures(l) > 1],
  ["Coup de cœur", (l) => l.fiche && l.fiche.coeur],
  ["5 étoiles", (l) => l.fiche && l.fiche.etoiles === 5],
  ["Le plus ancien de ma pile", null],
  ["Un livre offert", (l) => l.origine === "offert"],
  ["Un livre emprunté", (l) => l.origine === "emprunte" || l.origine === "biblio"],
  ["De ma pile du mois", (l) => !!l.etaitPileMois],
  ["Sorti cette année", (l) => (l.parution || "").startsWith(aujourdhuiEnTexte().slice(0, 4))],
  ["Fantasy", genre("fantasy", "fantasie")],
  ["Romantasy", genre("romantasy", "fantasy romance")],
  ["Un polar ou un thriller", genre("thriller", "mystery", "polar", "crime")],
  ["Science-fiction", genre("science", "sci-fi", "sf")],
  ["Une romance", genre("romance")],
  ["Horreur", genre("horror", "horreur")],
  ["Non-fiction", genre("non-fiction", "nonfiction", "essai", "biograph")],
  ["Nouvel·le auteur·ice", (l) => !livres.liste.some((x) => x !== l && x.auteur && x.auteur === l.auteur && x.lectures.some((y) => y.fin && y.fin < (lectureEnCours(l) || {}).fin))],
  ["M'a fait pleurer", (l) => l.fiche && !!l.fiche.pleurer],
  ["Fin inattendue", null],
  ["Conseillé par une amie", null],
  ["Auteur·ice calédonien·ne", null],
  ["Un classique", null],
  ["Couverture bleue", null],
  ["Un livre de Noël", genre("christmas", "noël", "holiday")],
  ["Lu en été", null],
  ["Un livre cosy", (l) => genre("cozy", "cosy")(l) || (l.fiche && (l.fiche.humeurs || []).includes("cosy"))],
  ["Enemies to lovers", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /enemies/i.test(t))],
  ["Un livre de plus de 10 ans", (l) => l.parution && Number(l.parution.slice(0, 4)) <= Number(aujourdhuiEnTexte().slice(0, 4)) - 10],
  ["Un auteur·ice jamais lu·e en VO", null],
  ["Une novella", (l) => l.suivi === "pages" && l.total && l.total < 150],
  ["Un livre adapté à l'écran", null],
  ["Lu avec quelqu'un", null],
  ["Un titre en un mot", (l) => l.titre && !l.titre.trim().includes(" ")],
  ["Un livre audio de plus de 15 h", (l) => l.format === "audio" && l.suivi === "minutes" && l.total > 900],
  ["Un livre papier", (l) => l.format === "papier"],
  ["Une couverture illustrée", null],
  ["Un livre d'un genre jamais lu", null],
];

// Une case cochée : avec un livre de la bibliothèque (son id), ou juste un titre écrit (« titre:… »)
function titreCocheBingo(valeur) {
  if (typeof valeur === "string" && valeur.startsWith("titre:")) return valeur.slice(6);
  const livre = trouverLivre(valeur);
  return livre ? livre.titre : "";
}

function testBingo(texte) {
  const trouve = BANQUE_BINGO.find(([t]) => t === texte);
  return trouve ? trouve[1] : null;
}

function anneeBingo() {
  return aujourdhuiEnTexte().slice(0, 4);
}

function grilleSurprise() {
  const melange = BANQUE_BINGO.map(([t]) => t).sort(() => Math.random() - 0.5).slice(0, 24);
  melange.splice(12, 0, "★");
  return melange;
}

function grilleBingo() {
  const annee = anneeBingo();
  if (!livres.bingo[annee]) livres.bingo[annee] = { cases: grilleSurprise(), coches: {}, validee: false };
  return livres.bingo[annee];
}

// Les cases qu'un livre fini pourrait cocher (libres, et que l'appli sait vérifier)
function casesPourLeLivre(livre) {
  if (!livres.reglages.bingo) return [];
  const g = grilleBingo();
  if (Object.values(g.coches).includes(livre.id)) return [];
  return g.cases
    .map((texte, i) => ({ texte, i }))
    .filter(({ texte, i }) => texte !== "★" && !g.coches[i] && testBingo(texte) && testBingo(texte)(livre));
}

function lignesBingo(g) {
  const coche = (i) => i === 12 || g.coches[i] !== undefined;
  const lignes = [];
  for (let r = 0; r < 5; r++) lignes.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
  for (let c = 0; c < 5; c++) lignes.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
  lignes.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
  return lignes.filter((l) => l.every(coche));
}

function afficherBingo(zone) {
  const g = grilleBingo();
  const nb = Object.keys(g.coches).length;
  const lignes = lignesBingo(g);
  document.getElementById("livres-liste-resume").textContent = `${anneeBingo()} · ${nb} case${nb > 1 ? "s" : ""}${lignes.length ? ` · ${lignes.length} ligne${lignes.length > 1 ? "s" : ""} ✦` : ""}`;
  const enLigne = new Set(lignes.flat());
  const grille = document.createElement("div");
  grille.classList.add("grille-bingo");
  g.cases.forEach((texte, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("case-bingo");
    if (texte === "★") {
      b.classList.add("case-libre");
      b.textContent = "case libre";
      b.disabled = true;
    } else {
      b.textContent = texte;
      const livre = g.coches[i] !== undefined ? trouverLivre(g.coches[i]) : null;
      if (g.coches[i] !== undefined) {
        b.classList.add("cochee");
        const avec = titreCocheBingo(g.coches[i]);
        b.setAttribute("aria-label", `${texte} : coché${avec ? ` avec ${avec}` : ""}`);
      }
      if (enLigne.has(i)) b.classList.add("en-ligne");
      b.addEventListener("click", () => ouvrirCaseBingo(i));
    }
    grille.appendChild(b);
  });
  // Sur ordinateur : la grille à sa taille, et le détail à côté (caché sur téléphone)
  const miseEnPage = document.createElement("div");
  miseEnPage.classList.add("bingo-mise-en-page");
  const detail = document.createElement("div");
  detail.classList.add("carte", "detail-bingo");
  const t = document.createElement("h2");
  t.textContent = `Ma grille ${anneeBingo()}`;
  detail.appendChild(t);
  const prochaine = (() => {
    const coche = (i) => g.cases[i] === "★" || g.coches[i] !== undefined;
    const toutes = [];
    for (let r = 0; r < 5; r++) toutes.push([0, 1, 2, 3, 4].map((c) => r * 5 + c));
    for (let c = 0; c < 5; c++) toutes.push([0, 1, 2, 3, 4].map((r) => r * 5 + c));
    toutes.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
    const manque = Math.min(99, ...toutes.map((l) => l.filter((i) => !coche(i)).length).filter((n) => n > 0));
    return manque === 1 ? "plus qu'une case" : manque < 99 ? `encore ${manque} cases` : "tout est rempli ✦";
  })();
  [["Cases cochées", `${nb} / 24`], ["Lignes", lignes.length ? `${lignes.length} ✦` : "0"], ["Prochaine ligne", prochaine]].forEach(([a, v]) => {
    const ligne = document.createElement("p");
    ligne.classList.add("chiffre-bingo");
    const fort = document.createElement("b");
    fort.textContent = v;
    ligne.append(a, fort);
    detail.appendChild(ligne);
  });
  const cochees = Object.entries(g.coches).filter(([i]) => g.cases[i] !== "★");
  if (cochees.length) {
    const e = document.createElement("p");
    e.classList.add("etiquette");
    e.textContent = "Cochées avec";
    detail.appendChild(e);
    cochees.forEach(([i, id]) => {
      const livre = trouverLivre(id);
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("ligne-cochee-bingo");
      if (livre) b.appendChild(creerCouverture(livre, "mini"));
      const texte = document.createElement("span");
      const fort = document.createElement("strong");
      fort.textContent = g.cases[i];
      const sous = document.createElement("span");
      sous.classList.add("sous-titre", "petit");
      sous.textContent = titreCocheBingo(id);
      texte.append(fort, sous);
      b.appendChild(texte);
      b.addEventListener("click", () => ouvrirCaseBingo(Number(i)));
      detail.appendChild(b);
    });
  }
  miseEnPage.append(grille, detail);
  zone.appendChild(miseEnPage);
  if (!g.validee) {
    const boutons = document.createElement("div");
    boutons.classList.add("boutons-livre");
    boutons.append(
      creerBoutonLivre("↻ Tout relancer", false, () => {
        g.cases = grilleSurprise();
        g.coches = {};
        rafraichirLivres();
      }),
      creerBoutonLivre("C'est ma grille ✦", true, () => {
        g.validee = true;
        rafraichirLivres();
        montrerPetitMessage("Bon bingo ✦");
      }),
    );
    zone.appendChild(boutons);
  }
  const aide = document.createElement("p");
  aide.classList.add("sous-titre", "petit");
  aide.textContent = "Touche une case pour la changer ou la cocher. Quand tu finis un livre, l'appli te propose les cases qu'il coche (une seule par livre).";
  zone.appendChild(aide);
}

function ouvrirCaseBingo(i) {
  const g = grilleBingo();
  const texte = g.cases[i];
  const contenu = document.createElement("div");
  const titre = document.createElement("p");
  titre.classList.add("titre-auteur-livre");
  const fort = document.createElement("strong");
  fort.textContent = texte;
  titre.appendChild(fort);
  contenu.appendChild(titre);
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-feuille-livre");
  if (g.coches[i] !== undefined) {
    const livre = trouverLivre(g.coches[i]);
    const avec = titreCocheBingo(g.coches[i]);
    if (avec) {
      const p = document.createElement("p");
      p.classList.add("sous-titre", "centre");
      p.textContent = `Cochée avec ${avec}`;
      contenu.appendChild(p);
    }
    if (livre) boutons.appendChild(creerBoutonLivre("Voir le livre", false, () => (fermerFeuilleLivre(), ouvrirFicheLecture(livre.id))));
    boutons.appendChild(
      creerBoutonLivre("Décocher", false, () => {
        delete g.coches[i];
        fermerFeuilleLivre();
        rafraichirLivres();
      }),
    );
  } else {
    // Cocher avec un livre lu : ceux de l'année d'abord, une recherche pour tous les autres
    const annee = anneeBingo();
    const utilises = new Set(Object.values(g.coches));
    const test = testBingo(texte);
    const luEn = (l) => l.lectures.some((x) => x.fin && x.fin.startsWith(annee));
    const tousLesLus = livres.liste.filter((l) => l.statut === "lu" && !utilises.has(l.id));
    const cocherAvec = (valeur) => {
      g.coches[i] = valeur;
      fermerFeuilleLivre();
      rafraichirLivres();
      montrerPetitMessage(lignesBingo(g).length ? "Bingo ! Une ligne ✦" : "Cochée ✦");
    };
    const e = document.createElement("p");
    e.classList.add("etiquette");
    e.textContent = `La cocher avec un livre lu en ${annee}`;
    const recherche = document.createElement("input");
    recherche.type = "search";
    recherche.classList.add("champ-note", "recherche-bingo");
    recherche.placeholder = "Chercher un titre, un·e auteur·ice…";
    recherche.setAttribute("aria-label", "Chercher un livre lu");
    const choix = document.createElement("div");
    choix.classList.add("choix", "choix-bingo");
    const sansAccent = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const dessinerChoix = () => {
      choix.replaceChildren();
      const q = sansAccent(recherche.value.trim());
      const liste = tousLesLus
        .filter((l) => (q ? sansAccent(`${l.titre} ${l.auteur || ""} ${l.saga ? l.saga.nom : ""}`).includes(q) : luEn(l)))
        // ceux de l'année, puis ceux qui collent au défi, puis l'ordre alphabétique
        .sort((a, b) => Number(luEn(b)) - Number(luEn(a)) || (test && test(b) ? 1 : 0) - (test && test(a) ? 1 : 0) || a.titre.localeCompare(b.titre))
        .slice(0, q ? 30 : 60);
      liste.forEach((l) => {
        const annees = l.lectures.filter((x) => x.fin).map((x) => x.fin.slice(0, 4));
        const nom = luEn(l) ? l.titre : `${l.titre}${annees.length ? ` (${annees[annees.length - 1]})` : ""}`;
        choix.appendChild(creerPastilleChoix(nom, test && test(l), () => cocherAvec(l.id)));
      });
      if (!liste.length) {
        const vide = document.createElement("p");
        vide.classList.add("sous-titre", "petit");
        vide.textContent = q ? "Aucun livre lu ne correspond. Tu peux écrire son titre ci-dessous ✦" : `Aucun livre lu en ${annee} pour l'instant : cherche-le, ou écris son titre.`;
        choix.appendChild(vide);
      }
    };
    recherche.addEventListener("input", dessinerChoix);
    dessinerChoix();
    const libre = creerBoutonLivre("＋ Écrire un titre", false, () =>
      ouvrirEdition({
        titre: "Cocher avec un livre",
        champs: [{ cle: "titre", nom: "Le titre du livre", valeur: recherche.value.trim() }],
        enregistrer: (v) => v.titre && cocherAvec(`titre:${v.titre}`),
      }),
    );
    libre.classList.add("bouton-titre-bingo");
    contenu.append(e, recherche, choix, libre);
    boutons.append(
      creerBoutonLivre("↻ Relancer cette case", false, () => {
        const libres = BANQUE_BINGO.map(([t]) => t).filter((t) => !g.cases.includes(t));
        g.cases[i] = libres[Math.floor(Math.random() * libres.length)] || texte;
        fermerFeuilleLivre();
        rafraichirLivres();
      }),
      creerBoutonLivre("Choisir dans la banque", false, () => choisirDansLaBanque(i)),
      creerBoutonLivre("Écrire la mienne", false, () =>
        ouvrirEdition({
          titre: "Mon défi",
          champs: [{ cle: "texte", nom: "Le défi", valeur: "" }],
          enregistrer: (v) => {
            if (!v.texte) return;
            g.cases[i] = v.texte;
            fermerFeuilleLivre();
            rafraichirLivres();
          },
        }),
      ),
    );
  }
  contenu.appendChild(boutons);
  ouvrirFeuilleLivre("Une case du bingo", contenu);
}

function choisirDansLaBanque(i) {
  const g = grilleBingo();
  const contenu = document.createElement("div");
  const choix = document.createElement("div");
  choix.classList.add("choix");
  BANQUE_BINGO.map(([t]) => t)
    .filter((t) => !g.cases.includes(t))
    .forEach((t) =>
      choix.appendChild(
        creerPastilleChoix(t, false, () => {
          g.cases[i] = t;
          fermerFeuilleLivre();
          rafraichirLivres();
        }),
      ),
    );
  contenu.appendChild(choix);
  ouvrirFeuilleLivre("La banque de défis", contenu);
}

// ---------- 5. Le cimetière des abandons ----------

const CAUSES_ABANDON = ["Trop lent", "Ennuyeux", "Gênant", "Les personnages", "L'écriture", "La romance m'a agacée", "Pas accroché", "Pas le bon moment", "Autre"];

function afficherCimetiere(zone) {
  const abandons = livres.liste.filter((l) => l.statut === "abandon");
  const nuit = document.createElement("div");
  nuit.classList.add("nuit-cimetiere");
  const phrase = document.createElement("p");
  phrase.classList.add("phrase-cimetiere");
  phrase.textContent = "Tous les livres ne sont pas faits pour être finis ♡";
  nuit.appendChild(phrase);
  if (!abandons.length) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "centre");
    p.textContent = "Personne ne repose ici pour l'instant.";
    nuit.appendChild(p);
  }
  const champ = document.createElement("div");
  champ.classList.add("champ-tombes");
  abandons
    .sort((a, b) => ((lectureEnCours(b) || {}).fin || "").localeCompare((lectureEnCours(a) || {}).fin || ""))
    .forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.classList.add("tombe-livre");
      b.setAttribute("aria-label", `Ci-gît ${l.titre}`);
      const lecture = lectureEnCours(l) || {};
      const fissure = [...l.titre].length % 2 === 0;
      b.innerHTML = `<svg viewBox="0 0 74 85" aria-hidden="true"><path d="M8 84V26C8 10 20 3 37 3s29 7 29 23v58" class="pierre"/>${fissure ? '<path d="M17 60l6 6-3 7" class="fissure"/>' : ""}<path d="M2 84c4-6 6-2 8-6 2 4 4 0 6 5 3-5 5-1 8-4M50 84c3-6 5-1 7-5 2 4 4 0 6 4 3-5 5-1 9 1" class="herbe"/>${l.cimetiere && l.cimetiere.revivre === "oui" ? '<circle cx="60" cy="76" r="4" fill="#F4A7C2"/>' : ""}</svg>`;
      const t = document.createElement("span");
      t.classList.add("nom-tombe");
      t.textContent = l.titre;
      const p = document.createElement("span");
      p.classList.add("page-tombe");
      p.textContent = lecture.abandonPage && lecture.abandonPage !== "?" ? (/^\d+$/.test(String(lecture.abandonPage)) ? `p. ${lecture.abandonPage}` : lecture.abandonPage) : "";
      b.append(t, p);
      b.addEventListener("click", () => ouvrirCiGit(l.id));
      champ.appendChild(b);
    });
  nuit.appendChild(champ);
  zone.appendChild(nuit);
}

function ouvrirCiGit(id) {
  const livre = trouverLivre(id);
  if (!livre) return;
  if (!livre.cimetiere) livre.cimetiere = { causes: [], derniers: "", revivre: "", etoiles: 0 };
  const c = livre.cimetiere;
  const lecture = lectureEnCours(livre) || {};
  const contenu = document.createElement("div");
  contenu.classList.add("ci-git");
  const dessiner = () => {
    contenu.replaceChildren();
    const haut = document.createElement("div");
    haut.classList.add("haut-ci-git");
    const ci = document.createElement("span");
    ci.classList.add("mot-ci-git");
    ci.textContent = "Ci-gît…";
    const t = document.createElement("strong");
    t.textContent = livre.titre;
    const p = document.createElement("span");
    p.classList.add("sous-titre", "petit");
    const page = lecture.abandonPage && lecture.abandonPage !== "?" ? (/^\d+$/.test(String(lecture.abandonPage)) ? `abandonné p. ${lecture.abandonPage}` : `laissé à ${lecture.abandonPage}`) : "page d'abandon ?";
    p.textContent = page;
    p.addEventListener("click", () =>
      ouvrirEdition({
        titre: "Abandonné à la page…",
        champs: [{ cle: "page", nom: "Page (ou épisode, %…)", valeur: lecture.abandonPage === "?" ? "" : lecture.abandonPage || "" }],
        enregistrer: (v) => {
          lecture.abandonPage = v.page || "?";
          sauvegarderLivres();
          dessiner();
        },
      }),
    );
    haut.append(ci, t, p);
    contenu.appendChild(haut);
    const e1 = document.createElement("p");
    e1.classList.add("etiquette");
    e1.textContent = "Cause du décès";
    const causes = document.createElement("div");
    causes.classList.add("choix");
    CAUSES_ABANDON.forEach((cause) =>
      causes.appendChild(
        creerPastilleChoix(cause, c.causes.includes(cause), () => {
          c.causes = c.causes.includes(cause) ? c.causes.filter((x) => x !== cause) : [...c.causes, cause];
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
    const e2 = document.createElement("p");
    e2.classList.add("etiquette");
    e2.textContent = "Ses derniers mots";
    const derniers = document.createElement("textarea");
    derniers.classList.add("champ-note", "texte-fiche");
    derniers.rows = 2;
    derniers.placeholder = "« La dernière phrase lue… »";
    derniers.value = c.derniers || "";
    derniers.addEventListener("input", () => {
      c.derniers = derniers.value;
      sauvegarderFicheBientot();
    });
    const e3 = document.createElement("p");
    e3.classList.add("etiquette");
    e3.textContent = "Je le ressusciterai un jour ?";
    const revivre = document.createElement("div");
    revivre.classList.add("choix", "choix-revivre");
    [["oui", "Oui"], ["non", "Non"], ["peutetre", "Peut-être"]].forEach(([code, nom]) =>
      revivre.appendChild(
        creerPastilleChoix(nom, c.revivre === code, () => {
          c.revivre = c.revivre === code ? "" : code;
          sauvegarderLivres();
          dessiner();
        }),
      ),
    );
    const e4 = document.createElement("p");
    e4.classList.add("etiquette");
    e4.textContent = "Note de la pierre tombale";
    const etoiles = creerEtoilesLivre(c.etoiles || 0, (v) => {
      c.etoiles = v;
      sauvegarderLivres();
      dessiner();
    }, 24);
    contenu.append(e1, causes, e2, derniers, e3, revivre, e4, etoiles);
    const boutons = document.createElement("div");
    boutons.classList.add("boutons-livre");
    boutons.append(
      creerBoutonLivre("Le ressusciter", false, () => {
        fermerFeuilleLivre();
        reprendreLivre(livre.id);
      }),
      creerBoutonLivre("Repose en paix ♡", true, () => {
        fermerFeuilleLivre();
        rafraichirLivres();
      }),
    );
    contenu.appendChild(boutons);
  };
  dessiner();
  ouvrirFeuilleLivre("", contenu, "feuille-ci-git");
}

// ---------- 6. Les précommandes ----------

// Le jour de la sortie, le livre passe tout seul dans la pile
function sortirLesPrecommandes() {
  const auj = aujourdhuiEnTexte();
  let change = false;
  livres.liste.forEach((l) => {
    if (l.statut === "preco" && l.dateSortie && l.dateSortie <= auj) {
      l.statut = "pile";
      if (l.precoPileMois) l.pileMois = moisEnCours();
      change = true;
    }
  });
  if (change) sauvegarderLivres();
}

// Le petit formulaire « Précommandé » (dans l'ajout d'un livre)
function demanderPrecommande(livre, quandCestPret) {
  const contenu = document.createElement("div");
  contenu.classList.add("precommande");
  const haut = document.createElement("div");
  haut.classList.add("entete-marque-page");
  haut.appendChild(creerCouverture(livre, "moyenne"));
  const nom = document.createElement("p");
  nom.classList.add("titre-auteur-livre");
  const b = document.createElement("strong");
  b.textContent = livre.titre;
  nom.appendChild(b);
  haut.appendChild(nom);
  const date = document.createElement("label");
  date.classList.add("champ");
  date.append("Date de sortie");
  const champDate = document.createElement("input");
  champDate.type = "date";
  champDate.classList.add("champ-note");
  champDate.value = /^\d{4}-\d{2}-\d{2}$/.test(livre.parution) && livre.parution > aujourdhuiEnTexte() ? livre.parution : "";
  date.appendChild(champDate);
  const lieu = document.createElement("label");
  lieu.classList.add("champ");
  lieu.append("Commandé chez");
  const champLieu = document.createElement("input");
  champLieu.classList.add("champ-note");
  champLieu.placeholder = "Fnac, librairie, Audible…";
  lieu.appendChild(champLieu);
  const ligneAgenda = document.createElement("label");
  ligneAgenda.classList.add("ligne-interrupteur");
  ligneAgenda.innerHTML = `<span class="ligne-module-texte"><strong>Ajouter à l'agenda</strong><span class="sous-titre petit">Un petit rappel le jour de la sortie</span></span>`;
  const agendaOui = document.createElement("input");
  agendaOui.type = "checkbox";
  agendaOui.classList.add("interrupteur");
  agendaOui.checked = true;
  ligneAgenda.appendChild(agendaOui);
  const ligneMois = document.createElement("label");
  ligneMois.classList.add("ligne-interrupteur");
  ligneMois.innerHTML = `<span class="ligne-module-texte"><strong>Le jour J, dans ma pile du mois</strong><span class="sous-titre petit">Sinon, il rejoint simplement ta pile</span></span>`;
  const moisOui = document.createElement("input");
  moisOui.type = "checkbox";
  moisOui.classList.add("interrupteur");
  ligneMois.appendChild(moisOui);
  const ok = creerBoutonLivre("C'est noté ✦", true, () => {
    livre.statut = "preco";
    livre.dateSortie = champDate.value;
    livre.lieuCommande = champLieu.value.trim();
    livre.precoPileMois = moisOui.checked;
    if (agendaOui.checked && champDate.value && typeof agenda !== "undefined") {
      const id = nouvelId();
      agenda.elements.push({ id, type: "evenement", titre: `📚 Sortie : ${livre.titre}`, date: champDate.value, heure: "", categorie: "perso", recurrence: "", finRepetition: "", faitLes: [] });
      livre.agendaId = id;
      sauvegarderAgenda();
      if (typeof rafraichirAgenda === "function") rafraichirAgenda();
    }
    quandCestPret();
  });
  ok.classList.add("bouton-large");
  contenu.append(haut, date, lieu, ligneAgenda, ligneMois, ok);
  ouvrirFeuilleLivre("Précommandé ✦", contenu);
}

sortirLesPrecommandes();
