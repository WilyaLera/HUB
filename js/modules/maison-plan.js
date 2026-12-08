// =====================================================
// Le plan d'architecte doux (maquette DouceurMaison.dc.html, piste M2 validée le 8 déc.)
//   La maison vue d'en haut : des murs à l'encre, une porte par pièce, le sol coloré
//   selon la fraîcheur, un meuble dessiné au milieu, le nom écrit à la main.
//   Les pièces se rangent toutes seules (découpage « squarify ») selon leur taille.
//   En mode « Modifier » : − / + pour la taille, ‹ / › pour l'ordre.
//
//   piece.taille : 1 (petite) à 4 (très grande). Par défaut 2 pour cuisine et salon.
//   Les dessins de Wilya iront dans image/pieces/piece-<code>.svg : s'ils sont là,
//   ils remplacent les meubles provisoires ci-dessous (vus du dessus, sans sol).
// =====================================================

const TAILLES_PIECE = ["", "petite", "moyenne", "grande", "très grande"];
const DESSINS_PIECE_PRESENTS = []; // les codes dont le dessin de Wilya est livré, ex. ["cuisine", "salon"]

let pieceChoisiePlan = null;
const tailleDePiece = (piece) => piece.taille || (typePiece(piece.type).grande ? 2 : 1);

// Les meubles provisoires, vus du dessus (viewBox 100 × 100), encre + pastels de la charte
const ENCRE_PLAN = "#2E2A5C";
const MEUBLES_PLAN = {
  cuisine: `<rect x="8" y="8" width="84" height="22" rx="4" fill="#FFFBF2"/><rect x="8" y="8" width="22" height="70" rx="4" fill="#FFFBF2"/><circle cx="52" cy="19" r="6" fill="#F6B69A"/><circle cx="70" cy="19" r="6" fill="#F6B69A"/><rect x="14" y="42" width="10" height="16" rx="3" fill="#9FB4EE"/><circle cx="62" cy="62" r="16" fill="#F4C95D"/>`,
  salon: `<path d="M10 22h80v20H76v-8H24v8H10z" fill="#9FB4EE"/><rect x="10" y="22" width="14" height="50" rx="5" fill="#9FB4EE"/><rect x="76" y="22" width="14" height="50" rx="5" fill="#9FB4EE"/><rect x="34" y="52" width="32" height="20" rx="4" fill="#F4C95D"/><circle cx="84" cy="86" r="8" fill="#8FC5A6"/>`,
  chambre: `<rect x="20" y="10" width="60" height="78" rx="6" fill="#FFFBF2"/><rect x="26" y="16" width="20" height="12" rx="4" fill="#CDBDF5"/><rect x="54" y="16" width="20" height="12" rx="4" fill="#CDBDF5"/><path d="M20 40h60v42a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6z" fill="#F4A7C2"/><rect x="4" y="12" width="12" height="12" rx="3" fill="#F4C95D"/>`,
  sdb: `<rect x="10" y="14" width="44" height="72" rx="20" fill="#FFFBF2"/><rect x="16" y="22" width="32" height="56" rx="14" fill="#9FB4EE"/><rect x="66" y="14" width="24" height="22" rx="6" fill="#FFFBF2"/><circle cx="78" cy="25" r="6" fill="#CDBDF5"/><rect x="64" y="56" width="26" height="30" rx="4" fill="#F4A7C2"/>`,
  wc: `<rect x="30" y="12" width="40" height="18" rx="5" fill="#FFFBF2"/><ellipse cx="50" cy="56" rx="18" ry="24" fill="#FFFBF2"/><ellipse cx="50" cy="58" rx="10" ry="15" fill="#9FB4EE"/><rect x="78" y="40" width="10" height="20" rx="4" fill="#F4C95D"/>`,
  bureau: `<rect x="12" y="14" width="76" height="30" rx="4" fill="#F4C95D"/><rect x="38" y="20" width="24" height="14" rx="2" fill="#FFFBF2"/><circle cx="50" cy="64" r="14" fill="#CDBDF5"/><circle cx="82" cy="80" r="9" fill="#8FC5A6"/>`,
  entree: `<rect x="22" y="56" width="56" height="28" rx="6" fill="#F6B69A"/><path d="M28 70h44" stroke="${ENCRE_PLAN}" stroke-width="2" stroke-dasharray="3 4"/><rect x="18" y="14" width="64" height="12" rx="4" fill="#FFFBF2"/><circle cx="34" cy="20" r="3" fill="#9FB4EE"/><circle cx="50" cy="20" r="3" fill="#F4A7C2"/><circle cx="66" cy="20" r="3" fill="#8FC5A6"/>`,
  buanderie: `<rect x="12" y="20" width="36" height="40" rx="5" fill="#FFFBF2"/><circle cx="30" cy="42" r="11" fill="#9FB4EE"/><rect x="54" y="20" width="36" height="40" rx="5" fill="#FFFBF2"/><circle cx="72" cy="42" r="11" fill="#CDBDF5"/><ellipse cx="50" cy="78" rx="22" ry="10" fill="#F4C95D"/>`,
  exterieur: `<circle cx="32" cy="34" r="20" fill="#8FC5A6"/><circle cx="40" cy="28" r="10" fill="#8FC5A6"/><circle cx="70" cy="66" r="16" fill="#8FC5A6"/><rect x="14" y="66" width="34" height="22" rx="4" fill="#F4C95D"/><circle cx="80" cy="22" r="6" fill="#F4A7C2"/>`,
  garage: `<rect x="26" y="10" width="48" height="80" rx="14" fill="#9FB4EE"/><rect x="32" y="24" width="36" height="16" rx="4" fill="#FFFBF2"/><rect x="32" y="62" width="36" height="12" rx="4" fill="#FFFBF2"/><rect x="80" y="14" width="10" height="40" rx="3" fill="#F4C95D"/>`,
  voiture: `<rect x="26" y="10" width="48" height="80" rx="14" fill="#F4A7C2"/><rect x="32" y="24" width="36" height="16" rx="4" fill="#FFFBF2"/><rect x="32" y="62" width="36" height="12" rx="4" fill="#FFFBF2"/>`,
  animaux: `<ellipse cx="50" cy="62" rx="16" ry="13" fill="#F6B69A"/><circle cx="30" cy="40" r="7" fill="#F6B69A"/><circle cx="44" cy="30" r="7" fill="#F6B69A"/><circle cx="58" cy="30" r="7" fill="#F6B69A"/><circle cx="71" cy="40" r="7" fill="#F6B69A"/>`,
};
function meubleDePiece(type) {
  const span = document.createElement("span");
  span.className = "meuble-plan";
  span.setAttribute("aria-hidden", "true");
  if (DESSINS_PIECE_PRESENTS.includes(type)) {
    const img = document.createElement("img");
    img.src = `image/pieces/piece-${type}.svg`;
    img.alt = "";
    span.appendChild(img);
    return span;
  }
  const dessin = MEUBLES_PLAN[type] || MEUBLES_PLAN.salon;
  span.innerHTML = `<svg viewBox="0 0 100 100"><g stroke="${ENCRE_PLAN}" stroke-width="2.4" stroke-linejoin="round">${dessin}</g></svg>`;
  return span;
}

// Le découpage « squarify » : des rectangles aussi carrés que possible, comme des pièces
function decouperPlan(aires, x, y, l, h) {
  const total = aires.reduce((s, a) => s + a.aire, 0) || 1;
  const echelle = (l * h) / total;
  const items = aires.map((a) => ({ ...a, s: a.aire * echelle }));
  const sortie = [];
  const pire = (rangee, cote) => {
    const somme = rangee.reduce((s, r) => s + r.s, 0);
    const max = Math.max(...rangee.map((r) => r.s));
    const min = Math.min(...rangee.map((r) => r.s));
    return Math.max((cote * cote * max) / (somme * somme), (somme * somme) / (cote * cote * min));
  };
  const poser = (rangee, boite) => {
    const somme = rangee.reduce((s, r) => s + r.s, 0);
    if (boite.l >= boite.h) {
      const largeur = somme / boite.h;
      let cy = boite.y;
      rangee.forEach((r) => {
        const hh = r.s / largeur;
        sortie.push({ ...r, x: boite.x, y: cy, l: largeur, h: hh });
        cy += hh;
      });
      return { x: boite.x + largeur, y: boite.y, l: boite.l - largeur, h: boite.h };
    }
    const hauteur = somme / boite.l;
    let cx = boite.x;
    rangee.forEach((r) => {
      const ll = r.s / hauteur;
      sortie.push({ ...r, x: cx, y: boite.y, l: ll, h: hauteur });
      cx += ll;
    });
    return { x: boite.x, y: boite.y + hauteur, l: boite.l, h: boite.h - hauteur };
  };
  let boite = { x, y, l, h };
  let rangee = [];
  items.forEach((item) => {
    const cote = Math.min(boite.l, boite.h);
    if (!rangee.length || pire([...rangee, item], cote) <= pire(rangee, cote)) rangee.push(item);
    else {
      boite = poser(rangee, boite);
      rangee = [item];
    }
  });
  if (rangee.length) poser(rangee, boite);
  return sortie;
}

function deplacerPiecePlan(piece, sens) {
  const i = maison.pieces.indexOf(piece);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= maison.pieces.length) return;
  [maison.pieces[i], maison.pieces[j]] = [maison.pieces[j], maison.pieces[i]];
  sauvegarderMaison();
  afficherMaison();
}
function changerTaillePiece(piece, ecart) {
  piece.taille = Math.min(4, Math.max(1, tailleDePiece(piece) + ecart));
  sauvegarderMaison();
  afficherMaison();
}

// Le nouveau plan remplace l'ancien tableau de cases
afficherPlan = function (zone) {
  const surOrdi = window.matchMedia("(min-width: 1100px)").matches;
  const plan = document.createElement("div");
  plan.className = "plan-architecte" + (modeMaisonModifier ? " en-modification" : "");
  const ratio = surOrdi ? 0.58 : maison.pieces.length > 6 ? 1.25 : 1.05;
  plan.style.aspectRatio = `1 / ${ratio}`;
  const rects = decouperPlan(
    maison.pieces.map((p) => ({ piece: p, aire: tailleDePiece(p) })),
    0,
    0,
    100,
    100,
  );
  rects.forEach(({ piece, x, y, l, h }) => {
    const etat = etatPiece(piece);
    const attendent = maison.taches.filter((t) => t.pieceId === piece.id && etatTache(t) > 0).length;
    const salle = document.createElement("button");
    salle.type = "button";
    salle.className = `salle-plan piece-etat-${etat}`;
    salle.style.left = `${x}%`;
    salle.style.top = `${y}%`;
    salle.style.width = `${l}%`;
    salle.style.height = `${h}%`;
    salle.setAttribute("aria-label", `${piece.nom} : ${NOMS_ETATS[etat]}${attendent ? `, ${attendent} petite${attendent > 1 ? "s" : ""} chose${attendent > 1 ? "s" : ""}` : ""}`);
    // La porte : un petit passage dans le mur du bas, avec son arc en pointillés
    const porte = document.createElement("span");
    porte.className = "porte-plan";
    porte.setAttribute("aria-hidden", "true");
    salle.appendChild(porte);
    const type = piece.type === "animaux" ? "animaux" : piece.type;
    salle.appendChild(meubleDePiece(type));
    const nom = document.createElement("span");
    nom.className = "nom-salle-plan";
    nom.textContent = piece.nom;
    salle.appendChild(nom);
    if (attendent) {
      const points = document.createElement("span");
      points.className = "points-salle-plan";
      points.setAttribute("aria-hidden", "true");
      for (let i = 0; i < Math.min(attendent, 4); i++) points.appendChild(document.createElement("i"));
      salle.appendChild(points);
    }
    if (modeMaisonModifier && pieceChoisiePlan === piece.id) salle.classList.add("choisie");
    salle.addEventListener("click", () => {
      if (modeMaisonModifier) {
        pieceChoisiePlan = pieceChoisiePlan === piece.id ? null : piece.id;
        afficherMaison();
        return;
      }
      pieceOuverte = piece.id;
      afficherMaison();
    });
    plan.appendChild(salle);
  });
  zone.appendChild(plan);
  if (modeMaisonModifier) {
    const choisie = pieceChoisiePlan ? pieceDe(pieceChoisiePlan) : null;
    if (!choisie) {
      const aide = document.createElement("p");
      aide.className = "sous-titre petit centre";
      aide.textContent = "Touche une pièce pour changer sa taille ou sa place. Le plan se range tout seul.";
      zone.appendChild(aide);
    } else {
      const outils = document.createElement("div");
      outils.className = "outils-plan";
      const nom = document.createElement("strong");
      nom.textContent = `${choisie.nom} · ${TAILLES_PIECE[tailleDePiece(choisie)]}`;
      const bouton = (texte, aide, action, off) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "bouton-doux";
        b.textContent = texte;
        b.setAttribute("aria-label", aide);
        b.disabled = !!off;
        b.addEventListener("click", action);
        return b;
      };
      const i = maison.pieces.indexOf(choisie);
      outils.append(
        nom,
        bouton("‹", "Avancer la pièce", () => deplacerPiecePlan(choisie, -1), i === 0),
        bouton("−", "Plus petite", () => changerTaillePiece(choisie, -1), tailleDePiece(choisie) <= 1),
        bouton("+", "Plus grande", () => changerTaillePiece(choisie, 1), tailleDePiece(choisie) >= 4),
        bouton("›", "Reculer la pièce", () => deplacerPiecePlan(choisie, 1), i === maison.pieces.length - 1),
        bouton("Ouvrir", "Ouvrir la pièce", () => {
          pieceOuverte = choisie.id;
          pieceChoisiePlan = null;
          afficherMaison();
        }),
      );
      zone.appendChild(outils);
    }
  }
  const legende = document.createElement("div");
  legende.classList.add("legende-placard");
  NOMS_ETATS.forEach((nom, i) => {
    const element = document.createElement("span");
    const point = document.createElement("i");
    point.classList.add("point-legende", `point-maison-${i}`);
    element.append(point, nom);
    legende.appendChild(element);
  });
  zone.appendChild(legende);
};
if (typeof afficherMaison === "function") afficherMaison();
