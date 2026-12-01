import { Router } from "express";
import { inscription, connexion, deconnexion } from "../controller/authController";

const router = Router();

router.post("/inscription", inscription);
router.post("/login", connexion);
router.post("/logout", deconnexion);

export default router;