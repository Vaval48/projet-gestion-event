
import mongoose from "mongoose";

const utilisateurSchema = new mongoose.Schema({
    nom: {
        type: String,
        required: true
    },
    prenom: {
        type: String,
        required: true
    },
    // Toujours stocké en minuscules et sans espaces : "Jean@Ecole.fr " et "jean@ecole.fr" sont le même compte.
    // Mongoose applique aussi cette normalisation aux recherches (findOne({ email })).
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    motDePasse: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["etudiant", "admin", "responsable"],
        default: "etudiant"
    },
    association: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Association"
    },
    // Compte suspendu par un admin : connexion et accès à l'API bloqués
    suspendu: {
        type: Boolean,
        default: false
    },
        // Réinitialisation du mot de passe : on stocke l'empreinte (hash) du jeton, jamais le jeton lui-même
        // select: false : ces champs ne sont jamais renvoyés par l'API (ni à l'utilisateur, ni à l'admin)
    resetToken: {
        type: String,
        select: false
    },
    resetExpire: {
        type: Date,
        select: false
    }
});

const Utilisateur = mongoose.model("Utilisateur", utilisateurSchema);

export default Utilisateur;
