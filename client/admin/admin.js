// Année automatique dans le pied de page
document.getElementById("year").textContent = new Date().getFullYear();

// Déconnexion : on appelle l'API puis on retourne à la page de connexion
document.getElementById("logout").addEventListener("click", async (e) => {
  e.preventDefault();
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login/login.html";
});