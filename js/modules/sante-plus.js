// =====================================================
// Ma santé, en plus (maquette BougerSante.dc.html, validée le 6 déc.)
//   Deux suivis activables (ou non) : Mon cycle et Migraines.
//   Tout reste dans le tiroir « sante » : personnel, jamais partagé dans le foyer.
//
//   sante.options    = { cycle: true, migraines: true }
//   sante.cycle      = { periodes: [{ id, debut, fin }], jours: { "AAAA-MM-JJ": { flux, douleur (0-5), douleurs: [], symptomes: [], note } },
//                        fertile: false, symptomesPerso: [] }
//   sante.migraines  = [{ id, date, heure, intensite (1-5), causes: [], douleurs: [], symptomes: [], duree, aide, note }]
//   Les prévisions sont des moyennes de tes cycles notés, pas un avis médical.
// =====================================================

if (!sante.options) sante.options = { cycle: true, migraines: true };
if (!sante.cycle || typeof sante.cycle !== "object") sante.cycle = {};
if (!Array.isArray(sante.cycle.periodes)) sante.cycle.periodes = [];
if (!sante.cycle.jours || typeof sante.cycle.jours !== "object") sante.cycle.jours = {};
if (!Array.isArray(sante.cycle.symptomesPerso)) sante.cycle.symptomesPerso = [];
if (!Array.isArray(sante.migraines)) sante.migraines = [];
if (!Array.isArray(sante.causesPerso)) sante.causesPerso = [];

const DOULEURS_CYCLE = ["Ventre, crampes", "Bas du dos", "Seins", "Tête", "Jambes", "Ovaires"];
const SYMPTOMES_CYCLE = ["Fatigue", "Ballonnée", "Humeur basse", "Irritable", "Anxieuse", "Acné", "Nausées", "Fringales", "Insomnie", "Peau sensible"];
const FLUX_CYCLE = [
  ["leger", "Léger"],
  ["moyen", "Moyen"],
  ["abondant", "Abondant"],
];
const CAUSES_MIGRAINE = ["Écrans", "Sommeil", "Stress", "Règles", "Météo", "Repas sauté", "Pas assez bu", "Bruit", "Odeurs", "Alcool", "Lumière forte"];
const DOULEURS_MIGRAINE = ["Qui tape (pulsatile)", "En étau, pression", "D'un seul côté", "Derrière les yeux", "Front, tempes", "Nuque"];
const SYMPTOMES_MIGRAINE = ["Nausées", "Gênée par la lumière", "Gênée par le bruit", "Aura visuelle", "Vertiges", "Fatigue"];
const NOMS_INTENSITE = ["", "Légère", "Gênante", "Forte", "Très forte", "Insupportable"];

let ongletSante = "rdv";

const optionSante = (code) => sante.options[code] !== false;
const joursEntre = (a, b) => Math.round((texteEnDate(b) - texteEnDate(a)) / 86400000);

// ---------- Le cycle : les calculs ----------
function periodesTriees() {
  return [...sante.cycle.periodes].filter((p) => p && p.debut).sort((a, b) => a.debut.localeCompare(b.debut));
}
function infosCycle() {
  const periodes = periodesTriees();
  const longueurs = [];
  for (let i = 1; i < periodes.length; i++) {
    const n = joursEntre(periodes[i - 1].debut, periodes[i].debut);
    if (n >= 18 && n <= 45) longueurs.push(n);
  }
  const derniers = longueurs.slice(-6);
  const cycle = derniers.length ? Math.round(derniers.reduce((t, n) => t + n, 0) / derniers.length) : 28;
  const durees = periodes.filter((p) => p.fin).map((p) => joursEntre(p.debut, p.fin) + 1).filter((n) => n > 0 && n < 12).slice(-6);
  const duree = durees.length ? Math.round(durees.reduce((t, n) => t + n, 0) / durees.length) : 5;
  const derniere = periodes[periodes.length - 1] || null;
  const auj = aujourdhuiEnTexte();
  let prochaine = derniere ? ajouterJours(derniere.debut, cycle) : "";
  while (prochaine && prochaine < auj && joursEntre(prochaine, auj) > 3) prochaine = ajouterJours(prochaine, cycle);
  return { cycle, duree, derniere, prochaine, jourDuCycle: derniere ? joursEntre(derniere.debut, auj) + 1 : 0, estime: derniers.length < 2 };
}
// La fin d'une période : sa vraie fin, sinon (en cours) aujourd'hui sans dépasser la durée moyenne
function finDePeriode(p, duree) {
  if (p.fin) return p.fin;
  const auj = aujourdhuiEnTexte();
  const prevue = ajouterJours(p.debut, duree - 1);
  return prevue < auj ? prevue : auj;
}
function etatJourCycle(date, infos) {
  for (const p of sante.cycle.periodes) {
    if (p && p.debut && date >= p.debut && date <= finDePeriode(p, infos.duree)) return "regles";
  }
  if (infos.prochaine && date >= infos.prochaine && date <= ajouterJours(infos.prochaine, infos.duree - 1) && date > aujourdhuiEnTexte()) return "prevu";
  if (sante.cycle.fertile && infos.prochaine) {
    const ovulation = ajouterJours(infos.prochaine, -14);
    if (date >= ajouterJours(ovulation, -5) && date <= ajouterJours(ovulation, 1)) return "fertile";
  }
  return "";
}
const periodeReglesEnCours = () => sante.cycle.periodes.find((p) => p && p.debut && !p.fin && joursEntre(p.debut, aujourdhuiEnTexte()) < 12) || null;
function pendantLesRegles(date) {
  const infos = infosCycle();
  return sante.cycle.periodes.some((p) => p && p.debut && date >= ajouterJours(p.debut, -1) && date <= ajouterJours(finDePeriode(p, infos.duree), 1));
}

function reglesCommencent(date = aujourdhuiEnTexte()) {
  if (sante.cycle.periodes.some((p) => p.debut === date)) return montrerPetitMessage("C'est déjà noté ♡");
  agirAvecAnnuler({
    tiroir: sante,
    message: "C'est noté, prends soin de toi ♡",
    action: () => {
      // Une période ouverte trop vieille se ferme toute seule
      sante.cycle.periodes.forEach((p) => {
        if (!p.fin && p.debut < date) p.fin = ajouterJours(p.debut, Math.min(infosCycle().duree, joursEntre(p.debut, date)) - 1);
      });
      sante.cycle.periodes.push({ id: String(nouvelId()), debut: date, fin: "" });
    },
    apres: () => (sauvegarderSante(), afficherSantePlus()),
  });
}
function reglesFinissent(date = aujourdhuiEnTexte()) {
  const p = [...sante.cycle.periodes].filter((x) => x.debut <= date).sort((a, b) => b.debut.localeCompare(a.debut))[0];
  if (!p) return montrerPetitMessage("Note d'abord le début de tes règles");
  agirAvecAnnuler({
    tiroir: sante,
    message: "Fin des règles notée ✦",
    action: () => (p.fin = date),
    apres: () => (sauvegarderSante(), afficherSantePlus()),
  });
}

// ---------- Les onglets de la page ----------
function afficherSantePlus() {
  const barre = document.getElementById("onglets-sante");
  if (!barre) return;
  const onglets = [["rdv", "Rendez-vous"]];
  if (optionSante("cycle")) onglets.push(["cycle", "Mon cycle"]);
  if (optionSante("migraines")) onglets.push(["migraines", "Migraines"]);
  if (!onglets.some(([c]) => c === ongletSante)) ongletSante = "rdv";
  barre.replaceChildren();
  barre.hidden = onglets.length < 2;
  onglets.forEach(([code, nom]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.textContent = nom;
    b.classList.toggle("choisi", code === ongletSante);
    b.setAttribute("aria-selected", code === ongletSante);
    b.addEventListener("click", () => {
      ongletSante = code;
      afficherSantePlus();
    });
    barre.appendChild(b);
  });
  document.getElementById("sante-onglet-rdv").hidden = ongletSante !== "rdv";
  const cycle = document.getElementById("sante-cycle");
  const migraines = document.getElementById("sante-migraines");
  cycle.hidden = ongletSante !== "cycle";
  migraines.hidden = ongletSante !== "migraines";
  // En haut de l'onglet Rendez-vous : ce qui compte aujourd'hui
  remplirApercuSante();
  if (ongletSante === "cycle") remplirCycle(cycle);
  if (ongletSante === "migraines") remplirMigraines(migraines);
  remplirOptionsSante();
  if (window.lucide) lucide.createIcons();
}

function remplirApercuSante() {
  const zone = document.getElementById("sante-apercu");
  zone.replaceChildren();
  if (!optionSante("cycle") && !optionSante("migraines")) return;
  const cartes = document.createElement("div");
  cartes.classList.add("apercu-sante");
  if (optionSante("cycle")) {
    const infos = infosCycle();
    const c = document.createElement("button");
    c.type = "button";
    c.classList.add("carte", "carte-apercu-sante", "cycle");
    const enCours = periodeReglesEnCours();
    c.append(
      Object.assign(document.createElement("small"), { textContent: "MON CYCLE" }),
      Object.assign(document.createElement("b"), { textContent: infos.derniere ? `Jour ${infos.jourDuCycle}` : "—" }),
      Object.assign(document.createElement("span"), {
        textContent: enCours ? `Règles en cours (jour ${joursEntre(enCours.debut, aujourdhuiEnTexte()) + 1})` : infos.prochaine ? (infos.prochaine < aujourdhuiEnTexte() ? `Attendues depuis le ${formaterDate(infos.prochaine, false)}` : `Prochaines règles vers le ${formaterDate(infos.prochaine, false)}`) : "Note tes prochaines règles",
      }),
    );
    c.addEventListener("click", () => ((ongletSante = "cycle"), afficherSantePlus()));
    cartes.appendChild(c);
  }
  if (optionSante("migraines")) {
    const mois = aujourdhuiEnTexte().slice(0, 7);
    const duMois = sante.migraines.filter((m) => m.date.startsWith(mois)).length;
    const derniere = [...sante.migraines].sort((a, b) => b.date.localeCompare(a.date))[0];
    const c = document.createElement("button");
    c.type = "button";
    c.classList.add("carte", "carte-apercu-sante", "migraine");
    c.append(
      Object.assign(document.createElement("small"), { textContent: "MIGRAINES" }),
      Object.assign(document.createElement("b"), { textContent: String(duMois) }),
      Object.assign(document.createElement("span"), { textContent: derniere ? `ce mois-ci · la dernière ${derniere.date === aujourdhuiEnTexte() ? "aujourd'hui" : `il y a ${joursEntre(derniere.date, aujourdhuiEnTexte())} j`}` : "ce mois-ci" }),
    );
    c.addEventListener("click", () => ((ongletSante = "migraines"), afficherSantePlus()));
    cartes.appendChild(c);
  }
  zone.appendChild(cartes);
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-apercu-sante");
  if (optionSante("cycle")) {
    const enCours = periodeReglesEnCours();
    boutons.appendChild(creerBoutonLivre(enCours ? "Mes règles sont finies" : "Mes règles ont commencé", false, () => (enCours ? reglesFinissent() : reglesCommencent())));
  }
  if (optionSante("migraines")) {
    const b = creerBoutonLivre("J'ai une migraine", true, () => noterMigraine());
    b.classList.add("bouton-migraine");
    boutons.appendChild(b);
  }
  zone.appendChild(boutons);
}

// Les interrupteurs vivent dans Réglages › Ma santé
function remplirOptionsSante() {
  const zone = document.getElementById("reglages-sante");
  if (!zone) return;
  zone.replaceChildren();
  const ligne = (nom, detail, coche, quandChange) => {
    const l = document.createElement("label");
    l.classList.add("ligne-interrupteur");
    const texte = document.createElement("span");
    texte.classList.add("ligne-module-texte");
    texte.append(Object.assign(document.createElement("strong"), { textContent: nom }), Object.assign(document.createElement("span"), { className: "sous-titre petit", textContent: detail }));
    const caseI = document.createElement("input");
    caseI.type = "checkbox";
    caseI.classList.add("interrupteur");
    caseI.checked = coche;
    caseI.addEventListener("change", () => quandChange(caseI.checked));
    l.append(texte, caseI);
    zone.appendChild(l);
  };
  const changer = (code) => (v) => {
    sante.options[code] = v;
    sauvegarderSante();
    afficherSantePlus();
  };
  ligne("Mon cycle", "Tes règles, les prochaines prévues, tes douleurs et symptômes", optionSante("cycle"), changer("cycle"));
  if (optionSante("cycle"))
    ligne("La période fertile (estimée)", "L'afficher dans le calendrier de Mon cycle", !!sante.cycle.fertile, (v) => {
      sante.cycle.fertile = v;
      sauvegarderSante();
      afficherSantePlus();
    });
  ligne("Migraines", "Noter une crise en 3 touches, le calendrier et ce qui revient", optionSante("migraines"), changer("migraines"));
}

// ---------- Mon cycle ----------
let moisCycle = "";
function remplirCycle(zone) {
  zone.replaceChildren();
  const infos = infosCycle();
  if (!moisCycle) moisCycle = aujourdhuiEnTexte().slice(0, 7);
  // Le mois
  const tete = document.createElement("div");
  tete.classList.add("tete-mois-cycle");
  const avant = creerBoutonLivre("‹", false, () => ((moisCycle = moisPlus(moisCycle, -1)), afficherSantePlus()));
  avant.setAttribute("aria-label", "Mois précédent");
  const apres = creerBoutonLivre("›", false, () => ((moisCycle = moisPlus(moisCycle, 1)), afficherSantePlus()));
  apres.setAttribute("aria-label", "Mois suivant");
  const nomMois = document.createElement("strong");
  nomMois.textContent = majuscule(texteEnDate(`${moisCycle}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }));
  tete.append(avant, nomMois, apres);
  const carte = document.createElement("div");
  carte.classList.add("carte", "carte-cycle");
  carte.appendChild(tete);
  const grille = document.createElement("div");
  grille.classList.add("calendrier-cycle");
  ["L", "M", "M", "J", "V", "S", "D"].forEach((l) => grille.appendChild(Object.assign(document.createElement("span"), { className: "jour-semaine-cycle", textContent: l })));
  const premier = `${moisCycle}-01`;
  const decalage = (texteEnDate(premier).getDay() + 6) % 7;
  for (let i = 0; i < decalage; i++) grille.appendChild(document.createElement("span"));
  const nbJours = new Date(Number(moisCycle.slice(0, 4)), Number(moisCycle.slice(5, 7)), 0).getDate();
  const auj = aujourdhuiEnTexte();
  for (let d = 1; d <= nbJours; d++) {
    const date = `${moisCycle}-${String(d).padStart(2, "0")}`;
    const b = document.createElement("button");
    b.type = "button";
    b.classList.add("jour-cycle");
    const etat = etatJourCycle(date, infos);
    if (etat) b.classList.add(etat);
    if (date === auj) b.classList.add("aujourdhui");
    const noteJour = sante.cycle.jours[date];
    if (noteJour && (noteJour.douleur || (noteJour.symptomes || []).length || (noteJour.douleurs || []).length)) b.classList.add("avec-note");
    b.textContent = d;
    b.setAttribute("aria-label", `${formaterDate(date, true)}${etat === "regles" ? ", règles" : etat === "prevu" ? ", règles prévues" : etat === "fertile" ? ", période fertile estimée" : ""}`);
    b.addEventListener("click", () => ouvrirJourCycle(date));
    grille.appendChild(b);
  }
  carte.appendChild(grille);
  const legende = document.createElement("div");
  legende.classList.add("legende-cycle");
  legende.innerHTML = `<span><i class="point regles"></i> règles</span><span><i class="point prevu"></i> prévues</span>${sante.cycle.fertile ? '<span><i class="point fertile"></i> fertile (estimé)</span>' : ""}<span><i class="point note"></i> douleurs, symptômes</span>`;
  carte.appendChild(legende);
  zone.appendChild(carte);

  const boutons = document.createElement("div");
  boutons.classList.add("boutons-apercu-sante");
  const enCours = periodeReglesEnCours();
  const b1 = creerBoutonLivre("Mes règles ont commencé", !enCours, () => reglesCommencent());
  if (!enCours) b1.classList.add("bouton-cycle");
  boutons.append(b1, creerBoutonLivre("Elles sont finies", false, () => reglesFinissent()));
  zone.appendChild(boutons);

  // Aujourd'hui, si je veux le noter
  zone.appendChild(creerNoteDuJour(auj, true));

  // Les moyennes
  const p = document.createElement("p");
  p.classList.add("sous-titre", "petit");
  p.textContent = infos.derniere
    ? `Cycle moyen : ${infos.cycle} jours${infos.estime ? " (estimé : note encore quelques cycles)" : ""} · règles : ${infos.duree} jours en moyenne. Des moyennes de tes cycles notés, pas un avis médical.`
    : "Note le début de tes règles : les prochaines seront prévues toutes seules, d'après tes propres cycles.";
  zone.appendChild(p);
}

function creerChips(options, choisis, quandChange, perso) {
  const zone = document.createElement("div");
  zone.classList.add("choix", "chips-sante");
  const dessiner = () => {
    zone.replaceChildren();
    [...options, ...(perso || [])].forEach((o) =>
      zone.appendChild(
        creerPastilleChoix(o, choisis.includes(o), () => {
          const i = choisis.indexOf(o);
          if (i >= 0) choisis.splice(i, 1);
          else choisis.push(o);
          quandChange();
          dessiner();
        }),
      ),
    );
    if (perso) {
      const plus = creerPastilleChoix("＋", false, () =>
        ouvrirEdition({
          titre: "Ajouter le mien",
          champs: [{ cle: "nom", nom: "Son nom", valeur: "" }],
          enregistrer: (v) => {
            const nom = (v.nom || "").trim();
            if (!nom) return;
            if (!perso.includes(nom)) perso.push(nom);
            if (!choisis.includes(nom)) choisis.push(nom);
            quandChange();
            sauvegarderSante();
            dessiner();
          },
        }),
      );
      plus.setAttribute("aria-label", "Ajouter le mien");
      zone.appendChild(plus);
    }
  };
  dessiner();
  return zone;
}

function creerIntensite(valeur, max, quandChange, debutZero) {
  const zone = document.createElement("div");
  zone.classList.add("intensite-sante");
  const dessiner = () => {
    zone.replaceChildren();
    for (let n = debutZero ? 0 : 1; n <= max; n++) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = n === 0 ? "Aucune" : n;
      b.classList.toggle("choisi", valeur === n);
      b.setAttribute("aria-pressed", valeur === n);
      b.setAttribute("aria-label", n === 0 ? "Aucune douleur" : `Intensité ${n} sur ${max}${NOMS_INTENSITE[n] ? ` : ${NOMS_INTENSITE[n]}` : ""}`);
      b.addEventListener("click", () => {
        valeur = n;
        quandChange(n);
        dessiner();
      });
      zone.appendChild(b);
    }
  };
  dessiner();
  return zone;
}

// La note d'un jour : flux (si règles), douleurs avec intensité, symptômes
function creerNoteDuJour(date, compacte) {
  const carte = document.createElement("div");
  carte.classList.add("carte", "note-jour-cycle");
  const note = sante.cycle.jours[date] || { flux: "", douleur: 0, douleurs: [], symptomes: [], note: "" };
  ["douleurs", "symptomes"].forEach((k) => {
    if (!Array.isArray(note[k])) note[k] = [];
  });
  const garder = () => {
    const vide = !note.flux && !note.douleur && !note.douleurs.length && !note.symptomes.length && !note.note;
    if (vide) delete sante.cycle.jours[date];
    else sante.cycle.jours[date] = note;
    sauvegarderSante();
  };
  const titre = document.createElement("p");
  titre.classList.add("etiquette");
  titre.textContent = compacte ? "Aujourd'hui · si tu veux le noter" : majuscule(formaterDate(date, true));
  carte.appendChild(titre);
  if (etatJourCycle(date, infosCycle()) === "regles") {
    carte.appendChild(Object.assign(document.createElement("p"), { className: "sous-etiquette", textContent: "Flux" }));
    const flux = document.createElement("div");
    flux.classList.add("choix");
    const dessinerFlux = () => {
      flux.replaceChildren();
      FLUX_CYCLE.forEach(([code, nom]) =>
        flux.appendChild(
          creerPastilleChoix(nom, note.flux === code, () => {
            note.flux = note.flux === code ? "" : code;
            garder();
            dessinerFlux();
          }),
        ),
      );
    };
    dessinerFlux();
    carte.appendChild(flux);
  }
  carte.appendChild(Object.assign(document.createElement("p"), { className: "sous-etiquette", textContent: "Douleurs (intensité)" }));
  carte.appendChild(
    creerIntensite(
      note.douleur || 0,
      5,
      (n) => {
        note.douleur = n;
        garder();
      },
      true,
    ),
  );
  carte.appendChild(Object.assign(document.createElement("p"), { className: "sous-etiquette", textContent: "Où ?" }));
  carte.appendChild(creerChips(DOULEURS_CYCLE, note.douleurs, garder));
  carte.appendChild(Object.assign(document.createElement("p"), { className: "sous-etiquette", textContent: "Autres symptômes" }));
  carte.appendChild(creerChips(SYMPTOMES_CYCLE, note.symptomes, garder, sante.cycle.symptomesPerso));
  const champ = document.createElement("input");
  champ.classList.add("champ-note");
  champ.placeholder = "Un petit mot ? (facultatif)";
  champ.maxLength = 120;
  champ.value = note.note || "";
  champ.addEventListener("change", () => {
    note.note = champ.value.trim();
    garder();
  });
  carte.appendChild(champ);
  return carte;
}

function ouvrirJourCycle(date) {
  const contenu = document.createElement("div");
  contenu.classList.add("feuille-jour-cycle");
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-apercu-sante");
  const debut = sante.cycle.periodes.find((p) => p.debut === date);
  if (debut)
    boutons.appendChild(
      creerBoutonLivre("Ce n'était pas le début", false, () => {
        fermerFeuilleLivre();
        agirAvecAnnuler({ tiroir: sante, message: "Retiré", action: () => (sante.cycle.periodes = sante.cycle.periodes.filter((p) => p !== debut)), apres: () => (sauvegarderSante(), afficherSantePlus()) });
      }),
    );
  else boutons.appendChild(creerBoutonLivre("Début des règles ce jour-là", true, () => (fermerFeuilleLivre(), reglesCommencent(date))));
  if (sante.cycle.periodes.some((p) => p.debut <= date)) boutons.appendChild(creerBoutonLivre("Fin des règles ce jour-là", false, () => (fermerFeuilleLivre(), reglesFinissent(date))));
  contenu.append(boutons, creerNoteDuJour(date, false));
  const fini = creerBoutonLivre("C'est noté ✦", true, () => (fermerFeuilleLivre(), afficherSantePlus()));
  fini.classList.add("bouton-large");
  contenu.appendChild(fini);
  ouvrirFeuilleLivre(majuscule(formaterDate(date, true)), contenu);
}

// ---------- Migraines ----------
function noterMigraine(existante, dateChoisie) {
  const passee = !existante && dateChoisie && dateChoisie !== aujourdhuiEnTexte();
  const m = existante
    ? JSON.parse(JSON.stringify(existante))
    : { id: String(nouvelId()), date: dateChoisie || aujourdhuiEnTexte(), heure: passee ? "" : new Date().toTimeString().slice(0, 5), intensite: 3, causes: [], douleurs: [], symptomes: [], duree: "", aide: "", note: "" };
  ["causes", "douleurs", "symptomes"].forEach((k) => {
    if (!Array.isArray(m[k])) m[k] = [];
  });
  // Pendant les règles ? La cause se propose toute seule
  if (!existante && optionSante("cycle") && pendantLesRegles(m.date) && !m.causes.includes("Règles")) m.causes.push("Règles");
  const contenu = document.createElement("div");
  contenu.classList.add("feuille-migraine");
  const rien = () => {};
  const etiquette = (t) => Object.assign(document.createElement("p"), { className: "etiquette", textContent: t });
  contenu.append(
    etiquette("Intensité"),
    creerIntensite(m.intensite, 5, (n) => (m.intensite = n)),
    etiquette("Peut-être à cause de…"),
    creerChips(CAUSES_MIGRAINE, m.causes, rien, sante.causesPerso),
    etiquette("Le type de douleur"),
    creerChips(DOULEURS_MIGRAINE, m.douleurs, rien),
  );
  // Le reste se complète plus tard (ou jamais)
  const plus = document.createElement("details");
  plus.classList.add("plus-migraine");
  plus.open = !!existante || passee;
  const resume = document.createElement("summary");
  resume.textContent = "Compléter (symptômes, durée, ce qui a aidé)";
  plus.appendChild(resume);
  plus.appendChild(etiquette("Avec…"));
  plus.appendChild(creerChips(SYMPTOMES_MIGRAINE, m.symptomes, rien));
  const champ = (cle, texte) => {
    const c = document.createElement("input");
    c.classList.add("champ-note");
    c.placeholder = texte;
    c.value = m[cle] || "";
    c.addEventListener("input", () => (m[cle] = c.value.trim()));
    return c;
  };
  const quand = document.createElement("div");
  quand.classList.add("quand-migraine");
  const date = document.createElement("input");
  date.type = "date";
  date.classList.add("champ-note");
  date.value = m.date;
  date.setAttribute("aria-label", "Le jour");
  date.addEventListener("change", () => (m.date = date.value || m.date));
  const heure = document.createElement("input");
  heure.type = "time";
  heure.classList.add("champ-note");
  heure.value = m.heure || "";
  heure.setAttribute("aria-label", "L'heure");
  heure.addEventListener("change", () => (m.heure = heure.value));
  quand.append(date, heure);
  plus.append(etiquette("Quand ?"), quand, champ("duree", "Combien de temps ? (ex. : 4 h, toute la journée)"), champ("aide", "Ce qui a aidé (le noir, une sieste, ton traitement…)"), champ("note", "Un petit mot ?"));
  contenu.appendChild(plus);
  const boutons = document.createElement("div");
  boutons.classList.add("boutons-apercu-sante");
  const ok = creerBoutonLivre("C'est noté", true, () => {
    if (existante) Object.assign(existante, m);
    else sante.migraines.push(m);
    sauvegarderSante();
    fermerFeuilleLivre();
    afficherSantePlus();
    if (!existante) moisMigraines = m.date.slice(0, 7);
    montrerPetitMessage(existante ? "C'est modifié ✦" : passee ? "C'est noté ✦" : "C'est noté. Repose-toi, tout peut attendre ♡");
  });
  ok.classList.add("bouton-migraine");
  boutons.appendChild(ok);
  if (!existante && !passee) boutons.appendChild(creerBoutonLivre("Mode calme", false, () => ouvrirModeCalme()));
  contenu.appendChild(boutons);
  if (existante) {
    const retirer = creerBoutonLivre("Retirer cette migraine", false, () => {
      fermerFeuilleLivre();
      agirAvecAnnuler({ tiroir: sante, message: "Retirée", action: () => (sante.migraines = sante.migraines.filter((x) => x.id !== existante.id)), apres: () => (sauvegarderSante(), afficherSantePlus()) });
    });
    retirer.classList.add("lien", "lien-petit", "lien-danger");
    retirer.classList.remove("bouton-doux");
    contenu.appendChild(retirer);
  }
  ouvrirFeuilleLivre(existante ? "Ma migraine" : passee ? `Une migraine le ${formaterDate(m.date, false)}` : "J'ai une migraine", contenu);
}

// Ce qui revient : pendant les règles, les causes les plus fréquentes
function ceQueJeRemarque() {
  const recentes = [...sante.migraines].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (recentes.length < 3) return "";
  const phrases = [];
  if (optionSante("cycle") && sante.cycle.periodes.length) {
    const regles = recentes.filter((m) => pendantLesRegles(m.date)).length;
    if (regles >= 2) phrases.push(`${regles} de tes ${recentes.length} dernières migraines sont arrivées autour de tes règles`);
  }
  const compte = {};
  recentes.forEach((m) => (m.causes || []).filter((c) => c !== "Règles").forEach((c) => (compte[c] = (compte[c] || 0) + 1)));
  const top = Object.entries(compte).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 2) phrases.push(`« ${top[0].toLowerCase()} » revient ${top[1]} fois`);
  return phrases.length ? `${majuscule(phrases.join(", et "))}.` : "";
}

let moisMigraines = "";
const COULEURS_INTENSITE = ["", "#DCD3F5", "#BFB0EE", "#9F8BE0", "#7E68CF", "#5B47B0"];
function migrainesDuJour(date) {
  return sante.migraines.filter((m) => m.date === date).sort((a, b) => (a.heure || "").localeCompare(b.heure || ""));
}

function remplirMigraines(zone) {
  zone.replaceChildren();
  if (!moisMigraines) moisMigraines = aujourdhuiEnTexte().slice(0, 7);
  const b = creerBoutonLivre("J'ai une migraine", true, () => noterMigraine());
  b.classList.add("bouton-migraine", "bouton-large");
  zone.appendChild(b);
  const passee = creerBoutonLivre("＋ Une migraine passée", false, () => noterMigraine(null, ajouterJours(aujourdhuiEnTexte(), -1)));
  passee.classList.add("lien", "lien-petit", "lien-migraine-passee");
  passee.classList.remove("bouton-doux");
  zone.appendChild(passee);

  // Le calendrier, comme celui de Mon cycle : la couleur dit l'intensité
  const carte = document.createElement("div");
  carte.classList.add("carte", "carte-cycle", "carte-calendrier-migraines");
  const tete = document.createElement("div");
  tete.classList.add("tete-mois-cycle");
  const avant = creerBoutonLivre("‹", false, () => ((moisMigraines = moisPlus(moisMigraines, -1)), afficherSantePlus()));
  avant.setAttribute("aria-label", "Mois précédent");
  const apres = creerBoutonLivre("›", false, () => ((moisMigraines = moisPlus(moisMigraines, 1)), afficherSantePlus()));
  apres.setAttribute("aria-label", "Mois suivant");
  const duMois = sante.migraines.filter((m) => m.date.startsWith(moisMigraines)).length;
  const nomMois = document.createElement("span");
  nomMois.classList.add("nom-mois-migraines");
  nomMois.append(
    Object.assign(document.createElement("strong"), { textContent: majuscule(texteEnDate(`${moisMigraines}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })) }),
    Object.assign(document.createElement("small"), { textContent: `${duMois} migraine${duMois > 1 ? "s" : ""}` }),
  );
  tete.append(avant, nomMois, apres);
  carte.appendChild(tete);
  const grille = document.createElement("div");
  grille.classList.add("calendrier-cycle");
  ["L", "M", "M", "J", "V", "S", "D"].forEach((l) => grille.appendChild(Object.assign(document.createElement("span"), { className: "jour-semaine-cycle", textContent: l })));
  const decalage = (texteEnDate(`${moisMigraines}-01`).getDay() + 6) % 7;
  for (let i = 0; i < decalage; i++) grille.appendChild(document.createElement("span"));
  const nbJours = new Date(Number(moisMigraines.slice(0, 4)), Number(moisMigraines.slice(5, 7)), 0).getDate();
  const auj = aujourdhuiEnTexte();
  const infos = optionSante("cycle") ? infosCycle() : null;
  for (let d = 1; d <= nbJours; d++) {
    const date = `${moisMigraines}-${String(d).padStart(2, "0")}`;
    const jour = document.createElement("button");
    jour.type = "button";
    jour.classList.add("jour-cycle", "jour-migraine");
    const crises = migrainesDuJour(date);
    const max = Math.max(0, ...crises.map((m) => m.intensite || 0));
    if (max) {
      jour.classList.add("avec-migraine");
      jour.style.setProperty("--intensite", COULEURS_INTENSITE[max]);
      if (max >= 4) jour.classList.add("forte");
    }
    // Les jours de règles en petit (pour voir les liens)
    if (infos && etatJourCycle(date, infos) === "regles") jour.classList.add("jour-regles");
    if (date === auj) jour.classList.add("aujourdhui");
    if (date > auj) jour.classList.add("futur");
    jour.textContent = d;
    jour.setAttribute("aria-label", `${formaterDate(date, true)}${crises.length ? `, ${crises.length} migraine${crises.length > 1 ? "s" : ""}, intensité ${max} sur 5` : ""}`);
    jour.addEventListener("click", () => {
      if (date > auj) return montrerPetitMessage("Ce jour n'est pas encore arrivé ✦");
      ouvrirJourMigraines(date);
    });
    grille.appendChild(jour);
  }
  carte.appendChild(grille);
  const legende = document.createElement("div");
  legende.classList.add("legende-cycle", "legende-migraines");
  legende.innerHTML = `<span class="echelle-intensite">intensité ${[1, 2, 3, 4, 5].map((n) => `<i style="background:${COULEURS_INTENSITE[n]}"></i>`).join("")}</span>${infos ? '<span><i class="trait-regles"></i> règles</span>' : ""}<span>touche un jour pour noter une migraine passée</span>`;
  carte.appendChild(legende);
  zone.appendChild(carte);

  const remarque = ceQueJeRemarque();
  if (remarque) {
    const c = document.createElement("div");
    c.classList.add("carte", "remarque-sante");
    c.append(Object.assign(document.createElement("strong"), { textContent: "✦ Ce que je remarque : " }), remarque);
    zone.appendChild(c);
  }
  const mois = aujourdhuiEnTexte().slice(0, 7);
  const p = document.createElement("p");
  p.classList.add("sous-titre", "petit");
  p.textContent = `${sante.migraines.filter((m) => m.date.startsWith(mois)).length} ce mois-ci · ${sante.migraines.filter((m) => m.date.startsWith(moisPlus(mois, -1))).length} le mois dernier`;
  zone.appendChild(p);
  const titre = document.createElement("div");
  titre.classList.add("titre-section-atelier");
  titre.appendChild(Object.assign(document.createElement("h2"), { textContent: "Les dernières" }));
  zone.appendChild(titre);
  const liste = [...sante.migraines].sort((a, b) => b.date.localeCompare(a.date) || (b.heure || "").localeCompare(a.heure || ""));
  if (!liste.length) zone.appendChild(Object.assign(document.createElement("p"), { className: "sous-titre petit", textContent: "Aucune migraine notée. Tant mieux ♡" }));
  liste.slice(0, 12).forEach((m) => zone.appendChild(creerCarteMigraine(m)));
}

function creerCarteMigraine(m) {
  const carte = document.createElement("button");
  carte.type = "button";
  carte.classList.add("carte", "carte-migraine");
  const haut = document.createElement("span");
  haut.classList.add("haut-migraine");
  const quand = document.createElement("strong");
  quand.textContent = `${majuscule(texteEnDate(m.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }))}${m.heure ? ` · ${m.heure}` : ""}`;
  const points = document.createElement("span");
  points.classList.add("points-intensite");
  points.setAttribute("aria-label", `Intensité ${m.intensite} sur 5`);
  for (let i = 0; i < 5; i++) points.appendChild(Object.assign(document.createElement("i"), { className: i < m.intensite ? "plein" : "" }));
  haut.append(quand, points);
  const detail = document.createElement("span");
  detail.classList.add("detail-migraine");
  detail.textContent = [m.duree, (m.causes || []).join(", ").toLowerCase(), (m.douleurs || []).join(", ").toLowerCase()].filter(Boolean).join(" · ") || "Touche pour compléter";
  carte.append(haut, detail);
  if (m.aide) carte.appendChild(Object.assign(document.createElement("span"), { className: "aide-migraine", textContent: `Ce qui a aidé : ${m.aide}` }));
  carte.addEventListener("click", () => noterMigraine(m));
  return carte;
}

// Un jour du calendrier : ses migraines, ou en noter une (passée)
function ouvrirJourMigraines(date) {
  const crises = migrainesDuJour(date);
  if (!crises.length) return noterMigraine(null, date);
  const contenu = document.createElement("div");
  contenu.classList.add("feuille-migraine");
  crises.forEach((m) => {
    const c = creerCarteMigraine(m);
    c.addEventListener("click", () => fermerFeuilleLivre(), { capture: true });
    contenu.appendChild(c);
  });
  const plus = creerBoutonLivre("＋ Une autre ce jour-là", false, () => (fermerFeuilleLivre(), noterMigraine(null, date)));
  plus.classList.add("bouton-large");
  contenu.appendChild(plus);
  ouvrirFeuilleLivre(majuscule(formaterDate(date, true)), contenu);
}

// Mode calme : un écran tout sombre, une respiration lente
function ouvrirModeCalme() {
  fermerFeuilleLivre();
  const ecran = document.createElement("div");
  ecran.id = "mode-calme";
  ecran.setAttribute("role", "dialog");
  ecran.setAttribute("aria-label", "Mode calme");
  const rond = document.createElement("span");
  rond.classList.add("rond-calme");
  const texte = document.createElement("p");
  texte.textContent = "Respire doucement… Ferme les yeux si tu peux.";
  const fermer = document.createElement("button");
  fermer.type = "button";
  fermer.classList.add("fermer-calme");
  fermer.textContent = "Revenir";
  fermer.addEventListener("click", () => {
    ecran.remove();
    if (typeof lacherLEcranCrochet === "function") lacherLEcranCrochet();
  });
  ecran.append(rond, texte, fermer);
  document.body.appendChild(ecran);
}

// La page Santé se redessine avec ses onglets
const afficherSanteAvantPlus = afficherSante;
afficherSante = function () {
  afficherSanteAvantPlus();
  afficherSantePlus();
};
afficherSantePlus();
