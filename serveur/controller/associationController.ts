import { Request, Response } from "express";
import Association from "../model/modeleAssociation";
import Utilisateur from "../model/modeleUtilisateurs";
import Evenement from "../model/modeleEvenements";
import Adhesion from "../model/modeleAdhesion";
import Inscription from "../model/modeleInscription";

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

// Supprime l'association ET tout ce qui en dépend (suppression en cascade) :
// ses événements et leurs inscriptions, les adhésions, et le rôle de ses responsables
export const supprimer = async (req: Request, res: Response) => {
    const a = await Association.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Association introuvable" });

    const evenements = await Evenement.find({ association: a._id }).select("_id");
    await Inscription.deleteMany({ evenement: { $in: evenements.map((e) => e._id) } });
    await Evenement.deleteMany({ association: a._id });
    await Adhesion.deleteMany({ association: a._id });

    // Les responsables redeviennent de simples étudiants
    await Utilisateur.updateMany(
        { role: "responsable", association: a._id },
        { role: "etudiant", $unset: { association: 1 } }
    );

    await a.deleteOne();
    res.status(204).end();
};

// ---------- Gestion des responsables ----------

// Admin : toutes les associations ; responsable : uniquement la sienne
const peutGerer = (req: Request, associationId: string) =>
    req.utilisateur!.role === "admin" || req.utilisateur!.association === associationId;

export const listerResponsables = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!peutGerer(req, id)) return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    res.json(await Utilisateur.find({ role: "responsable", association: id }).select("nom prenom email"));
};

// Nomme un utilisateur (par son email) responsable de l'association
export const nommerResponsable = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    if (!peutGerer(req, id)) return res.status(403).json({ message: "Vous ne gérez pas cette association" });

    const asso = await Association.findById(id);
    if (!asso) return res.status(404).json({ message: "Association introuvable" });

    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email requis" });

    const u = await Utilisateur.findOne({ email: String(email).toLowerCase().trim() });
    if (!u) return res.status(404).json({ message: "Utilisateur introuvable" });
    if (u.role === "admin") {
        return res.status(400).json({ message: "Un administrateur ne peut pas devenir responsable" });
    }
    if (u.role === "responsable" && u.association?.toString() !== id) {
        return res.status(409).json({ message: "Cet utilisateur est déjà responsable d'une autre association" });
    }

    u.role = "responsable";
    u.association = asso._id;
    await u.save();
    res.json({ id: u._id, email: u.email, role: u.role, association: u.association });
};

// Retire le rôle de responsable (l'utilisateur redevient étudiant)
export const retirerResponsable = async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const userId = String(req.params.userId);
    if (!peutGerer(req, id)) return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    if (userId === req.utilisateur!.id && req.utilisateur!.role !== "admin") {
        return res.status(400).json({ message: "Vous ne pouvez pas vous retirer vous-même" });
    }

    const u = await Utilisateur.findOne({ _id: userId, role: "responsable", association: id });
    if (!u) return res.status(404).json({ message: "Responsable introuvable pour cette association" });

    u.role = "etudiant";
    u.association = undefined;
    await u.save();
    res.status(204).end();
};