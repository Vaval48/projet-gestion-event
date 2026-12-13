# Cahier des charges — Vie associative et événements

Version 1.0 — 13 décembre 2026
Équipe : Baptiste Decome, Valentin Dubois, Lahcen Kakkas

## 1. Contexte et objectif
L'école compte plusieurs associations étudiantes dont les événements sont aujourd'hui diffusés de manière dispersée. Le projet consiste à réaliser une application web unique qui permet :
- aux étudiants de s'inscrire, consulter les associations et les événements, rejoindre des associations et s'inscrire aux événements ;
- aux responsables d'association de gérer leur association et leurs événements ;
- aux administrateurs de superviser l'ensemble.

## 2. Utilisateurs et rôles
| Rôle | Description |
|---|---|
| Visiteur | Non connecté : peut seulement créer un compte, se connecter, utiliser « mot de passe oublié » et voir la liste des associations actives |
| Étudiant | Utilisateur connecté, rôle par défaut à l'inscription |
| Responsable | Étudiant rattaché à **une** association qu'il gère |
| Administrateur | Gère tout le site ; compte créé par script, jamais via l'inscription |

## 3. Objets manipulés
- **Utilisateur** : identité, email, mot de passe, rôle
- **Association** : nom, description, contact, logo, statut
- **Événement** : titre, description, date, lieu, capacité, catégorie, association organisatrice, état de publication
- **Inscription** : utilisateur, événement, date d'inscription, statut
- **Adhésion** (ajoutée par l'équipe) : demande d'un utilisateur pour rejoindre une association, avec son statut

Voir le [schéma des données](schema-donnees.md).

## 4. Fonctionnalités

### 4.1 Front public (priorité haute)
| Réf. | Fonctionnalité |
|---|---|
| F1 | Créer un compte, se connecter, se déconnecter (session par cookie) |
| F2 | Consulter la liste des associations |
| F3 | Consulter les événements à venir, rechercher par mot-clé, filtrer par catégorie et par association |
| F4 | S'inscrire à un événement, annuler son inscription |
| F5 | Consulter ses propres inscriptions |
| F6 | Demander à rejoindre une association, annuler sa demande, quitter une association |
| F7 | Modifier son profil et son mot de passe ; récupérer son compte via « mot de passe oublié » |

### 4.2 Back-office (priorité haute)
| Réf. | Fonctionnalité |
|---|---|
| B1 | Associations : créer, modifier, activer / désactiver, supprimer (admin) ; modifier la sienne (responsable) |
| B2 | Événements : créer, modifier, supprimer, publier ou repasser en brouillon |
| B3 | Consulter la liste des inscrits à un événement |
| B4 | Accepter ou refuser les demandes d'adhésion |
| B5 | Nommer ou retirer un responsable d'association |
| B6 | Gérer les membres : changer le rôle, suspendre, supprimer (admin) |

### 4.3 Back-end et règles métier
| Réf. | Règle |
|---|---|
| R1 | CRUD sur les utilisateurs, associations, événements et inscriptions |
| R2 | Routes protégées par authentification, puis par rôle |
| R3 | Un administrateur gère tout ; un responsable ne gère que les données de **son** association |
| R4 | Interdiction de la double inscription à un même événement |
| R5 | Respect de la capacité maximale d'un événement |
| R6 | Inscription réservée aux membres de l'association organisatrice |
| R7 | Seuls les événements publiés d'associations actives sont visibles des étudiants |

## 5. Contraintes techniques
- Langage : TypeScript côté serveur ; interface en HTML, CSS et JavaScript
- Serveur : Node.js et Express
- Base de données : MongoDB avec Mongoose (schémas, validations, relations)
- Architecture MVC : modèles, contrôleurs, routes, middlewares ; front public séparé du back-office
- Travail en équipe avec Git et GitHub, feuille de route et journal de suivi

## 6. Exigences de sécurité
- Mots de passe hachés (bcrypt)
- Session par jeton signé dans un cookie `httpOnly`
- Contrôle des droits côté serveur pour chaque route sensible
- Le rôle ne peut jamais être choisi par l'utilisateur lui-même
- Réinitialisation de mot de passe par jeton à durée limitée et usage unique

## 7. Hors périmètre
Paiement, envoi automatique de notifications, application mobile, messagerie entre utilisateurs.

## 8. Répartition du travail
| Membre | Parties principales |
|---|---|
| Baptiste Decome | Modèles de données, authentification, middleware de droits, API des associations et des responsables |
| Valentin Dubois | Front public (connexion, accueil, adhésions), page d'administration des associations |
| Lahcen Kakkas | Déconnexion, événements des responsables, back-office |

Cette répartition est indicative : chacun a contribué aux autres parties (voir le [journal](journal.md)).

## 9. Livrables
Code source sur GitHub, application fonctionnelle, README, cahier des charges, schéma des données, feuille de route, journal de suivi et présentation finale.
