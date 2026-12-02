// =====================================================
// La saisie rapide : « dentiste jeudi 10h » → un rendez-vous tout prêt
//   comprendreSaisie(texte, aujourdhui) lit une phrase en français et en sort
//   { titre, date, heure, heureFin, type, categorie, trouve: [ce qu'on a compris] }.
//   Rien n'est obligatoire : ce qu'on ne comprend pas reste dans le titre.
//   Exemples : « anniv Léa 12 mars », « resto vendredi de 19h à 21h »,
//   « impôts dans 3 jours », « ciné demain soir », « réunion le 15/01 à 9h30 ».
// =====================================================

const JOURS_SAISIE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOIS_SAISIE = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];

// Les mots qui font deviner une catégorie (seulement si tu l'as gardée)
const MOTS_CATEGORIES = {
  sante: ["dentiste", "medecin", "docteur", "kine", "osteo", "ophtalmo", "gyneco", "pharmacie", "vaccin", "prise de sang", "radio", "dermato", "psy", "sage-femme", "orthodontiste", "laboratoire", "labo"],
  travail: ["reunion", "boulot", "travail", "formation", "visio", "call", "entretien annuel", "seminaire", "bureau"],
  sorties: ["resto", "restaurant", "cine", "cinema", "concert", "apero", "soiree", "sortie", "plage", "expo", "spectacle", "bowling", "karaoke", "brunch"],
  maison: ["menage", "plombier", "electricien", "livraison", "jardin", "bricolage", "artisan", "demenagement"],
  admin: ["impots", "banque", "caf", "cafat", "mairie", "papiers", "assurance", "prefecture", "poste", "notaire", "passeport", "carte d'identite", "declaration"],
};

// « Écrit à la main » → sans accents, en minuscules (pour comparer)
function simplifierSaisie(texte) {
  return texte
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function deuxChiffres(n) {
  return String(n).padStart(2, "0");
}

function heureEnTexte(h, m = 0) {
  return `${deuxChiffres(Math.min(23, h))}:${deuxChiffres(Math.min(59, m))}`;
}

function comprendreSaisie(texte, aujourdhui = aujourdhuiEnTexte()) {
  const resultat = { titre: texte.trim(), date: null, heure: "", heureFin: "", type: null, categorie: null, trouve: [] };
  if (!texte.trim()) return resultat;
  // On travaille sur une version simplifiée, mais on retire les morceaux du vrai texte
  let reste = ` ${texte} `;
  const simple = () => simplifierSaisie(reste);
  // Retire un morceau trouvé (aux mêmes positions : la simplification ne change pas les longueurs… sauf œ)
  const retirer = (debut, longueur) => {
    reste = `${reste.slice(0, debut)} ${reste.slice(debut + longueur)}`;
  };
  const chercher = (regex) => {
    const m = regex.exec(simple());
    if (m) retirer(m.index, m[0].length);
    return m;
  };
  const dateDe = (jour, mois, annee) => {
    let a = annee || Number(aujourdhui.slice(0, 4));
    let d = `${a}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
    // Une date passée sans année : c'est l'an prochain
    if (!annee && d < aujourdhui) d = `${a + 1}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
    return d;
  };

  // 1. Anniversaire
  if (chercher(/\b(anniv(ersaire)?)( de| d')?\b/)) {
    resultat.type = "anniversaire";
    resultat.trouve.push("anniversaire");
  }

  // 2. Les heures : « de 19h à 21h », « 10h-11h30 », « à 10h30 », « 9:15 », « midi »
  let m = chercher(/\b(de |entre )?(\d{1,2})\s?(?:h|:)\s?(\d{2})?\s?(?:-|a|et|jusqu'a)\s?(\d{1,2})\s?(?:h|:)\s?(\d{2})?\b/);
  if (m) {
    resultat.heure = heureEnTexte(Number(m[2]), Number(m[3] || 0));
    resultat.heureFin = heureEnTexte(Number(m[4]), Number(m[5] || 0));
  } else {
    m = chercher(/\b(a |vers )?(\d{1,2})\s?(?:h|:)\s?(\d{2})?\b/);
    if (m && Number(m[2]) < 24) resultat.heure = heureEnTexte(Number(m[2]), Number(m[3] || 0));
    else if (chercher(/\b(a |ce )?midi\b/)) resultat.heure = "12:00";
    else if (chercher(/\b(a )?minuit\b/)) resultat.heure = "23:59";
  }

  // 3. Les dates
  const jourDeSemaine = (n) => {
    const d = texteEnDate(aujourdhui);
    let ecart = (n - d.getDay() + 7) % 7;
    if (ecart === 0) ecart = 7; // « jeudi » un jeudi : celui de la semaine prochaine
    return ajouterJours(aujourdhui, ecart);
  };
  if (chercher(/\bapres[- ]demain\b/)) resultat.date = ajouterJours(aujourdhui, 2);
  else if (chercher(/\bdemain\b/)) resultat.date = ajouterJours(aujourdhui, 1);
  else if (chercher(/\baujourd'?hui\b/)) resultat.date = aujourdhui;
  if (!resultat.date && (m = chercher(/\bdans (\d{1,3}) (jours?|semaines?|mois)\b/))) {
    const n = Number(m[1]);
    if (m[2].startsWith("jour")) resultat.date = ajouterJours(aujourdhui, n);
    else if (m[2].startsWith("semaine")) resultat.date = ajouterJours(aujourdhui, 7 * n);
    else {
      const d = texteEnDate(aujourdhui);
      d.setMonth(d.getMonth() + n);
      resultat.date = `${d.getFullYear()}-${deuxChiffres(d.getMonth() + 1)}-${deuxChiffres(d.getDate())}`;
    }
  }
  if (!resultat.date && (m = chercher(/\b(?:le )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
    const annee = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : null;
    resultat.date = dateDe(Number(m[1]), Number(m[2]), annee);
  }
  if (!resultat.date) {
    const moisRegex = new RegExp(`\\b(?:le )?(\\d{1,2}|1er) (${MOIS_SAISIE.join("|")})(?: (\\d{4}))?\\b`);
    if ((m = chercher(moisRegex))) {
      const jour = m[1] === "1er" ? 1 : Number(m[1]);
      resultat.date = dateDe(jour, MOIS_SAISIE.indexOf(m[2]) + 1, m[3] ? Number(m[3]) : null);
    }
  }
  if (!resultat.date) {
    const joursRegex = new RegExp(`\\b(${JOURS_SAISIE.join("|")})( prochain)?\\b`);
    if ((m = chercher(joursRegex))) resultat.date = jourDeSemaine(JOURS_SAISIE.indexOf(m[1]));
  }
  if (!resultat.date && (m = chercher(/\b(?:le )(\d{1,2}|1er)\b/))) {
    // « le 15 » : le 15 de ce mois (ou du mois prochain s'il est passé)
    const jour = m[1] === "1er" ? 1 : Number(m[1]);
    const mois = Number(aujourdhui.slice(5, 7));
    let d = `${aujourdhui.slice(0, 4)}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
    if (d < aujourdhui) {
      const suivant = texteEnDate(aujourdhui);
      suivant.setMonth(suivant.getMonth() + 1, jour);
      d = `${suivant.getFullYear()}-${deuxChiffres(suivant.getMonth() + 1)}-${deuxChiffres(jour)}`;
    }
    resultat.date = d;
  }
  if (chercher(/\bce week-?end\b/) && !resultat.date) {
    resultat.date = jourDeSemaine(6);
    if (texteEnDate(aujourdhui).getDay() === 6) resultat.date = aujourdhui;
  }
  // « ce soir », « demain soir », « matin » : une heure par défaut si on n'en a pas
  if ((m = chercher(/\b(ce |le |dans la )?(soir|soiree|matin|apres-midi|aprem)\b/))) {
    if (!resultat.date && m[1] === "ce ") resultat.date = aujourdhui;
    if (!resultat.heure) resultat.heure = { soir: "19:00", soiree: "20:00", matin: "09:00", "apres-midi": "14:00", aprem: "14:00" }[m[2]];
  }

  // 4. La catégorie, d'après les mots du titre
  const titreSimple = simple();
  for (const [code, mots] of Object.entries(MOTS_CATEGORIES)) {
    if (mots.some((mot) => new RegExp(`\\b${mot}`).test(titreSimple))) {
      resultat.categorie = code;
      break;
    }
  }

  // 5. Le type : une heure, c'est un événement ; sinon on ne change rien
  if (!resultat.type && resultat.heure) resultat.type = "evenement";

  // 6. Le titre : ce qui reste, sans les petits mots orphelins
  let titre = reste
    .replace(/\s+/g, " ")
    .replace(/\s(a|à|le|la|de|du|des|d'|l'|pour|vers|et)(?=\s*$)/gi, "")
    .replace(/^\s*(a|à|le|la|de|du|pour|et)\s/i, " ")
    .trim()
    .replace(/[,·-]\s*$/, "")
    .trim();
  resultat.titre = titre ? titre.charAt(0).toUpperCase() + titre.slice(1) : texte.trim();

  if (resultat.date) resultat.trouve.push("date");
  if (resultat.heure) resultat.trouve.push("heure");
  if (resultat.categorie) resultat.trouve.push("categorie");
  return resultat;
}
