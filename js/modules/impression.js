// =====================================================
// Imprimer le menu de la semaine (pour le frigo)
//   Une page A4 paysage, sans les boutons de l'appli : la semaine affichée dans Repas.
//   On la réimprime quand on change le planning.
// =====================================================

function preparerImpressionRepas() {
  const zone = document.getElementById("impression");
  zone.replaceChildren();
  const jours = joursDeLaSemaine(lundiRepas);
  // Les moments utilisés dans la semaine (petit-déj, midi, soir)
  const moments = MOMENTS_REPAS.map(([code]) => code).filter((m) => jours.some((d) => momentsDu(d).includes(m)));

  const titre = document.createElement("h1");
  titre.textContent = `Menu · ${texteSemaine(lundiRepas).replace(/^Du /, "du ")}`;
  const tableau = document.createElement("table");
  const entete = document.createElement("tr");
  entete.appendChild(document.createElement("th"));
  jours.forEach((date) => {
    const th = document.createElement("th");
    th.textContent = texteJourCourt(date);
    entete.appendChild(th);
  });
  tableau.appendChild(entete);

  moments.forEach((moment) => {
    const ligne = document.createElement("tr");
    const nom = document.createElement("th");
    nom.textContent = MOMENTS_REPAS.find(([code]) => code === moment)[1];
    ligne.appendChild(nom);
    jours.forEach((date) => {
      const caseRepas = document.createElement("td");
      const leRepas = repasDu(date, moment);
      if (!momentsDu(date).includes(moment)) caseRepas.classList.add("impression-vide");
      else if (!repasVide(leRepas)) {
        const plat = document.createElement("strong");
        plat.textContent = nomDuRepas(leRepas);
        caseRepas.appendChild(plat);
        const details = [];
        if (leRepas.gamelle) details.push("+ gamelle");
        if (leRepas.sortirLaVeille) details.push("sorti du congélateur la veille");
        if (details.length) {
          const petit = document.createElement("small");
          petit.textContent = details.join(" · ");
          caseRepas.appendChild(petit);
        }
      }
      ligne.appendChild(caseRepas);
    });
    tableau.appendChild(ligne);
  });

  // « À sortir la veille » : les plats prêts du congélateur prévus cette semaine (batch cooking)
  const aSortir = [];
  jours.forEach((date) =>
    moments.forEach((m) => {
      const r = repasDu(date, m);
      if (r && r.platPretId) aSortir.push(`${texteJourCourt(ajouterJours(date, -1))} soir : sortir ${nomDuRepas(r)}`);
    }),
  );
  zone.append(titre, tableau);
  if (aSortir.length) {
    const note = document.createElement("p");
    note.textContent = `À sortir du congélateur : ${aSortir.join(" · ")}`;
    zone.appendChild(note);
  }
  const pied = document.createElement("p");
  pied.classList.add("impression-pied");
  pied.textContent = "Bon appétit 🌱";
  zone.appendChild(pied);
}

document.getElementById("imprimer-repas").addEventListener("click", () => {
  preparerImpressionRepas();
  document.body.classList.add("en-impression");
  // Le temps que la page se dessine, puis la fenêtre d'impression du téléphone ou de l'ordinateur
  setTimeout(() => window.print(), 100);
});
window.addEventListener("afterprint", () => document.body.classList.remove("en-impression"));
