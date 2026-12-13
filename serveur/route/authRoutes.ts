import { Router } from "express";
import { inscription, connexion, deconnexion, moi, motDePasseOublie, reinitialiserMotDePasse, modifierProfil } from "../controller/authController";
import { authentifier } from "../middleware/auth";

const router = Router();

router.post("/inscription", inscription);
router.post("/login", connexion);
router.post("/logout", deconnexion);
router.post("/mot-de-passe-oublie", motDePasseOublie);
router.post("/reinitialiser", reinitialiserMotDePasse);
router.get("/moi", authentifier, moi);
router.put("/moi", authentifier, modifierProfil);

export default router;