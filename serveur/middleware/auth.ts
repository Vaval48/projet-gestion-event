import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import Utilisateur from "../model/modeleUtilisateurs";

export interface UtilisateurToken {
    id: string;
    role: "etudiant" | "admin" | "responsable";
    association?: string;
}

// Permet d'utiliser req.utilisateur dans les contrôleurs
declare global {
    namespace Express {
        interface Request {
            utilisateur?: UtilisateurToken;
        }
    }
}

// Vérifie que l'utilisateur est connecté (cookie JWT valide)
// Le rôle et l'association sont relus en base à chaque requête :
// une promotion ou un retrait de responsable est donc effectif tout de suite.
export const authentifier = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.token;
    if (!token) {
        return res.status(401).json({ message: "Non authentifié" });
    }
    let payload: { id: string };
    try {
        payload = jwt.verify(token, config.jwtSecret) as { id: string };
    } catch {
        return res.status(401).json({ message: "Session invalide ou expirée" });
    }
    const u = await Utilisateur.findById(payload.id).select("role association suspendu");
    if (!u) {
        return res.status(401).json({ message: "Utilisateur introuvable" });
    }
    if (u.suspendu) {
        res.clearCookie("token");
        return res.status(401).json({ message: "Compte suspendu. Contactez un administrateur." });
    }
    req.utilisateur = { id: u._id.toString(), role: u.role, association: u.association?.toString() };
    next();
};

// Vérifie que l'utilisateur a l'un des rôles autorisés
export const autoriser = (...roles: UtilisateurToken["role"][]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.utilisateur || !roles.includes(req.utilisateur.role)) {
            return res.status(403).json({ message: "Accès refusé" });
        }
        next();
    };
};