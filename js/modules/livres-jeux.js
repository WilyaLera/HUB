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
  // Plus d'idées (retour du 8 déc.)
  ["Un manga", (l) => l.categorie === "manga"],
  ["Une BD ou un comic", (l) => l.categorie === "bd"],
  ["Un premier roman", null],
  ["Un livre traduit", null],
  ["Un livre court lu d'une traite", (l) => l.suivi === "pages" && l.total && l.total < 250 && l.lectures.some((x) => x.fin && dureeLecture(x) <= 1)],
  ["Un pavé de plus de 700 pages", (l) => l.suivi === "pages" && l.total > 700],
  ["Une saga de plus de 5 tomes", (l) => l.saga && numeroTome(l.saga.tome) >= 5],
  ["Un tome 2 (ou plus)", (l) => l.saga && numeroTome(l.saga.tome) >= 2],
  ["Une réécriture de conte", genre("fairy", "conte", "retelling")],
  ["Un livre de mythologie", genre("mytholog")],
  ["Un huis clos", null],
  ["Un livre avec une carte au début", null],
  ["Un livre avec un dragon", null],
  ["Un livre qui se passe sur une île", null],
  ["Un livre qui se passe au Japon", null],
  ["Un livre qui se passe dans le Pacifique", null],
  ["Un livre écrit par une femme", null],
  ["Un livre à plusieurs narrateurs", null],
  ["Un livre épistolaire", null],
  ["Un livre jeunesse ou young adult", genre("young adult", "juvenile", "jeunesse", "ya")],
  ["Un livre qui t'a fait rire", null],
  ["Un livre à la couverture rose", null],
  ["Un livre à la couverture verte", null],
  ["Un livre dont tout le monde parle", null],
  ["Un livre de moins de 5 € (ou gratuit)", null],
  ["Un livre acheté en brocante", null],
  ["Le livre d'un·e auteur·ice que tu adores", (l) => !!l.auteur && livres.liste.filter((x) => x.auteur === l.auteur && x.statut === "lu").length >= 3],
  ["Un livre avec un animal", null],
  ["Un livre de cuisine ou de loisir créatif", null],
  ["Un livre lu au lit en une nuit", null],
  ["Un spin-off ou une préquelle", null],
  ["Un livre de ta wishlist", null],
  ["Fake dating", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /fake/i.test(t))],
  ["Found family", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /found family|famille/i.test(t))],
  ["Slow burn", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /slow burn/i.test(t))],
];

// Les bingos thématiques : une banque d'idées par thème (grille 4 × 4, sans case libre)
const THEMES_BINGO = [
  {
    code: "noel", nom: "Noël", emoji: "🎄", desc: "Neige, chocolat chaud et romances de fin d'année",
    banque: [
      ["Un livre de Noël", genre("christmas", "noël", "holiday")],
      ["Une romance de Noël", (l) => genre("romance")(l) && genre("christmas", "noël", "holiday")(l)],
      ["Il neige dans l'histoire", null], ["Un village enneigé", null], ["Un chalet à la montagne", null],
      ["Un calendrier de l'avent", null], ["Un repas de famille", null], ["Un livre offert à Noël", (l) => l.origine === "offert"],
      ["Une couverture rouge", null], ["Une couverture verte", null], ["Un conte de Noël classique", null],
      ["Coincé·e par la neige", null], ["Un bal ou une soirée de gala", null], ["Lu sous un plaid", null],
      ["Lu avec un chocolat chaud", null], ["Un livre court, avant les fêtes", (l) => l.suivi === "pages" && l.total && l.total < 250],
      ["Le Père Noël ou ses lutins", null], ["Un retour dans sa ville natale", null], ["Un nouvel an", null],
      ["Un livre cosy", (l) => genre("cozy", "cosy")(l) || (l.fiche && (l.fiche.humeurs || []).includes("cosy"))],
      ["Lu le 24 ou le 25", (l) => l.lectures.some((x) => x.fin && /-12-2[45]$/.test(x.fin))], ["Un livre audio de Noël", (l) => l.format === "audio" && genre("christmas", "noël", "holiday")(l)],
    ],
  },
  {
    code: "romance", nom: "Romance", emoji: "💗", desc: "Tropes, slow burn et papillons dans le ventre",
    banque: [
      ["Une romance", genre("romance")], ["Romantasy", genre("romantasy", "fantasy romance")],
      ["Enemies to lovers", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /enemies/i.test(t))],
      ["Friends to lovers", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /friends to/i.test(t))],
      ["Fake dating", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /fake/i.test(t))],
      ["Slow burn", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /slow burn/i.test(t))],
      ["Second chance", null], ["Grumpy x sunshine", null], ["Un seul lit", null], ["Mariage arrangé", null],
      ["Romance au bureau", null], ["Romance sportive", null], ["Romance historique", genre("historical")],
      ["Un couple de plus de 40 ans", null], ["Romance queer", null], ["Un triangle amoureux", null],
      ["Une romance en audio", (l) => l.format === "audio" && genre("romance")(l)], ["Une romance en VO", (l) => l.langue === "Anglais" && genre("romance")(l)],
      ["Un baiser sous la pluie", null], ["Un HEA qui fait pleurer", (l) => l.fiche && !!l.fiche.pleurer], ["Coup de cœur romance", (l) => l.fiche && l.fiche.coeur && genre("romance")(l)],
      ["Romance de vacances", null], ["Romance épicée 🌶", null],
    ],
  },
  {
    code: "halloween", nom: "Halloween", emoji: "🎃", desc: "Frissons, sorcières et maisons hantées",
    banque: [
      ["Horreur", genre("horror", "horreur")], ["Un thriller", genre("thriller")], ["Une sorcière", null], ["Un vampire", null],
      ["Une maison hantée", null], ["Un fantôme", null], ["Un loup-garou", null], ["Un cimetière", null],
      ["Un livre à la couverture noire", null], ["Une couverture orange", null], ["Un tueur en série", null], ["Une secte", null],
      ["Un livre gothique", genre("gothic")], ["Un classique de l'horreur", null], ["Une petite ville qui cache un secret", null],
      ["Lu à la lueur d'une bougie", null], ["Un livre qui fait vraiment peur", null], ["Un livre audio qui fait peur", (l) => l.format === "audio" && genre("horror", "horreur", "thriller")(l)],
      ["Une malédiction", null], ["Un cozy mystery", (l) => genre("cozy", "cosy")(l) && genre("mystery", "polar")(l)], ["Dark academia", genre("dark academia")],
      ["Lu le 31 octobre", (l) => l.lectures.some((x) => x.fin && x.fin.endsWith("-10-31"))],
    ],
  },
  {
    code: "hardcore", nom: "Hardcore", emoji: "🔥", desc: "Pour les lectrices qui aiment souffrir un peu",
    banque: [
      ["Un pavé de plus de 800 pages", (l) => l.suivi === "pages" && l.total > 800], ["Un livre audio de plus de 25 h", (l) => l.format === "audio" && l.suivi === "minutes" && l.total > 1500],
      ["Un classique de plus de 100 ans", null], ["Un livre en VO difficile", (l) => l.langue === "Anglais"], ["Toute une saga dans le mois", null],
      ["Un livre qui t'a brisé le cœur", (l) => l.fiche && !!l.fiche.pleurer], ["Un dark romance", genre("dark romance")], ["Un livre aux trigger warnings nombreux", null],
      ["Un essai ou une biographie", genre("non-fiction", "nonfiction", "essai", "biograph")], ["Un livre de philosophie", genre("philosoph")],
      ["Un roman de plus de 50 ans", (l) => l.parution && Number(l.parution.slice(0, 4)) <= Number(aujourdhuiEnTexte().slice(0, 4)) - 50],
      ["Le livre abandonné… repris et fini", null], ["Un livre de ta pile depuis plus d'un an", null], ["Une saga de plus de 7 tomes", (l) => l.saga && numeroTome(l.saga.tome) >= 7],
      ["Un livre à la fin tragique", null], ["Un livre lu en moins de 2 jours, plus de 500 pages", (l) => l.suivi === "pages" && l.total > 500 && l.lectures.some((x) => x.fin && dureeLecture(x) <= 2)],
      ["Un genre que tu évites", null], ["Un livre sans romance", null], ["Un auteur·ice mort·e il y a plus d'un siècle", null],
      ["Une relecture d'un livre détesté", null], ["Une poésie ou une pièce de théâtre", null], ["Un livre de SF exigeante", genre("science", "sci-fi")],
    ],
  },
  {
    code: "fantasy", nom: "Fantasy", emoji: "🐉", desc: "Dragons, magie et cartes au début du livre",
    banque: [
      ["Fantasy", genre("fantasy", "fantasie")], ["Romantasy", genre("romantasy", "fantasy romance")], ["Un dragon", null], ["Une carte au début", null],
      ["Une école de magie", null], ["Un tome 1 de saga", (l) => l.saga && numeroTome(l.saga.tome) === 1], ["Un dernier tome", null], ["Des fae", null],
      ["Une prophétie", null], ["Une quête", null], ["Un méchant qu'on aime", null], ["Un système de magie original", null],
      ["Une fantasy asiatique", null], ["Une fantasy urbaine", genre("urban fantasy")], ["Un pavé de fantasy", (l) => genre("fantasy")(l) && l.suivi === "pages" && l.total > 600],
      ["Une cozy fantasy", (l) => genre("fantasy")(l) && (genre("cozy", "cosy")(l) || (l.fiche && (l.fiche.humeurs || []).includes("cosy")))], ["Un retelling de mythe", genre("mytholog", "retelling")],
      ["Une héroïne guerrière", null], ["Un livre avec un glossaire", null], ["Fantasy en audio", (l) => l.format === "audio" && genre("fantasy")(l)], ["Une fantasy française", (l) => l.langue === "Français" && genre("fantasy")(l)],
    ],
  },
  {
    code: "cosy", nom: "Cosy", emoji: "☕", desc: "Doudou, thé chaud et histoires réconfortantes",
    banque: [
      ["Un livre cosy", (l) => genre("cozy", "cosy")(l) || (l.fiche && (l.fiche.humeurs || []).includes("cosy"))], ["Une librairie ou un café", null], ["Un chat", null],
      ["Un cozy mystery", (l) => genre("cozy", "cosy")(l) && genre("mystery", "polar")(l)], ["Une cozy fantasy", (l) => genre("fantasy")(l) && genre("cozy", "cosy")(l)],
      ["Une petite ville", null], ["De la cuisine ou de la pâtisserie", null], ["Found family", (l) => l.fiche && (l.fiche.tropes || []).some((t) => /found family|famille/i.test(t))],
      ["Un livre court et doux", (l) => l.suivi === "pages" && l.total && l.total < 250], ["Une relecture doudou", (l) => nombreDeLectures(l) > 1], ["Un jardin", null],
      ["Lu un dimanche matin", null], ["Un livre qui fait du bien", null], ["Une couverture illustrée", null], ["Un livre feel-good", genre("feel")],
      ["Un livre en audio pendant le ménage", (l) => l.format === "audio"], ["Lu dans le bain", null], ["Un tricot ou du crochet dans l'histoire", null],
      ["Un roman japonais doux", null], ["Coup de cœur", (l) => l.fiche && l.fiche.coeur],
    ],
  },
  {
    code: "ete", nom: "Été", emoji: "🌺", desc: "Plage, voyages et lectures au soleil",
    banque: [
      ["Lu à la plage", null], ["Un livre qui se passe sur une île", null], ["Un road trip", null], ["Une romance de vacances", null],
      ["Un livre qui se passe en Italie", null], ["Un livre qui se passe au Japon", null], ["Un thriller de vacances", genre("thriller")], ["Une couverture bleue", null],
      ["Une couverture jaune", null], ["Un livre lu en un jour", (l) => l.lectures.some((x) => x.fin && !x.abandonPage && dureeLecture(x) <= 1)], ["Un livre audio en voiture", (l) => l.format === "audio"],
      ["Un livre emprunté", (l) => l.origine === "emprunte" || l.origine === "biblio"], ["Un livre de voyage", null], ["Un camp de vacances", null], ["La mer ou l'océan", null],
      ["Un festival", null], ["Un livre pas cher en poche", null], ["Lu au soleil", null], ["Un livre avec un coucher de soleil sur la couverture", null], ["Un livre qui sent l'été", null],
    ],
  },
  {
    code: "manga", nom: "Manga & BD", emoji: "📚", desc: "Tomes, cases et bulles",
    banque: [
      ["Un manga", (l) => l.categorie === "manga"], ["Une BD ou un comic", (l) => l.categorie === "bd"], ["Un tome 1 de manga", (l) => l.categorie === "manga" && l.saga && numeroTome(l.saga.tome) === 1],
      ["Un shōjo", null], ["Un shōnen", null], ["Un seinen", null], ["Un josei", null], ["Un one-shot", (l) => !l.saga && (l.categorie === "manga" || l.categorie === "bd")],
      ["Un manga fini (série complète)", null], ["Un webtoon", null], ["Un roman graphique", null], ["Une BD franco-belge", null],
      ["Un manga adapté en anime", null], ["Un manga de sport", null], ["Un manga cosy", null], ["Un manga qui fait pleurer", (l) => l.categorie === "manga" && l.fiche && !!l.fiche.pleurer],
      ["5 tomes d'une même série", null], ["Un comic de super-héros", null], ["Une BD jeunesse", null], ["Un manga d'horreur", (l) => l.categorie === "manga" && genre("horror", "horreur")(l)],
    ],
  },
];
// Le bingo du mois : une grille 3 × 3, avec des idées faisables en un mois
const BANQUE_BINGO_MOIS = [
  ["Un livre de ma pile du mois", (l) => !!l.etaitPileMois], ["Un livre commencé ce mois-ci", null], ["Finir un livre en cours depuis longtemps", null],
  ["Lire 30 minutes un matin", null], ["Un livre court", (l) => l.suivi === "pages" && l.total && l.total < 250], ["Un livre audio", (l) => l.format === "audio"],
  ["Une relecture", (l) => nombreDeLectures(l) > 1], ["Un tome suivant", (l) => l.saga && numeroTome(l.saga.tome) >= 2], ["Un livre offert ou emprunté", (l) => ["offert", "emprunte", "biblio"].includes(l.origine)],
  ["Un coup de cœur", (l) => l.fiche && l.fiche.coeur], ["Un livre en VO", (l) => l.langue === "Anglais"], ["Un genre que tu lis peu", null],
  ["Le plus vieux de ta pile", null], ["Un manga ou une BD", (l) => l.categorie === "manga" || l.categorie === "bd"], ["Lu en un jour", (l) => l.lectures.some((x) => x.fin && !x.abandonPage && dureeLecture(x) <= 1)],
  ["Un livre conseillé", null], ["Une romance", genre("romance")], ["Fantasy", genre("fantasy", "fantasie")], ["Un polar ou un thriller", genre("thriller", "mystery", "polar", "crime")],
  ["Un livre cosy", (l) => genre("cozy", "cosy")(l) || (l.fiche && (l.fiche.humeurs || []).includes("cosy"))], ["Une non-fiction", genre("non-fiction", "nonfiction", "essai", "biograph")],
];

// Une case cochée : avec un livre de la bibliothèque (son id), ou juste un titre écrit (« titre:… »)
function titreCocheBingo(valeur) {
  if (typeof valeur === "string" && valeur.startsWith("titre:")) return valeur.slice(6);
  const livre = trouverLivre(valeur);
  return livre ? livre.titre : "";
}

function testBingo(texte) {
  const banques = [BANQUE_BINGO, BANQUE_BINGO_MOIS, ...THEMES_BINGO.map((t) => t.banque)];
  for (const banque of banques) {
    const trouve = banque.find(([t]) => t === texte);
    if (trouve && trouve[1]) return trouve[1];
  }
  return null;
}

function anneeBingo() {
  return aujourdhuiEnTexte().slice(0, 4);
}
const moisBingo = () => aujourdhuiEnTexte().slice(0, 7);
const cleBingoMois = () => `mois-${moisBingo()}`;
const cleBingoTheme = (code) => `theme-${code}-${anneeBingo()}`;

// Le bingo ouvert : l'année (par défaut), le mois, ou un thème
let bingoOuvert = "";
const cleBingoOuvert = () => bingoOuvert || anneeBingo();

// Ce qu'on sait d'un bingo d'après sa clé
function sorteBingo(cle) {
  if (cle.startsWith("mois-")) {
    const date = texteEnDate(`${cle.slice(5)}-01`);
    return { sorte: "mois", taille: 3, periode: cle.slice(5), nom: `Bingo de ${date.toLocaleDateString("fr-FR", { month: "long" })}`, court: majuscule(date.toLocaleDateString("fr-FR", { month: "long" })), banque: BANQUE_BINGO_MOIS };
  }
  if (cle.startsWith("theme-")) {
    const [, code, annee] = cle.split("-");
    const theme = THEMES_BINGO.find((t) => t.code === code) || THEMES_BINGO[0];
    return { sorte: "theme", taille: 4, periode: annee, nom: `Bingo ${theme.nom} ${annee}`, court: `${theme.emoji} ${theme.nom}`, banque: theme.banque, theme };
  }
  return { sorte: "annee", taille: 5, periode: cle, nom: `Bingo ${cle}`, court: `Mon année ${cle}`, banque: BANQUE_BINGO };
}
const caseLibreBingo = (taille) => (taille % 2 ? Math.floor((taille * taille) / 2) : -1);

function grilleSurprise(cle) {
  const { taille, banque } = sorteBingo(cle || anneeBingo());
  const libre = caseLibreBingo(taille);
  const melange = banque.map(([t]) => t).sort(() => Math.random() - 0.5).slice(0, taille * taille - (libre >= 0 ? 1 : 0));
  if (libre >= 0) melange.splice(libre, 0, "★");
  return melange;
}

function grilleBingo(cle) {
  const c = cle || cleBingoOuvert();
  if (!livres.bingo[c]) livres.bingo[c] = { cases: grilleSurprise(c), coches: {}, validee: false };
  const g = livres.bingo[c];
  g.cle = c;
  g.taille = sorteBingo(c).taille;
  return g;
}

// Les bingos en cours : l'année, le mois s'il est commencé, les thèmes de l'année
function bingosEnCours() {
  const annee = anneeBingo();
  return Object.keys(livres.bingo).filter((cle) => cle === annee || cle === cleBingoMois() || (cle.startsWith("theme-") && cle.endsWith(`-${annee}`)));
}

// Toutes les lignes possibles d'une grille (rangées, colonnes, diagonales)
function lignesPossiblesBingo(taille) {
  const t = taille || 5;
  const r = [...Array(t).keys()];
  const lignes = [];
  r.forEach((y) => lignes.push(r.map((x) => y * t + x)));
  r.forEach((x) => lignes.push(r.map((y) => y * t + x)));
  lignes.push(r.map((i) => i * t + i), r.map((i) => i * t + (t - 1 - i)));
  return lignes;
}

// Les cases qu'un livre fini pourrait cocher (libres, et que l'appli sait vérifier)
// (une case par livre et par grille ; sans clé : dans tous les bingos en cours)
function casesPourLeLivre(livre, cle) {
  if (!livres.reglages.bingo) return [];
  const cles = cle ? [cle] : bingosEnCours();
  if (!cles.length) cles.push(anneeBingo());
  return cles.flatMap((c) => {
    const g = grilleBingo(c);
    if (Object.values(g.coches).includes(livre.id)) return [];
    return g.cases
      .map((texte, i) => ({ texte, i, cle: c, nomBingo: sorteBingo(c).court }))
      .filter(({ texte, i }) => texte !== "★" && !g.coches[i] && testBingo(texte) && testBingo(texte)(livre));
  });
}

function lignesBingo(g) {
  const coche = (i) => g.cases[i] === "★" || g.coches[i] !== undefined;
  return lignesPossiblesBingo(g.taille || 5).filter((l) => l.every(coche));
}

function afficherBingo(zone) {
  // Le bingo ouvert n'existe plus (mois passé, thème retiré) : retour à l'année
  if (bingoOuvert && !livres.bingo[bingoOuvert] && !bingoOuvert.startsWith("mois-")) bingoOuvert = "";
  if (bingoOuvert && bingoOuvert.startsWith("mois-") && bingoOuvert !== cleBingoMois()) bingoOuvert = "";
  const g = grilleBingo();
  const infos = sorteBingo(g.cle);
  const nb = Object.keys(g.coches).length;
  const total = g.cases.filter((t) => t !== "★").length;
  const lignes = lignesBingo(g);
  document.getElementById("livres-liste-titre").textContent = infos.nom;
  document.getElementById("livres-liste-resume").textContent = `${nb} / ${total} cases${lignes.length ? ` · ${lignes.length} ligne${lignes.length > 1 ? "s" : ""} ✦` : ""}`;

  // Choisir son bingo : l'année, le mois, ses thèmes
  const choixBingos = document.createElement("div");
  choixBingos.classList.add("choix", "choix-bingos");
  const ouvrir = (cle) => {
    bingoOuvert = cle === anneeBingo() ? "" : cle;
    grilleBingo(cle);
    sauvegarderLivres();
    rafraichirLivres();
  };
  const cles = [anneeBingo(), cleBingoMois(), ...bingosEnCours().filter((c) => c.startsWith("theme-"))];
  cles.forEach((c) => choixBingos.appendChild(creerPastilleChoix(sorteBingo(c).court, c === g.cle, () => ouvrir(c))));
  choixBingos.appendChild(creerPastilleChoix("＋ Un bingo à thème", false, choisirThemeBingo));
  zone.appendChild(choixBingos);
  if (infos.theme) {
    const p = document.createElement("p");
    p.classList.add("sous-titre", "petit");
    p.textContent = infos.theme.desc;
    zone.appendChild(p);
  }

  const enLigne = new Set(lignes.flat());
  const grille = document.createElement("div");
  grille.classList.add("grille-bingo", `taille-${g.taille}`);
  grille.style.gridTemplateColumns = `repeat(${g.taille}, minmax(0, 1fr))`;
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
  t.textContent = infos.sorte === "annee" ? `Ma grille ${infos.periode}` : infos.nom;
  detail.appendChild(t);
  const prochaine = (() => {
    const coche = (i) => g.cases[i] === "★" || g.coches[i] !== undefined;
    const manque = Math.min(99, ...lignesPossiblesBingo(g.taille).map((l) => l.filter((i) => !coche(i)).length).filter((n) => n > 0));
    return manque === 1 ? "plus qu'une case" : manque < 99 ? `encore ${manque} cases` : "tout est rempli ✦";
  })();
  [["Cases cochées", `${nb} / ${total}`], ["Lignes", lignes.length ? `${lignes.length} ✦` : "0"], ["Prochaine ligne", prochaine]].forEach(([a, v]) => {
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
        g.cases = grilleSurprise(g.cle);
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
  aide.textContent = "Touche une case pour la changer ou la cocher. Quand tu finis un livre, l'appli te propose les cases qu'il coche (une seule par livre et par bingo).";
  zone.appendChild(aide);
  if (infos.sorte === "theme") {
    const retirer = creerBoutonLivre("Retirer ce bingo", false, () =>
      agirAvecAnnuler({
        tiroir: livres,
        message: `${infos.nom} retiré`,
        action: () => {
          delete livres.bingo[g.cle];
          bingoOuvert = "";
          sauvegarderLivres();
        },
        apres: rafraichirLivres,
      }),
    );
    retirer.classList.add("retirer-bingo");
    zone.appendChild(retirer);
  }
}

// Les bingos à thème : Noël, romance, Halloween, hardcore…
function choisirThemeBingo() {
  const contenu = document.createElement("div");
  contenu.classList.add("themes-bingo");
  THEMES_BINGO.forEach((theme) => {
    const cle = cleBingoTheme(theme.code);
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("theme-bingo");
    const emoji = document.createElement("span");
    emoji.classList.add("emoji-theme-bingo");
    emoji.textContent = theme.emoji;
    const texte = document.createElement("span");
    const fort = document.createElement("strong");
    fort.textContent = theme.nom;
    const sous = document.createElement("small");
    sous.textContent = livres.bingo[cle] ? "déjà commencé ✦" : theme.desc;
    texte.append(fort, sous);
    b.append(emoji, texte);
    b.addEventListener("click", () => {
      grilleBingo(cle);
      bingoOuvert = cle;
      sauvegarderLivres();
      fermerFeuilleLivre();
      rafraichirLivres();
    });
    contenu.appendChild(b);
  });
  ouvrirFeuilleLivre("Un bingo à thème", contenu);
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
    const infos = sorteBingo(g.cle);
    const annee = infos.periode;
    const texteAnnee = infos.sorte === "mois" ? `en ${infos.court.toLowerCase()}` : `en ${annee}`;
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
    e.textContent = `La cocher avec un livre lu ${texteAnnee}`;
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
        vide.textContent = q ? "Aucun livre lu ne correspond. Tu peux écrire son titre ci-dessous ✦" : `Aucun livre lu ${texteAnnee} pour l'instant : cherche-le, ou écris son titre.`;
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
        const libres = sorteBingo(g.cle).banque.map(([t]) => t).filter((t) => !g.cases.includes(t));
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
  // Les idées de ce bingo d'abord, puis toutes les autres
  [...new Set([...sorteBingo(g.cle).banque, ...BANQUE_BINGO].map(([t]) => t))]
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
