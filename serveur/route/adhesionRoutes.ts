import { Router } from "express";
import * as c from "../controller/adhesionController";
import { authentifier, autoriser } from "../middleware/auth";

const router = Router();

router.post("/", authentifier, c.demander);
router.get("/mes", authentifier, c.mesAdhesions);
router.get("/", authentifier, autoriser("admin", "responsable"), c.lister);
router.patch("/:id", authentifier, autoriser("admin", "responsable"), c.repondre);
router.delete("/:id", authentifier, c.annuler);

export default router;
