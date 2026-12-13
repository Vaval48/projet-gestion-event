// ---------- Éléments de la page ----------
const erreur = document.getElementById("error");
const toast = document.getElementById("toast");
const sousTitre = document.getElementById("sous-titre");

const ongletAssos = document.getElementById("onglet-associations");
const ongletEvts = document.getElementById("onglet-evenements");
const panneauAssos = document.getElementById("panneau-associations");
const panneauEvts = document.getElementById("panneau-evenements");

const ongletInscr = document.getElementById("onglet-inscriptions");
const panneauInscr = document.getElementById("panneau-inscriptions");
const listeInscr = document.getElementById("liste-inscriptions");
const videInscr = document.getElementById("vide-inscriptions");

const listeAssos = document.getElementById("liste-assos");
const videAssos = document.getElementById("vide-assos");
const rechercheAssos = document.getElementById("recherche-assos");

const listeEvts = document.getElementById("liste-evts");
const videEvts = document.getElementById("vide-evts");
const rechercheEvts = document.getElementById("recherche-evts");
const filtreCategorie = document.getElementById("filtre-categorie");

const dialogConfirm = document.getElementById("dialog-confirm");

// ---------- État ----------
let utilisateur = null;           // utilisateur connecté
let associations = [];            // associations actives
let adhesions = new Map();        // id association -> demande / adhésion de l'utilisateur
let evenements = [];              // événements publiés
let mesEvenements = [];           // événements auxquels l'utilisateur est inscrit
let filtreAssociationId = null;   // si renseigné : on n'affiche que les événements de cette association

const estAdmin = () => utilisateur && utilisateur.role === "admin";
const estResponsableDe = (idAssociation) =>
  utilisateur && utilisateur.role === "responsable" && utilisateur.association === idAssociation;

// ---------- Utilitaires ----------

// Appel API : renvoie le JSON, lève une Error avec le message du serveur
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (res.status === 401) {
    window.location.href = "/login/login.html";
    throw new Error("Session expirée");
  }

  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error((body && body.message) || "Erreur serveur");
  return body;
}

// Crée un élément avec classe et texte (textContent : pas d'injection HTML)
function el(tag, classe, texte) {
  const node = document.createElement(tag);
  if (classe) node.className = classe;
  if (texte !== undefined) node.textContent = texte;
  return node;
}

function bouton(texte, classe, action) {
  const b = el("button", classe, texte);
  b.type = "button";
  b.addEventListener("click", () => action(b));
  return b;
}

let minuteurToast;
function notifier(message, estErreur = false) {
  toast.textContent = message;
  toast.className = "toast" + (estErreur ? " erreur" : "");
  toast.hidden = false;
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => (toast.hidden = true), 3500);
}

function afficherErreurPage(message) {
  erreur.textContent = message;
  erreur.hidden = false;
}

// Fenêtre de confirmation : renvoie une promesse (true = confirmé)
let resoudreConfirmation = null;

function confirmer(titre, texte, libelle) {
  return new Promise((resolve) => {
    resoudreConfirmation = resolve;
    document.getElementById("confirm-titre").textContent = titre;
    document.getElementById("confirm-texte").textContent = texte;
    document.getElementById("confirm-oui").textContent = libelle;
    dialogConfirm.showModal();
  });
}

function terminerConfirmation(valeur) {
  if (resoudreConfirmation) {
    const resoudre = resoudreConfirmation;
    resoudreConfirmation = null;
    resoudre(valeur);
  }
  if (dialogConfirm.open) dialogConfirm.close();
}

document.getElementById("confirm-oui").addEventListener("click", () => terminerConfirmation(true));
document.getElementById("confirm-non").addEventListener("click", () => terminerConfirmation(false));
dialogConfirm.addEventListener("close", () => terminerConfirmation(false));
dialogConfirm.addEventListener("click", (e) => {
  if (e.target === dialogConfirm) terminerConfirmation(false);
});

function creerAvatar(association) {
  const avatar = el("div", "avatar");
  const initiale = ((association && association.nom) || "?").trim().charAt(0).toUpperCase();

  if (association && association.logo && /^https?:\/\//i.test(association.logo)) {
    const img = document.createElement("img");
    img.src = association.logo;
    img.alt = "";
    img.addEventListener("error", () => {
      img.remove();
      avatar.textContent = initiale;
    });
    avatar.appendChild(img);
  } else {
    avatar.textContent = initiale;
  }
  return avatar;
}

function contient(champs, terme) {
  return champs.some((champ) => (champ || "").toLowerCase().includes(terme));
}

// ---------- Associations ----------

// Pastille affichée selon la relation de l'utilisateur avec l'association
function pastilleAssociation(a) {
  if (estResponsableDe(a._id)) return el("span", "badge ok", "Responsable");
  const adhesion = adhesions.get(a._id);
  if (!adhesion) return null;
  if (adhesion.statut === "acceptee") return el("span", "badge ok", "Membre");
  if (adhesion.statut === "en_attente") return el("span", "badge warn", "Demande en attente");
  return el("span", "badge ko", "Demande refusée");
}

function creerCarteAssociation(a) {
  const carte = el("article", "card");

  const tete = el("div", "card-head");
  const titre = el("div", "card-title");
  titre.appendChild(el("h3", "", a.nom));
  tete.append(creerAvatar(a), titre);
  const pastille = pastilleAssociation(a);
  if (pastille) tete.appendChild(pastille);

  const contact = el("p", "card-contact");
  contact.append(el("span", "", "Contact : "), document.createTextNode(a.contact));

  const actions = el("div", "card-actions");

  // Tous les utilisateurs connectés peuvent consulter les événements à venir de l'association
  const nbEvenements = evenements.filter((e) => estAVenir(e) && e.association && e.association._id === a._id).length;
  actions.appendChild(bouton(`Événements (${nbEvenements})`, "btn btn-ghost btn-sm", () => voirEvenements(a)));

  if (estAdmin() || estResponsableDe(a._id)) {
    // Modifier : on ouvre le panneau d'administration sur cette association
    const lien = el("a", "btn btn-ghost btn-sm", "Modifier");
    lien.href = `/admin/admin.html?edit=${encodeURIComponent(a._id)}`;
    actions.appendChild(lien);
  } else {
    const adhesion = adhesions.get(a._id);
    if (!adhesion) {
      actions.appendChild(bouton("Demander à rejoindre", "btn btn-sm", (b) => demander(a, b)));
    } else if (adhesion.statut === "en_attente") {
      actions.appendChild(bouton("Annuler la demande", "btn btn-ghost btn-sm danger", (b) => annuler(a, adhesion, b)));
    } else if (adhesion.statut === "acceptee") {
      actions.appendChild(bouton("Quitter l'association", "btn btn-ghost btn-sm danger", (b) => quitter(a, adhesion, b)));
    } else {
      actions.appendChild(bouton("Refaire une demande", "btn btn-sm", (b) => demander(a, b)));
    }
  }

  carte.append(tete, el("p", "card-desc", a.description), contact, actions);
  return carte;
}

function afficherAssociations() {
  const terme = rechercheAssos.value.trim().toLowerCase();
  const visibles = associations.filter((a) => !terme || contient([a.nom, a.description, a.contact], terme));

  listeAssos.replaceChildren(...visibles.map(creerCarteAssociation));
  videAssos.hidden = visibles.length > 0;
  document.getElementById("compte-associations").textContent = associations.length;
}

async function demander(association, b) {
  b.disabled = true;
  try {
    const adhesion = await api("/api/adhesions", {
      method: "POST",
      body: JSON.stringify({ association: association._id })
    });
    adhesions.set(association._id, adhesion);
    afficherAssociations();
    notifier("Demande envoyée. Le responsable de l'association va l'examiner.");
  } catch (err) {
    b.disabled = false;
    notifier(err.message, true);
  }
}

async function annuler(association, adhesion, b) {
  b.disabled = true;
  try {
    await api(`/api/adhesions/${adhesion._id}`, { method: "DELETE" });
    adhesions.delete(association._id);
    afficherAssociations();
    notifier("Demande annulée");
  } catch (err) {
    b.disabled = false;
    notifier(err.message, true);
  }
}

async function quitter(association, adhesion, b) {
  const ok = await confirmer(
    "Quitter l'association ?",
    `Vous ne serez plus membre de « ${association.nom} » et vos inscriptions à ses événements seront annulées.`,
    "Quitter"
  );
  if (!ok) return;

  b.disabled = true;
  try {
    await api(`/api/adhesions/${adhesion._id}`, { method: "DELETE" });
    adhesions.delete(association._id);
    afficherAssociations();
    notifier("Vous avez quitté l'association");
    await chargerEvenements(); // les événements de l'association ne sont plus accessibles
  } catch (err) {
    b.disabled = false;
    notifier(err.message, true);
  }
}

// ---------- Événements ----------

const estAVenir = (e) => new Date(e.date) >= new Date();

function remplirCategories() {
  const courante = filtreCategorie.value;
  const categories = [...new Set(evenements.filter(estAVenir).map((e) => e.categorie))].sort();

  filtreCategorie.replaceChildren(new Option("Toutes les catégories", ""));
  categories.forEach((c) => filtreCategorie.appendChild(new Option(c, c)));
  filtreCategorie.value = categories.includes(courante) ? courante : "";
}

function creerCarteEvenement(e) {
  const date = new Date(e.date);
  const restantes = e.capacite - e.inscrits;
  const complet = restantes <= 0;
  const nomAssociation = e.association ? e.association.nom : "";

  const carte = el("article", "card");

  // En-tête : date, titre, association, statut
  const tete = el("div", "card-head");
  const bloc = el("div", "date-bloc");
  bloc.append(
    el("span", "jour", String(date.getDate())),
    el("span", "mois", date.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""))
  );
  const titre = el("div", "card-title");
  titre.append(el("h3", "", e.titre), el("p", "", nomAssociation));
  tete.append(bloc, titre);
  if (e.inscrit) tete.appendChild(el("span", "badge ok", "Inscrit"));
  else if (complet) tete.appendChild(el("span", "badge ko", "Complet"));

  // Informations pratiques
  const quand = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    + " · " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const meta = el("ul", "meta");
  [["Quand", quand], ["Lieu", e.lieu], ["Catégorie", e.categorie]].forEach(([libelle, valeur]) => {
    const li = el("li");
    li.append(el("strong", "", libelle + " "), document.createTextNode(valeur));
    meta.appendChild(li);
  });

  // Jauge de places
  const places = el("div", "places");
  const barre = el("div", "barre" + (complet ? " pleine" : ""));
  const remplissage = el("span");
  remplissage.style.width = Math.min(100, Math.round((e.inscrits / e.capacite) * 100)) + "%";
  barre.appendChild(remplissage);
  places.append(
    barre,
    el("span", "", complet ? `${e.capacite} places sur ${e.capacite} prises` : `${restantes} place${restantes > 1 ? "s" : ""} restante${restantes > 1 ? "s" : ""} sur ${e.capacite}`)
  );

  // Actions selon la situation de l'utilisateur
  const actions = el("div", "card-actions");
  if (estAdmin()) {
    // Les administrateurs consultent seulement
  } else if (e.inscrit) {
    actions.appendChild(bouton("Se désinscrire", "btn btn-ghost btn-sm danger", (b) => desinscrire(e, b)));
  } else if (!e.membre) {
    actions.appendChild(el("p", "hint", `Réservé aux membres de ${nomAssociation}.`));
    actions.appendChild(bouton("Voir l'association", "btn btn-ghost btn-sm", () => voirAssociation(nomAssociation)));
  } else if (complet) {
    const b = bouton("Complet", "btn btn-sm", () => {});
    b.disabled = true;
    actions.appendChild(b);
  } else {
    actions.appendChild(bouton("S'inscrire", "btn btn-sm", (b) => inscrire(e, b)));
  }

  carte.append(tete, el("p", "card-desc", e.description), meta, places);
  if (actions.childNodes.length) carte.appendChild(actions);
  return carte;
}

function afficherEvenements() {
  const terme = rechercheEvts.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const aVenir = evenements.filter(estAVenir);

  const assoFiltree = associations.find((a) => a._id === filtreAssociationId);
  document.getElementById("filtre-asso").hidden = !assoFiltree;
  if (assoFiltree) document.getElementById("filtre-asso-nom").textContent = assoFiltree.nom;

  const visibles = aVenir.filter((e) => {
    if (filtreAssociationId && (!e.association || e.association._id !== filtreAssociationId)) return false;
    if (categorie && e.categorie !== categorie) return false;
    return !terme || contient([e.titre, e.description, e.lieu, e.association && e.association.nom], terme);
  });

  listeEvts.replaceChildren(...visibles.map(creerCarteEvenement));
  videEvts.hidden = visibles.length > 0;
  document.getElementById("compte-evenements").textContent = aVenir.length;
}

async function inscrire(e, b) {
  b.disabled = true;
  try {
    await api(`/api/evenements/${e._id}/inscription`, { method: "POST" });
    e.inscrit = true;
    e.inscrits += 1;
    afficherEvenements();
    chargerInscriptions();
    notifier("Inscription confirmée");
  } catch (err) {
    notifier(err.message, true);
    await chargerEvenements(); // la situation a pu changer (complet, adhésion…)
  }
}

async function desinscrire(e, b) {
  b.disabled = true;
  try {
    await api(`/api/evenements/${e._id}/inscription`, { method: "DELETE" });
    e.inscrit = false;
    e.inscrits = Math.max(0, e.inscrits - 1);
    afficherEvenements();
    chargerInscriptions();
    notifier("Inscription annulée");
  } catch (err) {
    b.disabled = false;
    notifier(err.message, true);
  }
}
// ---------- Mes inscriptions ----------

function creerCarteInscription(e) {
  const date = new Date(e.date);
  const termine = date < new Date();
  const carte = el("article", "card");

  const tete = el("div", "card-head");
  const bloc = el("div", "date-bloc");
  bloc.append(
    el("span", "jour", String(date.getDate())),
    el("span", "mois", date.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""))
  );
  const titre = el("div", "card-title");
  titre.append(el("h3", "", e.titre), el("p", "", e.association ? e.association.nom : ""));
  tete.append(bloc, titre);
  if (termine) tete.appendChild(el("span", "badge", "Terminé"));

  const quand = date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    + " · " + date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const meta = el("ul", "meta");
  [["Quand", quand], ["Lieu", e.lieu], ["Catégorie", e.categorie]].forEach(([libelle, valeur]) => {
    const li = el("li");
    li.append(el("strong", "", libelle + " "), document.createTextNode(valeur));
    meta.appendChild(li);
  });

  carte.append(tete, meta);
  if (!termine) {
    const actions = el("div", "card-actions");
    actions.appendChild(bouton("Se désinscrire", "btn btn-ghost btn-sm danger", (b) => annulerInscription(e, b)));
    carte.appendChild(actions);
  }
  return carte;
}

function afficherInscriptions() {
  listeInscr.replaceChildren(...mesEvenements.map(creerCarteInscription));
  videInscr.hidden = mesEvenements.length > 0;
  document.getElementById("compte-inscriptions").textContent = mesEvenements.length;
}

async function chargerInscriptions() {
  mesEvenements = await api("/api/evenements/mes-inscriptions");
  afficherInscriptions();
}

async function annulerInscription(e, b) {
  b.disabled = true;
  try {
    await api(`/api/evenements/${e._id}/inscription`, { method: "DELETE" });
    notifier("Inscription annulée");
    await chargerInscriptions();
    await chargerEvenements(); // libère la place dans la liste des événements
  } catch (err) {
    b.disabled = false;
    notifier(err.message, true);
  }
}

// Depuis une association : afficher uniquement ses événements
function voirEvenements(association) {
  filtreAssociationId = association._id;
  rechercheEvts.value = "";
  filtreCategorie.value = "";
  afficherEvenements();
  afficherOnglet("evenements");
}

// Depuis un événement : aller sur l'association concernée
function voirAssociation(nom) {
  rechercheAssos.value = nom;
  afficherAssociations();
  afficherOnglet("associations");
}

// ---------- Chargement des données ----------

async function chargerEvenements() {
  evenements = await api("/api/evenements");
  remplirCategories();
  afficherEvenements();
  afficherAssociations(); // met à jour le nombre d'événements affiché sur chaque association
}

async function chargerAdhesions() {
  const liste = await api("/api/adhesions/mes");
  adhesions = new Map(liste.map((a) => [String(a.association), a]));
}

// Rafraîchit les données qui peuvent avoir changé (demande acceptée, places prises…)
async function actualiser() {
  try {
    await chargerAdhesions();
    afficherAssociations();
    await chargerEvenements();
    await chargerInscriptions();
  } catch {
    // Silencieux : l'affichage actuel reste valable
  }
}

// ---------- Onglets ----------

const onglets = {
  associations: [ongletAssos, panneauAssos],
  evenements: [ongletEvts, panneauEvts],
  inscriptions: [ongletInscr, panneauInscr]
};

function afficherOnglet(nom) {
  Object.entries(onglets).forEach(([cle, [onglet, panneau]]) => {
    onglet.setAttribute("aria-selected", String(cle === nom));
    panneau.hidden = cle !== nom;
  });
  history.replaceState(null, "", nom === "associations" ? location.pathname : "#" + nom);
}

ongletAssos.addEventListener("click", () => { afficherOnglet("associations"); actualiser(); });
ongletEvts.addEventListener("click", () => { afficherOnglet("evenements"); actualiser(); });
ongletInscr.addEventListener("click", () => { afficherOnglet("inscriptions"); actualiser(); });

rechercheAssos.addEventListener("input", afficherAssociations);
rechercheEvts.addEventListener("input", afficherEvenements);
document.getElementById("filtre-asso-reset").addEventListener("click", () => {
  filtreAssociationId = null;
  afficherEvenements();
});
filtreCategorie.addEventListener("change", afficherEvenements);

// Déconnexion : on appelle l'API puis on retourne à la page de connexion
document.getElementById("logout").addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login/login.html";
});

// ---------- Mon profil ----------

const dialogProfil = document.getElementById("dialog-profil");
const formProfil = document.getElementById("form-profil");
const erreurProfil = document.getElementById("profil-error");

document.getElementById("btn-profil").addEventListener("click", () => {
  document.getElementById("p-prenom").value = utilisateur.prenom;
  document.getElementById("p-nom").value = utilisateur.nom;
  document.getElementById("profil-email").textContent = utilisateur.email;
  document.getElementById("p-ancien").value = "";
  document.getElementById("p-nouveau").value = "";
  erreurProfil.hidden = true;
  dialogProfil.showModal();
});

document.getElementById("profil-annuler").addEventListener("click", () => dialogProfil.close());

formProfil.addEventListener("submit", async (e) => {
  e.preventDefault();
  erreurProfil.hidden = true;

  const donnees = {
    prenom: document.getElementById("p-prenom").value.trim(),
    nom: document.getElementById("p-nom").value.trim()
  };
  const nouveau = document.getElementById("p-nouveau").value;
  if (nouveau) {
    donnees.nouveauMotDePasse = nouveau;
    donnees.ancienMotDePasse = document.getElementById("p-ancien").value;
  }

  try {
    const maj = await api("/api/auth/moi", { method: "PUT", body: JSON.stringify(donnees) });
    utilisateur.prenom = maj.prenom;
    utilisateur.nom = maj.nom;
    document.getElementById("user-name").textContent = `${maj.prenom} ${maj.nom}`;
    dialogProfil.close();
    notifier("Profil mis à jour");
  } catch (err) {
    erreurProfil.textContent = err.message;
    erreurProfil.hidden = false;
  }
});

// ---------- Initialisation ----------

async function init() {
  try {
    utilisateur = await api("/api/auth/moi");

    const chip = document.getElementById("user-name");
    chip.textContent = `${utilisateur.prenom} ${utilisateur.nom}`;
    chip.hidden = false;

    if (estAdmin() || utilisateur.role === "responsable") {
      document.getElementById("lien-admin").hidden = false;
    }

    sousTitre.textContent = estAdmin()
      ? "Vue administrateur : cliquez sur « Modifier » pour gérer une association."
      : "Découvrez les associations, demandez à les rejoindre, puis inscrivez-vous à leurs événements.";

    const [liste] = await Promise.all([api("/api/associations"), chargerAdhesions()]);
    associations = liste;
    afficherAssociations();
        await chargerEvenements();
    await chargerInscriptions();

    const ongletDemande = location.hash.slice(1);
    if (onglets[ongletDemande]) afficherOnglet(ongletDemande);
  } catch (err) {
    sousTitre.textContent = "";
    afficherErreurPage(err.message);
  }
}

init();
