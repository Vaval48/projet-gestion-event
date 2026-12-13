# Feuille de route

Suivi des tâches du projet. Les mêmes lignes peuvent être créées comme *issues* GitHub (onglet Issues, puis « New issue »), avec un responsable et une étiquette.

Légende : ✅ fait · 🔄 en cours · ⬜ à faire

## Socle
| État | Tâche | Responsable |
|---|---|---|
| ✅ | Initialiser le dépôt Git, la structure du projet, `tsconfig` et `package.json` | Équipe |
| ✅ | Modèles Mongoose : utilisateur, association, événement, inscription | Valentin |
| ✅ | Connexion MongoDB et configuration (`config/`) | Valentin |
| ✅ | Brouillons des pages : connexion, accueil, administration | Valentin |

## Authentification et droits
| État | Tâche | Responsable |
|---|---|---|
| ✅ | Inscription, connexion, déconnexion (JWT en cookie httpOnly) | Baptiste, Lahcen (déconnexion) |
| ✅ | Middleware `authentifier` et `autoriser(rôles)` | Valentin |
| ✅ | Protection de `/admin` par rôle | Baptiste |
| ✅ | Script de création du compte administrateur | Baptiste |
| ✅ | Mot de passe oublié (jeton, lien dans la console ou par mail) | Baptiste |
| ✅ | Modification du profil et du mot de passe | Baptiste |
| ✅ | Suspension des comptes | Valentin |

## Associations
| État | Tâche | Responsable |
|---|---|---|
| ✅ | API CRUD des associations, activation / désactivation | Valentin |
| ✅ | Gestion des responsables (nommer, retirer, lister) | Baptiste |
| ✅ | Page d'administration des associations | Valentin |
| ✅ | Demandes d'adhésion (envoi, acceptation, refus, annulation) | Valentin |

## Événements
| État | Tâche | Responsable |
|---|---|---|
| ✅ | API événements : création, modification, suppression, publication | Lahcen |
| ✅ | Règles d'inscription : capacité, double inscription, membres seulement | Lahcen |
| ✅ | Création d'événements par le responsable (back-office) | Lahcen |
| ✅ | Liste des inscrits d'un événement | Baptiste |
| ✅ | Affichage des événements d'une association | Baptiste |

## Front public
| État | Tâche | Responsable |
|---|---|---|
| ✅ | Page de connexion et d'inscription | Valentin |
| ✅ | Page d'accueil : associations et événements, recherche et filtres | Valentin |
| ✅ | Onglet « Mes inscriptions » | Baptiste |
| ✅ | Fenêtre « Mon profil » | Baptiste |

## Qualité et rendu
| État | Tâche | Responsable |
|---|---|---|
| ✅ | README, cahier des charges, schéma des données | Valentin |
