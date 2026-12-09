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

const sectionDemandes = document.getElementById("section-demandes");
const listeDemandes = document.getElementById("liste-demandes");
const videDemandes = document.getElementById("vide-demandes");

// ---------- État ----------
let utilisateur = null;     // utilisateur connecté (rôle, association…)
let associations = [];      // associations affichées
let idEnEdition = null;     // null = création
let associationASupprimer = null;
let demandes = [];           // demandes d'adhésion en attente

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
  document.getElementById("confirm-texte").textContent =
    `« ${association.nom} » sera supprimée définitivement. Cette action est irréversible.`;
  dialogConfirm.showModal();
}

btnConfirmer.addEventListener("click", async () => {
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
    } else {
      // Responsable : uniquement sa propre association
      document.getElementById("role-label").textContent = "Espace responsable";
      document.getElementById("titre").textContent = "Mon association";
      document.getElementById("sous-titre").textContent = "Vous pouvez modifier les informations de votre association.";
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

    // Lien direct depuis la page d'accueil : admin.html?edit=<id> ouvre le formulaire
    const idAEditer = new URLSearchParams(window.location.search).get("edit");
    if (idAEditer) {
      history.replaceState(null, "", window.location.pathname);
      const aEditer = associations.find((a) => a._id === idAEditer);
      if (aEditer) ouvrirFormulaire(aEditer);
    }
  } catch (err) {
    afficherErreurPage(err.message);
  }
}

init();
