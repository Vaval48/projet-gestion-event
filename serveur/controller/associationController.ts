import { Request, Response } from "express";
import Association from "../model/modeleAssociation";

// Public : uniquement les associations actives
export const lister = async (req: Request, res: Response) => {
    res.json(await Association.find({ statut: "active" }));
};

// Admin : toutes les associations (actives et inactives)
export const listerToutes = async (req: Request, res: Response) => {
    res.json(await Association.find());
};

export const obtenir = async (req: Request, res: Response) => {
    const a = await Association.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Association introuvable" });
    res.json(a);
};

// Admin uniquement (la route est protégée)
export const creer = async (req: Request, res: Response) => {
    const { nom, description, contact, logo } = req.body;
    const a = await Association.create({ nom, description, contact, logo });
    res.status(201).json(a);
};

// Admin : toutes ; responsable : seulement la sienne
export const modifier = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { role, association } = req.utilisateur!;

    if (role === "responsable" && association !== id) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    const { nom, description, contact, logo } = req.body;
    const a = await Association.findByIdAndUpdate(
        id,
        { nom, description, contact, logo },
        { new: true, runValidators: true }
    );
    if (!a) return res.status(404).json({ message: "Association introuvable" });
    res.json(a);
};

// Activation / désactivation (admin uniquement)
export const changerStatut = async (req: Request, res: Response) => {
    const { statut } = req.body;
    if (!["active", "inactive"].includes(statut)) {
        return res.status(400).json({ message: "Statut invalide (active ou inactive)" });
    }
    const a = await Association.findByIdAndUpdate(req.params.id, { statut }, { new: true });
    if (!a) return res.status(404).json({ message: "Association introuvable" });
    res.json(a);
};

export const supprimer = async (req: Request, res: Response) => {
    const a = await Association.findByIdAndDelete(req.params.id);
    if (!a) return res.status(404).json({ message: "Association introuvable" });
    res.status(204).end();
};