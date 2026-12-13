# Schéma des données

Base MongoDB `gestionEvenements`, modélisée avec Mongoose (dossier `serveur/model/`). Cinq collections.

## Diagramme

```mermaid
erDiagram
    ASSOCIATION ||--o{ EVENEMENT : organise
    ASSOCIATION ||--o{ UTILISATEUR : "est gérée par (responsables)"
    UTILISATEUR ||--o{ INSCRIPTION : effectue
    EVENEMENT   ||--o{ INSCRIPTION : reçoit
    UTILISATEUR ||--o{ ADHESION : demande
    ASSOCIATION ||--o{ ADHESION : reçoit

    UTILISATEUR {
        ObjectId _id
        string nom
        string prenom
        string email UK
        string motDePasse "haché (bcrypt)"
        string role "etudiant | responsable | admin"
        ObjectId association FK "seulement pour un responsable"
        boolean suspendu
        string resetToken "haché, non renvoyé par l'API"
        date resetExpire
    }
    ASSOCIATION {
        ObjectId _id
        string nom
        string description
        string contact
        string logo
        string statut "active | inactive"
    }
    EVENEMENT {
        ObjectId _id
        string titre
        string description
        date date
        string lieu
        number capacite "min 1"
        string categorie
        ObjectId association FK
        boolean publie "brouillon par défaut"
    }
    INSCRIPTION {
        ObjectId _id
        ObjectId utilisateur FK
        ObjectId evenement FK
        date dateInscription
        string statut "confirmee | annulee"
    }
    ADHESION {
        ObjectId _id
        ObjectId utilisateur FK
        ObjectId association FK
        string statut "en_attente | acceptee | refusee"
        date dateDemande
    }
```

## Collections

### Utilisateur
Personne ayant un compte. Le champ `role` détermine les droits ; `association` n'est renseigné que pour un `responsable` (il désigne l'association qu'il gère). `suspendu` bloque la connexion et l'accès à l'API. `resetToken` et `resetExpire` servent au mot de passe oublié (champs `select: false`, jamais renvoyés par l'API).

### Association
Une association de l'école. `statut: inactive` la masque aux étudiants ainsi que ses événements.

### Evenement
Un événement organisé par **une** association (`association`, référence obligatoire). `publie: false` = brouillon, visible seulement du responsable.

### Inscription
Lien entre un utilisateur et un événement. L'annulation ne supprime pas la ligne : elle passe `statut` à `annulee`, ce qui conserve l'historique ; se réinscrire repasse à `confirmee`.

### Adhesion
Demande d'un utilisateur pour rejoindre une association. Une adhésion `acceptee` donne le droit de s'inscrire aux événements de cette association.

## Relations

| Relation | Type | Mise en œuvre |
|---|---|---|
| Association → Evenement | 1 – N | `Evenement.association` (ref `Association`) |
| Association → Utilisateur (responsables) | 1 – N | `Utilisateur.association` (ref `Association`) |
| Utilisateur ↔ Evenement | N – N | collection de liaison `Inscription` |
| Utilisateur ↔ Association (membres) | N – N | collection de liaison `Adhesion` |

Les références sont exploitées avec `populate` (par exemple le nom de l'association dans la liste des événements, ou le nom et l'email des inscrits d'un événement) et avec des agrégations (nombre d'inscrits par événement).

## Contraintes d'intégrité

| Contrainte | Où | Effet |
|---|---|---|
| `email` unique | Utilisateur | un seul compte par adresse |
| Index unique `(utilisateur, evenement)` | Inscription | pas de double inscription, même en cas de clics simultanés |
| Index unique `(utilisateur, association)` | Adhesion | une seule demande par association |
| `capacite` ≥ 1 | Evenement | pas d'événement sans place |
| Valeurs autorisées (`enum`) | `role`, `statut` | rejet des valeurs inconnues |
| Champs `required` | tous les modèles | validation à la création et à la modification |

## Suppressions en cascade (gérées dans les contrôleurs)
- Supprimer un événement supprime ses inscriptions.
- Supprimer un compte supprime ses adhésions et ses inscriptions.
- Quitter une association annule les inscriptions de l'utilisateur à ses événements.
