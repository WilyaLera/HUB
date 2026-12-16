// =====================================================
// « Quoi de neuf » : les nouveautés de la mise à jour
//   À la première ouverture après une mise à jour, une petite feuille douce
//   montre ce qui a changé. Une seule fois par version, puis plus jamais.
//   On les retrouve dans Réglages › Quoi de neuf.
//   Tiroir « nouveautes » : { vue: 50 } (la dernière version lue)
//
//   À CHAQUE MISE À JOUR : ajouter une entrée EN HAUT de NOUVEAUTES (3–4 points max).
// =====================================================

const NOUVEAUTES = [
  {
    version: 110,
    date: "17 décembre 2026",
    points: [
      ["palette", "La couleur de tes pelotes", "Dans la liste à acheter, le matériel d'un projet et tes placards : choisis la couleur de la pelote (ou n'importe quelle teinte avec la pipette), et écris sa vraie couleur si tu veux (« Rose poudré, réf. 12 »)."],
      ["archive", "Achetée, rangée", "Quand tu coches une laine achetée, elle rejoint tes placards toute seule. « Annuler » si ce n'était pas voulu."],
    ],
  },
  {
    version: 109,
    date: "16 décembre 2026",
    points: [
      ["list", "Crochet : une vraie liste de projets", "Photo, nom, description et avancement, avec les filtres En cours, À commencer, Terminés et Abandonnés. L'accueil est plus léger : le projet en cours en récap, les idées repliées à la fin."],
      ["image", "Une page par projet", "Les photos en bandeau, le statut, la date de début, tes liens utiles, et le patron cumulable : vidéo découpée, photos, texte. La barre du rang reste en bas, avec « Je compte »."],
      ["hash", "Le patron du rang", "Dans « Je compte », la ligne du patron pour le rang en cours s'affiche (« R14 : … » dans ton texte, ou notée à la main)."],
      ["notebook-pen", "Un carnet qui se remplit tout seul", "Les rangs avancés, les carrés faits, les projets finis ou mis de côté s'y notent sans lancer de séance. Tes retours s'écrivent en haut."],
      ["shopping-basket", "Ressources", "La liste à acheter (par projet), tes laines et tes crochets dans les placards, tes tutos et tes points, au même endroit."],
    ],
  },
  {
    version: 108,
    date: "15 décembre 2026",
    points: [
      ["grid-3x3", "Mon bingo de l'année", "Dans Mon ciel : 24 envies pour 2027 en grille, et ton mot de l'année au milieu. Certaines cases avancent toutes seules (livres lus, Bouger, voyages, journal), d'autres deviennent des constellations. Une petite fête à chaque ligne ✦"],
      ["house", "Sur l'accueil, si tu veux", "Une carte « Une case pour cette semaine ? » à activer dans Réglages › Mon accueil."],
      ["message-circle-heart", "La bulle du ciel", "Une cinquantaine de nouvelles phrases douces, et des mots de saison (Noël, la nouvelle année, ton prochain voyage)."],
    ],
  },
  {
    version: 107,
    date: "15 décembre 2026",
    points: [
      ["undo-2", "Pas encore fini", "Un livre marqué « Lu » par erreur (un nombre de chapitres faux, par exemple) ? Sur sa fiche, « Pas encore fini » le remet en cours, à ton dernier marque-page, et te laisse corriger le total."],
    ],
  },
  {
    version: 106,
    date: "12 décembre 2026",
    points: [
      ["plane", "Mes voyages", "Un nouvel espace dans Moi : le prochain voyage et son compte à rebours, les réservations, les papiers, un petit budget, et tes envies d'ailleurs. Puis les souvenirs, jour par jour."],
      ["luggage", "Ma valise", "Ta liste de base des essentiels, reprise à chaque voyage, plus ce qui est propre à celui-ci. Tu peux la modifier comme tu veux."],
      ["bookmark-plus", "Garder un post", "Un lien Instagram ou TikTok, une capture, un petit mot : l'adresse va dans ton guide du voyage. « Y aller » ouvre Google Maps directement en itinéraire. Sur Android, Astarée apparaît aussi dans le menu « Partager »."],
      ["house", "Le plan de la maison", "Retour au plan d'avant : juste les couleurs et le nom de chaque pièce."],
    ],
  },
  {
    version: 105,
    date: "8 décembre 2026",
    points: [
      ["chef-hat", "15 recettes en plus", "Du carnet de cuisine : hachis parmentier express, nouilles Maggi et boulettes, pâtes saucisses-tomate, poêlée pommes de terre-saucisses, steak frites à l'airfryer, tacos de bœuf, wraps kebab, tarte fine jambon-moutarde… Toutes « à tester »."],
    ],
  },
  {
    version: 104,
    date: "8 décembre 2026",
    points: [
      ["salad", "Le carnet d'été", "10 recettes fraîches de plus dans ton carnet : coleslaw aux saucisses, César économique, som tam, caprese au jambon, piémontaise, poké au thon, soba froides, onigiri, et deux wraps."],
    ],
  },
  {
    version: 103,
    date: "8 décembre 2026",
    points: [
      ["sparkles", "Ma soirée douce", "Dans ton coin douceur : un petit rituel du soir. Chaque étape allume une étoile d'une vraie constellation (Cassiopée, la Croix du Sud, la Grande Ourse…), à garder dans ta collection."],
      ["house", "Le plan de ta maison", "Vu d'en haut, avec les murs, les portes et un meuble par pièce. La couleur du sol dit si la pièce est fraîche. « Modifier » : touche une pièce pour changer sa taille ou sa place."],
      ["sprout", "L'atelier, la suite", "Après 3 essais : on adopte, on continue un peu, ou on range sans regret. Ton carnet de pratique (chiffres, ce que tu as appris, tes envies), et Mes dessins, ton carnet de croquis."],
      ["monitor", "Sur ordinateur", "Livres, notes, recettes, santé et atelier s'ouvrent en deux : la liste à gauche, la fiche à droite."],
    ],
  },
  {
    version: 102,
    date: "8 décembre 2026",
    points: [
      ["utensils", "Ton plat à toi dans le menu", "Écris simplement le nom du plat : « Mon plat » apparaît en premier, sans recette du carnet. « Entrée » suffit."],
      ["grid-3x3", "Des bingos en plus", "Le bingo du mois (3 × 3), et des bingos à thème : Noël, Romance, Halloween, Hardcore, Fantasy, Cosy, Été, Manga & BD. Et beaucoup plus d'idées dans la grille de l'année."],
      ["headphones", "Le chapitre de ton livre audio", "Dans le marque-page, note le chapitre en cours : il s'affiche à côté du temps écouté."],
    ],
  },
  {
    version: 101,
    date: "7 décembre 2026",
    points: [
      ["palette", "La page Coloriage", "Comme le crochet : ta page en cours, ta galerie, tes livres de coloriage page par page, et « Je colorie », un écran doux qui compte le temps et garde l'écran allumé."],
      ["pipette", "Mon nuancier en photo", "Prends ta feuille de couleurs en photo et touche-la pour attraper une couleur. La palette du jour est tirée de tes vraies couleurs, et « à racheter » se note d'un geste."],
      ["dices", "Des défis pour jouer", "La page en morceaux (une case par jour), à l'aveugle, le dé des couleurs, 15 minutes, une seule teinte, le défi du mois, et un défi surprise."],
      ["piggy-bank", "Ton épargne, à ta façon", "Dans « Épargne & projets », touche « pour tes projets » ou « pour ta sécurité » pour changer les montants directement."],
    ],
  },
  {
    version: 100,
    date: "6 décembre 2026",
    points: [
      ["calendar-days", "Le calendrier des migraines", "Comme pour Mon cycle : la couleur de chaque jour dit l'intensité, tes jours de règles sont soulignés, et toucher un jour passé permet d'y noter une migraine."],
      ["filter", "Filtrer ta bibliothèque", "Par genre, trope, auteur·ice, catégorie, étoiles, format ou langue, et trier par titre, auteur·ice, étoiles ou longueur. « Effacer les filtres » remet tout d'un coup."],
      ["settings-2", "Des réglages bien rangés", "Moi, L'appli, Page par page, Mon compte : chaque interrupteur est dans les Réglages. Ma santé (Mon cycle, Migraines, la période fertile) et Bouger (objectif, sports) y ont leur rubrique."],
    ],
  },
  {
    version: 99,
    date: "6 décembre 2026",
    points: [
      ["footprints", "Bouger, retravaillé", "Tes pas du jour, un voyage de marche d'étape en étape, et tes séances : une vidéo, ou une routine pas à pas avec un grand minuteur."],
      ["dumbbell", "Tous tes sports", "L'épée devient « Cardio épée », et « ＋ D'autres sports » ajoute le yoga, la danse, la natation… ou la tienne."],
      ["calendar-heart", "Ma santé : mon cycle", "Tes règles, les prochaines prévues d'après tes cycles, tes douleurs avec leur intensité et tes autres symptômes."],
      ["brain", "Ma santé : migraines", "« J'ai une migraine » en 3 touches : l'intensité, la cause possible, le type de douleur. Et ce qui revient souvent."],
      ["toggle-right", "Au choix", "Mon cycle et Migraines s'activent ou se rangent en bas de Ma santé. Rien n'est partagé dans le foyer."],
    ],
  },
  {
    version: 98,
    date: "6 décembre 2026",
    points: [
      ["book-heart", "Mangas et BD", "Un livre peut être un roman, un manga ou une BD / comic. Choisis-le en l'ajoutant (ou dans l'onglet « Le livre »), et filtre ta bibliothèque par catégorie."],
      ["search", "Une recherche de livres plus fine", "Les bases cherchent en même temps (Google en français, Open Library, et AniList pour les mangas) et les meilleurs résultats passent devant : bon titre, en français, avec couverture."],
      ["plus", "Le tome suivant d'un geste", "Dans une saga, « ＋ tome 4 » ajoute le tome d'après à ta pile, avec les mêmes infos."],
      ["message-circle-heart", "Plus de mots dans le ciel", "La bulle de l'accueil a beaucoup plus de phrases, et parfois un mot sur ta journée (ton livre en cours, ta session de D&D…)."],
      ["palette", "Un agenda plus pastel", "Les couleurs des catégories sont plus douces, comme le ciel."],
      ["monitor", "Sur ordinateur", "Repas : touche une recette du carnet, puis un jour. Moi : Santé, Atelier et D&D ont leur aperçu."],
    ],
  },
  {
    version: 97,
    date: "6 décembre 2026",
    points: [
      ["undo-2", "Livres : changer d'avis", "Commencé par erreur ? « Changer d'avis » sous le livre le remet dans ta pile (la lecture tout juste commencée s'efface). Et la ligne « Étagère » de l'onglet Le livre le range où tu veux : pile, en cours, en pause, lu…"],
    ],
  },
  {
    version: 96,
    date: "5 décembre 2026",
    points: [
      ["dices", "Donjons & Dragons", "Dans Moi : la fiche de ton perso (PV, sorts, caractéristiques et compétences calculées, sac) et le carnet de ta campagne."],
      ["book-open", "Le carnet de campagne", "Une page par session : écris @Orsa ou #Valombre et ils se rangent tout seuls dans « Qui et où ». Puis le butin, les quêtes, ton moment préféré, et la frise de l'histoire."],
      ["lightbulb", "Crochet : idées et liens", "Garde un patron vu passer ou une idée pour plus tard, et transforme-la en projet quand tu veux."],
      ["cooking-pot", "Le carnet de recettes de départ", "Pas pris pendant la bienvenue ? Réglages › Repas & courses › « Ajouter »."],
    ],
  },
  {
    version: 95,
    date: "4 décembre 2026",
    points: [
      ["wrench", "Mon atelier répare", "Si un loisir arrive abîmé (d'un autre appareil, d'une vieille version), l'atelier le remet d'aplomb au lieu d'afficher une page vide."],
    ],
  },
  {
    version: 94,
    date: "4 décembre 2026",
    points: [
      ["scissors", "La page Crochet", "Dans l'atelier, ton crochet a sa page « Mon crochet » : ton projet en cours et son compteur, ta veste en carrés, tes points et tes projets."],
      ["youtube", "Ton patron en vidéo", "Colle le lien YouTube d'un projet et découpe-le en étapes : « Nouvelle étape ici » note le moment, et ▶ rouvre la vidéo pile au bon endroit."],
      ["smartphone", "Je crochète", "Un grand compteur plein écran : touche n'importe où pour +1 rang, compte les mailles si tu veux, et l'écran ne s'éteint pas."],
      ["layout-grid", "Mes carrés", "Pour la veste patchwork : tes carrés par couleur et ton plan d'assemblage (dos, devants, manches) qui se remplit tout seul."],
      ["book-open-check", "Bingo : n'importe quel livre", "Dans une case du bingo, cherche parmi tous tes livres lus, ou écris simplement un titre."],
    ],
  },
  {
    version: 93,
    date: "3 décembre 2026",
    points: [
      ["images", "Tes photos voyagent", "Souvenirs du journal, photos de l'atelier, de tes livres et de tes envies : elles partent dans ton compte et arrivent sur ton autre appareil dès qu'il en a besoin."],
      ["lock", "Rien qu'à toi", "Elles sont rangées dans un coin privé de ton compte : personne d'autre ne les voit, même dans le foyer."],
      ["toggle-right", "Au choix", "Dans Réglages › Mon compte, « Mes photos dans mon compte » se coupe si tu préfères les garder sur l'appareil."],
    ],
  },
  {
    version: 92,
    date: "3 décembre 2026",
    points: [
      ["layers", "Un livre, plusieurs formats", "Dans l'onglet « Le livre » : « Je l'ai en » papier, liseuse et/ou audio, avec ses pages, ses chapitres et sa durée. Le marque-page propose tous les suivis et garde où tu en es quand tu changes."],
      ["clock", "Les durées comme tu les écris", "« 9h30 », « 9:30 », « 9,5 » ou « 570 min » : tout marche maintenant."],
      ["rotate-ccw", "Je le relis", "Sur un livre lu, « Je le relis » lance une nouvelle lecture dans le format de ton choix. Chaque lecture garde son format dans « Mes lectures »."],
      ["library", "Les tomes en demi", "Tome 0,5, 1,5… : les hors-séries se rangent entre les tomes, et les flèches de la saga passent par eux."],
    ],
  },
  {
    version: 91,
    date: "3 décembre 2026",
    points: [
      ["star-half", "Les demi-étoiles", "Touche la moitié gauche d'une étoile pour une demie, la moitié droite pour une entière. Touche la même note pour l'enlever."],
      ["book-check", "Ajouter un livre déjà lu", "Un bouton « Déjà lu » quand tu ajoutes un livre (et « ＋ Un livre déjà lu » dans tes Lus) : les dates de lecture si tu t'en souviens, et tes étoiles."],
    ],
  },
  {
    version: 90,
    date: "3 décembre 2026",
    points: [
      ["users", "Mon foyer", "Dans Réglages, crée ton foyer et donne le code aux personnes de ta maison : courses, repas, placard, maison et budget se partagent (au choix). Ton journal, ta santé et tes livres restent à toi."],
      ["zap", "La synchro en direct", "Un changement fait sur un autre appareil (ou par quelqu'un du foyer) arrive tout seul, sans recharger. Et deux changements faits en même temps ne s'écrasent plus : les deux sont gardés."],
    ],
  },
  {
    version: 89,
    date: "3 décembre 2026",
    points: [
      ["monitor", "De vraies pages d'ordinateur", "Sur PC : la semaine des repas en colonnes avec le carnet à côté (glisse une recette sur un jour), les courses en deux colonnes avec le placard à côté, le bingo à sa taille avec son détail, le coin douceur et son menu côte à côte, l'atelier en trois colonnes."],
      ["image", "Les couvertures sur tous tes appareils", "Les couvertures viennent toujours d'Internet : les mêmes sur ton téléphone et ton ordinateur. Celles que tu prends en photo restent sur leur appareil pour l'instant."],
    ],
  },
  {
    version: 87,
    date: "3 décembre 2026",
    points: [
      ["monitor", "Astarée sur grand écran", "Sur ordinateur, l'accueil s'ouvre avec « Ma journée » à gauche et tes cartes en grille, Moi devient des tuiles avec un aperçu, et la barre de gauche a des raccourcis et l'état de la synchro. Le téléphone ne change pas."],
    ],
  },
  {
    version: 85,
    date: "3 décembre 2026",
    points: [
      ["cloud", "Mon compte", "Dans Réglages, la carte « Mon compte » : crée ton compte, et tes données suivent sur ton téléphone et ton ordinateur. Les photos restent sur chaque appareil pour l'instant."],
    ],
  },
  {
    version: 83,
    date: "3 décembre 2026",
    points: [
      ["house", "Un vrai petit plan de la maison", "Les pièces avec leur icône, des petits ronds pour ce qui attend, et dans chaque pièce les familles en onglets. Le petit quart d'heure devient un anneau qui se vide doucement."],
      ["chef-hat", "Le mode cuisine, lisible de loin", "Les ingrédients en grandes cartes (avec ce qui est au placard), les ingrédients surlignés dans chaque étape, et un grand anneau quand un minuteur tourne."],
      ["cooking-pot", "Le batch cooking qui montre le temps", "Un résumé de la session, deux paniers (placard / à prendre), une frise pour voir qui cuit quand, et des bocaux pour ranger."],
    ],
  },
  {
    version: 82,
    date: "2 décembre 2026",
    points: [
      ["chef-hat", "Les quantités sous les yeux en cuisinant", "À chaque étape du mode cuisine, les ingrédients dont elle parle s'affichent avec leurs quantités (adaptées aux portions). Et « Tous les ingrédients » se déplie juste en dessous."],
    ],
  },
  {
    version: 81,
    date: "2 décembre 2026",
    points: [
      ["library", "Mes livres en quatre onglets", "En cours pour le quotidien (tes lectures, ta pile du mois, un jeu épinglé), Bibliothèque pour retrouver tes livres en couvertures, Jeux, et Mon année avec tes chiffres."],
      ["book-open", "Un livre, une seule fiche", "En ouvrant un livre, tu arrives sur sa couverture et ses infos. Mon avis et Mes lectures sont à un tap, dans leurs onglets."],
      ["house", "Mes livres sur l'accueil", "Une carte pour ouvrir Mon marque-page tout de suite. Tu peux la déplacer ou la cacher comme les autres."],
    ],
  },
  {
    version: 80,
    date: "2 décembre 2026",
    points: [
      ["search", "Chercher un livre, tranquillement", "Quand tu tapes un titre pour ajouter un livre, la page ne se réduit plus à chaque lettre : seuls les résultats se mettent à jour."],
    ],
  },
  {
    version: 79,
    date: "2 décembre 2026",
    points: [
      ["library", "Ma bibliothèque à portée de doigt", "Lus, Ma pile, En pause, Sagas, Collections, Bingo, Cimetière : toutes tes listes en pastilles tout en haut de Mes livres, et une recherche dans ta bibliothèque."],
      ["image", "Les couvertures retrouvées", "Après un import, un bouton cherche les couvertures manquantes dans la base de livres, une par une. Tu peux en changer une depuis la fiche ⓘ."],
      ["headphones", "Papier, Liseuse, Audiobook", "Les formats s'appellent comme tu les dis, et se voient dans les listes."],
    ],
  },
  {
    version: 78,
    date: "2 décembre 2026",
    points: [
      ["calendar-plus", "Du carnet au planning", "Dans la fiche d'une recette, « Au planning » : choisis le jour et le repas sur les deux semaines à venir. Les courses suivent toutes seules."],
      ["shopping-basket", "Plus de doublons dans les courses", "Un même ingrédient tient sur une seule ligne, même avec deux unités : « Carottes · 6 + 130 g ». La liste imprimée aussi."],
    ],
  },
  {
    version: 77,
    date: "2 décembre 2026",
    points: [
      ["archive", "Le placard en bocaux", "Un onglet par rangement, des étagères rangées toutes seules (sucré, épices, conserves…), des bocaux colorés, et « Presque fini » qui t'emmène aux courses."],
      ["utensils", "La semaine des repas", "Un pavé par jour et une petite carte par repas, colorée selon la sorte : gamelle, restes, restaurant, plaisir."],
      ["shopping-basket", "Courses et envies", "Les courses sur une grande feuille, rayons en couleur ; les envies en petites cartes avec leur photo et ce qui est mis de côté."],
      ["sticky-note", "Notes, journal et atelier", "Les notes en post-it (on coche directement), « Mon ciel » dans le journal (chaque souvenir devient une étoile), et les infos des projets crochet, coloriage et bricolage."],
    ],
  },
  {
    version: 76,
    date: "2 décembre 2026",
    points: [
      ["dices", "La roulette et le bingo", "La roulette tire ton prochain livre dans ta pile. Le bingo : une grille surprise de 24 défis, et quand tu finis un livre, l'appli te propose la case qu'il coche."],
      ["library", "Sagas, collections, précommandes", "Tes sagas en cours, tes collections (Coups de cœur et À relire se remplissent toutes seules), et tes précommandes, avec le jour de sortie dans l'agenda si tu veux."],
      ["book-x", "Le cimetière des abandons", "Sans culpabilité : sa nuit, ses pierres tombales, et la fiche « Ci-gît… » : la page, la cause, ses derniers mots, et s'il ressuscitera un jour."],
      ["footprints", "Bouger", "Ta semaine en étoiles : une promenade, dix minutes, tout compte. Un objectif doux, et rien ne se remet jamais à zéro."],
    ],
  },
  {
    version: 75,
    date: "2 décembre 2026",
    points: [
      ["download", "Importer tes livres", "Depuis Bookmory (le .zip de l'export) ou Goodreads : tes livres lus, en cours, en pause et laissés de côté arrivent avec tes étoiles, tes avis, tes citations et tes sagas."],
    ],
  },
  {
    version: 74,
    date: "2 décembre 2026",
    points: [
      ["book-open", "Mes livres", "Un nouvel espace dans Moi : tes livres en cours (papier et audio), ta pile et la pile du mois, et chaque jour lu devient une étoile."],
      ["bookmark", "Mon marque-page", "Pages, %, chapitres ou minutes, à ta façon. Si tu as oublié de noter, l'appli te demande quels jours tu as lu."],
      ["search", "Ajouter un livre en un clin d'œil", "Cherche un titre ou scanne le code-barres : couverture, pages, langue et saga se remplissent toutes seules."],
      ["notebook-pen", "Ta fiche lecture", "Étoiles, avis, citations, second rôle préféré… en style Carnet ou Épuré, et la fiche ⓘ pour tout savoir sur le livre."],
    ],
  },
  {
    version: 73,
    date: "2 décembre 2026",
    points: [
      ["notebook-pen", "Une vraie page par loisir", "Chaque loisir a maintenant sa page, avec son petit ciel : « Je pratique depuis 3 semaines · 12 séances », « + Une séance » toujours à portée, la photo de chaque projet, et ton avancement en photos."],
    ],
  },
  {
    version: 72,
    date: "2 décembre 2026",
    points: [
      ["heart-pulse", "Ma santé", "Un nouvel espace dans Moi : tes rendez-vous santé (ceux de l'agenda), les questions à poser, l'ordonnance en photo, tes contacts à un tap."],
      ["repeat", "Les suivis réguliers", "Dentiste tous les 6 mois, ophtalmo tous les 2 ans… l'appli s'en souvient pour toi, et te le dit doucement un mois avant. Pour toi, et pour toute la petite famille (animaux compris)."],
    ],
  },
  {
    version: 71,
    date: "2 décembre 2026",
    points: [
      ["wand-sparkles", "La saisie rapide", "Écris « dentiste jeudi 10h », « resto vendredi de 19h à 21h » ou « anniv Léa 12 mars » : l'appli remplit le jour, l'heure, le type et la catégorie toute seule."],
      ["grip-vertical", "Les cartes de l'accueil se glissent", "Dans Réglages › Mon accueil, attrape une carte par sa poignée et glisse-la à sa place."],
    ],
  },
  {
    version: 70,
    date: "1er décembre 2026",
    points: [
      ["palette", "Mon atelier", "Ce que tu pratiques passe en premier : ton projet en cours, ses étoiles, et « + Une séance » en un geste. Les tests et les envies en dessous."],
      ["notebook-pen", "Le carnet d'avancement", "Chaque loisir a ses projets (étapes en étoiles, lien du patron ou du tuto, un compteur au choix : rangs, pages, tours…) et son carnet de séances avec photos."],
      ["camera", "Une séance en 10 secondes", "Une photo, le temps, comment c'était (une à trois lunes). Le reste si tu veux : un mot, ce que tu as appris, une étape finie."],
      ["archive", "Un placard qui suit ta vie", "Après les courses, l'appli propose de suivre au placard ce qui n'y est pas encore. Et ce que tu ne rachètes plus depuis deux mois, elle propose de ne plus le suivre."],
    ],
  },
  {
    version: 69,
    date: "1er décembre 2026",
    points: [
      ["shopping-basket", "Des courses mieux rangées", "Le poireau ne finit plus dans les boissons ! L'appli reconnaît beaucoup plus d'articles (herbes, champignons, olives, fromages, lait de coco…) et range à nouveau ceux qu'elle avait mal placés."],
    ],
  },
  {
    version: 68,
    date: "1er décembre 2026",
    points: [
      ["star", "Le journal en étoiles", "L'objectif doux du journal devient une petite constellation : une étoile dorée s'allume pour chaque semaine réussie."],
      ["palette", "Printemps plus doux", "Le ciel Printemps passe du lilas au matcha par une touche crème, sans gris."],
    ],
  },
  {
    version: 67,
    date: "1er décembre 2026",
    points: [
      ["printer", "Un menu du frigo tout joli", "Le menu imprimé a son petit ciel en bandeau, ton logo, une carte par jour (le week-end en pêche), et un soleil ou une lune pour chaque repas."],
    ],
  },
  {
    version: 66,
    date: "1er décembre 2026",
    points: [
      ["printer", "Imprimer toute la semaine", "Dans Repas, le bouton d'impression propose le menu pour le frigo, les recettes de la semaine (au bon nombre de portions) et la liste de courses qui va avec, rangée par rayon, sans ce qui est déjà au placard."],
    ],
  },
  {
    version: 65,
    date: "30 novembre 2026",
    points: [
      ["book-open", "12 nouvelles recettes", "Le carnet s'agrandit avec des salades et plats froids, parfaits en gamelle : lentilles-saucisses, pâtes au thon, frittata froide, taboulé, nouilles façon thaï…"],
    ],
  },
  {
    version: 64,
    date: "30 novembre 2026",
    points: [
      ["chevrons-down-up", "Des réglages qui se rangent", "Quand tu ouvres une partie des réglages, les autres se replient toutes seules."],
    ],
  },
  {
    version: 63,
    date: "30 novembre 2026",
    points: [
      ["moon", "Mon petit coin", "Touche ton astre : Journée difficile, mode calme, ton ciel en un geste, Quoi de neuf et tous les réglages. L'en-tête de l'accueil s'allège."],
      ["settings", "Des réglages rangés", "Sept familles repliées, et une recherche en haut pour aller droit au but."],
      ["layout-dashboard", "Mon accueil", "Les cartes de l'accueil se règlent maintenant dans Réglages › Mon accueil, avec la roue du + : choisis ce qui tourne."],
      ["palette", "Les couleurs de l'agenda", "Tes catégories passent dans les pastels du ciel (une couleur choisie à la main reste la tienne)."],
      ["message-circle", "Plus de mots doux", "La bulle du ciel a maintenant 8 phrases par moment de la journée."],
    ],
  },
  {
    version: 62,
    date: "30 novembre 2026",
    points: [
      ["clock", "Une heure de fin", "Un événement peut maintenant avoir une heure de fin (si tu veux) : tape-la, ou choisis 30 min, 1 h ou 2 h. Dans la vue Jour, le rendez-vous en cours brille un peu."],
    ],
  },
  {
    version: 61,
    date: "29 novembre 2026",
    points: [
      ["image", "L'icône d'Astarée", "Les fichiers de l'icône ont un nouveau nom, pour que ton téléphone voie bien qu'elle a changé."],
    ],
  },
  {
    version: 60,
    date: "29 novembre 2026",
    points: [
      ["hand", "Le + au doigt", "Plus de flèches : fais simplement glisser ton doigt sur l'arc pour faire tourner les raccourcis, même en partant d'une bulle."],
    ],
  },
  {
    version: 59,
    date: "29 novembre 2026",
    points: [
      ["chef-hat", "Les recettes sous ton ciel", "La fiche recette et le carnet passent aux couleurs d'Astarée, avec un petit séparateur étoilé."],
      ["palette", "L'atelier découverte", "Le meuble à tiroirs devient lavande et pervenche, avec des poignées dorées."],
    ],
  },
  {
    version: 58,
    date: "29 novembre 2026",
    points: [
      ["rotate-cw", "Le + qui tourne", "Glisse à gauche ou à droite sur l'arc (ou touche les petites flèches) pour faire apparaître les autres raccourcis."],
    ],
  },
  {
    version: 57,
    date: "29 novembre 2026",
    points: [
      ["moon", "Les pages vides", "Une petite lune qui dort, une phrase douce : une page vide n'est jamais triste."],
      ["piggy-bank", "Budget", "Ce qu'il te reste ce mois s'affiche tout en haut, dans le ciel."],
      ["star", "Les petits messages", "Ils ont leur étoile dorée, et la bienvenue se fait sous un ciel qui passe de la nuit à l'aube."],
    ],
  },
  {
    version: 56,
    date: "29 novembre 2026",
    points: [
      ["sparkles", "Les icônes d'Astarée", "De petites tuiles pastel pour chaque page, dans la barre du bas et les espaces Foyer et Moi."],
      ["star", "Le + en orbite", "Sur téléphone, le + ouvre un arc de 5 raccourcis. Choisis-les dans Réglages › Le bouton +."],
      ["moon-star", "Mon ciel", "Le jardin devient un ciel : chaque petit pas allume une étoile de ta constellation. Les objectifs en pause attendent dans la nébuleuse."],
      ["calendar-days", "La frise du Jour", "Dans l'Agenda, la vue Jour suit le fil de ta journée, du matin au soir."],
    ],
  },
  {
    version: 55,
    date: "29 novembre 2026",
    points: [
      ["moon", "La lune du jour", "Elle s'est installée dans l'Agenda, sur aujourd'hui (vues Mois et Jour)."],
      ["wand-sparkles", "Petites retouches", "En-tête de l'accueil mieux rangé, Agenda plus léger, compteur des notes lisible, ciel Printemps plus doux."],
    ],
  },
  {
    version: 54,
    date: "29 novembre 2026",
    points: [
      ["sparkles", "Bienvenue dans Astarée", "Ton hub a un nom, une nouvelle icône et une nouvelle tenue : un petit ciel en haut de chaque page."],
      ["moon", "Le ciel de l'accueil", "Il suit l'heure (aube, jour, soir, nuit) avec la vraie lune du jour et une petite bulle douce."],
      ["star", "Ton astre", "Le rond en haut à droite, c'est toi : choisis ta lune, ton étoile ou ton nuage dans Réglages › Apparence."],
      ["palette", "Cinq ciels", "Clair, Aube, Printemps, Crépuscule et Nuit douce, au choix."],
    ],
  },
  {
    version: 53,
    date: "29 novembre 2026",
    points: [
      ["camera", "Prendre une photo", "Sur l'accueil, la carte Mon journal ouvre directement l'appareil photo. Dans un souvenir : appareil photo ou galerie, au choix."],
    ],
  },
  {
    version: 52,
    date: "29 novembre 2026",
    points: [
      ["chef-hat", "Batch cooking", "Dans Repas : choisis 2 ou 3 recettes, l'appli te guide (courses, cuisine mélangée dans le bon ordre, frigo et congélateur)."],
      ["refrigerator", "Déjà prêt", "Les parts d'avance sont proposées en premier quand tu prévois un repas."],
      ["snowflake", "À sortir la veille", "Un plat du congélateur prévu demain ? L'accueil te le rappelle."],
      ["wrench", "Réparé", "Le Carnet de recettes s'affiche de nouveau, et la réserve des grosses échéances du Budget aussi."],
    ],
  },
  {
    version: 51,
    date: "29 novembre 2026",
    points: [
      ["sprout", "Mon jardin d'objectifs", "Chaque objectif est une plante qui grandit avec tes petits pas. Trois au soleil, les autres dans la serre. Dans l'espace Moi."],
      ["scissors", "Trop gros ?", "Un petit pas qui fait peur se découpe en plus petits."],
      ["link", "Relié au reste", "Un objectif peut suivre un projet d'épargne, un loisir de l'atelier ou une pièce de la maison."],
    ],
  },
  {
    version: 50,
    date: "29 novembre 2026",
    points: [
      ["book-heart", "Mon journal", "Un petit carnet de souvenirs : une photo ou une phrase suffit. Dans l'espace Moi."],
      ["printer", "Imprimer le menu", "Dans Repas › Semaine, en bas : le menu de la semaine pour le frigo."],
      ["smartphone", "Raccourcis", "Appuie longtemps sur l'icône de l'appli : Ce soir, J'ai 15 minutes, Une note, Un souvenir."],
      ["sparkles", "Quoi de neuf", "Cette petite fenêtre, pour savoir ce qui change à chaque mise à jour."],
    ],
  },
  {
    version: 49,
    date: "27 novembre 2026",
    points: [
      ["house", "La maison", "Le ménage pièce par pièce, et « J'ai 15 minutes ». Dans Foyer."],
      ["car", "Garage et voitures", "Lavage, pneus, vidange, contrôle technique… à ton rythme."],
    ],
  },
];

const VERSION_ACTUELLE = NOUVEAUTES[0].version;

// Une personne déjà installée avant cette fenêtre : on lui montre la V50
let lectureNouveautes = charger("nouveautes", null);
if (!lectureNouveautes) {
  const dejaLa = typeof PREMIERE_VISITE !== "undefined" && !PREMIERE_VISITE;
  lectureNouveautes = { vue: dejaLa ? 49 : VERSION_ACTUELLE }; // « Quoi de neuf » est arrivé en V50
  sauvegarder("nouveautes", lectureNouveautes);
}

const feuilleNouveautes = document.getElementById("feuille-nouveautes");

function remplirNouveautes(zone, versions) {
  zone.replaceChildren();
  versions.forEach((v, i) => {
    if (versions.length > 1 || i > 0) {
      const titre = document.createElement("p");
      titre.classList.add("etiquette", "etiquette-espacee");
      titre.textContent = `Version ${v.version} · ${v.date}`;
      zone.appendChild(titre);
    }
    v.points.forEach(([icone, nom, texte]) => {
      const ligne = document.createElement("div");
      ligne.classList.add("ligne-nouveaute");
      const rond = document.createElement("span");
      rond.classList.add("carte-lien-icone");
      rond.appendChild(creerIcone(icone));
      const contenu = document.createElement("span");
      const fort = document.createElement("strong");
      fort.textContent = nom;
      const detail = document.createElement("span");
      detail.classList.add("sous-titre", "petit");
      detail.textContent = texte;
      contenu.append(fort, detail);
      ligne.append(rond, contenu);
      zone.appendChild(ligne);
    });
  });
}

function ouvrirNouveautes(versions) {
  remplirNouveautes(document.getElementById("nouveautes-contenu"), versions);
  feuilleNouveautes.hidden = false;
  voile.hidden = false;
}

function fermerNouveautes() {
  feuilleNouveautes.hidden = true;
  voile.hidden = true;
  lectureNouveautes.vue = VERSION_ACTUELLE;
  sauvegarder("nouveautes", lectureNouveautes);
}

document.getElementById("fermer-nouveautes").addEventListener("click", fermerNouveautes);
document.getElementById("ok-nouveautes").addEventListener("click", fermerNouveautes);
voile.addEventListener("click", () => {
  if (!feuilleNouveautes.hidden) fermerNouveautes();
});

// Dans les réglages : toutes les nouveautés
document.getElementById("voir-nouveautes").addEventListener("click", () => ouvrirNouveautes(NOUVEAUTES));

// À l'ouverture : seulement ce qu'on n'a pas encore vu (et jamais pendant la bienvenue)
window.addEventListener("load", () => {
  if (lectureNouveautes.vue >= VERSION_ACTUELLE) return;
  setTimeout(() => {
    const bienvenueOuverte = document.getElementById("bienvenue") && !document.getElementById("bienvenue").hidden;
    if (bienvenueOuverte) return;
    const pasVues = NOUVEAUTES.filter((v) => v.version > lectureNouveautes.vue);
    if (pasVues.length) ouvrirNouveautes(pasVues.slice(0, 3));
  }, 600);
});
