import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import connecterDB from "./config/database";
import authRoutes from "./route/authRoutes";
import { authentifier, autoriser } from "./middleware/auth";
import associationRoutes from "./route/associationRoutes";
import adhesionRoutes from "./route/adhesionRoutes";
import evenementRoutes from "./route/evenementRoutes";
import utilisateurRoutes from "./route/utilisateurRoutes";

const app = express();
const port = 3000;
const client = path.join(__dirname, "../client");

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/associations", associationRoutes);
app.use("/api/adhesions", adhesionRoutes);
app.use("/api/evenements", evenementRoutes);
app.use("/api/utilisateurs", utilisateurRoutes);

app.use("/login", express.static(path.join(client, "login")));
app.use("/main", express.static(path.join(client, "main")));
app.use("/admin", authentifier, autoriser("admin", "responsable"), express.static(path.join(client, "admin")));

app.get("/", (req, res) => {
  res.redirect("/login/login.html");
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: "Erreur serveur" });
});

connecterDB().then(() => {
  app.listen(port, () => {
    console.log(`Serveur lancé sur http://localhost:${port}`);
  });
});