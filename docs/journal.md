# Journal de suivi

Reconstitué à partir de l'historique Git (`git log`) et complété à chaque séance de travail. L'auteur est celui du commit.

| Date | Auteur | Travail réalisé |
|---|---|---|
| 03/11/2026 | nechalkks | Premiers essais Git et README |
| 17/11/2026 | Vaval48, Baptiste | Création de la structure du projet, `.gitignore`, brouillons des pages HTML, première route, modèles de données, `database.ts` et `tsconfig.json` |
| 01/12/2026 | Baptiste | Dépendances, `app.ts`, compléments des modèles (relations, index unique des inscriptions) |
| 01/12/2026 | Baptiste | Authentification : inscription, connexion, déconnexion ; middleware d'authentification et de rôles ; protection de `/admin` ; script de création de l'administrateur |
| 01/12/2026 | Vaval48 | Création de compte depuis la page de connexion, amélioration du design de la page |
| 01/12/2026 | nechalkks | Fonctionnement de la déconnexion côté interface |
| 01/12/2026 | Baptiste | API des associations (CRUD, statut actif / inactif, droits du responsable), fusion de la branche |
| 08/12/2026 | Vaval48 | Page d'administration et gestion des associations |
| 09/12/2026 | Vaval48 | Page d'accueil, demandes d'adhésion, création d'événements |
| 10/12/2026 | Baptiste | Gestion des responsables d'association ; le rôle est relu en base à chaque requête |
| 11/12/2026 | Vaval48, nechalkks | Fonctionnalités du responsable (liste et modification des membres), création d'événements par le responsable |
| 13/12/2026 | Baptiste | Mot de passe oublié, événements affichés par association, liste des inscrits, onglet « Mes inscriptions », modification du profil |
| 13/12/2026 | Baptiste | Rédaction du README, du cahier des charges, du schéma des données, de la feuille de route et de ce journal |

## Décisions techniques notables
- **Session** : JWT dans un cookie `httpOnly` plutôt que dans le `localStorage`, pour qu'un script de la page ne puisse pas le lire.
- **Rôle relu en base** : le middleware relit le rôle et l'association à chaque requête, pour que la nomination ou le retrait d'un responsable soit immédiat.
- **Annulation d'inscription** : on change le statut en `annulee` plutôt que de supprimer la ligne, pour garder l'historique.
- **Double inscription** : contrôle dans le code et index unique en base, pour couvrir les clics simultanés.
- **Adhésions** : ajout d'une collection `Adhesion` (non prévue au sujet) pour que seuls les membres d'une association puissent s'inscrire à ses événements.
- **Mot de passe oublié** : jeton stocké haché, valable 1 h, à usage unique ; en développement, le lien est affiché dans la console.

## Prochaines séances
- Tests croisés des droits
- Jeu de données de démonstration
- Préparation de la présentation
