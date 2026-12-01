import { Router } from "express";
import { inscription, connexion, deconnexion, moi } from "../controller/authController";
import { authentifier } from "../middleware/auth";

const router = Router();

router.post("/inscription", inscription);
router.post("/login", connexion);
router.post("/logout", deconnexion);
router.get("/moi", authentifier, moi);

export default router;