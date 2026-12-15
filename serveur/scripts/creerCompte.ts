import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connecterDB from "../config/database";
import Utilisateur from "../model/modeleUtilisateurs";

// Usage : tsx serveur/scripts/creerCompte.ts <responsable|etudiant> [email] [motDePasse] [prenom] [nom]
// Sans argument, un compte par défaut est créé (écrase le compte existant ayant le même email).
const DEFAUTS: Record<string, { email: string; mdp: string; prenom: string; nom: string }> = {
    responsable: { email: "responsable@ecole.fr", mdp: "responsable1234", prenom: "Jean", nom: "Responsable" },
    etudiant: { email: "etudiant@ecole.fr", mdp: "etudiant1234", prenom: "Marie", nom: "Etudiant" },
};

const run = async () => {
    const [role, email, mdp, prenom, nom] = process.argv.slice(2);
    const defaut = DEFAUTS[role];
    if (!defaut) {
        console.error("Rôle invalide. Utilisez : responsable ou etudiant");
        process.exit(1);
    }
    const compte = {
        email: email || defaut.email,
        mdp: mdp || defaut.mdp,
        prenom: prenom || defaut.prenom,
        nom: nom || defaut.nom,
    };

    await connecterDB();
    await Utilisateur.deleteOne({ email: compte.email });
    await Utilisateur.create({
        nom: compte.nom,
        prenom: compte.prenom,
        email: compte.email,
        motDePasse: await bcrypt.hash(compte.mdp, 10),
        role: role as "responsable" | "etudiant",
    });
    console.log(`${role} créé :`, compte.email, "/", compte.mdp);
    await mongoose.disconnect();
};

run();
