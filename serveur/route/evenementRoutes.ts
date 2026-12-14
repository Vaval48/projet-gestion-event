import { Router } from "express";
import * as c from "../controller/evenementController";
import { authentifier, autoriser } from "../middleware/auth";

const router = Router();

router.get("/", authentifier, c.lister);
router.get("/mes-inscriptions", authentifier, c.mesInscriptions);
router.get("/gerer", authentifier, autoriser("admin", "responsable"), c.listerMesEvenements);
router.post("/", authentifier, autoriser("admin", "responsable"), c.creer);
router.put("/:id", authentifier, autoriser("admin", "responsable"), c.modifier);
router.delete("/:id", authentifier, autoriser("admin", "responsable"), c.supprimer);
router.get("/:id/inscrits", authentifier, autoriser("admin", "responsable"), c.listerInscrits);
router.delete("/:id/inscrits/:utilisateurId", authentifier, autoriser("admin", "responsable"), c.desinscrireParticipant);
router.post("/:id/inscription", authentifier, c.inscrire);
router.delete("/:id/inscription", authentifier, c.desinscrire);

export default router;
