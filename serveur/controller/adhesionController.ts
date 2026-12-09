import { Request, Response } from "express";
import Adhesion from "../model/modeleAdhesion";
import Association from "../model/modeleAssociation";
import Evenement from "../model/modeleEvenements";
import Inscription from "../model/modeleInscription";

const STATUTS = ["en_attente", "acceptee", "refusee"];

// Utilisateur connecté : envoie une demande pour rejoindre une association
export const demander = async (req: Request, res: Response) => {
    const { association } = req.body;
    const { id, role, association: monAssociation } = req.utilisateur!;

    if (!association) {
        return res.status(400).json({ message: "Association manquante" });
    }
    if (role === "admin") {
        return res.status(403).json({ message: "Un administrateur n'a pas besoin d'adhérer" });
    }
    if (role === "responsable" && monAssociation === String(association)) {
        return res.status(409).json({ message: "Vous êtes déjà responsable de cette association" });
    }

    const asso = await Association.findById(association);
    if (!asso || asso.statut !== "active") {
        return res.status(404).json({ message: "Association introuvable ou inactive" });
    }

    const existante = await Adhesion.findOne({ utilisateur: id, association });
    if (existante) {
        // Une demande refusée peut être renvoyée
        if (existante.statut === "refusee") {
            existante.statut = "en_attente";
            existante.dateDemande = new Date();
            await existante.save();
            return res.status(201).json(existante);
        }
        const message = existante.statut === "acceptee" ? "Vous êtes déjà membre" : "Demande déjà envoyée";
        return res.status(409).json({ message });
    }

    const a = await Adhesion.create({ utilisateur: id, association });
    res.status(201).json(a);
};

// Utilisateur connecté : ses propres demandes / adhésions
export const mesAdhesions = async (req: Request, res: Response) => {
    res.json(await Adhesion.find({ utilisateur: req.utilisateur!.id }));
};

// Admin : toutes les demandes ; responsable : celles de son association
// Par défaut les demandes en attente (?statut=acceptee|refusee|en_attente)
export const lister = async (req: Request, res: Response) => {
    const { role, association } = req.utilisateur!;
    const statut = STATUTS.includes(String(req.query.statut)) ? String(req.query.statut) : "en_attente";

    const filtre: Record<string, unknown> = { statut };
    if (role === "responsable") {
        if (!association) return res.json([]);
        filtre.association = association;
    }

    res.json(
        await Adhesion.find(filtre)
            .sort({ dateDemande: 1 })
            .populate("utilisateur", "nom prenom email")
            .populate("association", "nom")
    );
};

// Admin ou responsable de l'association : accepte ou refuse une demande
export const repondre = async (req: Request, res: Response) => {
    const { statut } = req.body;
    const { role, association } = req.utilisateur!;

    if (!["acceptee", "refusee"].includes(statut)) {
        return res.status(400).json({ message: "Statut invalide (acceptee ou refusee)" });
    }

    const a = await Adhesion.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Demande introuvable" });

    if (role === "responsable" && association !== a.association.toString()) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    a.statut = statut;
    await a.save();
    res.json(a);
};

// Propriétaire de la demande : annule sa demande ou quitte l'association
export const annuler = async (req: Request, res: Response) => {
    const a = await Adhesion.findById(req.params.id);
    if (!a) return res.status(404).json({ message: "Demande introuvable" });

    if (a.utilisateur.toString() !== req.utilisateur!.id) {
        return res.status(403).json({ message: "Cette demande ne vous appartient pas" });
    }

    // En quittant l'association, on annule aussi ses inscriptions à ses événements
    const evenements = await Evenement.find({ association: a.association }).select("_id");
    await Inscription.updateMany(
        { utilisateur: a.utilisateur, evenement: { $in: evenements.map((e) => e._id) } },
        { statut: "annulee" }
    );

    await a.deleteOne();
    res.status(204).end();
};
