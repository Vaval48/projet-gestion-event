const token = new URLSearchParams(window.location.search).get("token");
const formDemande = document.getElementById("form-demande");
const formNouveau = document.getElementById("form-nouveau");
const erreur = document.getElementById("error");
const info = document.getElementById("info");

// Avec un jeton dans l'URL : on affiche le formulaire de nouveau mot de passe
if (token) {
  formDemande.hidden = true;
  formNouveau.hidden = false;
  document.getElementById("titre").textContent = "Nouveau mot de passe";
}

document.getElementById("retour").addEventListener("click", () => {
  window.location.href = "/login/login.html";
});

async function postJSON(url, data) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, body };
}

function afficher(zone, message) {
  erreur.hidden = true;
  info.hidden = true;
  zone.textContent = message;
  zone.hidden = false;
}

formDemande.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const { ok, body } = await postJSON("/api/auth/mot-de-passe-oublie", { email });
  afficher(ok ? info : erreur, body.message || "Erreur");
});

formNouveau.addEventListener("submit", async (e) => {
  e.preventDefault();
  const motDePasse = document.getElementById("mdp").value;
  if (motDePasse !== document.getElementById("mdp-confirm").value) {
    afficher(erreur, "Les mots de passe ne correspondent pas.");
    return;
  }
  const { ok, body } = await postJSON("/api/auth/reinitialiser", { token, motDePasse });
  if (!ok) {
    afficher(erreur, body.message || "Erreur");
    return;
  }
  afficher(info, body.message);
  formNouveau.hidden = true;
});