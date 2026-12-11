import { Router } from "express";
import * as c from "../controller/utilisateurController";
import { authentifier, autoriser } from "../middleware/auth";

const router = Router();

// Toutes les routes sont réservées aux admins
router.use(authentifier, autoriser("admin"));

router.get("/", c.lister);
router.get("/:id", c.obtenir);
router.patch("/:id/role", c.changerRole);
router.patch("/:id/suspension", c.changerSuspension);
router.delete("/:id", c.supprimer);

export default router;
