// =====================================================
// Mon foyer : partager les courses, les repas… avec les gens de ta maison
//   1. lire mon foyer (Supabase) et le garder en copie (etatSynchro.foyer)
//   2. créer un foyer, rejoindre avec un code, quitter
//   3. choisir ce qu'on partage (au choix, pour tout le foyer)
//   4. la carte « Mon foyer » des réglages
// Chacun garde son compte. Le journal, la santé, les livres… restent à chacun.
// =====================================================

const NOMS_PARTAGEABLES = {
  courses: ["Les courses", "shopping-basket"],
  repas: ["Les repas et le carnet de recettes", "utensils"],
  placard: ["Le placard", "archive"],
  maison: ["La maison (ménage)", "house"],
  budget: ["Le budget", "wallet"],
};

// ---------- 1. Lire mon foyer ----------

async function chargerMonFoyer() {
  if (!clientSupabase || !utilisateur) return;
  try {
    const { data: miens, error } = await clientSupabase.from("membres_foyer").select("foyer_id").eq("user_id", utilisateur.id);
    if (error) throw error;
    const avant = etatSynchro.foyer ? etatSynchro.foyer.id : null;
    if (!miens || !miens.length) {
      etatSynchro.foyer = null;
    } else {
      const id = miens[0].foyer_id;
      const { data: foyers } = await clientSupabase.from("foyers").select("id,nom,code,partages").eq("id", id);
      const { data: membres } = await clientSupabase.from("membres_foyer").select("user_id,prenom").eq("foyer_id", id);
      const f = (foyers || [])[0];
      etatSynchro.foyer = f ? { id: f.id, nom: f.nom, code: f.code, partages: f.partages || [], membres: membres || [] } : null;
    }
    ecrireEtatSynchro();
    if ((etatSynchro.foyer ? etatSynchro.foyer.id : null) !== avant && typeof brancherDirect === "function") brancherDirect();
  } catch (e) {
    // pas de table « foyers » (SQL pas encore lancé) ou pas de réseau : on garde la copie
  }
  afficherMonFoyer();
}

function monPrenom() {
  return charger("prenom", "") || "";
}

// ---------- 2. Créer, rejoindre, quitter ----------

function creerMonFoyer() {
  ouvrirEdition({
    titre: "Créer notre foyer",
    champs: [
      { cle: "nom", nom: "Le nom du foyer", valeur: "Notre foyer" },
      { cle: "prenom", nom: "Ton prénom (pour les autres)", valeur: monPrenom() },
    ],
    enregistrer: async (v) => {
      const { data, error } = await clientSupabase.rpc("creer_foyer", { nom_foyer: v.nom, mon_prenom: v.prenom, modules: TIROIRS_PARTAGEABLES });
      if (error) return montrerPetitMessage(/function|exist/i.test(error.message) ? "Lance d'abord le script du foyer dans Supabase" : "La création n'a pas marché, réessaie");
      await chargerMonFoyer();
      await recevoirChangements(); // tes courses, repas… partent dans le foyer
      const code = (Array.isArray(data) ? data[0] : data || {}).code || (etatSynchro.foyer && etatSynchro.foyer.code);
      montrerCodeFoyer(code, true);
    },
  });
}

function rejoindreUnFoyer() {
  ouvrirEdition({
    titre: "Rejoindre un foyer",
    champs: [
      { cle: "code", nom: "Le code du foyer (6 caractères)", valeur: "" },
      { cle: "prenom", nom: "Ton prénom (pour les autres)", valeur: monPrenom() },
    ],
    enregistrer: async (v) => {
      if (!v.code) return;
      const { error } = await clientSupabase.rpc("rejoindre_foyer", { le_code: v.code, mon_prenom: v.prenom });
      if (error) return montrerPetitMessage(/inconnu/i.test(error.message) ? "Ce code ne correspond à aucun foyer" : "Ça n'a pas marché, réessaie");
      await chargerMonFoyer();
      await recevoirChangements(); // les courses, repas… du foyer arrivent (les tiens sont gardés en copie)
      montrerPetitMessage(`Bienvenue dans « ${etatSynchro.foyer ? etatSynchro.foyer.nom : "ton foyer"} » ✦`);
    },
  });
}

function montrerCodeFoyer(code, nouveau) {
  const contenu = document.createElement("div");
  contenu.classList.add("code-foyer-feuille");
  const p = document.createElement("p");
  p.textContent = nouveau ? "Ton foyer est prêt ✦ Donne ce code aux personnes de ta maison : elles le tapent dans Réglages > Mon foyer > Rejoindre." : "Le code de ton foyer, à donner aux personnes de ta maison :";
  const grand = document.createElement("p");
  grand.classList.add("code-foyer");
  grand.textContent = code || "…";
  const copier = creerBoutonLivre("Copier le code", true, async () => {
    try {
      await navigator.clipboard.writeText(code);
      montrerPetitMessage("Code copié ✦");
    } catch (e) {
      montrerPetitMessage("Recopie-le à la main : " + code);
    }
  });
  contenu.append(p, grand, copier);
  ouvrirFeuilleLivre("Le code du foyer", contenu);
}

function quitterMonFoyer() {
  const f = etatSynchro.foyer;
  if (!f) return;
  const contenu = document.createElement("div");
  contenu.classList.add("choix-premier-lien");
  const p = document.createElement("p");
  p.textContent = `Quitter « ${f.nom} » ? Tu gardes une copie de tout ce qui est partagé, et tu pourras revenir avec le code ${f.code}.`;
  const quitter = creerBoutonLivre("Quitter le foyer", true, async () => {
    fermerFeuilleLivre();
    const { error } = await clientSupabase.rpc("quitter_foyer", { f: f.id });
    if (error) return montrerPetitMessage("Ça n'a pas marché, réessaie");
    await chargerMonFoyer();
    await recevoirChangements(); // ce qui était partagé redevient à toi (la version d'ici)
    montrerPetitMessage("Tu as quitté le foyer. Tes données restent ici.");
  });
  const rester = creerBoutonLivre("Rester", false, fermerFeuilleLivre);
  contenu.append(p, quitter, rester);
  ouvrirFeuilleLivre("Quitter le foyer ?", contenu);
}

// ---------- 3. Ce qu'on partage ----------

async function changerPartage(cle, partage) {
  const f = etatSynchro.foyer;
  if (!f) return;
  const partages = partage ? [...new Set([...f.partages, cle])] : f.partages.filter((x) => x !== cle);
  const { error } = await clientSupabase.from("foyers").update({ partages }).eq("id", f.id);
  if (error) return montrerPetitMessage("Ça n'a pas marché, réessaie");
  await chargerMonFoyer();
  await recevoirChangements();
  montrerPetitMessage(partage ? `${NOMS_PARTAGEABLES[cle][0]} : partagé avec le foyer ✦` : `${NOMS_PARTAGEABLES[cle][0]} : rien qu'à toi maintenant`);
}

// ---------- 4. La carte « Mon foyer » ----------

function afficherMonFoyer() {
  const carte = document.getElementById("carte-mon-foyer");
  const zone = document.getElementById("zone-foyer");
  if (!carte || !zone) return;
  carte.hidden = !(clientSupabase && utilisateur && etatSynchro.lie === utilisateur.id);
  if (carte.hidden) return;
  zone.replaceChildren();
  const p = (texte, ...classes) => {
    const el = document.createElement("p");
    el.classList.add(...classes);
    el.textContent = texte;
    zone.appendChild(el);
    return el;
  };
  const f = etatSynchro.foyer;
  if (!f) {
    p("Partage les courses, les repas, le placard… avec les personnes de ta maison. Chacun garde son compte, et ton journal, ta santé et tes livres restent à toi.", "sous-titre", "petit");
    const creer = document.createElement("button");
    creer.type = "button";
    creer.classList.add("bouton", "bouton-large");
    creer.textContent = "Créer notre foyer";
    creer.addEventListener("click", creerMonFoyer);
    const rejoindre = document.createElement("button");
    rejoindre.type = "button";
    rejoindre.classList.add("bouton-ajout");
    rejoindre.textContent = "Rejoindre avec un code";
    rejoindre.addEventListener("click", rejoindreUnFoyer);
    zone.append(creer, rejoindre);
    return;
  }

  const entete = document.createElement("div");
  entete.classList.add("entete-foyer");
  const nom = document.createElement("strong");
  nom.textContent = f.nom;
  const code = document.createElement("button");
  code.type = "button";
  code.classList.add("pastille-code-foyer");
  code.append(creerIcone("key-round"), `Code : ${f.code}`);
  code.addEventListener("click", () => montrerCodeFoyer(f.code, false));
  entete.append(nom, code);
  zone.appendChild(entete);
  const autres = (f.membres || []).filter((m) => m.user_id !== utilisateur.id).map((m) => m.prenom || "quelqu'un");
  p(autres.length ? `Avec ${autres.join(", ")}` : "Pour l'instant, tu es seule : donne le code ✦", "sous-titre", "petit");

  const e = document.createElement("p");
  e.classList.add("etiquette");
  e.textContent = "Ce qu'on partage";
  zone.appendChild(e);
  TIROIRS_PARTAGEABLES.forEach((cle) => {
    const [texte, icone] = NOMS_PARTAGEABLES[cle];
    const ligne = document.createElement("label");
    ligne.classList.add("ligne-interrupteur", "ligne-partage-foyer");
    const t = document.createElement("span");
    t.classList.add("ligne-module-texte");
    t.append(creerIcone(icone), texte);
    const champ = document.createElement("input");
    champ.type = "checkbox";
    champ.classList.add("interrupteur");
    champ.checked = f.partages.includes(cle);
    champ.addEventListener("change", () => changerPartage(cle, champ.checked));
    ligne.append(t, champ);
    zone.appendChild(ligne);
  });
  p("L'agenda partagé (une partie seulement) arrive bientôt.", "sous-titre", "petit");
  const quitter = document.createElement("button");
  quitter.type = "button";
  quitter.classList.add("lien", "petit");
  quitter.textContent = "Quitter le foyer";
  quitter.addEventListener("click", quitterMonFoyer);
  zone.appendChild(quitter);
  if (window.lucide) lucide.createIcons();
}

afficherMonFoyer();
