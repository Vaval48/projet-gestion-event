import { Request, Response } from "express";
import Evenement from "../model/modeleEvenements";
import Association from "../model/modeleAssociation";
import Adhesion from "../model/modeleAdhesion";
import Inscription from "../model/modeleInscription";
import { UtilisateurToken } from "../middleware/auth";

// L'utilisateur est membre si sa demande est acceptée,
// ou s'il est le responsable de l'association
const estMembre = async (u: UtilisateurToken, associationId: string) => {
    if (u.role === "responsable" && u.association === associationId) return true;
    return !!(await Adhesion.exists({ utilisateur: u.id, association: associationId, statut: "acceptee" }));
};

// Peut-il gérer les événements de cette association ? (admin : toutes, responsable : la sienne)
const peutGerer = (u: UtilisateurToken, associationId: string) =>
    u.role === "admin" || (u.role === "responsable" && u.association === associationId);

// Tous les événements publiés (associations actives), avec pour l'utilisateur connecté :
// inscrits (nombre), inscrit (déjà inscrit ?) et membre (peut s'inscrire ?)
export const lister = async (req: Request, res: Response) => {
    const u = req.utilisateur!;

    const evenements: any[] = await Evenement.find({ publie: true })
        .sort({ date: 1 })
        .populate("association", "nom logo statut")
        .lean();
    const visibles = evenements.filter((e) => e.association && e.association.statut === "active");
    const ids = visibles.map((e) => e._id);

    const comptes = await Inscription.aggregate([
        { $match: { evenement: { $in: ids }, statut: "confirmee" } },
        { $group: { _id: "$evenement", total: { $sum: 1 } } }
    ]);
    const inscritsParEvenement = new Map(comptes.map((c) => [String(c._id), c.total as number]));

    const mesInscriptions = await Inscription.find({
        utilisateur: u.id,
        evenement: { $in: ids },
        statut: "confirmee"
    });
    const mesEvenements = new Set(mesInscriptions.map((i) => String(i.evenement)));

    const adhesions = await Adhesion.find({ utilisateur: u.id, statut: "acceptee" });
    const mesAssociations = new Set(adhesions.map((a) => String(a.association)));
    if (u.role === "responsable" && u.association) mesAssociations.add(u.association);

    res.json(
        visibles.map((e) => ({
            ...e,
            inscrits: inscritsParEvenement.get(String(e._id)) ?? 0,
            inscrit: mesEvenements.has(String(e._id)),
            membre: mesAssociations.has(String(e.association._id))
        }))
    );
};

// Responsable : tous les événements de son association (brouillons compris),
// du plus récent au plus ancien, avec le nombre d'inscrits confirmés
export const listerMesEvenements = async (req: Request, res: Response) => {
    const { role, association } = req.utilisateur!;

    // Admin : les événements de toutes les associations ; responsable : ceux de la sienne
    if (role !== "admin" && !association) return res.json([]);
    const filtre = role === "admin" ? {} : { association };

    const evenements: any[] = await Evenement.find(filtre)
        .sort({ date: -1 })
        .populate("association", "nom")
        .lean();

    const comptes = await Inscription.aggregate([
        { $match: { evenement: { $in: evenements.map((e) => e._id) }, statut: "confirmee" } },
        { $group: { _id: "$evenement", total: { $sum: 1 } } }
    ]);
    const inscritsParEvenement = new Map(comptes.map((c) => [String(c._id), c.total as number]));

    res.json(evenements.map((e) => ({ ...e, inscrits: inscritsParEvenement.get(String(e._id)) ?? 0 })));
};

// Les événements auxquels l'utilisateur connecté est inscrit, du plus proche au plus lointain
export const mesInscriptions = async (req: Request, res: Response) => {
    const inscriptions: any[] = await Inscription.find({ utilisateur: req.utilisateur!.id, statut: "confirmee" })
        .populate({ path: "evenement", populate: { path: "association", select: "nom" } })
        .lean();

    const evenements = inscriptions
        .map((i) => i.evenement)
        .filter(Boolean)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    res.json(evenements);
};
// Liste des inscrits à un événement (admin : tous ; responsable : ceux de son association)
export const listerInscrits = async (req: Request, res: Response) => {
    const e = await Evenement.findById(req.params.id);
    if (!e) return res.status(404).json({ message: "Événement introuvable" });
    if (!peutGerer(req.utilisateur!, e.association.toString())) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    const inscriptions = await Inscription.find({ evenement: e._id, statut: "confirmee" })
        .sort({ dateInscription: 1 })
        .populate("utilisateur", "nom prenom email");
    res.json(inscriptions);
};

// Désinscrit une autre personne (admin : tout événement ; responsable : ceux de son association)
export const desinscrireParticipant = async (req: Request, res: Response) => {
    const e = await Evenement.findById(req.params.id);
    if (!e) return res.status(404).json({ message: "Événement introuvable" });
    if (!peutGerer(req.utilisateur!, e.association.toString())) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    const i = await Inscription.findOneAndUpdate(
        { utilisateur: req.params.utilisateurId, evenement: e._id, statut: "confirmee" },
        { statut: "annulee" }
    );
    if (!i) return res.status(404).json({ message: "Cette personne n'est pas inscrite" });
    res.status(204).end();
};

// Admin : pour n'importe quelle association ; responsable : pour la sienne
export const creer = async (req: Request, res: Response) => {
    const u = req.utilisateur!;
    const { titre, description, date, lieu, capacite, categorie, publie } = req.body;
    const association = u.role === "responsable" ? u.association : req.body.association;

    if (!association || !(await Association.exists({ _id: association }))) {
        return res.status(400).json({ message: "Association invalide" });
    }
    if (!peutGerer(u, String(association))) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    const e = await Evenement.create({ titre, description, date, lieu, capacite, categorie, association, publie });
    res.status(201).json(e);
};

export const modifier = async (req: Request, res: Response) => {
    const e = await Evenement.findById(req.params.id);
    if (!e) return res.status(404).json({ message: "Événement introuvable" });
    if (!peutGerer(req.utilisateur!, e.association.toString())) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    // L'association d'un événement ne change pas
    const { titre, description, date, lieu, capacite, categorie, publie } = req.body;

    // On ne peut pas descendre la capacité sous le nombre de personnes déjà inscrites
    if (capacite !== undefined) {
        const inscrits = await Inscription.countDocuments({ evenement: e._id, statut: "confirmee" });
        if (Number(capacite) < inscrits) {
            return res.status(400).json({ message: `Capacité trop basse : ${inscrits} personne(s) déjà inscrite(s)` });
        }
    }
    const maj = await Evenement.findByIdAndUpdate(
        e._id,
        { titre, description, date, lieu, capacite, categorie, publie },
        { new: true, runValidators: true }
    );
    res.json(maj);
};

export const supprimer = async (req: Request, res: Response) => {
    const e = await Evenement.findById(req.params.id);
    if (!e) return res.status(404).json({ message: "Événement introuvable" });
    if (!peutGerer(req.utilisateur!, e.association.toString())) {
        return res.status(403).json({ message: "Vous ne gérez pas cette association" });
    }

    await Inscription.deleteMany({ evenement: e._id });
    await e.deleteOne();
    res.status(204).end();
};

// Membre : s'inscrit à un événement de son association
export const inscrire = async (req: Request, res: Response) => {
    const u = req.utilisateur!;

    const e = await Evenement.findById(req.params.id);
    if (!e || !e.publie) return res.status(404).json({ message: "Événement introuvable" });
    if (e.date < new Date()) return res.status(400).json({ message: "Cet événement est terminé" });

    const asso = await Association.findById(e.association);
    if (!asso || asso.statut !== "active") {
        return res.status(404).json({ message: "Événement introuvable" });
    }
    if (!(await estMembre(u, e.association.toString()))) {
        return res.status(403).json({ message: "Réservé aux membres de l'association" });
    }

    const existante = await Inscription.findOne({ utilisateur: u.id, evenement: e._id });
    if (existante && existante.statut === "confirmee") {
        return res.status(409).json({ message: "Vous êtes déjà inscrit" });
    }

    const inscrits = await Inscription.countDocuments({ evenement: e._id, statut: "confirmee" });
    if (inscrits >= e.capacite) {
        return res.status(409).json({ message: "Cet événement est complet" });
    }

    if (existante) {
        existante.statut = "confirmee";
        existante.dateInscription = new Date();
        await existante.save();
        return res.status(201).json(existante);
    }

    const i = await Inscription.create({ utilisateur: u.id, evenement: e._id });
    res.status(201).json(i);
};

// Annule l'inscription de l'utilisateur connecté
export const desinscrire = async (req: Request, res: Response) => {
    const i = await Inscription.findOneAndUpdate(
        { utilisateur: req.utilisateur!.id, evenement: req.params.id, statut: "confirmee" },
        { statut: "annulee" }
    );
    if (!i) return res.status(404).json({ message: "Aucune inscription à annuler" });
    res.status(204).end();
};
