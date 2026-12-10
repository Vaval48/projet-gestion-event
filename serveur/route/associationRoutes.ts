import { Router } from "express";
import * as c from "../controller/associationController";
import { authentifier, autoriser } from "../middleware/auth";

const router = Router();

router.get("/", c.lister);
router.get("/toutes", authentifier, autoriser("admin"), c.listerToutes);
router.get("/:id", c.obtenir);
router.post("/", authentifier, autoriser("admin"), c.creer);
router.put("/:id", authentifier, autoriser("admin", "responsable"), c.modifier);
router.patch("/:id/statut", authentifier, autoriser("admin"), c.changerStatut);
router.delete("/:id", authentifier, autoriser("admin"), c.supprimer);
router.get("/:id/responsables", authentifier, autoriser("admin", "responsable"), c.listerResponsables);
router.put("/:id/responsable", authentifier, autoriser("admin", "responsable"), c.nommerResponsable);
router.delete("/:id/responsable/:userId", authentifier, autoriser("admin", "responsable"), c.retirerResponsable);

export default router;
