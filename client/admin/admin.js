// ---------- Éléments de la page ----------
const liste = document.getElementById("liste");
const vide = document.getElementById("vide");
const erreur = document.getElementById("error");
const toast = document.getElementById("toast");

const btnNouvelle = document.getElementById("btn-nouvelle");
const stats = document.getElementById("stats");
const toolbar = document.getElementById("toolbar");
const recherche = document.getElementById("recherche");
const filtreStatut = document.getElementById("filtre-statut");

const dialogForm = document.getElementById("dialog-form");
const formAssociation = document.getElementById("form-association");
const formErreur = document.getElementById("form-error");
const btnEnregistrer = document.getElementById("btn-enregistrer");

const dialogConfirm = document.getElementById("dialog-confirm");
const btnConfirmer = document.getElementById("btn-confirmer");

const onglets = document.getElementById("onglets");
const ongletAssos = document.getElementById("onglet-associations");
const ongletMembres = document.getElementById("onglet-membres");
const panneauAssos = document.getElementById("panneau-associations");
const panneauMembres = document.getElementById("panneau-membres");

const listeMembres = document.getElementById("liste-membres");
const videMembres = document.getElementById("vide-membres");
const rechercheMembres = document.getElementById("recherche-membres");
const filtreRole = document.getElementById("filtre-role");
const filtreCompte = document.getElementById("filtre-compte");

const dialogMembre = document.getElementById("dialog-membre");
const selectRole = document.getElementById("m-role");
const selectAssociation = document.getElementById("m-association");
const champAssociation = document.getElementById("champ-association");
const btnRole = document.getElementById("btn-role");
const btnSuspendre = document.getElementById("btn-suspendre");
const btnSupprimerMembre = document.getElementById("btn-supprimer-membre");
const blocConfirmation = document.getElementById("confirm-suppression");
const membreErreur = document.getElementById("membre-error");

const sectionDemandes = document.getElementById("section-demandes");
const listeDemandes = document.getElementById("liste-demandes");
const videDemandes = document.getElementById("vide-demandes");

const sectionEvenements = document.getElementById("section-evenements");
const listeEvenements = document.getElementById("liste-evenements");
const videEvenements = document.getElementById("vide-evenements");
const btnNouvelEvenement = document.getElementById("btn-nouvel-evenement");
const dialogEvenement = document.getElementById("dialog-evenement");
const dialogInscrits = document.getElementById("dialog-inscrits");
const formEvenement = document.getElementById("form-evenement");
const evenementErreur = document.getElementById("evenement-form-error");
const btnCreerEvenement = document.getElementById("btn-creer-evenement");

// ---------- État ----------
let utilisateur = null;     // utilisateur connecté (rôle, association…)
let associations = [];      // associations affichées
let idEnEdition = null;     // null = création
let associationASupprimer = null;
let evenementASupprimer = null;
let demandes = [];           // demandes d'adhésion en attente
let evenements = [];         // événements de l'association (responsable)
let membres = [];            // tous les membres (admin)
let membreCourant = null;   // membre ouvert dans la fenêtre de gestion

const estAdmin = () => utilisateur && utilisateur.role === "admin";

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

// ---------- Rendu ----------

function creerAvatar(a) {
  const avatar = el("div", "avatar");
  const initiale = (a.nom || "?").trim().charAt(0).toUpperCase();

  if (a.logo && /^https?:\/\//i.test(a.logo)) {
    const img = document.createElement("img");
    img.src = a.logo;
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

function creerCarte(a) {
  const inactive = a.statut === "inactive";
  const carte = el("article", "card" + (inactive ? " inactive" : ""));

  // En-tête : logo, nom, statut
  const tete = el("div", "card-head");
  const titre = el("div", "card-title");
  titre.appendChild(el("h3", "", a.nom));
  tete.append(creerAvatar(a), titre, el("span", "badge" + (inactive ? " inactive" : ""), inactive ? "Inactive" : "Active"));

  // Description et contact
  const contact = el("p", "card-contact");
  contact.append(el("span", "", "Contact : "), document.createTextNode(a.contact));

  // Actions
  const actions = el("div", "card-actions");

  const btnModifier = el("button", "btn btn-ghost btn-sm", "Modifier");
  btnModifier.type = "button";
  btnModifier.addEventListener("click", () => ouvrirFormulaire(a));
  actions.appendChild(btnModifier);

  if (estAdmin()) {
    const btnStatut = el("button", "btn btn-ghost btn-sm", inactive ? "Activer" : "Désactiver");
    btnStatut.type = "button";
    btnStatut.addEventListener("click", () => changerStatut(a, btnStatut));

    const btnSupprimer = el("button", "btn btn-ghost btn-sm", "Supprimer");
    btnSupprimer.type = "button";
    btnSupprimer.style.color = "var(--danger)";
    btnSupprimer.style.borderColor = "var(--danger)";
    btnSupprimer.addEventListener("click", () => ouvrirConfirmation(a));

    actions.append(btnStatut, btnSupprimer);
  }

  carte.append(tete, el("p", "card-desc", a.description), contact, actions);
  return carte;
}

function afficher() {
  const terme = recherche.value.trim().toLowerCase();
  const statut = filtreStatut.value;

  const visibles = associations.filter((a) => {
    if (statut && a.statut !== statut) return false;
    if (!terme) return true;
    return [a.nom, a.description, a.contact].some((champ) => (champ || "").toLowerCase().includes(terme));
  });

  liste.replaceChildren(...visibles.map(creerCarte));
  vide.hidden = visibles.length > 0;

  // Statistiques
  document.getElementById("stat-total").textContent = associations.length;
  document.getElementById("stat-actives").textContent = associations.filter((a) => a.statut === "active").length;
  document.getElementById("stat-inactives").textContent = associations.filter((a) => a.statut === "inactive").length;
}

// ---------- Création / modification ----------

function ouvrirFormulaire(association = null) {
  idEnEdition = association ? association._id : null;
  formErreur.hidden = true;
  formAssociation.reset();

  document.getElementById("dialog-titre").textContent = association ? "Modifier l'association" : "Nouvelle association";
  if (association) {
    document.getElementById("f-nom").value = association.nom || "";
    document.getElementById("f-description").value = association.description || "";
    document.getElementById("f-contact").value = association.contact || "";
    document.getElementById("f-logo").value = association.logo || "";
  }
  dialogForm.showModal();
  document.getElementById("f-nom").focus();
}

formAssociation.addEventListener("submit", async (e) => {
  e.preventDefault();
  formErreur.hidden = true;

  const donnees = {
    nom: document.getElementById("f-nom").value.trim(),
    description: document.getElementById("f-description").value.trim(),
    contact: document.getElementById("f-contact").value.trim(),
    logo: document.getElementById("f-logo").value.trim()
  };

  btnEnregistrer.disabled = true;
  try {
    if (idEnEdition) {
      const maj = await api(`/api/associations/${idEnEdition}`, { method: "PUT", body: JSON.stringify(donnees) });
      associations = associations.map((a) => (a._id === maj._id ? maj : a));
      notifier("Association modifiée");
    } else {
      const nouvelle = await api("/api/associations", { method: "POST", body: JSON.stringify(donnees) });
      associations.push(nouvelle);
      notifier("Association créée");
    }
    dialogForm.close();
    afficher();
  } catch (err) {
    formErreur.textContent = err.message;
    formErreur.hidden = false;
  } finally {
    btnEnregistrer.disabled = false;
  }
});

// ---------- Activation / désactivation ----------

async function changerStatut(association, bouton) {
  const nouveau = association.statut === "active" ? "inactive" : "active";
  bouton.disabled = true;
  try {
    const maj = await api(`/api/associations/${association._id}/statut`, {
      method: "PATCH",
      body: JSON.stringify({ statut: nouveau })
    });
    associations = associations.map((a) => (a._id === maj._id ? maj : a));
    afficher();
    notifier(nouveau === "active" ? "Association activée" : "Association désactivée");
  } catch (err) {
    bouton.disabled = false;
    notifier(err.message, true);
  }
}

// ---------- Suppression ----------

function ouvrirConfirmation(association) {
  associationASupprimer = association;
  evenementASupprimer = null;
  document.getElementById("confirm-titre").textContent = "Supprimer l'association ?";
  document.getElementById("confirm-texte").textContent =
    `« ${association.nom} » sera supprimée définitivement, avec ses événements, leurs inscriptions et ses demandes d'adhésion. Ses responsables redeviendront de simples étudiants. Cette action est irréversible.`;
  dialogConfirm.showModal();
}

// Suppression d'un événement (admin : n'importe lequel ; responsable : ceux de son association)
function ouvrirConfirmationEvenement(e) {
  evenementASupprimer = e;
  associationASupprimer = null;
  document.getElementById("confirm-titre").textContent = "Supprimer l'événement ?";
  document.getElementById("confirm-texte").textContent =
    `« ${e.titre} » sera supprimé définitivement, ainsi que ses ${e.inscrits} inscription(s). Cette action est irréversible.`;
  dialogConfirm.showModal();
}

async function supprimerEvenement() {
  const e = evenementASupprimer;
  btnConfirmer.disabled = true;
  try {
    await api(`/api/evenements/${e._id}`, { method: "DELETE" });
    evenements = evenements.filter((x) => x._id !== e._id);
    afficherEvenements();
    notifier("Événement supprimé");
  } catch (err) {
    notifier(err.message, true);
  } finally {
    dialogConfirm.close();
    btnConfirmer.disabled = false;
    evenementASupprimer = null;
  }
}

btnConfirmer.addEventListener("click", async () => {
  if (evenementASupprimer) return supprimerEvenement();
  if (!associationASupprimer) return;
  btnConfirmer.disabled = true;
  try {
    await api(`/api/associations/${associationASupprimer._id}`, { method: "DELETE" });
    associations = associations.filter((a) => a._id !== associationASupprimer._id);
    dialogConfirm.close();
    afficher();
    notifier("Association supprimée");
  } catch (err) {
    dialogConfirm.close();
    notifier(err.message, true);
  } finally {
    btnConfirmer.disabled = false;
    associationASupprimer = null;
  }
});

// ---------- Demandes d'adhésion ----------

function creerLigneDemande(d) {
  const u = d.utilisateur;
  const nomComplet = u ? `${u.prenom} ${u.nom}` : "Utilisateur supprimé";
  const nomAssociation = d.association ? d.association.nom : "association supprimée";

  const ligne = el("article", "demande");
  ligne.appendChild(el("div", "avatar", nomComplet.charAt(0).toUpperCase()));

  const info = el("div", "demande-info");
  info.append(
    el("strong", "", nomComplet),
    el("span", "", `${u ? u.email : ""} · souhaite rejoindre ${nomAssociation} · ${new Date(d.dateDemande).toLocaleDateString("fr-FR")}`)
  );

  const actions = el("div", "demande-actions");
  const accepter = el("button", "btn btn-sm", "Accepter");
  accepter.type = "button";
  accepter.addEventListener("click", () => repondreDemande(d, "acceptee", ligne));
  const refuser = el("button", "btn btn-ghost btn-sm danger", "Refuser");
  refuser.type = "button";
  refuser.addEventListener("click", () => repondreDemande(d, "refusee", ligne));
  actions.append(accepter, refuser);

  ligne.append(info, actions);
  return ligne;
}

function afficherDemandes() {
  listeDemandes.replaceChildren(...demandes.map(creerLigneDemande));
  videDemandes.hidden = demandes.length > 0;
  document.getElementById("compte-demandes").textContent = demandes.length;
}

async function chargerDemandes() {
  demandes = await api("/api/adhesions");
  sectionDemandes.hidden = false;
  afficherDemandes();
}

async function repondreDemande(demande, statut, ligne) {
  ligne.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    await api(`/api/adhesions/${demande._id}`, { method: "PATCH", body: JSON.stringify({ statut }) });
    demandes = demandes.filter((d) => d._id !== demande._id);
    afficherDemandes();
    notifier(statut === "acceptee" ? "Demande acceptée" : "Demande refusée");
  } catch (err) {
    ligne.querySelectorAll("button").forEach((b) => (b.disabled = false));
    notifier(err.message, true);
  }
}

// ---------- Événements (responsable) ----------

const formaterDateHeure = (d) =>
  new Date(d).toLocaleString("fr-FR", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit"
  });

function creerLigneEvenement(e) {
  const ligne = el("article", "demande");
  ligne.appendChild(el("div", "avatar", String(new Date(e.date).getDate())));

  const info = el("div", "demande-info");
  info.append(
    el("strong", "", e.titre),
    el("span", "", `${estAdmin() && e.association ? e.association.nom + " · " : ""}${formaterDateHeure(e.date)} · ${e.lieu} · ${e.categorie} · ${e.inscrits}/${e.capacite} inscrits`)
  );

  const actions = el("div", "demande-actions");
  const btnInscrits = el("button", "btn btn-ghost btn-sm", "Inscrits");
  btnInscrits.type = "button";
  btnInscrits.addEventListener("click", () => voirInscrits(e));
  const btnModifier = el("button", "btn btn-ghost btn-sm", "Modifier");
  btnModifier.type = "button";
  btnModifier.addEventListener("click", () => ouvrirModification(e));
  const btnSupprimer = el("button", "btn btn-danger btn-sm", "Supprimer");
  btnSupprimer.type = "button";
  btnSupprimer.addEventListener("click", () => ouvrirConfirmationEvenement(e));
  actions.append(btnInscrits, btnModifier, btnSupprimer);
  actions.appendChild(el("span", "badge" + (e.publie ? "" : " warn"), e.publie ? "Publié" : "Brouillon"));

  ligne.append(info, actions);
  return ligne;
}
// Fenêtre avec la liste des personnes inscrites à un événement
async function voirInscrits(e) {
  const listeInscrits = document.getElementById("liste-inscrits");
  document.getElementById("inscrits-titre").textContent = `Inscrits : ${e.titre}`;
  document.getElementById("inscrits-sous-titre").textContent = `${e.inscrits} / ${e.capacite} places prises`;
  listeInscrits.replaceChildren(ligneVide("Chargement…"));
  document.getElementById("inscrits-erreur").hidden = true;
  dialogInscrits.showModal();

  try {
    const inscriptions = (await api(`/api/evenements/${e._id}/inscrits`)).filter((i) => i.utilisateur);
    if (!inscriptions.length) {
      listeInscrits.replaceChildren(ligneVide("Aucun inscrit pour le moment."));
      return;
    }
    listeInscrits.replaceChildren(...inscriptions.map((i) => creerLigneInscrit(e, i)));
  } catch (err) {
    listeInscrits.replaceChildren(ligneVide(err.message));
  }
}

function creerLigneInscrit(e, i) {
  const li = el("li");
  const nom = el("span", "", `${i.utilisateur.prenom} ${i.utilisateur.nom}`);
  nom.appendChild(el("small", "", ` · ${i.utilisateur.email}`));

  const bouton = el("button", "btn btn-ghost btn-sm danger", "Désinscrire");
  bouton.type = "button";
  // Confirmation en deux clics : le premier arme le bouton, le second désinscrit
  let arme = false;
  bouton.addEventListener("click", () => {
    if (!arme) {
      arme = true;
      bouton.textContent = "Confirmer ?";
      return;
    }
    desinscrireInscrit(e, i.utilisateur, li, bouton);
  });
  bouton.addEventListener("blur", () => {
    arme = false;
    bouton.textContent = "Désinscrire";
  });

  li.append(nom, el("small", "", new Date(i.dateInscription).toLocaleDateString("fr-FR")), bouton);
  return li;
}

async function desinscrireInscrit(e, personne, li, bouton) {
  const erreurInscrits = document.getElementById("inscrits-erreur");
  erreurInscrits.hidden = true;
  bouton.disabled = true;
  try {
    await api(`/api/evenements/${e._id}/inscrits/${personne._id}`, { method: "DELETE" });
    e.inscrits = Math.max(0, e.inscrits - 1);
    const listeInscrits = li.parentElement;
    li.remove();
    if (listeInscrits && !listeInscrits.children.length) {
      listeInscrits.replaceChildren(ligneVide("Aucun inscrit pour le moment."));
    }
    document.getElementById("inscrits-sous-titre").textContent = `${e.inscrits} / ${e.capacite} places prises`;
    afficherEvenements();
    notifier(`Inscription de ${personne.prenom} ${personne.nom} annulée`);
  } catch (err) {
    bouton.disabled = false;
    erreurInscrits.textContent = err.message;
    erreurInscrits.hidden = false;
  }
}

function afficherEvenements() {
  listeEvenements.replaceChildren(...evenements.map(creerLigneEvenement));
  videEvenements.hidden = evenements.length > 0;
  document.getElementById("compte-evenements").textContent = evenements.length;
}

async function chargerEvenements() {
  evenements = await api("/api/evenements/gerer");
  sectionEvenements.hidden = false;
  afficherEvenements();
}

// null = création d'un nouvel événement ; sinon l'événement en cours de modification
let evenementEnEdition = null;

function preparerFormulaire(titre, libelleBouton) {
  document.getElementById("evenement-dialog-titre").textContent = titre;
  btnCreerEvenement.textContent = libelleBouton;
  evenementErreur.hidden = true;
}

// datetime-local attend "AAAA-MM-JJTHH:mm" en heure locale (pas en UTC)
const versChampDate = (d) => {
  const date = new Date(d);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

// L'admin choisit l'association à la création ; à la modification elle ne change pas
function preparerChoixAssociation(afficher) {
  const champ = document.getElementById("champ-e-association");
  const select = document.getElementById("e-association");
  const visible = afficher && estAdmin();
  champ.hidden = !visible;
  select.required = visible;
  if (visible) {
    select.replaceChildren(new Option("Choisir une association…", ""));
    associations.forEach((a) => select.appendChild(new Option(a.nom, a._id)));
  }
}

btnNouvelEvenement.addEventListener("click", () => {
  evenementEnEdition = null;
  formEvenement.reset();
  preparerChoixAssociation(true);
  preparerFormulaire("Nouvel événement", "Créer l'événement");
  dialogEvenement.showModal();
});

function ouvrirModification(e) {
  evenementEnEdition = e;
  formEvenement.reset();
  preparerChoixAssociation(false);
  document.getElementById("e-titre").value = e.titre;
  document.getElementById("e-description").value = e.description;
  document.getElementById("e-date").value = versChampDate(e.date);
  document.getElementById("e-lieu").value = e.lieu;
  document.getElementById("e-capacite").value = e.capacite;
  document.getElementById("e-categorie").value = e.categorie;
  document.getElementById("e-publie").checked = e.publie;
  preparerFormulaire("Modifier l'événement", "Enregistrer");
  dialogEvenement.showModal();
}

formEvenement.addEventListener("submit", async (e) => {
  e.preventDefault();
  evenementErreur.hidden = true;

  const donnees = {
    titre: document.getElementById("e-titre").value.trim(),
    description: document.getElementById("e-description").value.trim(),
    // La valeur du champ est en heure locale : on l'envoie en ISO (UTC) au serveur
    date: new Date(document.getElementById("e-date").value).toISOString(),
    lieu: document.getElementById("e-lieu").value.trim(),
    capacite: Number(document.getElementById("e-capacite").value),
    categorie: document.getElementById("e-categorie").value.trim(),
    publie: document.getElementById("e-publie").checked
  };
  if (estAdmin() && !evenementEnEdition) donnees.association = document.getElementById("e-association").value;

  btnCreerEvenement.disabled = true;
  try {
    if (evenementEnEdition) {
      // Modification : l'association ne change pas, on garde le nombre d'inscrits déjà connu
      const maj = await api(`/api/evenements/${evenementEnEdition._id}`, { method: "PUT", body: JSON.stringify(donnees) });
      const i = evenements.findIndex((x) => x._id === evenementEnEdition._id);
      if (i !== -1) evenements[i] = { ...maj, inscrits: evenementEnEdition.inscrits };
      evenementEnEdition = null;
      evenements.sort((a, b) => new Date(b.date) - new Date(a.date));
      afficherEvenements();
      dialogEvenement.close();
      notifier(maj.publie ? "Événement modifié" : "Événement modifié (brouillon)");
    } else {
      // L'association n'est pas envoyée : le serveur utilise celle du responsable
      const nouveau = await api("/api/evenements", { method: "POST", body: JSON.stringify(donnees) });
      evenements.push({ ...nouveau, inscrits: 0 });
      evenements.sort((a, b) => new Date(b.date) - new Date(a.date));
      afficherEvenements();
      dialogEvenement.close();
      notifier(nouveau.publie ? "Événement créé et publié" : "Événement créé (brouillon)");
    }
  } catch (err) {
    evenementErreur.textContent = err.message;
    evenementErreur.hidden = false;
  } finally {
    btnCreerEvenement.disabled = false;
  }
});

// ---------- Onglets (admin) ----------

function afficherOnglet(nom, actualiser = true) {
  const assos = nom === "associations";
  ongletAssos.setAttribute("aria-selected", String(assos));
  ongletMembres.setAttribute("aria-selected", String(!assos));
  panneauAssos.hidden = !assos;
  panneauMembres.hidden = assos;
  history.replaceState(null, "", assos ? window.location.pathname : "#membres");
  if (!assos && actualiser) chargerMembres().catch(() => {}); // rafraîchissement discret
}

ongletAssos.addEventListener("click", () => afficherOnglet("associations"));
ongletMembres.addEventListener("click", () => afficherOnglet("membres"));

// ---------- Membres ----------

const LIBELLES_ROLE = { etudiant: "Étudiant", responsable: "Responsable", admin: "Admin" };
const estMoi = (m) => utilisateur && m._id === utilisateur._id;
const initiale = (m) => ((m.prenom || m.nom || "?").trim().charAt(0) || "?").toUpperCase();
const nomComplet = (m) => `${m.prenom} ${m.nom}`;
const formaterDate = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

async function chargerMembres() {
  membres = await api("/api/utilisateurs");
  afficherMembres();
}

function badgeRole(m) {
  const classe = m.role === "admin" ? "badge admin" : m.role === "responsable" ? "badge" : "badge inactive";
  return el("span", classe, LIBELLES_ROLE[m.role] || m.role);
}

function badgeCompte(m) {
  return m.suspendu ? el("span", "badge ko", "Suspendu") : el("span", "badge", "Actif");
}

function creerLigneMembre(m) {
  const tr = el("tr");

  // Membre : avatar, nom, email
  const cellule = el("div", "membre-cell");
  const texte = el("div");
  const nom = el("strong", "", nomComplet(m));
  if (estMoi(m)) nom.appendChild(el("span", "tag-moi", "Vous"));
  texte.append(nom, el("span", "", m.email));
  cellule.append(el("div", "avatar", initiale(m)), texte);
  const tdMembre = el("td");
  tdMembre.appendChild(cellule);

  // Rôle (+ association d'un responsable)
  const tdRole = el("td");
  tdRole.appendChild(badgeRole(m));
  if (m.role === "responsable") {
    tdRole.appendChild(el("span", "role-asso", m.association ? m.association.nom : "association supprimée"));
  }

  const tdCompte = el("td");
  tdCompte.appendChild(badgeCompte(m));

  const tdActions = el("td");
  const gerer = el("button", "btn btn-ghost btn-sm", "Gérer");
  gerer.type = "button";
  gerer.addEventListener("click", () => ouvrirMembre(m));
  tdActions.appendChild(gerer);

  tr.append(tdMembre, tdRole, tdCompte, tdActions);
  return tr;
}

function afficherMembres() {
  const terme = rechercheMembres.value.trim().toLowerCase();
  const role = filtreRole.value;
  const compte = filtreCompte.value;

  const visibles = membres.filter((m) => {
    if (role && m.role !== role) return false;
    if (compte === "actif" && m.suspendu) return false;
    if (compte === "suspendu" && !m.suspendu) return false;
    return !terme || [m.prenom, m.nom, m.email].some((champ) => (champ || "").toLowerCase().includes(terme));
  });

  listeMembres.replaceChildren(...visibles.map(creerLigneMembre));
  videMembres.hidden = visibles.length > 0;

  document.getElementById("compte-membres").textContent = membres.length;
  document.getElementById("stat-membres").textContent = membres.length;
  document.getElementById("stat-responsables").textContent = membres.filter((m) => m.role === "responsable").length;
  document.getElementById("stat-admins").textContent = membres.filter((m) => m.role === "admin").length;
  document.getElementById("stat-suspendus").textContent = membres.filter((m) => m.suspendu).length;
}

rechercheMembres.addEventListener("input", afficherMembres);
filtreRole.addEventListener("change", afficherMembres);
filtreCompte.addEventListener("change", afficherMembres);

// ---------- Fenêtre de gestion d'un membre ----------

function erreurMembre(message) {
  membreErreur.textContent = message;
  membreErreur.hidden = false;
}

// (Re)remplit l'en-tête et les contrôles à partir de membreCourant
function remplirFenetreMembre() {
  const m = membreCourant;
  const moi = estMoi(m);

  document.getElementById("membre-avatar").textContent = initiale(m);
  document.getElementById("membre-nom").textContent = nomComplet(m);
  document.getElementById("membre-email").textContent = m.email;

  const statut = document.getElementById("membre-statut");
  statut.textContent = m.suspendu ? "Suspendu" : "Actif";
  statut.className = "badge" + (m.suspendu ? " ko" : "");

  document.getElementById("membre-soi").hidden = !moi;

  // Liste des associations pour le rôle « responsable »
  const idAssociation = m.association ? m.association._id : "";
  selectAssociation.replaceChildren(new Option("Choisir une association…", ""));
  associations.forEach((a) => {
    selectAssociation.appendChild(new Option(a.nom + (a.statut === "inactive" ? " (inactive)" : ""), a._id));
  });
  selectAssociation.value = idAssociation;

  selectRole.value = m.role;
  champAssociation.hidden = selectRole.value !== "responsable";

  btnSuspendre.textContent = m.suspendu ? "Réactiver le compte" : "Suspendre le compte";

  [selectRole, selectAssociation, btnRole, btnSuspendre, btnSupprimerMembre].forEach((c) => (c.disabled = moi));
}

function creerPastilleAdhesion(statut) {
  if (statut === "acceptee") return el("span", "badge", "Membre");
  if (statut === "en_attente") return el("span", "badge warn", "En attente");
  return el("span", "badge ko", "Refusée");
}

function ligneVide(texte) {
  return el("li", "vide", texte);
}

function afficherActivite({ adhesions, inscriptions }) {
  const listeAdhesions = document.getElementById("m-adhesions");
  const listeInscriptions = document.getElementById("m-inscriptions");

  const lignesAdhesions = adhesions.map((a) => {
    const li = el("li");
    li.append(el("span", "", a.association ? a.association.nom : "Association supprimée"), creerPastilleAdhesion(a.statut));
    return li;
  });
  listeAdhesions.replaceChildren(...(lignesAdhesions.length ? lignesAdhesions : [ligneVide("Aucune adhésion.")]));

  const lignesInscriptions = inscriptions
    .filter((i) => i.evenement)
    .map((i) => {
      const e = i.evenement;
      const li = el("li");
      const texte = el("span", "", e.titre);
      const detail = el("small", "", ` · ${e.association ? e.association.nom : ""}`);
      texte.appendChild(detail);
      li.append(texte, el("small", "", formaterDate(e.date)));
      return li;
    });
  listeInscriptions.replaceChildren(...(lignesInscriptions.length ? lignesInscriptions : [ligneVide("Aucune inscription.")]));
}

async function ouvrirMembre(m) {
  membreCourant = m;
  membreErreur.hidden = true;
  blocConfirmation.hidden = true;
  remplirFenetreMembre();

  document.getElementById("m-adhesions").replaceChildren(ligneVide("Chargement…"));
  document.getElementById("m-inscriptions").replaceChildren(ligneVide("Chargement…"));
  dialogMembre.showModal();

  try {
    const fiche = await api(`/api/utilisateurs/${m._id}`);
    if (membreCourant && membreCourant._id === m._id) afficherActivite(fiche);
  } catch (err) {
    erreurMembre(err.message);
  }
}

// Après une modification : on remplace le membre dans la liste et dans la fenêtre
function mettreAJourMembre(maj) {
  membres = membres.map((m) => (m._id === maj._id ? maj : m));
  membreCourant = maj;
  remplirFenetreMembre();
  afficherMembres();
}

selectRole.addEventListener("change", () => {
  champAssociation.hidden = selectRole.value !== "responsable";
});

btnRole.addEventListener("click", async () => {
  membreErreur.hidden = true;
  const role = selectRole.value;
  const association = selectAssociation.value;

  if (role === "responsable" && !association) {
    erreurMembre("Choisissez l'association que ce responsable gérera.");
    return;
  }

  btnRole.disabled = true;
  try {
    const maj = await api(`/api/utilisateurs/${membreCourant._id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role, association: role === "responsable" ? association : undefined })
    });
    mettreAJourMembre(maj);
    notifier("Rôle mis à jour");
  } catch (err) {
    erreurMembre(err.message);
  } finally {
    btnRole.disabled = !!membreCourant && estMoi(membreCourant);
  }
});

btnSuspendre.addEventListener("click", async () => {
  membreErreur.hidden = true;
  const suspendre = !membreCourant.suspendu;

  btnSuspendre.disabled = true;
  try {
    const maj = await api(`/api/utilisateurs/${membreCourant._id}/suspension`, {
      method: "PATCH",
      body: JSON.stringify({ suspendu: suspendre })
    });
    mettreAJourMembre(maj);
    notifier(suspendre ? "Compte suspendu" : "Compte réactivé");
  } catch (err) {
    erreurMembre(err.message);
  } finally {
    btnSuspendre.disabled = !!membreCourant && estMoi(membreCourant);
  }
});

// Suppression : confirmation en deux temps, directement dans la fenêtre
btnSupprimerMembre.addEventListener("click", () => {
  blocConfirmation.hidden = false;
});

document.getElementById("btn-annuler-suppression").addEventListener("click", () => {
  blocConfirmation.hidden = true;
});

document.getElementById("btn-confirmer-suppression").addEventListener("click", async (e) => {
  membreErreur.hidden = true;
  const bouton = e.currentTarget;
  bouton.disabled = true;
  try {
    await api(`/api/utilisateurs/${membreCourant._id}`, { method: "DELETE" });
    membres = membres.filter((m) => m._id !== membreCourant._id);
    membreCourant = null;
    dialogMembre.close();
    afficherMembres();
    notifier("Compte supprimé");
  } catch (err) {
    erreurMembre(err.message);
  } finally {
    bouton.disabled = false;
  }
});

dialogMembre.addEventListener("close", () => {
  membreCourant = null;
});

// ---------- Fermeture des fenêtres ----------

document.querySelectorAll("[data-fermer]").forEach((bouton) => {
  bouton.addEventListener("click", () => bouton.closest("dialog").close());
});

// Clic sur le fond sombre = fermer
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
});

// ---------- Recherche / filtre / boutons ----------

recherche.addEventListener("input", afficher);
filtreStatut.addEventListener("change", afficher);
btnNouvelle.addEventListener("click", () => ouvrirFormulaire());

// Déconnexion : on appelle l'API puis on retourne à la page de connexion
document.getElementById("logout").addEventListener("click", async () => {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login/login.html";
});

// ---------- Initialisation ----------

async function init() {
  try {
    utilisateur = await api("/api/auth/moi");

    // Cette page est réservée aux admins et responsables
    if (!estAdmin() && utilisateur.role !== "responsable") {
      window.location.href = "/main/main.html";
      return;
    }

    const chip = document.getElementById("user-name");
    chip.textContent = `${utilisateur.prenom} ${utilisateur.nom}`;
    chip.hidden = false;

    if (estAdmin()) {
      document.getElementById("role-label").textContent = "Administration";
      document.getElementById("sous-titre").textContent = "Créez, modifiez, activez ou supprimez les associations.";
      btnNouvelle.hidden = false;
      stats.hidden = false;
      toolbar.hidden = false;
      associations = await api("/api/associations/toutes");
      onglets.hidden = false;
    } else {
      // Responsable : uniquement sa propre association
      document.getElementById("role-label").textContent = "Espace responsable";
      document.getElementById("titre").textContent = "Mon association";
      document.getElementById("sous-titre").textContent = "Vous pouvez modifier les informations de votre association et créer ses événements.";
      if (utilisateur.association) {
        associations = [await api(`/api/associations/${utilisateur.association}`)];
      } else {
        afficherErreurPage("Aucune association ne vous est rattachée. Contactez un administrateur.");
      }
    }

    afficher();

    // Demandes d'adhésion (admin : toutes ; responsable : celles de son association)
    if (estAdmin() || utilisateur.association) {
      try {
        await chargerDemandes();
      } catch (err) {
        notifier(err.message, true);
      }
    }

    // Événements (admin : toutes les associations ; responsable : la sienne)
    if (estAdmin() || utilisateur.association) {
      try {
        await chargerEvenements();
      } catch (err) {
        notifier(err.message, true);
      }
    }

    // Lien direct depuis la page d'accueil : admin.html?edit=<id> ouvre le formulaire
    const idAEditer = new URLSearchParams(window.location.search).get("edit");
    if (idAEditer) {
      history.replaceState(null, "", window.location.pathname);
      const aEditer = associations.find((a) => a._id === idAEditer);
      if (aEditer) ouvrirFormulaire(aEditer);
    }

    // Membres (admin uniquement)
    if (estAdmin()) {
      try {
        await chargerMembres();
      } catch (err) {
        notifier(err.message, true);
      }
      if (window.location.hash === "#membres") afficherOnglet("membres", false);
    }
  } catch (err) {
    afficherErreurPage(err.message);
  }
}

init();
