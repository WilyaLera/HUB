// =====================================================
// Les pages vides : la petite lune qui dort
//   Une page vide n'est jamais triste : une petite scène, une phrase douce,
//   et (si besoin) une seule action.
//   creerPageVide({ titre, texte, action: [texte, fn] }) → un élément
// =====================================================

function creerPageVide({ titre, texte, action, icone = "vide" }) {
  const zone = document.createElement("div");
  zone.classList.add("vide-ciel");
  const dessin = typeof dessinerIconePage === "function" ? dessinerIconePage(icone, 96) : null;
  if (dessin) zone.appendChild(dessin);
  if (titre) {
    const h = document.createElement("h3");
    h.textContent = titre;
    zone.appendChild(h);
  }
  if (texte) {
    const p = document.createElement("p");
    p.textContent = texte;
    zone.appendChild(p);
  }
  if (action) zone.appendChild(creerBoutonEnvie(action[0], action[1], true));
  return zone;
}
