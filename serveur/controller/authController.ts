import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Utilisateur from "../model/modeleUtilisateurs";
import { config } from "../config/env";
import crypto from "crypto";
import { envoyerMail } from "../config/mail";

export const inscription = async (req: Request, res: Response) => {
    const { nom, prenom, motDePasse } = req.body;
    // Toujours du texte : un objet comme {"$ne": null} serait sinon interprété comme un opérateur MongoDB
    const email = String(req.body.email ?? "").trim();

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
    const { motDePasse } = req.body;
    // Toujours du texte : un objet comme {"$ne": null} serait sinon interprété comme un opérateur MongoDB
    const email = String(req.body.email ?? "").trim();
    const u = email ? await Utilisateur.findOne({ email }) : null;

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

// ---------- Mot de passe oublié ----------

const empreinte = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

// Étape 1 : l'utilisateur donne son email, on lui envoie un lien valable 1 heure.
// La réponse est toujours la même, que le compte existe ou non (on ne révèle pas les emails inscrits).
export const motDePasseOublie = async (req: Request, res: Response) => {
    const email = String(req.body.email ?? "").trim();
    const reponse = { message: "Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé." };

    const u = email ? await Utilisateur.findOne({ email }) : null;
    if (u && !u.suspendu) {
        const token = crypto.randomBytes(32).toString("hex");
        u.resetToken = empreinte(token);
        u.resetExpire = new Date(Date.now() + 60 * 60 * 1000);
        await u.save();

        const lien = `${config.appUrl}/login/reinitialiser.html?token=${token}`;
        try {
            await envoyerMail(
                u.email,
                "Réinitialisation de votre mot de passe",
                `Bonjour ${u.prenom},\n\nPour choisir un nouveau mot de passe, cliquez sur ce lien (valable 1 heure) :\n${lien}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez ce message.`
            );
        } catch (err) {
            console.error("Échec d'envoi du mail :", err);
        }
    }
    res.json(reponse);
};

// Étape 2 : l'utilisateur arrive avec le jeton du lien et choisit un nouveau mot de passe
export const reinitialiserMotDePasse = async (req: Request, res: Response) => {
    const { token, motDePasse } = req.body;
    if (!token || !motDePasse || String(motDePasse).length < 8) {
        return res.status(400).json({ message: "Jeton manquant ou mot de passe trop court (8 caractères min)" });
    }

    const u = await Utilisateur.findOne({ resetToken: empreinte(String(token)), resetExpire: { $gt: new Date() } });
    if (!u) {
        return res.status(400).json({ message: "Lien invalide ou expiré. Refaites une demande." });
    }

    u.motDePasse = await bcrypt.hash(String(motDePasse), 10);
    u.resetToken = undefined;
    u.resetExpire = undefined;
    await u.save();
    res.json({ message: "Mot de passe modifié. Vous pouvez vous connecter." });
};

// Modifier son propre profil : nom, prénom, et mot de passe (l'ancien est exigé)
export const modifierProfil = async (req: Request, res: Response) => {
    const u = await Utilisateur.findById(req.utilisateur!.id);
    if (!u) return res.status(404).json({ message: "Utilisateur introuvable" });

    const { nom, prenom, ancienMotDePasse, nouveauMotDePasse } = req.body;

    // Seuls ces champs sont modifiables ici : jamais le rôle, l'association ni l'email
    if (nom !== undefined) {
        if (!String(nom).trim()) return res.status(400).json({ message: "Le nom ne peut pas être vide" });
        u.nom = String(nom).trim();
    }
    if (prenom !== undefined) {
        if (!String(prenom).trim()) return res.status(400).json({ message: "Le prénom ne peut pas être vide" });
        u.prenom = String(prenom).trim();
    }

    if (nouveauMotDePasse) {
        if (String(nouveauMotDePasse).length < 8) {
            return res.status(400).json({ message: "Nouveau mot de passe trop court (8 caractères min)" });
        }
        if (!(await bcrypt.compare(String(ancienMotDePasse ?? ""), u.motDePasse))) {
            return res.status(400).json({ message: "Ancien mot de passe incorrect" });
        }
        u.motDePasse = await bcrypt.hash(String(nouveauMotDePasse), 10);
    }

    await u.save();
    res.json({ id: u._id, nom: u.nom, prenom: u.prenom, email: u.email, role: u.role });
};