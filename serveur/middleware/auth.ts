import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env";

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
export const authentifier = (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies?.token;
    if (!token) {
        return res.status(401).json({ message: "Non authentifié" });
    }
    try {
        req.utilisateur = jwt.verify(token, config.jwtSecret) as UtilisateurToken;
        next();
    } catch {
        return res.status(401).json({ message: "Session invalide ou expirée" });
    }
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