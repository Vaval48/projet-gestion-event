import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connecterDB from "../config/database";
import Utilisateur from "../model/modeleUtilisateurs";

const run = async () => {
    await connecterDB();
    const email = "admin@ecole.fr";
    await Utilisateur.deleteOne({ email });
    await Utilisateur.create({
        nom: "Admin",
        prenom: "Super",
        email,
        motDePasse: await bcrypt.hash("admin1234", 10),
        role: "admin",
    });
    console.log("Admin créé :", email, "/ admin1234");
    await mongoose.disconnect();
};

run();