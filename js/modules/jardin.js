// =====================================================
// Mon jardin d'objectifs : chaque objectif est une plante qui grandit avec ses petits pas
//   1. le tiroir « jardin » et le stade de la plante (graine, pousse, bouton, fleur)
//   2. dessiner une plante (SVG)
//   3. le jardin : 3 plantes au premier plan, la serre, le bouquet
//   4. la fiche d'un objectif : jauge, phrase douce, « Ton prochain petit pas »
//   5. les liens (épargne, loisir, pièce de la maison)
//   6. la carte de l'accueil
// Rien ne fane, rien ne se casse : une plante oubliée attend, c'est tout.
// =====================================================

// ---------- 1. Le tiroir ----------
// objectifs : [{ id, nom, couleur, focus, dateCible, lien: { type, id } | null, creeLe, cueilliLe }]
// pas : [{ id, objectifId, ordre, nom, fait, dateFait }]

const COULEURS_JARDIN = [
  ["#C4704F", "Terracotta"],
  ["#D98BA0", "Rose"],
  ["#9A86B8", "Lavande"],
  ["#E0B84F", "Soleil"],
  ["#6E9CC4", "Bleu"],
  ["#E08A6B", "Corail"],
];
const FOCUS_MAX = 3;

const STADES = [
  { code: "graine", nom: "Graine", phrase: "Une petite graine est plantée. Le premier pas suffit." },
  { code: "pousse", nom: "Pousse", phrase: "Ça pousse ! Chaque petit pas compte." },
  { code: "bouton", nom: "Bouton", phrase: "Un bouton se prépare : tu y es presque." },
  { code: "fleur", nom: "Fleur", phrase: "Elle a fleuri. Bravo à toi 🌸" },
];

let jardin = charger("jardin", null) || { objectifs: [], pas: [] };

function sauvegarderJardin() {
  sauvegarder("jardin", jardin);
}

function idJardin() {
  return String(nouvelId()) + Math.random().toString(36).slice(2, 6);
}

function objectifDe(id) {
  return jardin.objectifs.find((o) => o.id === id) || null;
}

function pasDe(objectif) {
  return jardin.pas.filter((p) => p.objectifId === objectif.id).sort((a, b) => a.ordre - b.ordre);
}

function avancement(objectif) {
  const pas = pasDe(objectif);
  const faits = pas.filter((p) => p.fait).length;
  return { faits, total: pas.length, part: pas.length ? faits / pas.length : 0 };
}

function stadeDe(objectif) {
  const { part, total } = avancement(objectif);
  if (!total || part === 0) return STADES[0];
  if (part < 0.5) return STADES[1];
  if (part < 1) return STADES[2];
  return STADES[3];
}

function prochainPas(objectif) {
  return pasDe(objectif).find((p) => !p.fait) || null;
}

function enJardin() {
  return jardin.objectifs.filter((o) => !o.cueilliLe && o.focus);
}

function enSerre() {
  return jardin.objectifs.filter((o) => !o.cueilliLe && !o.focus);
}

// ---------- 2. Dessiner une plante ----------

function dessinerPlante(objectif, taille) {
  const stade = stadeDe(objectif).code;
  const couleur = objectif.couleur || COULEURS_JARDIN[0][0];
  const feuille = "#7E9C80";
  let dessin = "";
  if (stade === "graine") {
    dessin = `<ellipse cx="50" cy="78" rx="9" ry="6" fill="#8a6a4a"/><path d="M50 72 q2 -6 6 -8" stroke="${feuille}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  } else {
    const hauteur = { pousse: 52, bouton: 34, fleur: 26 }[stade];
    dessin = `<path d="M50 86 C50 70 49 ${hauteur + 14} 50 ${hauteur}" stroke="${feuille}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M50 70 C40 66 34 58 33 52 C42 52 48 60 50 70Z" fill="${feuille}"/>
      <path d="M50 64 C60 60 66 52 67 46 C58 46 52 54 50 64Z" fill="${feuille}"/>`;
    if (stade === "bouton") {
      dessin += `<ellipse cx="50" cy="${hauteur - 4}" rx="7" ry="10" fill="${couleur}"/><path d="M43 ${hauteur} q7 6 14 0" fill="${feuille}"/>`;
    }
    if (stade === "fleur") {
      const c = hauteur - 6;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        dessin += `<ellipse cx="${50 + Math.cos(angle) * 11}" cy="${c + Math.sin(angle) * 11}" rx="8" ry="8" fill="${couleur}"/>`;
      }
      dessin += `<circle cx="50" cy="${c}" r="7" fill="#f2d27a"/>`;
    }
  }
  const pot = `<path d="M30 86 h40 l-5 22 h-30z" fill="#c98a5a"/><rect x="27" y="82" width="46" height="8" rx="3" fill="#b5764a"/>`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 110");
  svg.setAttribute("width", taille);
  svg.setAttribute("height", taille * 1.1);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = dessin + pot;
  return svg;
}

// ---------- 3. Le jardin ----------

function afficherJardin() {
  const zone = document.getElementById("contenu-jardin");
  zone.replaceChildren();
  const focus = enJardin();
  const fleuries = jardin.objectifs.filter((o) => o.cueilliLe).length;
  const resume = focus.length
    ? `${focus.length} plante${focus.length > 1 ? "s" : ""} au soleil${enSerre().length ? `, ${enSerre().length} dans la serre` : ""}`
    : "Plante un objectif, il grandira avec tes petits pas";
  document.getElementById("jardin-resume").textContent = resume;
  document.getElementById("moi-jardin-resume").textContent = fleuries ? `${resume} · ${fleuries} fleur${fleuries > 1 ? "s" : ""} cueillie${fleuries > 1 ? "s" : ""}` : resume;

  // Le premier plan : 3 places
  const scene = document.createElement("div");
  scene.classList.add("jardin-scene");
  for (let i = 0; i < FOCUS_MAX; i++) {
    const objectif = focus[i];
    const place = document.createElement("button");
    place.type = "button";
    place.classList.add("place-plante");
    if (objectif) {
      const stade = stadeDe(objectif);
      const { faits, total } = avancement(objectif);
      place.appendChild(dessinerPlante(objectif, 86));
      const nom = document.createElement("span");
      nom.classList.add("etiquette-plante");
      nom.textContent = objectif.nom;
      const detail = document.createElement("span");
      detail.classList.add("sous-titre", "petit");
      detail.textContent = total ? `${stade.nom} · ${faits}/${total}` : stade.nom;
      place.append(nom, detail);
      place.setAttribute("aria-label", `${objectif.nom} : ${stade.nom}`);
      place.addEventListener("click", () => ouvrirObjectif(objectif.id));
    } else {
      place.classList.add("place-vide");
      place.append(creerIcone("plus"), "Planter");
      place.setAttribute("aria-label", "Planter un objectif");
      place.addEventListener("click", nouvelObjectif);
    }
    scene.appendChild(place);
  }
  zone.appendChild(scene);
  const regle = document.createElement("p");
  regle.classList.add("sous-titre", "petit", "regle-jardin");
  regle.textContent = "Trois plantes au soleil, pas plus. Les autres attendent dans la serre, sans pression. Rien ne fane.";
  zone.appendChild(regle);

  // La serre
  const serre = enSerre();
  const blocSerre = document.createElement("details");
  blocSerre.classList.add("carte", "carte-repliable", "serre");
  const titreSerre = document.createElement("summary");
  const h2Serre = document.createElement("h2");
  h2Serre.textContent = `La serre (${serre.length})`;
  titreSerre.appendChild(h2Serre);
  blocSerre.appendChild(titreSerre);
  if (!serre.length) {
    const vide = document.createElement("p");
    vide.classList.add("sous-titre", "petit");
    vide.textContent = "Les objectifs en pause attendent ici. Tu y mets une plante quand tu veux faire de la place.";
    blocSerre.appendChild(vide);
  }
  serre.forEach((objectif) => blocSerre.appendChild(creerLigneObjectif(objectif)));
  const planter = document.createElement("button");
  planter.type = "button";
  planter.classList.add("lien");
  planter.textContent = "Planter un objectif dans la serre";
  planter.addEventListener("click", () => nouvelObjectif(true));
  blocSerre.appendChild(planter);
  zone.appendChild(blocSerre);

  // Le bouquet : les objectifs fleuris et cueillis
  const cueillis = jardin.objectifs.filter((o) => o.cueilliLe).sort((a, b) => b.cueilliLe.localeCompare(a.cueilliLe));
  if (cueillis.length) {
    const bouquet = document.createElement("details");
    bouquet.classList.add("carte", "carte-repliable", "bouquet");
    const titre = document.createElement("summary");
    const h2 = document.createElement("h2");
    h2.textContent = `Mon bouquet (${cueillis.length})`;
    titre.appendChild(h2);
    bouquet.appendChild(titre);
    const fleurs = document.createElement("div");
    fleurs.classList.add("fleurs-bouquet");
    cueillis.forEach((objectif) => {
      const fleur = document.createElement("button");
      fleur.type = "button";
      fleur.classList.add("fleur-bouquet");
      fleur.appendChild(dessinerPlante(objectif, 52));
      const nom = document.createElement("span");
      nom.textContent = objectif.nom;
      const date = document.createElement("span");
      date.classList.add("sous-titre", "petit");
      date.textContent = formaterDate(objectif.cueilliLe);
      fleur.append(nom, date);
      fleur.addEventListener("click", () => ouvrirObjectif(objectif.id));
      fleurs.appendChild(fleur);
    });
    bouquet.appendChild(fleurs);
    zone.appendChild(bouquet);
  }
  afficherCarteJardin();
}

function creerLigneObjectif(objectif) {
  const ligne = document.createElement("div");
  ligne.classList.add("ligne-serre");
  ligne.appendChild(dessinerPlante(objectif, 40));
  const texte = document.createElement("button");
  texte.type = "button";
  texte.classList.add("ligne-tache-texte", "bouton-texte");
  const fort = document.createElement("strong");
  fort.textContent = objectif.nom;
  const detail = document.createElement("span");
  detail.classList.add("sous-titre", "petit");
  const { faits, total } = avancement(objectif);
  detail.textContent = `${stadeDe(objectif).nom}${total ? ` · ${faits}/${total} petits pas` : ""}`;
  texte.append(fort, detail);
  texte.addEventListener("click", () => ouvrirObjectif(objectif.id));
  const sortir = document.createElement("button");
  sortir.type = "button";
  sortir.classList.add("bouton", "bouton-petit");
  sortir.textContent = "Au soleil";
  sortir.addEventListener("click", () => changerFocus(objectif, true));
  ligne.append(texte, sortir);
  return ligne;
}

function changerFocus(objectif, auSoleil) {
  if (auSoleil && enJardin().length >= FOCUS_MAX) {
    montrerPetitMessage("Trois plantes au soleil déjà : mets-en une dans la serre d'abord 🌱");
    return;
  }
  agirAvecAnnuler({
    tiroir: jardin,
    message: auSoleil ? `${objectif.nom} est au soleil 🌱` : `${objectif.nom} se repose dans la serre`,
    action: () => {
      objectifDe(objectif.id).focus = auSoleil;
    },
    apres: () => {
      sauvegarderJardin();
      afficherJardin();
      if (!feuilleObjectif.hidden) afficherFicheObjectif();
    },
  });
}

function nouvelObjectif(dansLaSerre) {
  const auSoleil = dansLaSerre !== true && enJardin().length < FOCUS_MAX;
  ouvrirEdition({
    titre: "Planter un objectif",
    champs: [
      { cle: "nom", nom: "Mon objectif", valeur: "" },
      { cle: "pas", nom: "Un tout premier petit pas (facultatif)", valeur: "" },
      { cle: "couleur", nom: "La couleur de sa fleur", type: "select", valeur: COULEURS_JARDIN[jardin.objectifs.length % COULEURS_JARDIN.length][0], options: COULEURS_JARDIN },
      { cle: "dateCible", nom: "Pour une date ? (facultatif)", type: "date", valeur: "" },
    ],
    enregistrer: (v) => {
      if (!v.nom.trim()) return;
      const objectif = {
        id: idJardin(),
        nom: majuscule(v.nom.trim()),
        couleur: v.couleur,
        focus: auSoleil,
        dateCible: v.dateCible || "",
        lien: null,
        creeLe: aujourdhuiEnTexte(),
        cueilliLe: "",
      };
      jardin.objectifs.push(objectif);
      if (v.pas.trim()) ajouterPas(objectif, v.pas.trim());
      sauvegarderJardin();
      afficherJardin();
      montrerPetitMessage(auSoleil ? "Une graine de plus dans ton jardin 🌱" : "Ta graine attend dans la serre 🌱");
    },
  });
}

function ajouterPas(objectif, nom, apresOrdre) {
  const pas = pasDe(objectif);
  let ordre = pas.length ? pas[pas.length - 1].ordre + 1 : 1;
  if (apresOrdre !== undefined) {
    // On décale ceux d'après pour se glisser juste derrière
    jardin.pas.forEach((p) => {
      if (p.objectifId === objectif.id && p.ordre > apresOrdre) p.ordre += 1;
    });
    ordre = apresOrdre + 1;
  }
  const nouveau = { id: idJardin(), objectifId: objectif.id, ordre, nom: majuscule(nom), fait: false, dateFait: "" };
  jardin.pas.push(nouveau);
  return nouveau;
}

// ---------- 4. La fiche d'un objectif ----------

const feuilleObjectif = document.getElementById("feuille-objectif");
let objectifOuvert = null;

function ouvrirObjectif(id) {
  objectifOuvert = id;
  afficherFicheObjectif();
  feuilleObjectif.hidden = false;
  voile.hidden = false;
}

function fermerObjectif() {
  feuilleObjectif.hidden = true;
  voile.hidden = true;
  objectifOuvert = null;
}

document.getElementById("fermer-objectif").addEventListener("click", fermerObjectif);
voile.addEventListener("click", () => {
  if (!feuilleObjectif.hidden) fermerObjectif();
});

function faireLePas(objectif, pas) {
  // On regarde à l'avance si la plante va grandir, pour le dire avec le bon mot
  const vrai = jardin.pas.find((x) => x.id === pas.id);
  const avant = STADES.indexOf(stadeDe(objectif));
  vrai.fait = !vrai.fait;
  const apres = stadeDe(objectif);
  vrai.fait = !vrai.fait;
  let message = vrai.fait ? "Petit pas à refaire, pas de souci" : "C'est fait 🌱";
  if (STADES.indexOf(apres) > avant) message = apres.code === "fleur" ? `${objectif.nom} a fleuri 🌸` : `${objectif.nom} devient ${apres.nom.toLowerCase()} 🌱`;
  agirAvecAnnuler({
    tiroir: jardin,
    message,
    action: () => {
      const p = jardin.pas.find((x) => x.id === pas.id);
      p.fait = !p.fait;
      p.dateFait = p.fait ? aujourdhuiEnTexte() : "";
    },
    apres: () => {
      sauvegarderJardin();
      afficherJardin();
      if (!feuilleObjectif.hidden) afficherFicheObjectif();
    },
  });
}

function decouperPas(objectif, pas) {
  ouvrirEdition({
    titre: "Le découper en plus petits pas",
    champs: [
      { cle: "a", nom: "Petit pas 1", valeur: pas.nom },
      { cle: "b", nom: "Petit pas 2", valeur: "" },
      { cle: "c", nom: "Petit pas 3", valeur: "" },
      { cle: "d", nom: "Petit pas 4 (facultatif)", valeur: "" },
    ],
    enregistrer: (v) => {
      const noms = [v.a, v.b, v.c, v.d].map((x) => (x || "").trim()).filter(Boolean);
      if (!noms.length) return;
      const p = jardin.pas.find((x) => x.id === pas.id);
      p.nom = majuscule(noms[0]);
      let ordre = p.ordre;
      noms.slice(1).forEach((nom) => {
        ajouterPas(objectif, nom, ordre);
        ordre += 1;
      });
      sauvegarderJardin();
      afficherJardin();
      afficherFicheObjectif();
      montrerPetitMessage("Plus petit, plus doux 🌱");
    },
  });
}

function texteDateCible(objectif) {
  if (!objectif.dateCible) return "";
  if (objectif.dateCible < aujourdhuiEnTexte() && stadeDe(objectif).code !== "fleur") {
    return `La date prévue (${formaterDate(objectif.dateCible)}) est passée. Pas grave : tu peux la changer, ou l'enlever.`;
  }
  return `Pour le ${formaterDate(objectif.dateCible)}`;
}

function afficherFicheObjectif() {
  const objectif = objectifDe(objectifOuvert);
  const zone = document.getElementById("objectif-contenu");
  zone.replaceChildren();
  if (!objectif) return;
  const stade = stadeDe(objectif);
  const { faits, total, part } = avancement(objectif);
  document.getElementById("titre-objectif").textContent = objectif.nom;

  // La plante, la jauge et la phrase douce
  const haut = document.createElement("div");
  haut.classList.add("fiche-objectif-haut");
  haut.appendChild(dessinerPlante(objectif, 110));
  const droite = document.createElement("div");
  droite.classList.add("fiche-objectif-texte");
  const phrase = document.createElement("p");
  phrase.classList.add("ecriture-main", "phrase-stade");
  phrase.textContent = stade.phrase;
  const jauge = document.createElement("div");
  jauge.classList.add("jauge-objectif");
  jauge.style.setProperty("--part", `${Math.round(part * 100)}%`);
  jauge.style.setProperty("--couleur", objectif.couleur);
  jauge.setAttribute("role", "progressbar");
  jauge.setAttribute("aria-valuenow", Math.round(part * 100));
  const compte = document.createElement("p");
  compte.classList.add("sous-titre", "petit");
  compte.textContent = total ? `${faits} petit${faits > 1 ? "s" : ""} pas sur ${total}` : "Pas encore de petit pas";
  droite.append(phrase, jauge, compte);
  const date = texteDateCible(objectif);
  if (date) {
    const quand = document.createElement("p");
    quand.classList.add("sous-titre", "petit");
    quand.textContent = date;
    droite.appendChild(quand);
  }
  haut.appendChild(droite);
  zone.appendChild(haut);

  // Ton prochain petit pas
  const prochain = prochainPas(objectif);
  if (prochain && !objectif.cueilliLe) {
    const bloc = document.createElement("div");
    bloc.classList.add("carte", "prochain-pas");
    const etiquette = document.createElement("p");
    etiquette.classList.add("etiquette");
    etiquette.textContent = "Ton prochain petit pas";
    const nom = document.createElement("p");
    nom.classList.add("prochain-pas-nom");
    nom.textContent = prochain.nom;
    const boutons = document.createElement("div");
    boutons.classList.add("envie-boutons");
    boutons.append(
      creerBoutonEnvie("C'est fait", () => faireLePas(objectif, prochain), true),
      creerBoutonEnvie("Trop gros ? Le découper", () => decouperPas(objectif, prochain)),
    );
    bloc.append(etiquette, nom, boutons);
    zone.appendChild(bloc);
  } else if (stade.code === "fleur" && !objectif.cueilliLe) {
    const bloc = document.createElement("div");
    bloc.classList.add("carte", "prochain-pas");
    const texte = document.createElement("p");
    texte.textContent = "Tous les petits pas sont faits. Tu peux la cueillir pour la garder dans ton bouquet, et faire de la place au soleil.";
    const cueillir = creerBoutonEnvie(
      "Cueillir et garder dans mon bouquet",
      () =>
        agirAvecAnnuler({
          tiroir: jardin,
          message: `${objectif.nom} rejoint ton bouquet 🌸`,
          action: () => {
            const o = objectifDe(objectif.id);
            o.cueilliLe = aujourdhuiEnTexte();
            o.focus = false;
          },
          apres: () => {
            sauvegarderJardin();
            fermerObjectif();
            afficherJardin();
          },
        }),
      true,
    );
    bloc.append(texte, cueillir);
    zone.appendChild(bloc);
  }

  // Ajouter un petit pas
  const form = document.createElement("form");
  form.classList.add("form-article-ligne");
  const champ = document.createElement("input");
  champ.type = "text";
  champ.classList.add("champ-note");
  champ.placeholder = "Ajouter un petit pas";
  champ.maxLength = 80;
  const plus = document.createElement("button");
  plus.type = "submit";
  plus.classList.add("bouton-rond", "bouton-rond-plein");
  plus.setAttribute("aria-label", "Ajouter le petit pas");
  plus.appendChild(creerIcone("plus"));
  form.append(champ, plus);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!champ.value.trim()) return;
    ajouterPas(objectif, champ.value.trim());
    if (objectif.cueilliLe) objectif.cueilliLe = "";
    sauvegarderJardin();
    afficherJardin();
    afficherFicheObjectif();
    document.querySelector("#objectif-contenu .form-article-ligne input").focus();
  });
  zone.appendChild(form);

  // La liste complète (repliée)
  const pas = pasDe(objectif);
  if (pas.length) {
    const liste = document.createElement("details");
    liste.classList.add("carte", "carte-repliable");
    const resume = document.createElement("summary");
    const h3 = document.createElement("h2");
    h3.textContent = `Tous les petits pas (${pas.length})`;
    resume.appendChild(h3);
    liste.appendChild(resume);
    pas.forEach((p) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-pas");
      const coche = document.createElement("button");
      coche.type = "button";
      coche.classList.add("bouton-fait-maison");
      coche.classList.toggle("deja-fait", p.fait);
      coche.setAttribute("aria-label", p.fait ? `${p.nom} : pas encore fait` : `${p.nom} : c'est fait`);
      coche.appendChild(creerIcone("check"));
      coche.addEventListener("click", () => faireLePas(objectif, p));
      const nom = document.createElement("span");
      nom.classList.add("ligne-tache-texte");
      nom.textContent = p.nom;
      if (p.fait) nom.classList.add("pas-fait");
      const modifier = creerBoutonModifier(`Modifier ${p.nom}`, () =>
        ouvrirEdition({
          titre: "Modifier le petit pas",
          champs: [{ cle: "nom", nom: "Petit pas", valeur: p.nom }],
          enregistrer: (v) => {
            if (v.nom.trim()) p.nom = v.nom.trim();
            sauvegarderJardin();
            afficherFicheObjectif();
          },
        }),
      );
      const retirer = document.createElement("button");
      retirer.type = "button";
      retirer.classList.add("bouton-supprimer");
      retirer.setAttribute("aria-label", `Retirer ${p.nom}`);
      retirer.appendChild(creerIcone("x"));
      retirer.addEventListener("click", () =>
        agirAvecAnnuler({
          tiroir: jardin,
          message: "Petit pas retiré",
          action: () => {
            jardin.pas = jardin.pas.filter((x) => x.id !== p.id);
          },
          apres: () => {
            sauvegarderJardin();
            afficherJardin();
            afficherFicheObjectif();
          },
        }),
      );
      ligne.append(coche, nom, modifier, retirer);
      liste.appendChild(ligne);
    });
    zone.appendChild(liste);
  }

  // Le lien avec le reste du hub
  zone.appendChild(creerBlocLien(objectif));

  // Les actions
  const actions = document.createElement("div");
  actions.classList.add("envie-boutons", "actions-objectif");
  actions.appendChild(
    creerBoutonEnvie("Modifier", () =>
      ouvrirEdition({
        titre: "Modifier l'objectif",
        champs: [
          { cle: "nom", nom: "Mon objectif", valeur: objectif.nom },
          { cle: "couleur", nom: "La couleur de sa fleur", type: "select", valeur: objectif.couleur, options: COULEURS_JARDIN },
          { cle: "dateCible", nom: "Pour une date ? (facultatif)", type: "date", valeur: objectif.dateCible },
        ],
        enregistrer: (v) => {
          objectif.nom = v.nom.trim() || objectif.nom;
          objectif.couleur = v.couleur;
          objectif.dateCible = v.dateCible || "";
          sauvegarderJardin();
          afficherJardin();
          afficherFicheObjectif();
        },
      }),
    ),
  );
  if (!objectif.cueilliLe) {
    actions.appendChild(
      objectif.focus
        ? creerBoutonEnvie("Mettre dans la serre", () => changerFocus(objectif, false))
        : creerBoutonEnvie("Mettre au soleil", () => changerFocus(objectif, true)),
    );
  } else {
    actions.appendChild(
      creerBoutonEnvie("La replanter", () => {
        objectif.cueilliLe = "";
        objectif.focus = enJardin().length < FOCUS_MAX;
        sauvegarderJardin();
        afficherJardin();
        afficherFicheObjectif();
      }),
    );
  }
  zone.appendChild(actions);
  const supprimer = document.createElement("button");
  supprimer.type = "button";
  supprimer.classList.add("lien", "lien-vider-repas");
  supprimer.textContent = "Retirer cet objectif";
  supprimer.addEventListener("click", () => {
    fermerObjectif();
    agirAvecAnnuler({
      tiroir: jardin,
      message: `« ${objectif.nom} » retiré`,
      action: () => {
        jardin.objectifs = jardin.objectifs.filter((o) => o.id !== objectif.id);
        jardin.pas = jardin.pas.filter((p) => p.objectifId !== objectif.id);
      },
      apres: () => {
        sauvegarderJardin();
        afficherJardin();
      },
    });
  });
  zone.appendChild(supprimer);
}

// ---------- 5. Les liens avec le reste du hub ----------

function choixDeLiens() {
  const choix = [];
  if (typeof budget !== "undefined" && moduleActif("budget")) {
    budget.epargne.projets.forEach((p) => choix.push(["epargne", p.id, `Épargne : ${p.nom}`]));
  }
  if (typeof atelier !== "undefined" && moduleActif("atelier") && atelier.loisirs) {
    atelier.loisirs.filter((l) => l.etape !== "range").forEach((l) => choix.push(["loisir", l.id, `Loisir : ${l.nom}`]));
  }
  if (typeof maison !== "undefined" && moduleActif("maison") && maison.installee) {
    maison.pieces.forEach((p) => choix.push(["piece", p.id, `Maison : ${p.nom}`]));
  }
  return choix;
}

function decrireLien(lien) {
  if (!lien) return null;
  if (lien.type === "epargne" && typeof budget !== "undefined") {
    const projet = budget.epargne.projets.find((p) => p.id === lien.id);
    if (!projet) return null;
    const part = projet.objectif ? Math.min(100, Math.round((projet.dejaDeCote / projet.objectif) * 100)) : 0;
    return {
      texte: `Épargne « ${projet.nom} » : ${formaterMontant(projet.dejaDeCote)} sur ${formaterMontant(projet.objectif)} (${part} %)`,
      aller: () => {
        fermerObjectif();
        afficherEcran("budget");
        const onglet = document.querySelector('[data-panneau="panneau-epargne"]');
        if (onglet) onglet.click();
      },
    };
  }
  if (lien.type === "loisir" && typeof atelier !== "undefined") {
    const loisir = (atelier.loisirs || []).find((l) => l.id === lien.id);
    if (!loisir) return null;
    return {
      texte: `Loisir « ${loisir.nom} » · ${(loisir.essais || []).length} essai${(loisir.essais || []).length > 1 ? "s" : ""}`,
      aller: () => {
        fermerObjectif();
        afficherEcran("atelier");
        ouvrirFicheLoisir(loisir.id);
      },
    };
  }
  if (lien.type === "piece" && typeof maison !== "undefined") {
    const piece = pieceDe(lien.id);
    if (!piece) return null;
    return {
      texte: `Maison : ${piece.nom} (${NOMS_ETATS[etatPiece(piece)].toLowerCase()})`,
      aller: () => {
        fermerObjectif();
        afficherEcran("maison");
        pieceOuverte = piece.id;
        afficherMaison();
      },
    };
  }
  return null;
}

function creerBlocLien(objectif) {
  const bloc = document.createElement("div");
  bloc.classList.add("bloc-lien-objectif");
  const titre = document.createElement("p");
  titre.classList.add("etiquette", "etiquette-espacee");
  titre.textContent = "Relié à";
  bloc.appendChild(titre);
  const lien = decrireLien(objectif.lien);
  if (lien) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("carte", "carte-lien", "lien-objectif");
    const texte = document.createElement("span");
    texte.classList.add("carte-lien-texte");
    texte.textContent = lien.texte;
    bouton.append(texte, creerIcone("chevron-right"));
    bouton.addEventListener("click", lien.aller);
    bloc.appendChild(bouton);
  }
  const choix = choixDeLiens();
  if (!choix.length && !lien) {
    const rien = document.createElement("p");
    rien.classList.add("sous-titre", "petit");
    rien.textContent = "Tu pourras relier cet objectif à un projet d'épargne, un loisir de l'atelier ou une pièce de la maison.";
    bloc.appendChild(rien);
    return bloc;
  }
  const select = document.createElement("select");
  select.classList.add("champ-note");
  select.setAttribute("aria-label", "Relier cet objectif");
  const aucun = document.createElement("option");
  aucun.value = "";
  aucun.textContent = "Rien (pas de lien)";
  select.appendChild(aucun);
  choix.forEach(([type, id, nom]) => {
    const option = document.createElement("option");
    option.value = `${type}|${id}`;
    option.textContent = nom;
    select.appendChild(option);
  });
  select.value = objectif.lien ? `${objectif.lien.type}|${objectif.lien.id}` : "";
  select.addEventListener("change", () => {
    if (!select.value) objectif.lien = null;
    else {
      const [type, id] = select.value.split("|");
      objectif.lien = { type, id: isNaN(Number(id)) || String(Number(id)) !== id ? id : Number(id) };
    }
    sauvegarderJardin();
    afficherFicheObjectif();
  });
  bloc.appendChild(select);
  return bloc;
}

// ---------- 6. La carte de l'accueil ----------
// Le prochain petit pas d'une plante au soleil (une à la fois, elles tournent chaque jour)

function afficherCarteJardin() {
  const carte = document.querySelector('[data-carte="jardin"]');
  if (!carte) return;
  const zone = document.getElementById("accueil-jardin");
  zone.replaceChildren();
  const avecPas = enJardin().filter((o) => prochainPas(o));
  carte.dataset.vide = avecPas.length ? "false" : "true";
  if (avecPas.length) {
    const numeroDuJour = Math.floor(texteEnDate(aujourdhuiEnTexte()) / 86400000);
    const objectif = avecPas[numeroDuJour % avecPas.length];
    const pas = prochainPas(objectif);
    const ligne = document.createElement("div");
    ligne.classList.add("accueil-jardin-ligne");
    ligne.appendChild(dessinerPlante(objectif, 48));
    const texte = document.createElement("span");
    texte.classList.add("ligne-tache-texte");
    const fort = document.createElement("strong");
    fort.textContent = pas.nom;
    const detail = document.createElement("span");
    detail.classList.add("sous-titre", "petit");
    detail.textContent = `Pour « ${objectif.nom} »`;
    texte.append(fort, detail);
    const fait = document.createElement("button");
    fait.type = "button";
    fait.classList.add("bouton-fait-maison");
    fait.setAttribute("aria-label", `${pas.nom} : c'est fait`);
    fait.appendChild(creerIcone("check"));
    fait.addEventListener("click", (e) => {
      e.stopPropagation();
      faireLePas(objectif, pas);
    });
    ligne.append(texte, fait);
    zone.appendChild(ligne);
  }
  if (typeof placerCartesAccueil === "function") placerCartesAccueil();
}

document.getElementById("planter-objectif").addEventListener("click", () => nouvelObjectif());

afficherJardin();
