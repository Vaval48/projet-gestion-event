# Vie associative et événements

## Créer des comptes rapidement

```bash
npm run admin          # admin@ecole.fr        / admin1234
npm run responsable    # responsable@ecole.fr  / responsable1234
npm run etudiant       # etudiant@ecole.fr     / etudiant1234
```
Compte personnalisé (responsable ou étudiant) : `npm run etudiant -- email motDePasse prenom nom`
(ex. `npm run etudiant -- paul@ecole.fr monmdp Paul Martin`). Un compte existant avec le même email est remplacé.


Application web de gestion de la vie associative et des événements de l'école.
Projet fil rouge 2026-2027 — cours Développement Web (TypeScript / Node.js / Express / MongoDB / Mongoose).

**Équipe :** Baptiste Decome · Valentin Dubois · Lahcen Kakkas

Les étudiants s'inscrivent, rejoignent des associations et s'inscrivent à leurs événements. Les responsables d'association et les administrateurs gèrent les contenus depuis un back-office.

## Fonctionnalités

**Côté étudiant (front public)**
- Inscription, connexion, déconnexion, session par cookie ; mot de passe oublié ; modification de son profil
- Consultation des associations et des événements à venir, avec recherche et filtre par catégorie ou par association
- Demande d'adhésion à une association (acceptée ou refusée par le responsable)
- Inscription et annulation à un événement, réservées aux membres de l'association ; page « Mes inscriptions »

**Back-office (administrateur et responsable d'association)**
- Associations : création, modification, activation / désactivation, suppression (admin)
- Responsables : nomination et retrait d'un responsable d'association
- Événements : création, modification, suppression, publication (brouillon ou publié), liste des inscrits et désinscription d'un participant
- Demandes d'adhésion : acceptation et refus
- Membres (admin) : changement de rôle, suspension, suppression

## Prérequis
- [Node.js](https://nodejs.org) 18 ou plus
- [MongoDB](https://www.mongodb.com/try/download/community) en local (`mongodb://127.0.0.1:27017`)

## Installation et lancement
```bash
git clone https://github.com/Vaval48/projet-gestion-event.git
cd projet-gestion-event
npm install
npm run admin      # crée le compte administrateur
npm run dev        # lance le serveur avec rechargement automatique
```
Le site est ensuite disponible sur http://localhost:3000.

Sous Windows PowerShell, si `npm` est bloqué par la politique d'exécution, utilisez `npm.cmd` à la place de `npm`.

**Compte administrateur créé par `npm run admin` :** `admin@ecole.fr` / `admin1234` (à changer hors environnement de test).

### Configuration (facultative)
Un fichier `.env` à la racine permet de personnaliser le serveur. Sans lui, les valeurs par défaut conviennent pour un usage local. Voir `.env.example` s'il existe, sinon :

| Variable | Rôle | Défaut |
|---|---|---|
| `JWT_SECRET` | Clé de signature des sessions | `dev-secret-a-changer` |
| `APP_URL` | Adresse du site utilisée dans les liens des mails | `http://localhost:3000` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envoi réel des mails | vide : les mails sont affichés dans la console |

**Mot de passe oublié :** sans serveur SMTP configuré, le lien de réinitialisation est affiché dans le terminal où tourne le serveur (mode développement).

## Architecture (MVC)
```
serveur/
  app.ts            point d'entrée : Express, routes, gestion d'erreurs
  config/           env.ts (variables), database.ts (MongoDB), mail.ts (envoi de mails)
  model/            schémas Mongoose : Utilisateur, Association, Evenement, Inscription, Adhesion
  controller/       logique métier de chaque ressource
  route/            routes de l'API et protections par rôle
  middleware/       authentification (JWT en cookie httpOnly) et contrôle des rôles
  scripts/          creerAdmin.ts
client/
  login/            connexion, inscription, mot de passe oublié
  main/             front public (associations, événements, mes inscriptions, profil)
  admin/            back-office (accès réservé aux rôles admin et responsable)
docs/               cahier des charges, schéma des données, feuille de route, journal
```
Le front public (`/main`, `/login`) est séparé du back-office (`/admin`), lui-même protégé côté serveur.

## Rôles et droits
| Rôle | Droits |
|---|---|
| **Étudiant** | Consulter, demander à rejoindre une association, s'inscrire aux événements de ses associations, gérer son profil |
| **Responsable** | Tout ce que fait un étudiant, plus : gérer **uniquement son association** (modifier, nommer d'autres responsables, événements, demandes d'adhésion, liste des inscrits) |
| **Administrateur** | Gérer toutes les associations, tous les événements et tous les comptes |

Le rôle d'un utilisateur est relu en base à chaque requête : une nomination ou un retrait est effectif immédiatement.

## Règles métier
- Un étudiant ne peut pas s'inscrire deux fois au même événement (vérifié par le code et par un index unique en base)
- Un événement refuse les inscriptions une fois sa capacité atteinte, ou une fois passé
- L'inscription à un événement est réservée aux membres de l'association (adhésion acceptée) ou à son responsable
- Quitter une association annule les inscriptions à ses événements
- Seuls les événements publiés d'associations actives sont visibles par les étudiants
- Un responsable ne peut agir que sur les données de son association ; un administrateur ne peut pas modifier, suspendre ni supprimer son propre compte

## API
Toutes les routes sont préfixées par `/api`. « Connecté » = cookie de session valide.

**Authentification — `/api/auth`**
| Méthode | Route | Accès |
|---|---|---|
| POST | `/inscription` | public |
| POST | `/login`, `/logout` | public |
| POST | `/mot-de-passe-oublie`, `/reinitialiser` | public |
| GET, PUT | `/moi` | connecté (profil) |

**Associations — `/api/associations`**
| Méthode | Route | Accès |
|---|---|---|
| GET | `/`, `/:id` | public (associations actives) |
| GET | `/toutes` | admin |
| POST, DELETE | `/`, `/:id` | admin |
| PUT | `/:id` | admin, ou responsable de cette association |
| PATCH | `/:id/statut` | admin |
| GET | `/:id/responsables` | admin, ou responsable de cette association |
| PUT | `/:id/responsable` | admin, ou responsable de cette association |
| DELETE | `/:id/responsable/:userId` | admin, ou responsable de cette association |

**Adhésions — `/api/adhesions`**
| Méthode | Route | Accès |
|---|---|---|
| POST | `/` | connecté (demande d'adhésion) |
| GET | `/mes` | connecté |
| GET | `/` | admin, responsable (demandes de son association) |
| PATCH | `/:id` | admin, responsable de l'association |
| DELETE | `/:id` | propriétaire de la demande |

**Événements — `/api/evenements`**
| Méthode | Route | Accès |
|---|---|---|
| GET | `/` | connecté (événements publiés) |
| GET | `/mes-inscriptions` | connecté |
| GET | `/gerer` | responsable (tous les événements de son association) |
| GET | `/:id/inscrits` | admin, ou responsable de l'association |
| DELETE | `/:id/inscrits/:utilisateurId` | admin, ou responsable de l'association (désinscrire quelqu'un) |
| POST | `/` | admin, responsable |
| PUT, DELETE | `/:id` | admin, ou responsable de l'association |
| POST, DELETE | `/:id/inscription` | connecté (inscription et annulation) |

**Utilisateurs — `/api/utilisateurs`** (admin uniquement)
| Méthode | Route | Rôle |
|---|---|---|
| GET | `/`, `/:id` | liste et fiche d'un membre |
| PATCH | `/:id/role` | changer le rôle |
| PATCH | `/:id/suspension` | suspendre ou réactiver |
| DELETE | `/:id` | supprimer un compte |

## Sécurité
- Mots de passe hachés avec bcrypt, jamais stockés ni renvoyés en clair
- Session par jeton JWT dans un cookie `httpOnly` (inaccessible au JavaScript du navigateur), durée 2 h
- Routes protégées par les middlewares `authentifier` puis `autoriser(rôles)`, avec contrôle de l'association pour les responsables
- Le rôle n'est jamais lu dans les requêtes d'inscription ni de modification de profil
- Mot de passe oublié : jeton aléatoire stocké haché (SHA-256), valable 1 heure, à usage unique, même réponse que l'email existe ou non
- Comptes suspendus bloqués à chaque requête
- Affichage côté client par `textContent` (pas d'injection HTML)

## Documentation
- [Cahier des charges](docs/cahier-des-charges.md)
- [Schéma des données](docs/schema-donnees.md)
- [Feuille de route](docs/feuille-de-route.md)
- [Journal de suivi](docs/journal.md)

## Pistes d'amélioration
Limitation du nombre de demandes de mot de passe oublié, tests automatisés, pagination des listes, envoi de mails de confirmation d'inscription.
