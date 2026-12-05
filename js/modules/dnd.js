// =====================================================
// Donjons & Dragons (maquette DnD.dc.html, validée le 5 déc.) — règles 5e
//   D1 · #dnd          ma campagne : mon perso, la prochaine session, la dernière fois, les quêtes
//   D2/D3 · #dnd-perso la fiche : Combat, Caracs, Sorts, Sac
//   D4 · #dnd-session  une page du carnet (@personne, #lieu)
//   D5 · #dnd-qui      les personnes, les lieux, les quêtes
//   D6 · #dnd-carnet   l'histoire : le résumé et la frise des sessions
//
// Tiroir « dnd » (personnel, jamais dans le foyer) :
//   { campagnes: [{ id, nom, debut, resume, prochaine: { date, heure, lieu, note },
//                   perso: {…}, sessions: [], personnes: [], lieux: [], quetes: [] }], active: id }
// =====================================================

let dnd = charger("dnd", { campagnes: [], active: "" });
if (!Array.isArray(dnd.campagnes)) dnd.campagnes = [];

const CARACS_DND = [
  ["for", "Force", "For"],
  ["dex", "Dextérité", "Dex"],
  ["con", "Constitution", "Con"],
  ["int", "Intelligence", "Int"],
  ["sag", "Sagesse", "Sag"],
  ["cha", "Charisme", "Cha"],
];
const COMPETENCES_DND = [
  ["acrobaties", "Acrobaties", "dex"],
  ["arcanes", "Arcanes", "int"],
  ["athletisme", "Athlétisme", "for"],
  ["discretion", "Discrétion", "dex"],
  ["dressage", "Dressage", "sag"],
  ["escamotage", "Escamotage", "dex"],
  ["histoire", "Histoire", "int"],
  ["intimidation", "Intimidation", "cha"],
  ["intuition", "Intuition", "sag"],
  ["investigation", "Investigation", "int"],
  ["medecine", "Médecine", "sag"],
  ["nature", "Nature", "int"],
  ["perception", "Perception", "sag"],
  ["persuasion", "Persuasion", "cha"],
  ["religion", "Religion", "int"],
  ["representation", "Représentation", "cha"],
  ["supercherie", "Supercherie", "cha"],
  ["survie", "Survie", "sag"],
];
const ATTITUDES_DND = {
  ami: { nom: "Allié·e", classe: "ami" },
  neutre: { nom: "Neutre", classe: "neutre" },
  mefiance: { nom: "Méfiance", classe: "mefiance" },
  hostile: { nom: "Hostile", classe: "hostile" },
};
const PIECES_DND = [
  ["pp", "pp"],
  ["po", "po"],
  ["pe", "pe"],
  ["pa", "pa"],
  ["pc", "pc"],
];

function sauvegarderDnd() {
  sauvegarder("dnd", dnd);
}
function persoDeDepart(nom) {
  return {
    nom: nom || "Mon perso",
    race: "",
    classe: "",
    sousClasse: "",
    niveau: 1,
    xp: 0,
    pvMax: 10,
    pv: 10,
    pvTemp: 0,
    ca: 10,
    vitesse: "9 m",
    caracs: { for: 10, dex: 10, con: 10, int: 10, sag: 10, cha: 10 },
    sauvegardes: [],
    competences: {},
    emplacements: {},
    desVie: { type: 8, restants: 1 },
    morts: { succes: 0, echecs: 0 },
    etats: [],
    concentration: "",
    sorts: [],
    sac: { objets: [], pieces: { pp: 0, po: 0, pe: 0, pa: 0, pc: 0 } },
    histoire: "",
  };
}
// Ce qui pourrait manquer (vieille version, autre appareil) : on complète sans rien casser
function campagneDAplomb(c) {
  if (!c.perso || typeof c.perso !== "object") c.perso = persoDeDepart();
  const p = c.perso;
  const base = persoDeDepart(p.nom);
  Object.keys(base).forEach((k) => {
    if (p[k] === undefined || p[k] === null) p[k] = base[k];
  });
  CARACS_DND.forEach(([code]) => {
    if (typeof p.caracs[code] !== "number") p.caracs[code] = Number(p.caracs[code]) || 10;
  });
  if (!p.sac.objets) p.sac.objets = [];
  if (!p.sac.pieces) p.sac.pieces = { pp: 0, po: 0, pe: 0, pa: 0, pc: 0 };
  ["sessions", "personnes", "lieux", "quetes"].forEach((k) => {
    if (!Array.isArray(c[k])) c[k] = [];
  });
  if (!c.prochaine) c.prochaine = { date: "", heure: "", lieu: "", note: "" };
  return c;
}
function campagneActive() {
  const c = dnd.campagnes.find((x) => x.id === dnd.active) || dnd.campagnes[0] || null;
  return c ? campagneDAplomb(c) : null;
}

// ---------- Les calculs de la 5e ----------
const modificateur = (score) => Math.floor((Number(score) - 10) / 2);
const texteBonus = (n) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
const bonusMaitrise = (niveau) => 2 + Math.floor((Math.max(1, Number(niveau) || 1) - 1) / 4);
function bonusCompetence(perso, code) {
  const comp = COMPETENCES_DND.find(([c]) => c === code);
  const degre = perso.competences[code] || 0; // 0, 1 (maîtrise), 2 (expertise)
  return modificateur(perso.caracs[comp[2]]) + degre * bonusMaitrise(perso.niveau);
}
function bonusSauvegarde(perso, carac) {
  return modificateur(perso.caracs[carac]) + (perso.sauvegardes.includes(carac) ? bonusMaitrise(perso.niveau) : 0);
}
const sousTitrePerso = (p) => [p.race, [p.classe, p.sousClasse].filter(Boolean).join(" · "), `niv. ${p.niveau}`].filter(Boolean).join(" · ");

// Petits morceaux
function elementDnd(balise, classes, texte) {
  const e = document.createElement(balise);
  if (classes) e.className = classes;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function boutonDnd(texte, classes, action) {
  const b = elementDnd("button", classes);
  b.type = "button";
  if (typeof texte === "string") b.textContent = texte;
  else b.append(...texte);
  b.addEventListener("click", action);
  return b;
}
function titreDnd(texte, droite, action) {
  const ligne = elementDnd("div", "titre-crochet titre-dnd");
  ligne.appendChild(elementDnd("h2", "", texte));
  if (droite) ligne.appendChild(action ? boutonDnd(droite, "lien-titre-crochet", action) : elementDnd("span", "lien-titre-crochet", droite));
  return ligne;
}
function statDnd(nom, valeur, sous, action) {
  const s = elementDnd(action ? "button" : "div", "stat-dnd");
  if (action) {
    s.type = "button";
    s.addEventListener("click", action);
  }
  s.append(elementDnd("small", "", nom), elementDnd("b", "", String(valeur)));
  if (sous) s.appendChild(elementDnd("span", "", sous));
  return s;
}
function jaugePv(p) {
  const j = elementDnd("div", "jauge-pv");
  const plein = elementDnd("span");
  plein.style.width = `${Math.max(0, Math.min(100, (p.pv / Math.max(1, p.pvMax)) * 100))}%`;
  j.appendChild(plein);
  return j;
}
function portraitDnd(p, taille) {
  const s = elementDnd("span", "portrait-dnd", (p.nom || "?").charAt(0).toUpperCase());
  s.style.setProperty("--taille", `${taille}px`);
  return s;
}
function rafraichirDnd() {
  sauvegarderDnd();
  const actif = document.querySelector(".ecran.actif");
  const id = actif && actif.id;
  if (id === "dnd") afficherDnd();
  if (id === "dnd-perso") afficherPersoDnd();
  if (id === "dnd-carnet") afficherCarnetDnd();
  if (id === "dnd-session") afficherSessionDnd();
  if (id === "dnd-qui") afficherQuiDnd();
  afficherResumeMoiDnd();
}
function afficherResumeMoiDnd() {
  const r = document.getElementById("moi-dnd-resume");
  const c = campagneActive();
  if (r) r.textContent = c ? `${c.perso.nom} · ${c.nom} · ${c.sessions.length} session${c.sessions.length > 1 ? "s" : ""}` : "Ta fiche perso et ton carnet de campagne";
}

// =====================================================
// D1 · Ma campagne
// =====================================================

function afficherDnd() {
  const page = document.getElementById("dnd-page");
  page.replaceChildren();
  const c = campagneActive();
  const resume = document.getElementById("dnd-resume");
  if (!c) {
    resume.textContent = "Ton perso et ton carnet de campagne";
    const vide = elementDnd("div", "carte vide-dnd");
    vide.append(
      elementDnd("p", "", "Ta fiche de personnage (5e) et un carnet pour noter chaque session : qui vous avez rencontré, ce que vous avez fait, et raconter l'histoire."),
      boutonDnd("＋ Ma campagne", "bouton", nouvelleCampagne),
    );
    page.appendChild(vide);
    return;
  }
  resume.textContent = `${c.nom} · ${c.sessions.length} session${c.sessions.length > 1 ? "s" : ""}`;

  // Plusieurs campagnes : on passe de l'une à l'autre
  if (dnd.campagnes.length > 1) {
    const choix = elementDnd("div", "choix-campagnes");
    dnd.campagnes.forEach((x) =>
      choix.appendChild(
        creerPastilleChoix(x.nom, x.id === c.id, () => {
          dnd.active = x.id;
          rafraichirDnd();
        }),
      ),
    );
    page.appendChild(choix);
  }

  // Mon perso
  const p = c.perso;
  const carte = boutonDnd([], "carte carte-perso-dnd", () => ouvrirPersoDnd("combat"));
  const haut = elementDnd("span", "haut-perso-dnd");
  const texte = elementDnd("span", "texte-perso-dnd");
  const ligne = elementDnd("span", "ligne-pv-dnd");
  ligne.append(jaugePv(p), elementDnd("b", "", `${p.pv}/${p.pvMax} PV${p.pvTemp ? ` +${p.pvTemp}` : ""}`));
  texte.append(elementDnd("strong", "", p.nom), elementDnd("small", "", sousTitrePerso(p)), ligne);
  haut.append(portraitDnd(p, 64), texte);
  const stats = elementDnd("span", "stats-dnd");
  const emplacements = Object.values(p.emplacements).reduce((t, e) => ({ max: t.max + (e.max || 0), libres: t.libres + Math.max(0, (e.max || 0) - (e.utilises || 0)) }), { max: 0, libres: 0 });
  stats.append(statDnd("CA", p.ca), statDnd("INIT", texteBonus(modificateur(p.caracs.dex))), statDnd("VITESSE", p.vitesse || "—"));
  if (emplacements.max) stats.appendChild(statDnd("SORTS", `${emplacements.libres}/${emplacements.max}`, "emplac."));
  carte.append(haut, stats);
  page.appendChild(carte);

  // La prochaine session
  page.appendChild(titreDnd("Ma prochaine session", "modifier", () => modifierProchaine(c)));
  const pr = c.prochaine;
  const prochaine = boutonDnd([], "carte carte-prochaine-dnd", () => modifierProchaine(c));
  if (pr.date) {
    const d = texteEnDate(pr.date);
    const jour = elementDnd("span", "date-prochaine-dnd");
    jour.append(elementDnd("small", "", d.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "").toUpperCase() + "."), elementDnd("b", "", String(d.getDate())));
    const t = elementDnd("span", "texte-prochaine-dnd");
    t.append(elementDnd("strong", "", [`Session ${c.sessions.length + 1}`, pr.heure, pr.lieu].filter(Boolean).join(" · ")));
    if (pr.note) t.appendChild(elementDnd("span", "", `À ne pas oublier : ${pr.note}`));
    prochaine.append(jour, t);
  } else prochaine.appendChild(elementDnd("span", "sous-titre petit", "Pas encore de date. Touche pour la noter (et ce qu'il ne faut pas oublier)."));
  page.appendChild(prochaine);

  // La dernière fois
  const derniere = [...c.sessions].sort((a, b) => b.numero - a.numero)[0];
  page.appendChild(titreDnd("La dernière fois", "Le carnet ›", () => ouvrirCarnetDnd()));
  if (derniere) {
    const carteS = boutonDnd([], "carte carte-derniere-dnd", () => ouvrirSessionDnd(derniere.id));
    carteS.append(elementDnd("small", "", `SESSION ${derniere.numero}${derniere.date ? ` · ${formaterDate(derniere.date, false).toUpperCase()}` : ""}`), elementDnd("strong", "", derniere.titre || "Sans titre"));
    const phrase = derniere.resumeCourt || (derniere.texte || "").slice(0, 140);
    if (phrase) carteS.appendChild(elementDnd("span", "manuscrit-dnd", phrase + (!derniere.resumeCourt && (derniere.texte || "").length > 140 ? "…" : "")));
    page.appendChild(carteS);
  } else {
    page.appendChild(boutonDnd("＋ Ma première session", "bouton-doux ajout-session-dnd", () => nouvelleSessionDnd(c)));
  }

  // Les quêtes en cours
  const quetes = c.quetes.filter((q) => q.statut !== "finie");
  page.appendChild(titreDnd("Quêtes en cours", "Qui et où ›", () => ouvrirQuiDnd("quetes")));
  if (quetes.length) {
    const liste = elementDnd("div", "liste-quetes-dnd");
    quetes.forEach((q) => {
      const l = boutonDnd([], "quete-dnd", () => modifierQuete(c, q));
      l.append(elementDnd("span", "losange-dnd", "◆"), elementDnd("strong", "", q.nom), elementDnd("small", "", q.depuis ? `depuis S${q.depuis}` : ""));
      liste.appendChild(l);
    });
    page.appendChild(liste);
  } else page.appendChild(elementDnd("p", "sous-titre petit", "Aucune quête notée. Elles s'ajoutent depuis une session ou « Qui et où »."));

  // En bas : le carnet, qui et où, une autre campagne
  const bas = elementDnd("div", "liens-bas-dnd");
  bas.append(
    boutonDnd([creerIcone("book-open"), " Le carnet"], "bouton-doux", () => ouvrirCarnetDnd()),
    boutonDnd([creerIcone("users"), " Qui et où"], "bouton-doux", () => ouvrirQuiDnd("personnes")),
  );
  page.appendChild(bas);
  const reglages = elementDnd("div", "liens-reglages-dnd");
  reglages.append(boutonDnd("Renommer la campagne", "lien lien-petit", () => modifierCampagne(c)), boutonDnd("＋ Une autre campagne", "lien lien-petit", nouvelleCampagne));
  page.appendChild(reglages);
  if (window.lucide) lucide.createIcons();
}

function nouvelleCampagne() {
  ouvrirEdition({
    titre: "Une campagne",
    champs: [
      { cle: "nom", nom: "Le nom de la campagne", valeur: "" },
      { cle: "perso", nom: "Le nom de ton personnage", valeur: "" },
      { cle: "race", nom: "Son espèce (ex. : demi-elfe)", valeur: "" },
      { cle: "classe", nom: "Sa classe (ex. : druide)", valeur: "" },
      { cle: "niveau", nom: "Son niveau", type: "number", valeur: 1 },
      { cle: "pvMax", nom: "Ses PV maximum", type: "number", valeur: 10 },
    ],
    enregistrer: (v) => {
      const c = campagneDAplomb({ id: String(nouvelId()), nom: v.nom || "Ma campagne", debut: aujourdhuiEnTexte(), resume: "", perso: persoDeDepart(v.perso) });
      c.perso.race = v.race || "";
      c.perso.classe = v.classe || "";
      c.perso.niveau = Math.min(20, Math.max(1, Math.round(Number(v.niveau) || 1)));
      c.perso.desVie.restants = c.perso.niveau;
      c.perso.pvMax = Math.max(1, Math.round(Number(v.pvMax) || 10));
      c.perso.pv = c.perso.pvMax;
      dnd.campagnes.push(c);
      dnd.active = c.id;
      rafraichirDnd();
      montrerPetitMessage("Que l'aventure commence ✦");
    },
  });
}
function modifierCampagne(c) {
  ouvrirEdition({
    titre: "La campagne",
    champs: [{ cle: "nom", nom: "Son nom", valeur: c.nom }],
    enregistrer: (v) => {
      c.nom = v.nom || c.nom;
      rafraichirDnd();
    },
  });
  const retirer = boutonDnd("Retirer cette campagne", "lien lien-petit lien-danger", () => {
    fermerEdition();
    agirAvecAnnuler({
      tiroir: dnd,
      message: `${c.nom} retirée`,
      action: () => {
        dnd.campagnes = dnd.campagnes.filter((x) => x !== c);
        if (dnd.active === c.id) dnd.active = dnd.campagnes[0] ? dnd.campagnes[0].id : "";
      },
      apres: rafraichirDnd,
    });
  });
  document.getElementById("modifier-champs").appendChild(retirer);
}
function modifierProchaine(c) {
  ouvrirEdition({
    titre: "La prochaine session",
    champs: [
      { cle: "date", nom: "Le jour", type: "date", valeur: c.prochaine.date },
      { cle: "heure", nom: "L'heure (ex. : 14h)", valeur: c.prochaine.heure },
      { cle: "lieu", nom: "Où (ex. : chez Max)", valeur: c.prochaine.lieu },
      { cle: "note", nom: "À ne pas oublier", type: "textarea", valeur: c.prochaine.note },
    ],
    enregistrer: (v) => {
      c.prochaine = { date: v.date || "", heure: v.heure || "", lieu: v.lieu || "", note: v.note || "" };
      rafraichirDnd();
    },
  });
}

// =====================================================
// D2 / D3 · La fiche du personnage
// =====================================================

let ongletPersoDnd = "combat";
function ouvrirPersoDnd(onglet) {
  ongletPersoDnd = onglet || ongletPersoDnd;
  afficherPersoDnd();
  afficherEcran("dnd-perso");
}

function afficherPersoDnd() {
  const c = campagneActive();
  if (!c) return;
  const p = c.perso;
  document.getElementById("dnd-perso-nom").textContent = p.nom;
  document.getElementById("dnd-perso-resume").textContent = sousTitrePerso(p);
  const page = document.getElementById("dnd-perso-page");
  page.replaceChildren();
  const barre = elementDnd("div", "onglets-loisir onglets-dnd");
  barre.setAttribute("role", "tablist");
  [
    ["combat", "Combat"],
    ["caracs", "Caracs"],
    ["sorts", "Sorts"],
    ["sac", "Sac"],
  ].forEach(([code, nom]) => {
    const b = boutonDnd(nom, code === ongletPersoDnd ? "choisi" : "", () => {
      ongletPersoDnd = code;
      afficherPersoDnd();
    });
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", code === ongletPersoDnd);
    barre.appendChild(b);
  });
  page.appendChild(barre);
  if (ongletPersoDnd === "combat") remplirCombatDnd(page, c, p);
  else if (ongletPersoDnd === "caracs") remplirCaracsDnd(page, c, p);
  else if (ongletPersoDnd === "sorts") remplirSortsDnd(page, p);
  else remplirSacDnd(page, p);
  page.appendChild(boutonDnd([creerIcone("pencil"), " Modifier le perso (nom, classe, niveau, PV max…)"], "lien lien-petit modifier-perso-dnd", () => modifierPersoDnd(p)));
  if (window.lucide) lucide.createIcons();
}

function modifierPersoDnd(p) {
  ouvrirEdition({
    titre: p.nom,
    champs: [
      { cle: "nom", nom: "Nom", valeur: p.nom },
      { cle: "race", nom: "Espèce", valeur: p.race },
      { cle: "classe", nom: "Classe", valeur: p.classe },
      { cle: "sousClasse", nom: "Sous-classe (ex. : Cercle de la Lune)", valeur: p.sousClasse },
      { cle: "niveau", nom: "Niveau", type: "number", valeur: p.niveau },
      { cle: "pvMax", nom: "PV maximum", type: "number", valeur: p.pvMax },
      { cle: "ca", nom: "Classe d'armure (CA)", type: "number", valeur: p.ca },
      { cle: "vitesse", nom: "Vitesse (ex. : 9 m)", valeur: p.vitesse },
      { cle: "de", nom: "Dé de vie", type: "select", valeur: String(p.desVie.type), options: [["6", "d6"], ["8", "d8"], ["10", "d10"], ["12", "d12"]] },
      { cle: "xp", nom: "Points d'expérience", type: "number", valeur: p.xp },
    ],
    enregistrer: (v) => {
      p.nom = v.nom || p.nom;
      p.race = v.race || "";
      p.classe = v.classe || "";
      p.sousClasse = v.sousClasse || "";
      const niveau = Math.min(20, Math.max(1, Math.round(Number(v.niveau) || p.niveau)));
      if (niveau > p.niveau) montrerPetitMessage(`Niveau ${niveau}, bravo 🌟`);
      p.niveau = niveau;
      p.pvMax = Math.max(1, Math.round(Number(v.pvMax) || p.pvMax));
      p.pv = Math.min(p.pv, p.pvMax);
      p.ca = Math.round(Number(v.ca) || p.ca);
      p.vitesse = v.vitesse || p.vitesse;
      p.desVie.type = Number(v.de) || p.desVie.type;
      p.desVie.restants = Math.min(p.desVie.restants, p.niveau);
      p.xp = Math.max(0, Math.round(Number(v.xp) || 0));
      rafraichirDnd();
    },
  });
}

function changerPv(p, sens) {
  ouvrirEdition({
    titre: sens < 0 ? "Des dégâts" : "Des soins",
    champs: [{ cle: "n", nom: sens < 0 ? "Combien de dégâts ?" : "Combien de PV rendus ?", type: "number", valeur: "" }],
    enregistrer: (v) => {
      let n = Math.max(0, Math.round(Number(v.n) || 0));
      if (!n) return;
      if (sens < 0) {
        // Les PV temporaires partent en premier
        const temp = Math.min(p.pvTemp, n);
        p.pvTemp -= temp;
        n -= temp;
        p.pv = Math.max(0, p.pv - n);
        if (p.pv === 0) montrerPetitMessage("0 PV : place aux jets contre la mort…");
      } else {
        if (p.pv === 0) p.morts = { succes: 0, echecs: 0 };
        p.pv = Math.min(p.pvMax, p.pv + n);
      }
      rafraichirDnd();
    },
  });
}

function casesDnd(total, pleines, classe, action) {
  const zone = elementDnd("span", `cases-dnd ${classe || ""}`);
  for (let i = 0; i < total; i++) {
    const b = boutonDnd("", `case-dnd${i < pleines ? " pleine" : ""}`, () => action(i));
    b.setAttribute("aria-label", `${i + 1} sur ${total}`);
    zone.appendChild(b);
  }
  return zone;
}

function remplirCombatDnd(page, c, p) {
  // Les PV
  const pv = elementDnd("div", "carte carte-pv-dnd");
  const tete = elementDnd("div", "tete-pv-dnd");
  tete.append(elementDnd("small", "", "POINTS DE VIE"), elementDnd("span", "", p.pvTemp ? `+ ${p.pvTemp} temporaires` : ""));
  const valeur = elementDnd("div", "valeur-pv-dnd");
  valeur.append(elementDnd("b", "", String(p.pv)), elementDnd("span", "", `/ ${p.pvMax}`));
  const boutons = elementDnd("div", "boutons-pv-dnd");
  boutons.append(
    boutonDnd("− Dégâts", "bouton degats-dnd", () => changerPv(p, -1)),
    boutonDnd("+ Soins", "bouton soins-dnd", () => changerPv(p, 1)),
    boutonDnd("Temp.", "bouton-doux", () =>
      ouvrirEdition({
        titre: "PV temporaires",
        champs: [{ cle: "n", nom: "Combien ? (0 pour enlever)", type: "number", valeur: p.pvTemp || "" }],
        enregistrer: (v) => {
          p.pvTemp = Math.max(0, Math.round(Number(v.n) || 0));
          rafraichirDnd();
        },
      }),
    ),
  );
  pv.append(tete, valeur, jaugePv(p), boutons);
  page.appendChild(pv);

  const stats = elementDnd("div", "stats-dnd");
  stats.append(
    statDnd("CA", p.ca, "", () => modifierPersoDnd(p)),
    statDnd("INIT", texteBonus(modificateur(p.caracs.dex))),
    statDnd("VITESSE", p.vitesse || "—", "", () => modifierPersoDnd(p)),
    statDnd("MAÎTRISE", texteBonus(bonusMaitrise(p.niveau))),
  );
  page.appendChild(stats);

  // Les emplacements de sorts
  const sorts = elementDnd("div", "carte carte-emplacements-dnd");
  const niveaux = Object.keys(p.emplacements)
    .map(Number)
    .filter((n) => p.emplacements[n] && p.emplacements[n].max > 0)
    .sort((a, b) => a - b);
  const tete2 = elementDnd("div", "tete-pv-dnd");
  tete2.append(elementDnd("small", "", niveaux.length ? "EMPLACEMENTS DE SORTS · TOUCHE POUR UTILISER" : "EMPLACEMENTS DE SORTS"), boutonDnd("régler", "lien lien-petit", () => reglerEmplacements(p)));
  sorts.appendChild(tete2);
  if (!niveaux.length) sorts.appendChild(elementDnd("p", "sous-titre petit", "Pas de sorts ? Rien à faire. Sinon, « régler » pour indiquer tes emplacements."));
  niveaux.forEach((n) => {
    const e = p.emplacements[n];
    const ligne = elementDnd("div", "ligne-emplacement-dnd");
    ligne.append(
      elementDnd("b", "", `Niv. ${n}`),
      casesDnd(e.max, e.utilises || 0, "sorts", (i) => {
        // toucher une case pleine la libère, une vide l'utilise
        e.utilises = i < (e.utilises || 0) ? i : i + 1;
        rafraichirDnd();
      }),
    );
    sorts.appendChild(ligne);
  });
  page.appendChild(sorts);

  // Dés de vie et jets contre la mort
  const duo = elementDnd("div", "duo-dnd");
  const des = boutonDnd([], "carte petite-carte-dnd", () => {
    if (p.desVie.restants <= 0) return montrerPetitMessage("Plus de dés de vie : un repos long les rendra");
    p.desVie.restants -= 1;
    montrerPetitMessage(`Lance 1d${p.desVie.type} ${texteBonus(modificateur(p.caracs.con))}, puis « + Soins » ✦`);
    rafraichirDnd();
  });
  des.append(elementDnd("small", "", "DÉS DE VIE · TOUCHE POUR EN DÉPENSER"), elementDnd("b", "", `${p.desVie.restants} / ${p.niveau}`), elementDnd("span", "", ` d${p.desVie.type}`));
  const morts = elementDnd("div", "carte petite-carte-dnd jets-morts-dnd");
  const lm = elementDnd("div", "ligne-morts");
  lm.append(
    elementDnd("span", "", "✓"),
    casesDnd(3, p.morts.succes, "succes", (i) => {
      p.morts.succes = i < p.morts.succes ? i : i + 1;
      if (p.morts.succes === 3) montrerPetitMessage("Stabilisé·e, ouf ✦");
      rafraichirDnd();
    }),
    elementDnd("span", "", "✗"),
    casesDnd(3, p.morts.echecs, "echecs", (i) => {
      p.morts.echecs = i < p.morts.echecs ? i : i + 1;
      rafraichirDnd();
    }),
  );
  morts.append(elementDnd("small", "", "JETS CONTRE LA MORT"), lm);
  duo.append(des, morts);
  page.appendChild(duo);

  // Les états
  const etats = elementDnd("div", "etats-dnd");
  if (p.concentration) {
    const b = boutonDnd(`Concentration : ${p.concentration} ✕`, "etat-dnd concentration", () => {
      p.concentration = "";
      rafraichirDnd();
    });
    b.setAttribute("aria-label", `Fin de la concentration sur ${p.concentration}`);
    etats.appendChild(b);
  }
  p.etats.forEach((e, i) => {
    const b = boutonDnd(`${e} ✕`, "etat-dnd", () => {
      p.etats.splice(i, 1);
      rafraichirDnd();
    });
    b.setAttribute("aria-label", `Retirer l'état ${e}`);
    etats.appendChild(b);
  });
  etats.appendChild(
    boutonDnd("＋ un état", "etat-dnd ajout", () =>
      ouvrirEdition({
        titre: "Un état",
        champs: [
          { cle: "etat", nom: "L'état (ex. : empoisonné·e, forme sauvage : loup)", valeur: "" },
          { cle: "concentration", nom: "Ou un sort de concentration", valeur: p.concentration },
        ],
        enregistrer: (v) => {
          if (v.etat) p.etats.push(v.etat);
          p.concentration = v.concentration || "";
          rafraichirDnd();
        },
      }),
    ),
  );
  page.appendChild(etats);

  // Les repos
  const repos = elementDnd("div", "repos-dnd");
  repos.append(
    boutonDnd("Repos court", "bouton-doux", () => montrerPetitMessage("Repos court : dépense tes dés de vie pour te soigner ✦")),
    boutonDnd("Repos long ☾", "bouton", () =>
      agirAvecAnnuler({
        tiroir: dnd,
        message: "Repos long : te voilà toute neuve ☾",
        action: () => {
          p.pv = p.pvMax;
          p.pvTemp = 0;
          Object.values(p.emplacements).forEach((e) => (e.utilises = 0));
          p.desVie.restants = Math.min(p.niveau, p.desVie.restants + Math.max(1, Math.floor(p.niveau / 2)));
          p.morts = { succes: 0, echecs: 0 };
          p.concentration = "";
        },
        apres: rafraichirDnd,
      }),
    ),
  );
  page.appendChild(repos);
}

function reglerEmplacements(p) {
  ouvrirEdition({
    titre: "Mes emplacements de sorts",
    champs: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ cle: `n${n}`, nom: `Niveau ${n}`, type: "number", valeur: (p.emplacements[n] && p.emplacements[n].max) || "" })),
    enregistrer: (v) => {
      for (let n = 1; n <= 9; n++) {
        const max = Math.max(0, Math.min(9, Math.round(Number(v[`n${n}`]) || 0)));
        if (max) p.emplacements[n] = { max, utilises: Math.min(max, (p.emplacements[n] && p.emplacements[n].utilises) || 0) };
        else delete p.emplacements[n];
      }
      rafraichirDnd();
    },
  });
}

function remplirCaracsDnd(page, c, p) {
  const grille = elementDnd("div", "caracs-dnd");
  CARACS_DND.forEach(([code, nom]) => {
    const b = boutonDnd([], "carac-dnd", () =>
      ouvrirEdition({
        titre: nom,
        champs: [
          { cle: "score", nom: "Le score", type: "number", valeur: p.caracs[code] },
          { cle: "js", nom: "Jet de sauvegarde maîtrisé ?", type: "select", valeur: p.sauvegardes.includes(code) ? "oui" : "non", options: [["non", "Non"], ["oui", "Oui"]] },
        ],
        enregistrer: (v) => {
          p.caracs[code] = Math.max(1, Math.min(30, Math.round(Number(v.score) || p.caracs[code])));
          p.sauvegardes = p.sauvegardes.filter((x) => x !== code);
          if (v.js === "oui") p.sauvegardes.push(code);
          rafraichirDnd();
        },
      }),
    );
    b.append(elementDnd("small", "", nom.toUpperCase()), elementDnd("b", "", texteBonus(modificateur(p.caracs[code]))));
    const bas = elementDnd("span", "bas-carac-dnd");
    bas.appendChild(elementDnd("span", "score-dnd", String(p.caracs[code])));
    bas.appendChild(elementDnd("span", `js-dnd${p.sauvegardes.includes(code) ? " maitrise" : ""}`, `JS ${texteBonus(bonusSauvegarde(p, code))}`));
    b.appendChild(bas);
    grille.appendChild(b);
  });
  page.appendChild(grille);

  const comp = elementDnd("div", "carte competences-dnd");
  const tete = elementDnd("div", "tete-pv-dnd");
  tete.append(elementDnd("small", "", "COMPÉTENCES · TOUCHE POUR LA MAÎTRISE"), elementDnd("span", "", `Perception passive ${10 + bonusCompetence(p, "perception")}`));
  comp.appendChild(tete);
  COMPETENCES_DND.forEach(([code, nom, carac]) => {
    const degre = p.competences[code] || 0;
    const l = boutonDnd([], `competence-dnd degre-${degre}`, () => {
      // aucune → maîtrise → expertise → aucune
      p.competences[code] = (degre + 1) % 3;
      if (!p.competences[code]) delete p.competences[code];
      rafraichirDnd();
    });
    l.setAttribute("aria-label", `${nom} : ${["sans maîtrise", "maîtrise", "expertise"][degre]}`);
    const nomC = elementDnd("span", "nom-competence-dnd", nom);
    nomC.appendChild(elementDnd("small", "", ` ${CARACS_DND.find(([x]) => x === carac)[2]}`));
    l.append(elementDnd("span", "point-competence-dnd"), nomC, elementDnd("b", "", texteBonus(bonusCompetence(p, code))));
    comp.appendChild(l);
  });
  comp.appendChild(elementDnd("p", "sous-titre petit centre", "○ rien · ● maîtrise · ◉ expertise — calculé tout seul avec ton niveau"));
  page.appendChild(comp);

  const histoire = boutonDnd([], "carte carte-parchemin-dnd", () =>
    ouvrirEdition({
      titre: `Qui est ${p.nom}`,
      champs: [{ cle: "h", nom: "Son histoire, son caractère, ce qu'elle cherche…", type: "textarea", valeur: p.histoire }],
      enregistrer: (v) => {
        p.histoire = v.h || "";
        rafraichirDnd();
      },
    }),
  );
  histoire.append(elementDnd("small", "", `QUI EST ${p.nom.toUpperCase()}`), elementDnd("span", `manuscrit-dnd${p.histoire ? "" : " vide"}`, p.histoire || "Touche pour écrire son histoire."));
  page.appendChild(histoire);
}

function remplirSortsDnd(page, p) {
  if (!p.sorts.length) page.appendChild(elementDnd("p", "sous-titre petit", "Tes sorts et tours de magie, rangés par niveau. Touche le rond pour dire s'il est préparé."));
  const niveaux = [...new Set(p.sorts.map((s) => Number(s.niveau) || 0))].sort((a, b) => a - b);
  niveaux.forEach((n) => {
    page.appendChild(titreDnd(n === 0 ? "Tours de magie" : `Niveau ${n}`, p.emplacements[n] ? `${p.emplacements[n].max - (p.emplacements[n].utilises || 0)} / ${p.emplacements[n].max} emplac.` : ""));
    const carte = elementDnd("div", "carte liste-sorts-dnd");
    p.sorts
      .filter((s) => (Number(s.niveau) || 0) === n)
      .sort((a, b) => a.nom.localeCompare(b.nom))
      .forEach((s) => {
        const l = elementDnd("div", "sort-dnd");
        if (n > 0) {
          const prep = boutonDnd("", `prepare-dnd${s.prepare ? " oui" : ""}`, () => {
            s.prepare = !s.prepare;
            rafraichirDnd();
          });
          prep.setAttribute("aria-label", `${s.nom} : ${s.prepare ? "préparé" : "pas préparé"}`);
          l.appendChild(prep);
        } else l.appendChild(elementDnd("span", "etoile-sort-dnd", "✦"));
        const t = boutonDnd([], "texte-sort-dnd", () => modifierSort(p, s));
        t.appendChild(elementDnd("strong", "", s.nom));
        if (s.note) t.appendChild(elementDnd("small", "", s.note));
        l.appendChild(t);
        if (s.concentration)
          l.appendChild(
            boutonDnd("C", "concentration-sort-dnd", () => {
              p.concentration = s.nom;
              montrerPetitMessage(`Concentration : ${s.nom}`);
              rafraichirDnd();
            }),
          );
        carte.appendChild(l);
      });
    page.appendChild(carte);
  });
  page.appendChild(boutonDnd("＋ Un sort", "bouton-doux ajout-dnd", () => modifierSort(p, null)));
}
function modifierSort(p, sort) {
  ouvrirEdition({
    titre: sort ? sort.nom : "Un sort",
    champs: [
      { cle: "nom", nom: "Le sort", valeur: sort ? sort.nom : "" },
      { cle: "niveau", nom: "Niveau (0 = tour de magie)", type: "number", valeur: sort ? sort.niveau : 1 },
      { cle: "concentration", nom: "Demande de la concentration ?", type: "select", valeur: sort && sort.concentration ? "oui" : "non", options: [["non", "Non"], ["oui", "Oui"]] },
      { cle: "note", nom: "Une note (portée, dégâts, ce qu'il fait…)", type: "textarea", valeur: sort ? sort.note : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = sort || { id: String(nouvelId()), prepare: false };
      cible.nom = v.nom;
      cible.niveau = Math.max(0, Math.min(9, Math.round(Number(v.niveau) || 0)));
      cible.concentration = v.concentration === "oui";
      cible.note = v.note || "";
      if (!sort) p.sorts.push(cible);
      rafraichirDnd();
    },
  });
  if (sort) {
    document.getElementById("modifier-champs").appendChild(
      boutonDnd("Retirer ce sort", "lien lien-petit lien-danger", () => {
        fermerEdition();
        agirAvecAnnuler({ tiroir: dnd, message: `${sort.nom} retiré`, action: () => (p.sorts = p.sorts.filter((s) => s !== sort)), apres: rafraichirDnd });
      }),
    );
  }
}

function remplirSacDnd(page, p) {
  const pieces = elementDnd("div", "pieces-dnd");
  PIECES_DND.forEach(([code, nom]) => {
    const b = boutonDnd([], `piece-dnd ${code}`, () =>
      ouvrirEdition({
        titre: `Pièces (${nom})`,
        champs: [{ cle: "n", nom: "Combien ? (tu peux écrire +20 ou −5)", valeur: String(p.sac.pieces[code] || 0) }],
        enregistrer: (v) => {
          const t = String(v.n || "").replace("−", "-").trim();
          const n = Math.round(Number(t.replace(/^[+]/, "")) || 0);
          p.sac.pieces[code] = /^[+-]/.test(t) ? Math.max(0, (p.sac.pieces[code] || 0) + n) : Math.max(0, n);
          rafraichirDnd();
        },
      }),
    );
    b.append(elementDnd("b", "", String(p.sac.pieces[code] || 0)), elementDnd("small", "", nom));
    pieces.appendChild(b);
  });
  page.appendChild(pieces);
  const carte = elementDnd("div", "carte liste-sac-dnd");
  if (!p.sac.objets.length) carte.appendChild(elementDnd("p", "sous-titre petit", "Ton sac est vide. Une corde, une potion, la clé en os…"));
  p.sac.objets.forEach((o) => {
    const l = elementDnd("div", "objet-dnd");
    const t = boutonDnd([], "texte-sort-dnd", () => modifierObjet(p, o));
    t.appendChild(elementDnd("strong", "", o.nom));
    if (o.note) t.appendChild(elementDnd("small", "", o.note));
    const moins = boutonDnd("−", "moins-carre", () => {
      if (o.qte <= 1) return agirAvecAnnuler({ tiroir: dnd, message: `${o.nom} retiré du sac`, action: () => (p.sac.objets = p.sac.objets.filter((x) => x !== o)), apres: rafraichirDnd });
      o.qte -= 1;
      rafraichirDnd();
    });
    moins.setAttribute("aria-label", `Un ${o.nom} de moins`);
    const plus = boutonDnd("+", "plus-carre", () => {
      o.qte += 1;
      rafraichirDnd();
    });
    plus.setAttribute("aria-label", `Un ${o.nom} de plus`);
    l.append(t, moins, elementDnd("b", "qte-dnd", `×${o.qte}`), plus);
    carte.appendChild(l);
  });
  page.appendChild(carte);
  page.appendChild(boutonDnd("＋ Un objet", "bouton-doux ajout-dnd", () => modifierObjet(p, null)));
}
function modifierObjet(p, objet) {
  ouvrirEdition({
    titre: objet ? objet.nom : "Un objet",
    champs: [
      { cle: "nom", nom: "L'objet", valeur: objet ? objet.nom : "" },
      { cle: "qte", nom: "Combien ?", type: "number", valeur: objet ? objet.qte : 1 },
      { cle: "note", nom: "Une note", valeur: objet ? objet.note : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = objet || { id: String(nouvelId()) };
      cible.nom = v.nom;
      cible.qte = Math.max(1, Math.round(Number(v.qte) || 1));
      cible.note = v.note || "";
      if (!objet) p.sac.objets.push(cible);
      rafraichirDnd();
    },
  });
}

// =====================================================
// D4 · Une page du carnet
// =====================================================

// « @Orsa », « @Mère Ilse » (les mots suivants en majuscule), « #Valombre »
const RE_MENTION_DND = /([@#])([\p{Lu}\p{Ll}][\p{L}'’-]*(?:\s\p{Lu}[\p{L}'’-]*)*)/gu;
function mentionsDe(texte) {
  const personnes = new Set();
  const lieux = new Set();
  for (const m of String(texte || "").matchAll(RE_MENTION_DND)) (m[1] === "@" ? personnes : lieux).add(m[2].trim());
  return { personnes: [...personnes], lieux: [...lieux] };
}
const memeNom = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
// Les @ et # créent les personnes et les lieux qui n'existent pas encore
function rangerMentions(c, session) {
  const { personnes, lieux } = mentionsDe(`${session.texte} ${session.butin} ${session.moment}`);
  let nouveaux = 0;
  personnes.forEach((nom) => {
    if (!c.personnes.some((x) => memeNom(x.nom, nom))) {
      c.personnes.push({ id: String(nouvelId()) + nom.length, nom, role: "", attitude: "neutre", notes: "", groupe: false, depuis: session.numero });
      nouveaux++;
    }
  });
  lieux.forEach((nom) => {
    if (!c.lieux.some((x) => memeNom(x.nom, nom))) {
      c.lieux.push({ id: String(nouvelId()) + nom.length, nom, notes: "", depuis: session.numero });
      nouveaux++;
    }
  });
  if (nouveaux) montrerPetitMessage(`${nouveaux} nouveau${nouveaux > 1 ? "x" : ""} dans « Qui et où » ✦`);
}
// Les sessions où quelqu'un (ou un lieu) apparaît
function sessionsAvec(c, nom, signe) {
  return c.sessions
    .filter((s) => {
      const m = mentionsDe(`${s.texte} ${s.butin} ${s.moment}`);
      return (signe === "@" ? m.personnes : m.lieux).some((x) => memeNom(x, nom));
    })
    .map((s) => s.numero)
    .sort((a, b) => a - b);
}

let sessionDndOuverte = null;
function nouvelleSessionDnd(c) {
  const numero = Math.max(0, ...c.sessions.map((s) => s.numero || 0)) + 1;
  const date = c.prochaine.date && c.prochaine.date <= aujourdhuiEnTexte() ? c.prochaine.date : aujourdhuiEnTexte();
  const s = { id: String(nouvelId()), numero, date, titre: "", texte: "", butin: "", quete: "", moment: "", xp: 0, duree: "", resumeCourt: "" };
  c.sessions.push(s);
  // La prochaine session est arrivée : on la vide
  if (c.prochaine.date && c.prochaine.date <= aujourdhuiEnTexte()) c.prochaine = { date: "", heure: "", lieu: "", note: "" };
  sauvegarderDnd();
  ouvrirSessionDnd(s.id, true);
}
function ouvrirSessionDnd(id, ecrire) {
  sessionDndOuverte = id;
  afficherSessionDnd(ecrire);
  afficherEcran("dnd-session");
}

function texteAvecMentions(texte, c) {
  const zone = elementDnd("span", "texte-session-dnd manuscrit-dnd");
  let dernier = 0;
  const t = String(texte || "");
  for (const m of t.matchAll(RE_MENTION_DND)) {
    zone.appendChild(document.createTextNode(t.slice(dernier, m.index)));
    const personne = m[1] === "@";
    const puce = boutonDnd(`${m[1]} ${m[2]}`, `mention-dnd ${personne ? "personne" : "lieu"}`, (e) => {
      e.stopPropagation();
      const liste = personne ? c.personnes : c.lieux;
      const cible = liste.find((x) => memeNom(x.nom, m[2]));
      if (cible) personne ? modifierPersonne(c, cible) : modifierLieu(c, cible);
    });
    zone.appendChild(puce);
    dernier = m.index + m[0].length;
  }
  zone.appendChild(document.createTextNode(t.slice(dernier)));
  return zone;
}

function afficherSessionDnd(ecrire) {
  const c = campagneActive();
  const s = c && c.sessions.find((x) => x.id === sessionDndOuverte);
  if (!s) return;
  document.getElementById("dnd-session-nom").textContent = `Session ${s.numero}`;
  document.getElementById("dnd-session-resume").textContent = [s.date ? formaterDate(s.date, true) : "", s.duree ? `${s.duree} de jeu` : ""].filter(Boolean).join(" · ");
  const page = document.getElementById("dnd-session-page");
  page.replaceChildren();

  const papier = elementDnd("div", "papier-dnd");
  papier.appendChild(elementDnd("small", "", "TITRE"));
  const titre = document.createElement("input");
  titre.type = "text";
  titre.className = "titre-papier-dnd";
  titre.placeholder = "Le titre de la session…";
  titre.value = s.titre || "";
  titre.maxLength = 80;
  titre.setAttribute("aria-label", "Titre de la session");
  titre.addEventListener("change", () => {
    s.titre = titre.value.trim();
    sauvegarderDnd();
  });
  papier.appendChild(titre);
  // Lire (avec les @ et # en couleur) ou écrire
  const lire = boutonDnd([], "lire-papier-dnd", () => basculer(true));
  if (s.texte) lire.appendChild(texteAvecMentions(s.texte, c));
  else lire.appendChild(elementDnd("span", "manuscrit-dnd vide", "Touche pour raconter la session…"));
  const zone = document.createElement("textarea");
  zone.className = "ecrire-papier-dnd";
  zone.placeholder = "On arrive à #Valombre au matin. @Orsa nous attend devant la crypte…";
  zone.value = s.texte || "";
  zone.setAttribute("aria-label", "Ce qui s'est passé");
  const fini = boutonDnd("C'est noté ✓", "bouton fini-papier-dnd", () => basculer(false));
  const basculer = (enEcriture) => {
    lire.hidden = enEcriture;
    zone.hidden = !enEcriture;
    fini.hidden = !enEcriture;
    if (enEcriture) {
      zone.style.height = "auto";
      zone.style.height = `${Math.max(220, zone.scrollHeight)}px`;
      zone.focus();
    } else {
      s.texte = zone.value.trim();
      rangerMentions(c, s);
      sauvegarderDnd();
      afficherSessionDnd();
    }
  };
  zone.addEventListener("input", () => {
    zone.style.height = "auto";
    zone.style.height = `${Math.max(220, zone.scrollHeight)}px`;
  });
  zone.addEventListener("blur", () => {
    s.texte = zone.value.trim();
    sauvegarderDnd();
  });
  zone.hidden = true;
  fini.hidden = true;
  papier.append(lire, zone, fini);
  page.appendChild(papier);
  page.appendChild(elementDnd("p", "sous-titre petit", "Tape @ pour une personne, # pour un lieu (ex. : @Mère Ilse, #Valombre) : ils se rangent tout seuls dans « Qui et où »."));
  if (ecrire) setTimeout(() => basculer(true), 50);

  // Les cases rapides
  const cases = elementDnd("div", "carte cases-session-dnd");
  const ligneCase = (signe, nom, valeur, vide, action, manuscrit) => {
    const l = boutonDnd([], "case-session-dnd", action);
    const t = elementDnd("span", "texte-case-session");
    t.append(elementDnd("strong", "", nom), elementDnd("span", `${manuscrit && valeur ? "manuscrit-dnd" : ""}${valeur ? "" : " vide"}`, valeur || vide));
    l.append(elementDnd("span", "signe-dnd", signe), t);
    cases.appendChild(l);
  };
  const editer = (titreE, cle, nom, type) => () =>
    ouvrirEdition({
      titre: titreE,
      champs: [{ cle: "v", nom, type: type || "textarea", valeur: s[cle] || "" }],
      enregistrer: (v) => {
        s[cle] = v.v || "";
        if (cle === "butin" || cle === "moment") rangerMentions(c, s);
        rafraichirDnd();
      },
    });
  ligneCase("✎", "En une phrase", s.resumeCourt, "pour la frise de l'histoire", editer("En une phrase", "resumeCourt", "La phrase-résumé de la session", "text"), true);
  ligneCase("◆", "Butin", s.butin, "ce que vous avez trouvé", editer("Le butin", "butin", "Pièces, objets…"));
  ligneCase("◆", "Quête", s.quete, "une quête commencée ou finie", () =>
    ouvrirEdition({
      titre: "Une quête",
      champs: [
        { cle: "v", nom: "Ce qu'il s'est passé côté quête", valeur: s.quete || "" },
        { cle: "nouvelle", nom: "Une nouvelle quête à suivre ? (son nom)", valeur: "" },
      ],
      enregistrer: (v) => {
        s.quete = v.v || "";
        if (v.nouvelle) {
          c.quetes.push({ id: String(nouvelId()), nom: v.nouvelle, statut: "encours", depuis: s.numero, notes: "" });
          if (!s.quete) s.quete = `Nouvelle : « ${v.nouvelle} »`;
          montrerPetitMessage("Nouvelle quête ✦");
        }
        rafraichirDnd();
      },
    }),
  );
  ligneCase("♥", "Mon moment préféré", s.moment, "le moment à retenir", editer("Mon moment préféré", "moment", "Le moment à retenir"), true);
  ligneCase("↑", "Après la session", [s.xp ? `+ ${s.xp} XP` : "", s.duree ? `${s.duree} de jeu` : ""].filter(Boolean).join(" · "), "XP gagnée, durée", () =>
    ouvrirEdition({
      titre: "Après la session",
      champs: [
        { cle: "date", nom: "Le jour", type: "date", valeur: s.date },
        { cle: "xp", nom: "XP gagnée (s'ajoute à ta fiche)", type: "number", valeur: s.xp || "" },
        { cle: "duree", nom: "Durée (ex. : 4 h)", valeur: s.duree || "" },
      ],
      enregistrer: (v) => {
        const avant = s.xp || 0;
        s.xp = Math.max(0, Math.round(Number(v.xp) || 0));
        c.perso.xp = Math.max(0, (c.perso.xp || 0) + s.xp - avant);
        s.date = v.date || s.date;
        s.duree = v.duree || "";
        rafraichirDnd();
      },
    }),
  );
  page.appendChild(cases);
  page.appendChild(
    boutonDnd("Retirer cette session", "lien lien-petit lien-danger retirer-session-dnd", () =>
      agirAvecAnnuler({
        tiroir: dnd,
        message: `Session ${s.numero} retirée`,
        action: () => (c.sessions = c.sessions.filter((x) => x !== s)),
        apres: () => {
          sauvegarderDnd();
          ouvrirCarnetDnd();
        },
      }),
    ),
  );
}

// =====================================================
// D6 · L'histoire (le carnet)
// =====================================================

function ouvrirCarnetDnd() {
  afficherCarnetDnd();
  afficherEcran("dnd-carnet");
}
function afficherCarnetDnd() {
  const c = campagneActive();
  if (!c) return;
  document.getElementById("dnd-carnet-resume").textContent = `${c.nom}${c.debut ? ` · depuis le ${formaterDate(c.debut, false)}` : ""}`;
  const page = document.getElementById("dnd-carnet-page");
  page.replaceChildren();
  const resume = boutonDnd([], "carte carte-parchemin-dnd", () =>
    ouvrirEdition({
      titre: "L'histoire de la campagne",
      champs: [{ cle: "r", nom: "Il était une fois…", type: "textarea", valeur: c.resume }],
      enregistrer: (v) => {
        c.resume = v.r || "";
        rafraichirDnd();
      },
    }),
  );
  resume.append(elementDnd("span", `manuscrit-dnd grand${c.resume ? "" : " vide"}`, c.resume || "Il était une fois…"), elementDnd("small", "petit-doux", "Le résumé de la campagne · touche pour l'écrire"));
  page.appendChild(resume);
  const tete = elementDnd("div", "titre-crochet titre-dnd");
  tete.append(elementDnd("h2", "", "Les sessions"), boutonDnd(`＋ Session ${Math.max(0, ...c.sessions.map((s) => s.numero || 0)) + 1}`, "pastille-temps choisie bouton-session-dnd", () => nouvelleSessionDnd(c)));
  page.appendChild(tete);
  const frise = elementDnd("div", "frise-dnd");
  [...c.sessions]
    .sort((a, b) => b.numero - a.numero)
    .forEach((s, i) => {
      const l = boutonDnd([], `chapitre-dnd${i === 0 ? " actuel" : ""}`, () => ouvrirSessionDnd(s.id));
      const rond = elementDnd("span", "rond-chapitre-dnd");
      rond.appendChild(elementDnd("span", "", String(s.numero)));
      const t = elementDnd("span", "texte-chapitre-dnd");
      t.append(elementDnd("small", "", s.date ? formaterDate(s.date, false).toUpperCase() : ""), elementDnd("strong", "", s.titre || "Sans titre"));
      const phrase = s.resumeCourt || (s.texte || "").replace(RE_MENTION_DND, "$2").slice(0, 90);
      if (phrase) t.appendChild(elementDnd("span", "manuscrit-dnd", phrase));
      l.append(rond, t);
      frise.appendChild(l);
    });
  if (!c.sessions.length) frise.appendChild(elementDnd("p", "sous-titre petit", "Pas encore de session. La première t'attend ✦"));
  page.appendChild(frise);
}

// =====================================================
// D5 · Qui et où
// =====================================================

let ongletQuiDnd = "personnes";
let filtreQuiDnd = "tous";
function ouvrirQuiDnd(onglet) {
  ongletQuiDnd = onglet || ongletQuiDnd;
  afficherQuiDnd();
  afficherEcran("dnd-qui");
}
function afficherQuiDnd() {
  const c = campagneActive();
  if (!c) return;
  document.getElementById("dnd-qui-resume").textContent = `${c.personnes.length} personne${c.personnes.length > 1 ? "s" : ""} · ${c.lieux.length} lieu${c.lieux.length > 1 ? "x" : ""}`;
  const page = document.getElementById("dnd-qui-page");
  page.replaceChildren();
  const barre = elementDnd("div", "onglets-loisir onglets-dnd");
  [
    ["personnes", `Personnes ${c.personnes.length}`],
    ["lieux", `Lieux ${c.lieux.length}`],
    ["quetes", `Quêtes ${c.quetes.length}`],
  ].forEach(([code, nom]) =>
    barre.appendChild(
      boutonDnd(nom, code === ongletQuiDnd ? "choisi" : "", () => {
        ongletQuiDnd = code;
        afficherQuiDnd();
      }),
    ),
  );
  page.appendChild(barre);

  if (ongletQuiDnd === "personnes") {
    const filtres = elementDnd("div", "filtres-points");
    [
      ["tous", "Tous"],
      ["ami", "Allié·es"],
      ["hostile", "Hostiles"],
      ["groupe", "Notre groupe"],
    ].forEach(([code, nom]) =>
      filtres.appendChild(
        creerPastilleChoix(nom, filtreQuiDnd === code, () => {
          filtreQuiDnd = code;
          afficherQuiDnd();
        }),
      ),
    );
    page.appendChild(filtres);
    c.personnes
      .filter((x) => filtreQuiDnd === "tous" || (filtreQuiDnd === "groupe" ? x.groupe : x.attitude === filtreQuiDnd))
      .sort((a, b) => Number(Boolean(b.groupe)) - Number(Boolean(a.groupe)) || a.nom.localeCompare(b.nom))
      .forEach((x) => {
        const vu = sessionsAvec(c, x.nom, "@");
        const carte = boutonDnd([], "carte carte-qui-dnd", () => modifierPersonne(c, x));
        const rond = elementDnd("span", `rond-qui-dnd ${x.attitude}`, x.nom.charAt(0).toUpperCase());
        const t = elementDnd("span", "texte-qui-dnd");
        t.append(elementDnd("strong", "", x.nom), elementDnd("small", "", [x.groupe ? "Notre groupe" : "", x.role].filter(Boolean).join(" · ") || "Touche pour dire qui c'est"));
        if (vu.length) t.appendChild(elementDnd("small", "vu-dnd", `vu·e en ${vu.map((n) => `S${n}`).join(", ")}`));
        const att = ATTITUDES_DND[x.attitude] || ATTITUDES_DND.neutre;
        carte.append(rond, t, elementDnd("span", `attitude-dnd ${att.classe}`, att.nom));
        page.appendChild(carte);
      });
    if (!c.personnes.length) page.appendChild(elementDnd("p", "sous-titre petit", "Les personnes arrivent toutes seules quand tu écris @Nom dans une session."));
    page.appendChild(boutonDnd("＋ Une personne", "bouton-doux ajout-dnd", () => modifierPersonne(c, null)));
  } else if (ongletQuiDnd === "lieux") {
    c.lieux
      .sort((a, b) => a.nom.localeCompare(b.nom))
      .forEach((x) => {
        const vu = sessionsAvec(c, x.nom, "#");
        const carte = boutonDnd([], "carte carte-qui-dnd", () => modifierLieu(c, x));
        const t = elementDnd("span", "texte-qui-dnd");
        t.append(elementDnd("strong", "", x.nom), elementDnd("small", "", x.notes || "Touche pour en dire plus"));
        if (vu.length) t.appendChild(elementDnd("small", "vu-dnd", `en ${vu.map((n) => `S${n}`).join(", ")}`));
        carte.append(elementDnd("span", "rond-qui-dnd lieu", "#"), t);
        page.appendChild(carte);
      });
    if (!c.lieux.length) page.appendChild(elementDnd("p", "sous-titre petit", "Les lieux arrivent tout seuls quand tu écris #Lieu dans une session."));
    page.appendChild(boutonDnd("＋ Un lieu", "bouton-doux ajout-dnd", () => modifierLieu(c, null)));
  } else {
    [...c.quetes]
      .sort((a, b) => Number(a.statut === "finie") - Number(b.statut === "finie"))
      .forEach((q) => {
        const l = elementDnd("div", `carte quete-carte-dnd${q.statut === "finie" ? " finie" : ""}`);
        const caseQ = boutonDnd(q.statut === "finie" ? "✓" : "", "case-quete-dnd", () => {
          q.statut = q.statut === "finie" ? "encours" : "finie";
          if (q.statut === "finie") montrerPetitMessage("Quête accomplie 🌟");
          rafraichirDnd();
        });
        caseQ.setAttribute("aria-label", `${q.nom} : ${q.statut === "finie" ? "finie" : "en cours"}`);
        const t = boutonDnd([], "texte-qui-dnd", () => modifierQuete(c, q));
        t.append(elementDnd("strong", "", q.nom), elementDnd("small", "", [q.depuis ? `depuis S${q.depuis}` : "", q.notes].filter(Boolean).join(" · ")));
        l.append(caseQ, t);
        page.appendChild(l);
      });
    if (!c.quetes.length) page.appendChild(elementDnd("p", "sous-titre petit", "Pas encore de quête."));
    page.appendChild(boutonDnd("＋ Une quête", "bouton-doux ajout-dnd", () => modifierQuete(c, null)));
  }
}

function boutonRetirerDnd(texte, liste, element, c) {
  document.getElementById("modifier-champs").appendChild(
    boutonDnd(texte, "lien lien-petit lien-danger", () => {
      fermerEdition();
      agirAvecAnnuler({ tiroir: dnd, message: `${element.nom} retiré·e`, action: () => (c[liste] = c[liste].filter((x) => x !== element)), apres: rafraichirDnd });
    }),
  );
}
function modifierPersonne(c, x) {
  const vu = x ? sessionsAvec(c, x.nom, "@") : [];
  ouvrirEdition({
    titre: x ? x.nom : "Une personne",
    champs: [
      { cle: "nom", nom: "Son nom", valeur: x ? x.nom : "" },
      { cle: "role", nom: "Qui c'est (ex. : guide de Valombre · elfe)", valeur: x ? x.role : "" },
      { cle: "attitude", nom: "Avec nous", type: "select", valeur: x ? x.attitude : "neutre", options: Object.entries(ATTITUDES_DND).map(([k, a]) => [k, a.nom]) },
      { cle: "groupe", nom: "Dans notre groupe ?", type: "select", valeur: x && x.groupe ? "oui" : "non", options: [["non", "Non"], ["oui", "Oui"]] },
      { cle: "notes", nom: vu.length ? `Mes notes (vu·e en ${vu.map((n) => `S${n}`).join(", ")})` : "Mes notes", type: "textarea", valeur: x ? x.notes : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = x || { id: String(nouvelId()) };
      cible.nom = v.nom;
      cible.role = v.role || "";
      cible.attitude = v.attitude || "neutre";
      cible.groupe = v.groupe === "oui";
      cible.notes = v.notes || "";
      if (!x) c.personnes.push(cible);
      rafraichirDnd();
    },
  });
  if (x) boutonRetirerDnd("Retirer cette personne", "personnes", x, c);
}
function modifierLieu(c, x) {
  ouvrirEdition({
    titre: x ? x.nom : "Un lieu",
    champs: [
      { cle: "nom", nom: "Son nom", valeur: x ? x.nom : "" },
      { cle: "notes", nom: "Ce qu'il faut en retenir", type: "textarea", valeur: x ? x.notes : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = x || { id: String(nouvelId()) };
      cible.nom = v.nom;
      cible.notes = v.notes || "";
      if (!x) c.lieux.push(cible);
      rafraichirDnd();
    },
  });
  if (x) boutonRetirerDnd("Retirer ce lieu", "lieux", x, c);
}
function modifierQuete(c, q) {
  ouvrirEdition({
    titre: q ? q.nom : "Une quête",
    champs: [
      { cle: "nom", nom: "La quête", valeur: q ? q.nom : "" },
      { cle: "statut", nom: "Où on en est", type: "select", valeur: q ? q.statut : "encours", options: [["encours", "En cours"], ["finie", "Finie"]] },
      { cle: "notes", nom: "Mes notes", type: "textarea", valeur: q ? q.notes : "" },
    ],
    enregistrer: (v) => {
      if (!v.nom) return;
      const cible = q || { id: String(nouvelId()), depuis: c.sessions.length ? Math.max(...c.sessions.map((s) => s.numero)) : 0 };
      cible.nom = v.nom;
      cible.statut = v.statut || "encours";
      cible.notes = v.notes || "";
      if (!q) c.quetes.push(cible);
      rafraichirDnd();
    },
  });
  if (q) boutonRetirerDnd("Retirer cette quête", "quetes", q, c);
}

// Les écrans se redessinent quand on y arrive
const afficherEcranAvantDnd = afficherEcran;
afficherEcran = function (id, ...reste) {
  if (id === "dnd") afficherDnd();
  if (id === "dnd-perso") afficherPersoDnd();
  if (id === "dnd-carnet") afficherCarnetDnd();
  if (id === "dnd-qui") afficherQuiDnd();
  return afficherEcranAvantDnd(id, ...reste);
};
afficherResumeMoiDnd();
