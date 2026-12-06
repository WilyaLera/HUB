// =====================================================
// Bouger : ma semaine en étoiles
//   Pour (re)commencer en douceur : chaque fois que je bouge, une étoile.
//   Une promenade avec le chien compte. Dix minutes comptent. Rien ne se remet à zéro.
//   1. le tiroir « bouger »  2. la page  3. la feuille « J'ai bougé »
//   (la feuille commune et les petits boutons viennent de livres.js)
// =====================================================

// seances : [{ id, date: "AAAA-MM-JJ", activite, duree (minutes), note }]
// objectif : nombre de fois par semaine (doux)
let bouger = charger("bouger", { seances: [], objectif: 3 });
if (!Array.isArray(bouger.seances)) bouger.seances = [];
if (!bouger.objectif) bouger.objectif = 3;

function sauvegarderBouger() {
  sauvegarder("bouger", bouger);
}

function nomAnimal() {
  if (typeof famille === "undefined" || !famille.animaux || !famille.animaux.length) return "";
  const chien = famille.animaux.find((a) => /chien|dog/i.test(`${a.espece || ""} ${a.type || ""}`)) || famille.animaux[0];
  return chien.nom || "";
}

function activitesBouger() {
  const animal = nomAnimal();
  return [
    ["promenade", "dog", animal ? `Promenade avec ${animal}` : "Promenade du chien"],
    ["marche", "footprints", "Marche"],
    ["maison", "house", "Séance à la maison"],
    ["epee", "sword", "Épée"],
    ["velo", "bike", "Vélo"],
    ["etirements", "flower-2", "Étirements"],
    ["autre", "sparkles", "Autre"],
  ];
}

function nomActivite(code) {
  const a = activitesBouger().find(([c]) => c === code);
  return a ? a[2] : code;
}

// (lundiDe vient de agenda-vues.js)
function joursBougesSemaine(lundi = lundiDe(aujourdhuiEnTexte())) {
  const jours = new Set();
  bouger.seances.forEach((s) => s.date >= lundi && s.date <= ajouterJours(lundi, 6) && jours.add(s.date));
  return jours;
}

// ---------- 2. La page ----------

function afficherBouger() {
  const page = document.getElementById("bouger-page");
  if (!page) return;
  afficherResumeBouger();
  page.replaceChildren();
  const auj = aujourdhuiEnTexte();
  const lundi = lundiDe(auj);
  const jours = joursBougesSemaine(lundi);
  const n = jours.size;
  document.getElementById("bouger-resume").textContent = n >= bouger.objectif ? "Ta semaine est déjà belle ✦" : "Dix minutes, ça compte déjà";

  // Ma semaine
  const carte = document.createElement("article");
  carte.classList.add("carte", "semaine-bouger");
  const haut = document.createElement("div");
  haut.classList.add("haut-semaine-bouger");
  const titre = document.createElement("h2");
  titre.textContent = "Ma semaine";
  const compte = document.createElement("span");
  compte.classList.add("compte-bouger");
  compte.textContent = `${n} / ${bouger.objectif}${n >= bouger.objectif ? " ✦" : ""}`;
  haut.append(titre, compte);
  const rangee = document.createElement("div");
  rangee.classList.add("jours-bouger");
  ["L", "M", "M", "J", "V", "S", "D"].forEach((lettre, i) => {
    const date = ajouterJours(lundi, i);
    const jour = document.createElement("span");
    jour.classList.add("jour-bouger");
    jour.classList.toggle("bouge", jours.has(date));
    jour.classList.toggle("aujourdhui", date === auj);
    jour.classList.toggle("futur", date > auj);
    const l = document.createElement("span");
    l.textContent = lettre;
    const rond = document.createElement("span");
    rond.classList.add("rond-bouger");
    if (jours.has(date)) rond.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>`;
    jour.setAttribute("aria-label", `${texteEnDate(date).toLocaleDateString("fr-FR", { weekday: "long" })}${jours.has(date) ? " : j'ai bougé" : ""}`);
    jour.append(l, rond);
    rangee.appendChild(jour);
  });
  const phrase = document.createElement("p");
  phrase.classList.add("sous-titre", "petit");
  const reste = bouger.objectif - n;
  phrase.textContent =
    n === 0 ? "Une petite promenade, et la première étoile s'allume." : reste > 0 ? `Encore ${reste} fois pour ton objectif doux. Sans pression.` : "Objectif atteint. Tout ce qui vient en plus, c'est du bonus ✦";
  const objectif = document.createElement("button");
  objectif.type = "button";
  objectif.classList.add("lien", "petit");
  objectif.textContent = `Mon objectif doux : ${bouger.objectif} fois par semaine ✎`;
  objectif.addEventListener("click", () =>
    ouvrirEdition({
      titre: "Mon objectif doux",
      champs: [{ cle: "objectif", nom: "Combien de fois par semaine ?", type: "select", valeur: String(bouger.objectif), options: [1, 2, 3, 4, 5, 6, 7].map((x) => [String(x), `${x} fois`]) }],
      enregistrer: (v) => {
        bouger.objectif = Number(v.objectif) || 3;
        sauvegarderBouger();
        afficherBouger();
      },
    }),
  );
  carte.append(haut, rangee, phrase, objectif);
  page.appendChild(carte);

  const bouton = creerBoutonLivre("J'ai bougé ✦", true, () => ouvrirJaiBouge());
  bouton.classList.add("bouton-large", "bouton-jai-bouge");
  page.appendChild(bouton);

  // Ce mois-ci
  const mois = auj.slice(0, 7);
  const duMois = bouger.seances.filter((s) => s.date.startsWith(mois));
  if (duMois.length) {
    const joursMois = new Set(duMois.map((s) => s.date)).size;
    const minutes = duMois.reduce((t, s) => t + (s.duree || 0), 0);
    const p = document.createElement("p");
    p.classList.add("bilan-bouger");
    p.textContent = `Ce mois-ci : ${joursMois} jour${joursMois > 1 ? "s" : ""} · ${texteMinutes(minutes)} en tout`;
    page.appendChild(p);
  }

  // Les dernières fois
  const recentes = [...bouger.seances].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 8);
  if (recentes.length) {
    const t = document.createElement("div");
    t.classList.add("titre-section-atelier");
    const h = document.createElement("h2");
    h.textContent = "Les dernières fois";
    t.appendChild(h);
    page.appendChild(t);
    const liste = document.createElement("article");
    liste.classList.add("carte", "liste-bouger");
    recentes.forEach((s) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-bouger");
      const icone = activitesBouger().find(([c]) => c === s.activite);
      const pastille = document.createElement("span");
      pastille.classList.add("pastille-bouger");
      pastille.appendChild(creerIcone(icone ? icone[1] : "sparkles"));
      const texte = document.createElement("button");
      texte.type = "button";
      texte.classList.add("ligne-module-texte", "texte-bouger");
      const fort = document.createElement("strong");
      fort.textContent = nomActivite(s.activite);
      const sous = document.createElement("span");
      sous.classList.add("sous-titre", "petit");
      const d = texteEnDate(s.date);
      sous.textContent = [s.date === auj ? "Aujourd'hui" : majuscule(d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })), s.duree ? texteMinutes(s.duree) : "", s.note].filter(Boolean).join(" · ");
      texte.append(fort, sous);
      texte.addEventListener("click", () => ouvrirJaiBouge(s.id));
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", "Retirer");
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () =>
        agirAvecAnnuler({ tiroir: bouger, message: "Retiré", action: () => (bouger.seances = bouger.seances.filter((x) => x.id !== s.id)), apres: () => (sauvegarderBouger(), afficherBouger()) }),
      );
      ligne.append(pastille, texte, retirer);
      liste.appendChild(ligne);
    });
    page.appendChild(liste);
  }
  if (window.lucide) lucide.createIcons();
}

function afficherResumeBouger() {
  const resume = document.getElementById("moi-bouger-resume");
  if (!resume) return;
  const n = joursBougesSemaine().size;
  resume.textContent = n ? `Cette semaine : ${n} / ${bouger.objectif} ✦` : "Ma semaine en étoiles, dix minutes comptent";
}

// ---------- 3. J'ai bougé ----------

function ouvrirJaiBouge(idSeance) {
  const existante = idSeance ? bouger.seances.find((s) => s.id === idSeance) : null;
  const derniere = bouger.seances.length ? bouger.seances[bouger.seances.length - 1] : null;
  const etat = existante ? { ...existante } : { activite: derniere ? derniere.activite : "promenade", duree: 20, date: aujourdhuiEnTexte(), note: "" };
  const contenu = document.createElement("div");
  contenu.classList.add("jai-bouge");
  const dessiner = () => {
    contenu.replaceChildren();
    const e1 = document.createElement("p");
    e1.classList.add("etiquette");
    e1.textContent = "Quoi ?";
    const c1 = document.createElement("div");
    c1.classList.add("choix");
    activitesBouger().forEach(([code, , nom]) => c1.appendChild(creerPastilleChoix(nom, etat.activite === code, () => ((etat.activite = code), dessiner()))));
    if (typeof choisirAutresActivites === "function") c1.appendChild(creerPastilleChoix("＋ D'autres sports", false, () => choisirAutresActivites(() => ouvrirJaiBouge(idSeance))));
    const e2 = document.createElement("p");
    e2.classList.add("etiquette");
    e2.textContent = "Combien de temps ?";
    const c2 = document.createElement("div");
    c2.classList.add("choix");
    [5, 10, 20, 30, 45, 60, 90].forEach((m) => c2.appendChild(creerPastilleChoix(texteMinutes(m), etat.duree === m, () => ((etat.duree = m), dessiner()))));
    const e3 = document.createElement("p");
    e3.classList.add("etiquette");
    e3.textContent = "Quand ?";
    const c3 = document.createElement("div");
    c3.classList.add("choix");
    const auj = aujourdhuiEnTexte();
    [[auj, "Aujourd'hui"], [ajouterJours(auj, -1), "Hier"], [ajouterJours(auj, -2), "Avant-hier"]].forEach(([d, nom]) =>
      c3.appendChild(creerPastilleChoix(nom, etat.date === d, () => ((etat.date = d), dessiner()))),
    );
    if (![auj, ajouterJours(auj, -1), ajouterJours(auj, -2)].includes(etat.date)) c3.appendChild(creerPastilleChoix(formaterDate(etat.date, false), true, () => {}));
    const note = document.createElement("input");
    note.classList.add("champ-note");
    note.placeholder = "Un petit mot ? (facultatif)";
    note.maxLength = 80;
    note.value = etat.note || "";
    note.addEventListener("input", () => (etat.note = note.value));
    const ok = creerBoutonLivre(existante ? "C'est modifié ✦" : "Une étoile de plus ✦", true, () => {
      if (existante) Object.assign(existante, etat, { note: etat.note.trim() });
      else bouger.seances.push({ id: nouvelId(), activite: etat.activite, duree: etat.duree, date: etat.date, note: (etat.note || "").trim() });
      sauvegarderBouger();
      fermerFeuilleLivre();
      afficherBouger();
      const n = joursBougesSemaine().size;
      montrerPetitMessage(existante ? "C'est modifié ✦" : n === bouger.objectif ? "Objectif doux atteint ✦" : "Bravo, une étoile de plus ✦");
    });
    ok.classList.add("bouton-large");
    contenu.append(e1, c1, e2, c2, e3, c3, note, ok);
  };
  dessiner();
  ouvrirFeuilleLivre(existante ? "Modifier" : "J'ai bougé ✦", contenu);
}

afficherResumeBouger();
