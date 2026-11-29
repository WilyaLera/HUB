// =====================================================
// Les astres : les avatars d'Astarée (le rond en haut à droite)
//   Petits dessins « cartoon » en SVG, sur un fond pastel.
//   dessinerAstre(code, taille) → un élément <svg>
// =====================================================

const ENCRE_ASTRE = "#2E2A5C";

function visageAstre(cx, cy, s = 1, dort = false, joue = "#F4A7C2") {
  const ex = 9 * s;
  const ey = -2 * s;
  const yeux = dort
    ? `<path d="M${cx - ex - 4 * s} ${cy + ey} q${4 * s} ${4 * s} ${8 * s} 0 M${cx + ex - 4 * s} ${cy + ey} q${4 * s} ${4 * s} ${8 * s} 0" stroke="${ENCRE_ASTRE}" stroke-width="${2.4 * s}" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${cx - ex}" cy="${cy + ey}" r="${2.8 * s}" fill="${ENCRE_ASTRE}"/><circle cx="${cx + ex}" cy="${cy + ey}" r="${2.8 * s}" fill="${ENCRE_ASTRE}"/><circle cx="${cx - ex + s}" cy="${cy + ey - s}" r="${0.9 * s}" fill="#fff"/><circle cx="${cx + ex + s}" cy="${cy + ey - s}" r="${0.9 * s}" fill="#fff"/>`;
  return `${yeux}<path d="M${cx - 4 * s} ${cy + 5 * s} q${4 * s} ${4 * s} ${8 * s} 0" stroke="${ENCRE_ASTRE}" stroke-width="${2.2 * s}" fill="none" stroke-linecap="round"/><ellipse cx="${cx - ex - 5 * s}" cy="${cy + 4 * s}" rx="${3.6 * s}" ry="${2.4 * s}" fill="${joue}" opacity="0.85"/><ellipse cx="${cx + ex + 5 * s}" cy="${cy + 4 * s}" rx="${3.6 * s}" ry="${2.4 * s}" fill="${joue}" opacity="0.85"/>`;
}

function pointsEtoile(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180;
    const rr = i % 2 === 0 ? R : r;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function etincelle(x, y, s, c) {
  return `<path transform="translate(${x - s / 2} ${y - s / 2}) scale(${s / 24})" d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="${c}"/>`;
}

const ASTRES = [
  ["croissant", "Croissant", "#CDBDF5", () => `<path d="M58 18 A34 34 0 1 0 82 70 A27 27 0 1 1 58 18Z" fill="#FFFBF2"/>${visageAstre(42, 52)}${etincelle(76, 28, 12, "#F4C95D")}`],
  ["pleine", "Pleine lune", "#9FB4EE", () => `<circle cx="50" cy="52" r="30" fill="#FFF3D6"/><circle cx="66" cy="40" r="4" fill="#F2E2B8"/><circle cx="36" cy="66" r="3" fill="#F2E2B8"/>${visageAstre(50, 54, 1, true)}<text x="74" y="26" font-family="Bagel Fat One, sans-serif" font-size="13" fill="#FFFBF2">z</text>`],
  ["etoile", "Étoile", "#FDEFD9", () => `<polygon points="${pointsEtoile(50, 54, 36, 17)}" fill="#F4C95D" stroke="#F4C95D" stroke-width="8" stroke-linejoin="round"/>${visageAstre(50, 56, 0.9)}`],
  ["soleil", "Soleil", "#FBE3EA", () => `${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect x="47" y="10" width="6" height="12" rx="3" fill="#F6B69A" transform="rotate(${a} 50 52)"/>`).join("")}<circle cx="50" cy="52" r="24" fill="#F6B69A"/>${visageAstre(50, 53, 0.9, false, "#F07F8F")}`],
  ["planete", "Planète", "#E6EEFB", () => `<ellipse cx="50" cy="56" rx="40" ry="11" fill="none" stroke="#F4C95D" stroke-width="5" transform="rotate(-14 50 56)"/><circle cx="50" cy="52" r="24" fill="#F2A7C0"/><path d="M14 64 Q50 46 86 48" stroke="#F4C95D" stroke-width="5" fill="none" transform="rotate(-14 50 56)"/>${visageAstre(50, 50, 0.85)}`],
  ["comete", "Comète", "#2E2A5C", () => `<path d="M62 40 L18 22 L30 44 L10 54 L34 58 L26 76 Z" fill="#9FB4EE" opacity="0.9"/><circle cx="62" cy="54" r="20" fill="#CDBDF5"/>${visageAstre(62, 55, 0.8)}${etincelle(20, 70, 9, "#F4C95D")}`],
  ["filante", "Étoile filante", "#E3F3EA", () => `<path d="M30 70 Q55 60 78 30" stroke="#F4C95D" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.35"/><polygon points="${pointsEtoile(36, 66, 22, 11)}" fill="#F4C95D" stroke="#F4C95D" stroke-width="6" stroke-linejoin="round" transform="rotate(-15 36 66)"/>${visageAstre(36, 68, 0.6)}${etincelle(72, 22, 12, "#FFFBF2")}`],
  ["nuage", "Lune nuage", "#FFF3D6", () => `<path d="M60 16 A28 28 0 1 0 80 58 A22 22 0 1 1 60 16Z" fill="#CDBDF5"/>${visageAstre(44, 42, 0.8)}<path d="M18 80 C14 66 30 62 36 68 C40 56 60 56 62 68 C70 60 86 66 82 80 Z" fill="#FFFBF2"/>`],
];

function astreDe(code) {
  return ASTRES.find(([c]) => c === code) || ASTRES[0];
}

function dessinerAstre(code, taille) {
  const [, nom, fond, dessin] = astreDe(code);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("width", taille);
  svg.setAttribute("height", taille);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", nom);
  svg.innerHTML = `<rect width="100" height="100" fill="${fond}"/>${dessin()}`;
  return svg;
}
