// =====================================================
// Le ciel d'Astarée
//   1. le petit ciel en haut de chaque page (et la feuille claire en dessous)
//   2. ton astre (l'avatar, en haut à droite) et son choix dans les réglages
//   3. la lune du jour : sa phase, dans le bon sens selon l'hémisphère
//   4. l'accueil : un ciel qui suit l'heure, la lune, et une petite bulle
// Ce fichier est chargé en dernier : il range les écrans une fois que tout est prêt.
// =====================================================

// ---------- 3. La lune du jour ----------

const MOIS_LUNAIRE = 29.530588853;
const NOUVELLE_LUNE_DE_REFERENCE = Date.UTC(2000, 0, 6, 18, 14); // une nouvelle lune connue

// L'âge de la lune en jours (0 = nouvelle lune, ~14,8 = pleine lune)
function ageDeLaLune(date = new Date()) {
  const jours = (date.getTime() - NOUVELLE_LUNE_DE_REFERENCE) / 86400000;
  return ((jours % MOIS_LUNAIRE) + MOIS_LUNAIRE) % MOIS_LUNAIRE;
}

function nomDeLaPhase(age) {
  if (age < 1.85) return "Nouvelle lune";
  if (age < 7.38) return "Premier croissant";
  if (age < 9.23) return "Premier quartier";
  if (age < 13.9) return "Lune gibbeuse croissante";
  if (age < 15.8) return "Pleine lune";
  if (age < 21.2) return "Lune gibbeuse décroissante";
  if (age < 23.1) return "Dernier quartier";
  if (age < 27.7) return "Dernier croissant";
  return "Nouvelle lune";
}

// Les fuseaux horaires de l'hémisphère sud (pour deviner le sens de la lune)
const FUSEAUX_SUD = /^(Australia|Antarctica)\/|^Pacific\/(Noumea|Auckland|Chatham|Fiji|Tahiti|Marquesas|Gambier|Efate|Guadalcanal|Port_Moresby|Tongatapu|Apia|Pago_Pago|Wallis|Norfolk|Rarotonga|Niue|Pitcairn|Easter|Galapagos|Fakaofo|Funafuti|Nauru|Bougainville)$|^America\/(Sao_Paulo|Argentina\/.*|Buenos_Aires|Santiago|Lima|La_Paz|Asuncion|Montevideo|Punta_Arenas|Campo_Grande|Cuiaba|Recife|Bahia|Maceio|Fortaleza|Belem|Porto_Velho|Rio_Branco|Manaus|Noronha|Araguaina)$|^Africa\/(Johannesburg|Maputo|Windhoek|Harare|Lusaka|Gaborone|Maseru|Mbabane|Blantyre|Lubumbashi|Kinshasa|Luanda|Dar_es_Salaam|Kigali|Bujumbura)$|^Indian\/(Reunion|Mauritius|Antananarivo|Mayotte|Comoro|Kerguelen|Chagos|Cocos|Christmas)$|^Asia\/(Jakarta|Makassar|Jayapura|Dili)$/;

function hemisphereSud() {
  if (apparence.hemisphere === "sud") return true;
  if (apparence.hemisphere === "nord") return false;
  try {
    return FUSEAUX_SUD.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  } catch (e) {
    return false;
  }
}

// La lune dessinée : la partie éclairée, avec la limite d'ombre en ellipse.
// Au nord, la lune croissante est éclairée à droite ; au sud, à gauche.
function dessinerLune(taille, age = ageDeLaLune(), sud = hemisphereSud()) {
  const angle = (2 * Math.PI * age) / MOIS_LUNAIRE;
  const eclairee = (1 - Math.cos(angle)) / 2; // de 0 (nouvelle) à 1 (pleine)
  const croissante = age < MOIS_LUNAIRE / 2;
  const aDroite = croissante !== sud;
  const r = 40;
  const rx = Math.abs(1 - 2 * eclairee) * r;
  // Partie éclairée : demi-cercle du côté lumineux, puis la limite d'ombre
  const tour = `M50 ${50 - r} A${r} ${r} 0 0 1 50 ${50 + r}`;
  const limite = `A${rx.toFixed(2)} ${r} 0 0 ${eclairee < 0.5 ? 0 : 1} 50 ${50 - r}Z`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", taille);
  svg.setAttribute("height", taille);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", nomDeLaPhase(age));
  svg.innerHTML = `<circle cx="50" cy="50" r="${r}" fill="#2E2A5C" opacity="0.14"/><path d="${tour} ${limite}" fill="#F4C95D" transform="${aDroite ? "" : "translate(100 0) scale(-1 1)"}"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="#2E2A5C" stroke-opacity="0.18" stroke-width="1.5"/>`;
  return svg;
}

// La lune du jour, en petit, pour l'Agenda (sur « aujourd'hui »)
function creerLuneDuJour() {
  const zone = document.createElement("span");
  zone.classList.add("lune-agenda");
  const age = ageDeLaLune();
  zone.appendChild(dessinerLune(22, age));
  const nom = document.createElement("span");
  nom.textContent = nomDeLaPhase(age);
  zone.appendChild(nom);
  return zone;
}

// ---------- 1. Le petit ciel en haut de chaque page ----------

function creerEtoiles(graine, nombre) {
  const zone = document.createElement("div");
  zone.classList.add("ciel-etoiles");
  zone.setAttribute("aria-hidden", "true");
  let x = graine * 9301 + 49297;
  const hasard = () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
  for (let i = 0; i < nombre; i++) {
    const etoile = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    etoile.setAttribute("viewBox", "0 0 24 24");
    const taille = 6 + Math.round(hasard() * 9);
    etoile.setAttribute("width", taille);
    etoile.setAttribute("height", taille);
    etoile.style.left = `${Math.round(hasard() * 70) + 5}%`;
    etoile.style.top = `${Math.round(hasard() * 75) + 8}%`;
    etoile.classList.toggle("etoile-or", hasard() > 0.55);
    etoile.innerHTML = '<path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z"/>';
    zone.appendChild(etoile);
  }
  return zone;
}

function creerBoutonAstre() {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.classList.add("avatar-astre");
  bouton.setAttribute("aria-label", "Mon petit coin");
  bouton.setAttribute("aria-haspopup", "dialog");
  bouton.appendChild(dessinerAstre(apparence.astre, 52));
  bouton.addEventListener("click", (e) => {
    if (typeof ouvrirPetitCoin === "function") ouvrirPetitCoin(bouton);
    else ouvrirChoixAstre();
    e.stopPropagation();
  });
  return bouton;
}

function ouvrirChoixAstre() {
  afficherEcran("reglages");
  const carte = document.getElementById("carte-apparence");
  if (carte) {
    carte.open = true; // (reglages.js ouvre aussi sa famille)
    setTimeout(() => document.getElementById("choix-astre").scrollIntoView({ behavior: "smooth", block: "center" }), 120);
  }
}

// Les éléments du haut d'un écran qui montent dans le ciel
function estDuHaut(element, precedent) {
  if (element.matches("button.retour, h1, .accueil-entete, .entete-agenda")) return true;
  // le petit résumé juste sous le titre
  return element.matches("p.sous-titre") && precedent && precedent.matches("h1, .accueil-entete");
}

function rangerEcran(ecran, numero) {
  if (ecran.classList.contains("avec-ciel")) return;
  const ciel = document.createElement("div");
  ciel.classList.add("ciel-ecran");
  ciel.appendChild(creerEtoiles(numero + 3, ecran.id === "accueil" ? 9 : 5));
  const contenu = document.createElement("div");
  contenu.classList.add("ciel-contenu");
  ciel.appendChild(contenu);

  if (ecran.id === "agenda") {
    const entete = ecran.querySelector(".entete-agenda");
    if (entete) contenu.appendChild(entete);
  }
  let precedent = null;
  while (ecran.firstElementChild && estDuHaut(ecran.firstElementChild, precedent)) {
    precedent = ecran.firstElementChild;
    contenu.appendChild(precedent);
  }

  const feuille = document.createElement("div");
  feuille.classList.add("feuille-ecran");
  while (ecran.firstChild) feuille.appendChild(ecran.firstChild);
  ciel.appendChild(creerBoutonAstre());
  ecran.append(ciel, feuille);
  ecran.classList.add("avec-ciel");
}

// ---------- 4. L'accueil : un ciel qui suit l'heure ----------

function momentDuCiel(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 5 && h < 9.5) return "aube";
  if (h >= 9.5 && h < 17) return "jour";
  if (h >= 17 && h < 19.5) return "crepuscule";
  return "nuit";
}

// La petite bulle : une seule chose utile, ou un mot doux
function messageDuCiel() {
  try {
    const aujourdhui = aujourdhuiEnTexte();
    if (typeof repasDu === "function" && typeof moduleActif === "function" && moduleActif("repas")) {
      const demain = ajouterJours(aujourdhui, 1);
      const aSortir = momentsDu(demain).map((m) => repasDu(demain, m)).find((r) => r && r.platPretId && !r.sorti);
      if (aSortir) return `Pense à sortir ${aSortir.texte.replace(" (congélateur)", "")} du congélateur pour demain`;
    }
    if (typeof rappelPhotoDuJour === "function" && moduleActif("journal")) {
      const evenement = rappelPhotoDuJour();
      if (evenement) return `Aujourd'hui : ${evenement.titre}. Pense à une photo !`;
    }
    // La santé : un rappel doux, un jour sur trois (pas tous les jours)
    if (typeof rappelSante === "function" && new Date().getDate() % 3 === 0) {
      const rappel = rappelSante();
      if (rappel) return rappel;
    }
    if (typeof repasDu === "function" && moduleActif("repas") && new Date().getHours() < 20) {
      const soir = repasDu(aujourdhui, "soir");
      if (soir && !repasVide(soir)) return `Ce soir : ${nomDuRepas(soir)}`;
    }
  } catch (e) {
    // pas grave : on passe au mot doux
  }
  const mots = {
    aube: [
      "Une nouvelle journée se lève, tout doux.",
      "Bien dormi ? Une chose à la fois aujourd'hui.",
      "Le ciel s'éclaire, prends ton temps.",
      "Un verre d'eau, une respiration, et on y va.",
      "Aujourd'hui n'a pas besoin d'être parfait.",
      "Le soleil se lève aussi doucement que toi.",
      "Une petite étoile pour bien commencer ?",
      "Commence par la chose la plus douce.",
      "Les oiseaux sont déjà levés, toi tu as le droit de traîner.",
      "Un petit-déjeuner, c'est déjà prendre soin de toi.",
      "Ouvre la fenêtre, laisse entrer le jour.",
      "Pas de course aujourd'hui, juste un chemin.",
      "Ton café (ou ton thé) mérite qu'on le savoure.",
      "Trois choses suffisent pour une belle journée.",
      "Il reste des étoiles cachées dans le bleu.",
      "Tu n'as rien à prouver ce matin.",
      "Une journée neuve, rien que pour toi.",
      "Doucement le matin, pas trop vite le soir.",
      "Étire-toi comme un chat avant de commencer.",
      "Ce matin, choisis une seule priorité.",
      "Le jour se lève sans se presser, toi non plus.",
      "Un sourire au miroir, c'est gratuit.",
      "Les premières lueurs sont pour les rêveuses.",
      "Garde un peu de douceur pour toi aujourd'hui.",
      "Une chose après l'autre, et tout ira.",
      "Le matin est une page blanche, écris-la doucement.",
      "Respire l'air du matin avant les écrans.",
      "Tu peux commencer petit, c'est déjà commencer.",
      "Le ciel a mis ses plus jolies couleurs pour toi.",
      "Aujourd'hui, une petite victoire suffira.",
      "Prends ton temps pour te réveiller vraiment.",
      "Une musique douce pour démarrer ?",
    ],
    jour: [
      "Une étoile à la fois.",
      "Tu avances, même tout doucement.",
      "Pense à boire un verre d'eau.",
      "Une pause compte aussi comme un pas.",
      "Ce que tu as fait ce matin compte déjà.",
      "Respire : rien ne presse vraiment.",
      "Un petit pas vaut mieux qu'un grand plan.",
      "Tu as le droit de faire moins aujourd'hui.",
      "Lève les yeux de l'écran, le ciel est toujours là.",
      "Un petit en-cas, une petite pause ?",
      "Ce qui compte, c'est d'avancer à ton rythme.",
      "Tu peux cocher une chose et t'en féliciter.",
      "Le milieu de journée est un bon moment pour souffler.",
      "Même les étoiles se reposent le jour.",
      "Pas besoin de tout finir pour bien faire.",
      "Quelques pas dehors, ça compte aussi.",
      "Ta liste peut attendre cinq minutes.",
      "Sois aussi gentille avec toi qu'avec les autres.",
      "Une chose de faite, c'est une chose de faite.",
      "Bois un verre d'eau, ton cerveau te dira merci.",
      "Un nuage passe, puis un autre : rien ne dure, même le stress.",
      "Tu fais de ton mieux, et c'est assez.",
      "Une petite marche après le repas ?",
      "Ce n'est pas grave d'avoir besoin d'une pause.",
      "Tes épaules : relâche-les un peu.",
      "Coche une petite chose, juste pour le plaisir.",
      "Aujourd'hui compte, même s'il est ordinaire.",
      "Ferme les yeux trente secondes, le monde t'attendra.",
      "Une tâche à la fois, c'est la plus rapide.",
      "Le ciel ne se presse jamais, et il est toujours beau.",
      "Tu as le droit de dire non à une chose de plus.",
      "Un fruit, un verre d'eau, et on repart.",
    ],
    crepuscule: [
      "La journée se pose doucement.",
      "Ce qui n'est pas fait attendra demain.",
      "Un petit moment pour toi ?",
      "Le ciel rosit, tu peux ralentir.",
      "Regarde tout ce que tu as déjà traversé.",
      "Un thé, une musique douce, et c'est bien.",
      "Les étoiles arrivent, la journée se range.",
      "Tu en as fait assez pour aujourd'hui.",
      "Range une chose, pas toute la maison.",
      "Le soir, on ne rattrape rien : on se pose.",
      "Quelques pages avant le dîner ?",
      "Allume une petite lumière, c'est l'heure douce.",
      "Le ciel change de couleur, toi aussi tu peux changer de rythme.",
      "Une douche chaude et la journée glisse.",
      "Note une jolie chose de ta journée.",
      "Ce soir, on cuisine simple et bon.",
      "Les nuages s'en vont, les soucis aussi.",
      "Tu as traversé la journée : bravo.",
      "Le crépuscule, c'est la pause du ciel.",
      "Un câlin, un plaid, un bon livre.",
      "La lumière dorée, c'est le cadeau de la fin de journée.",
      "Laisse la journée glisser de tes épaules.",
      "Ce soir, rien à prouver, tout à savourer.",
      "Une tisane et ta série du moment ?",
      "Tu peux être fière de ta journée, même petite.",
      "Les étoiles s'allument une à une, sans se presser.",
      "Pose ton sac, pose tes soucis.",
      "Un petit tour dehors pour voir le ciel rosir ?",
      "Le soir, on range le cœur avant la maison.",
      "Doucement, la journée se plie comme un plaid.",
      "Un repas simple, c'est déjà prendre soin de toi.",
      "Le plus dur est fait, place au doux.",
    ],
    nuit: [
      "Belle soirée sous les étoiles.",
      "Le ciel veille, tu peux te reposer.",
      "Une étoile pour ton journal ?",
      "Ce soir, rien d'autre à porter.",
      "Demain est une page toute neuve.",
      "Éteins doucement les écrans, la lune s'occupe du reste.",
      "Merci à toi pour cette journée.",
      "Dors bien, petite étoile.",
      "La lune garde tes idées pour demain.",
      "Pose ton téléphone, les étoiles n'ont pas d'écran.",
      "Une dernière page, puis dodo ?",
      "Ce que tu n'as pas fait n'a pas d'importance cette nuit.",
      "Respire lentement, compte les étoiles.",
      "Le monde peut attendre jusqu'à demain.",
      "Tu as bien mérité ton oreiller.",
      "La nuit est douce, toi aussi.",
      "Un vœu sous les étoiles ?",
      "Demain, le ciel se lèvera avec toi.",
      "Ferme les yeux, tout est rangé.",
      "Fais de beaux rêves, pleins de livres et d'étoiles.",
      "La lune t'envoie un bisou.",
      "Chaque étoile là-haut veille un peu sur toi.",
      "Demain sera là bien assez tôt.",
      "Un dernier verre d'eau, et au lit.",
      "Ton oreiller t'attend comme un vieil ami.",
      "La nuit efface les brouillons de la journée.",
      "Tu as fait assez. Tu es assez.",
      "Laisse tes pensées s'envoler comme des étoiles filantes.",
      "Un plaid, une lumière douce, le silence.",
      "Les étoiles brillent mieux quand on se repose.",
      "Écris une jolie chose avant de dormir ?",
      "Bonne nuit, petite constellation.",
    ],
  };
  // Quelques mots qui dépendent de ta journée (un livre en cours, une partie de D&D, le week-end…)
  const moment = momentDuCiel();
  const extras = [];
  const jourSemaine = new Date().getDay();
  try {
    if (jourSemaine === 0) extras.push("Dimanche tout doux : rien d'obligatoire.");
    if (jourSemaine === 6) extras.push("Samedi : un peu de temps rien que pour toi ?");
    if (jourSemaine === 5 && moment !== "aube") extras.push("Vendredi ! Le week-end arrive tout doucement.");
    if (typeof livres !== "undefined" && livres.liste && (moment === "crepuscule" || moment === "nuit")) {
      const enCours = livres.liste.find((l) => l.statut === "encours");
      if (enCours) extras.push(`Quelques pages de « ${enCours.titre} » ce soir ?`);
    }
    if (typeof dnd !== "undefined" && dnd.campagnes && dnd.campagnes.some((c) => c.prochaine && c.prochaine.date === aujourdhuiEnTexte())) {
      extras.push("Session de D&D aujourd'hui : que les dés te soient doux ✦");
    }
    const mois = new Date().getMonth();
    const jourDuMois = new Date().getDate();
    if (mois === 11 && jourDuMois >= 15 && jourDuMois <= 25) extras.push("Noël approche : une petite lumière de plus dans le ciel ✨");
    if (mois === 11 && jourDuMois >= 26) extras.push("L'année se termine tout doucement : regarde le chemin parcouru.");
    if (mois === 0 && jourDuMois <= 7) extras.push("Une année toute neuve, à ton rythme.");
    if (typeof prochainsVoyages === "function" && typeof moduleActif === "function" && moduleActif("voyage")) {
      const v = prochainsVoyages()[0];
      if (v && v.debut > aujourdhuiEnTexte()) {
        const n = Math.round((texteEnDate(v.debut) - texteEnDate(aujourdhuiEnTexte())) / 86400000);
        if (n <= 30) extras.push(n === 1 ? `Demain, ${v.nom} ! La valise est prête ?` : `${v.nom} dans ${n} jours ✈️`);
      }
    }
    if (typeof grilleBA === "function" && typeof anneeDuBingo === "function" && bingoAnnee.grilles[anneeDuBingo()]) {
      const c = grilleBA(anneeDuBingo()).cases.find((x, i) => i !== 12 && x && !x.fait && !x.source);
      if (c && moment !== "nuit") extras.push(`Et si tu avançais « ${c.texte} » de ton bingo ?`);
    }
    if (typeof atelier !== "undefined" && atelier.loisirs && moment !== "aube" && atelier.loisirs.some((l) => /crochet/i.test(l.nom) && (l.projets || []).some((p) => !p.fini))) {
      extras.push("Quelques rangs de crochet pour te détendre ?");
    }
  } catch (e) {
    // les extras sont un bonus
  }
  // Une phrase différente chaque jour (selon le jour de l'année)
  const debutAnnee = new Date(new Date().getFullYear(), 0, 0);
  const jourDeLAnnee = Math.floor((Date.now() - debutAnnee) / 86400000);
  // Un mot de ta journée un jour sur deux, sinon un mot doux
  if (extras.length && jourDeLAnnee % 2 === 0) return extras[Math.floor(jourDeLAnnee / 2) % extras.length];
  const liste = mots[moment];
  return liste[jourDeLAnnee % liste.length];
}

function afficherCielAccueil() {
  const ecran = document.getElementById("accueil");
  const ciel = ecran && ecran.querySelector(".ciel-ecran");
  if (!ciel) return;
  const moment = apparence.cielHeure ? momentDuCiel() : "jour";
  ecran.dataset.moment = moment;
  let bulle = ciel.querySelector(".bulle-ciel");
  if (!bulle) {
    bulle = document.createElement("p");
    bulle.classList.add("bulle-ciel");
    ciel.appendChild(bulle);
  }
  bulle.textContent = messageDuCiel();
}

// ---------- 2. Le choix de ton astre ----------

function afficherChoixAstre() {
  const zone = document.getElementById("choix-astre");
  if (!zone) return;
  zone.replaceChildren();
  ASTRES.forEach(([code, nom]) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.classList.add("astre-choix");
    bouton.classList.toggle("choisi", apparence.astre === code);
    bouton.setAttribute("aria-pressed", apparence.astre === code);
    bouton.setAttribute("aria-label", nom);
    bouton.appendChild(dessinerAstre(code, 56));
    const legende = document.createElement("span");
    legende.textContent = nom;
    bouton.appendChild(legende);
    bouton.addEventListener("click", () => {
      apparence.astre = code;
      enregistrerApparence();
      montrerPetitMessage(`${nom} : c'est ton astre 🌙`);
    });
    zone.appendChild(bouton);
  });
}

// Tout redessiner (après un réglage, ou quand l'heure tourne)
function rafraichirCiel() {
  document.querySelectorAll(".avatar-astre").forEach((b) => b.replaceChildren(dessinerAstre(apparence.astre, 52)));
  afficherCielAccueil();
  afficherChoixAstre();
}

// ---------- 5. Les icônes des pages (les petites tuiles pastel) ----------
function poserIconesPages() {
  if (typeof dessinerIconePage !== "function") return;
  // Les cartes qui mènent à une page (Foyer, Moi)
  document.querySelectorAll(".carte-lien[data-ecran] .carte-lien-icone").forEach((zone) => {
    const icone = dessinerIconePage(zone.closest("[data-ecran]").dataset.ecran, 52);
    if (!icone) return;
    zone.replaceChildren(icone);
    zone.classList.add("avec-tuile");
  });
  // La barre du bas
  document.querySelectorAll(".barre-nav .onglet[data-ecran]").forEach((onglet) => {
    const icone = dessinerIconePage(onglet.dataset.ecran, 34);
    const ancienne = onglet.querySelector("i, svg");
    if (icone && ancienne) ancienne.replaceWith(icone);
  });
  // Le + : une étoile (sur téléphone)
  const plus = document.querySelector(".barre-nav .bouton-plus");
  const etoile = dessinerIconePage("ajouter", 58);
  if (plus && etoile && !plus.querySelector(".icone-page")) plus.prepend(etoile);
}

document.querySelectorAll("section.ecran").forEach(rangerEcran);
poserIconesPages();
rafraichirCiel();
setInterval(afficherCielAccueil, 10 * 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) afficherCielAccueil();
});
