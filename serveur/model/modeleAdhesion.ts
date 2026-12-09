import mongoose from "mongoose";

// Demande d'adhésion d'un utilisateur à une association
const adhesionSchema = new mongoose.Schema({
    utilisateur: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Utilisateur",
        required: true
    },
    association: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Association",
        required: true
    },
    statut: {
        type: String,
        enum: ["en_attente", "acceptee", "refusee"],
        default: "en_attente"
    },
    dateDemande: {
        type: Date,
        default: Date.now
    }
});

// Une seule demande par couple utilisateur / association
adhesionSchema.index({ utilisateur: 1, association: 1 }, { unique: true });

const Adhesion = mongoose.model("Adhesion", adhesionSchema);

export default Adhesion;
