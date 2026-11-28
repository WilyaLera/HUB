// =====================================================
// Les raccourcis de l'icône (appui long sur l'icône du hub)
//   ?action=courses est géré dans courses.js ; les autres ici.
// =====================================================

window.addEventListener("load", () => {
  const action = new URLSearchParams(location.search).get("action");
  if (!action || action === "courses") return;
  history.replaceState(null, "", location.pathname);
  setTimeout(() => {
    if (action === "ce-soir" && moduleActif("repas")) {
      afficherEcran("repas");
      const aujourdhui = aujourdhuiEnTexte();
      if (momentsDu(aujourdhui).includes("soir")) ouvrirFeuilleJourRepas(aujourdhui, "soir");
    } else if (action === "menage" && moduleActif("maison")) {
      afficherEcran("maison");
      if (maison.installee) ouvrirSession(15);
    } else if (action === "note" && moduleActif("notes")) {
      afficherEcran("notes");
      ouvrirNote(nouvelleNote().id);
    } else if (action === "souvenir" && moduleActif("journal")) {
      afficherEcran("journal");
      ouvrirSouvenir(null);
    }
  }, 300);
});
