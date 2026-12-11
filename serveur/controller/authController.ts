import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Utilisateur from "../model/modeleUtilisateurs";
import { config } from "../config/env";

export const inscription = async (req: Request, res: Response) => {
    const { nom, prenom, email, motDePasse } = req.body;

    if (!nom || !prenom || !email || !motDePasse || String(motDePasse).length < 8) {
        return res.status(400).json({ message: "Champs manquants ou mot de passe trop court (8 caractères min)" });
    }
    if (await Utilisateur.findOne({ email })) {
        return res.status(409).json({ message: "Email déjà utilisé" });
    }

    // Le rôle n'est jamais lu dans le body : un nouvel inscrit est toujours étudiant
    const hash = await bcrypt.hash(motDePasse, 10);
    const u = await Utilisateur.create({ nom, prenom, email, motDePasse: hash, role: "etudiant" });
    res.status(201).json({ id: u._id, email: u.email });
};

export const connexion = async (req: Request, res: Response) => {
    const { email, motDePasse } = req.body;
    const u = await Utilisateur.findOne({ email });

    if (!u || !(await bcrypt.compare(String(motDePasse ?? ""), u.motDePasse))) {
        return res.status(401).json({ message: "Identifiants incorrects" });
    }
    if (u.suspendu) {
        return res.status(403).json({ message: "Compte suspendu. Contactez un administrateur." });
    }

    const token = jwt.sign(
        { id: u._id.toString(), role: u.role, association: u.association?.toString() },
        config.jwtSecret,
        { expiresIn: "2h" }
    );
    res.cookie("token", token, { httpOnly: true, sameSite: "lax", maxAge: 2 * 60 * 60 * 1000 });
    res.json({ id: u._id, role: u.role });
};

export const deconnexion = (req: Request, res: Response) => {
    res.clearCookie("token");
    res.json({ message: "Déconnecté" });
};

export const moi = async (req: Request, res: Response) => {
    const u = await Utilisateur.findById(req.utilisateur!.id).select("-motDePasse");
    res.json(u);
};