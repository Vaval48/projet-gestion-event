const titre = document.getElementById("titre");
const formLogin = document.getElementById("form-login");
const formInscription = document.getElementById("form-inscription");
const erreur = document.getElementById("error");
const texteSwitch = document.getElementById("texte-switch");
const lienSwitch = document.getElementById("lien-switch");

// ---------- Utilitaires ----------

function afficherErreur(message) {
  erreur.textContent = message;
  erreur.hidden = false;
}

function cacherErreur() {
  erreur.hidden = true;
}

// Envoie du JSON en POST et renvoie { ok, body }
async function postJSON(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, body };
}

// Redirection selon le rôle renvoyé par l'API
function redirigerSelonRole(role) {
  if (role === "admin" || role === "responsable") {
    window.location.href = "/admin/admin.html";
  } else {
    window.location.href = "/main/main.html";
  }
}

// ---------- Bascule connexion / inscription ----------

function afficherMode(inscription) {
  cacherErreur();
  formLogin.hidden = inscription;
  formInscription.hidden = !inscription;
  titre.textContent = inscription ? "Créer un compte" : "Connexion";
  texteSwitch.textContent = inscription ? "Déjà un compte ?" : "Pas encore de compte ?";
  lienSwitch.textContent = inscription ? "Se connecter" : "Créer un compte";
}

lienSwitch.addEventListener("click", (e) => {
  e.preventDefault();
  afficherMode(formInscription.hidden); // si l'inscription est cachée, on l'affiche
});

// ---------- Afficher / masquer le mot de passe ----------

document.querySelectorAll(".toggle-password").forEach((checkbox) => {
  checkbox.addEventListener("change", () => {
    const champ = document.getElementById(checkbox.dataset.cible);
    champ.type = checkbox.checked ? "text" : "password";
  });
});

// ---------- Connexion ----------

formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();
  cacherErreur();

  const email = document.getElementById("login-email").value.trim();
  const motDePasse = document.getElementById("login-password").value;

  const { ok, body } = await postJSON("/api/auth/login", { email, motDePasse });
  if (!ok) {
    afficherErreur(body.message || "Erreur de connexion");
    return;
  }
  redirigerSelonRole(body.role);
});

// ---------- Inscription ----------

formInscription.addEventListener("submit", async (e) => {
  e.preventDefault();
  cacherErreur();

  const prenom = document.getElementById("ins-prenom").value.trim();
  const nom = document.getElementById("ins-nom").value.trim();
  const email = document.getElementById("ins-email").value.trim();
  const motDePasse = document.getElementById("ins-password").value;
  const confirmation = document.getElementById("ins-confirm").value;

  if (motDePasse !== confirmation) {
    afficherErreur("Les mots de passe ne correspondent pas.");
    return;
  }

  const inscription = await postJSON("/api/auth/inscription", { prenom, nom, email, motDePasse });
  if (!inscription.ok) {
    afficherErreur(inscription.body.message || "Erreur lors de l'inscription");
    return;
  }

  // Compte créé : on connecte directement l'utilisateur
  const connexion = await postJSON("/api/auth/login", { email, motDePasse });
  if (!connexion.ok) {
    afficherErreur("Compte créé, mais la connexion automatique a échoué. Connectez-vous manuellement.");
    afficherMode(false);
    return;
  }
  redirigerSelonRole(connexion.body.role);
});