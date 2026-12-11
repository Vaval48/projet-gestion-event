import { Request, Response } from "express";
import Utilisateur from "../model/modeleUtilisateurs";
import Association from "../model/modeleAssociation";
import Adhesion from "../model/modeleAdhesion";
import Inscription from "../model/modeleInscription";

const ROLES = ["etudiant", "responsable", "admin"];

const estMoiMeme = (req: Request) => req.params.id === req.utilisateur!.id;

// Utilisateur à renvoyer au front (jamais le mot de passe), avec le nom de son association
const versFront = (id: unknown) =>
    Utilisateur.findById(id).select("-motDePasse").populate("association", "nom");

// Liste de tous les membres inscrits sur le site
export const lister = async (req: Request, res: Response) => {
    res.json(
        await Utilisateur.find()
            .select("-motDePasse")
            .populate("association", "nom")
            .sort({ nom: 1, prenom: 1 })
    );
};

// Fiche d'un membre : ses adhésions et ses inscriptions aux événements
export const obtenir = async (req: Request, res: Response) => {
    const u = await versFront(req.params.id);
    if (!u) return res.status(404).json({ message: "Membre introuvable" });

    const adhesions = await Adhesion.find({ utilisateur: u._id })
        .sort({ dateDemande: -1 })
        .populate("association", "nom");

    const inscriptions = await Inscription.find({ utilisateur: u._id, statut: "confirmee" })
        .sort({ dateInscription: -1 })
        .populate({ path: "evenement", select: "titre date association", populate: { path: "association", select: "nom" } });

    res.json({ utilisateur: u, adhesions, inscriptions });
};

// Change le rôle (et l'association d'un responsable)
export const changerRole = async (req: Request, res: Response) => {
    const { role, association } = req.body;

    if (!ROLES.includes(role)) {
        return res.status(400).json({ message: "Rôle invalide (etudiant, responsable ou admin)" });
    }
    if (estMoiMeme(req)) {
        return res.status(403).json({ message: "Vous ne pouvez pas modifier votre propre rôle" });
    }

    const u = await Utilisateur.findById(req.params.id);
    if (!u) return res.status(404).json({ message: "Membre introuvable" });

    if (role === "responsable") {
        if (!association || !(await Association.exists({ _id: association }))) {
            return res.status(400).json({ message: "Un responsable doit être rattaché à une association existante" });
        }
        u.association = association;
    } else {
        u.association = undefined;
    }
    u.role = role;
    await u.save();

    res.json(await versFront(u._id));
};

// Suspend ou réactive un compte
export const changerSuspension = async (req: Request, res: Response) => {
    const { suspendu } = req.body;

    if (typeof suspendu !== "boolean") {
        return res.status(400).json({ message: "Le champ suspendu doit être true ou false" });
    }
    if (estMoiMeme(req)) {
        return res.status(403).json({ message: "Vous ne pouvez pas suspendre votre propre compte" });
    }

    const u = await Utilisateur.findByIdAndUpdate(req.params.id, { suspendu }, { new: true });
    if (!u) return res.status(404).json({ message: "Membre introuvable" });

    res.json(await versFront(u._id));
};

// Supprime définitivement un compte, ses adhésions et ses inscriptions
export const supprimer = async (req: Request, res: Response) => {
    if (estMoiMeme(req)) {
        return res.status(403).json({ message: "Vous ne pouvez pas supprimer votre propre compte" });
    }

    const u = await Utilisateur.findById(req.params.id);
    if (!u) return res.status(404).json({ message: "Membre introuvable" });

    await Adhesion.deleteMany({ utilisateur: u._id });
    await Inscription.deleteMany({ utilisateur: u._id });
    await u.deleteOne();

    res.status(204).end();
};
