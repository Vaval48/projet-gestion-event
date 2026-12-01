import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import connecterDB from "./config/database";
import authRoutes from "./route/authRoutes";
import { authentifier, autoriser } from "./middleware/auth";

const app = express();
const port = 3000;
const client = path.join(__dirname, "../client");

app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);

app.use("/login", express.static(path.join(client, "login")));
app.use("/main", express.static(path.join(client, "main")));
app.use("/admin", authentifier, autoriser("admin", "responsable"), express.static(path.join(client, "admin")));

app.get("/", (req, res) => {
  res.redirect("/login/login.html");
});

connecterDB().then(() => {
  app.listen(port, () => {
    console.log(`Serveur lancé sur http://localhost:${port}`);
  });
});