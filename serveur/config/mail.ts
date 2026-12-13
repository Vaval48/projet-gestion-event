import nodemailer from "nodemailer";
import { config } from "./env";

export const envoyerMail = async (destinataire: string, sujet: string, texte: string) => {
    // Mode dev : pas de serveur SMTP configuré, on affiche le mail dans la console
    if (!config.smtp.host) {
        console.log(`\n[MAIL SIMULÉ] À : ${destinataire}\nSujet : ${sujet}\n${texte}\n`);
        return;
    }
    const transporteur = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
    });
    await transporteur.sendMail({ from: config.smtp.from, to: destinataire, subject: sujet, text: texte });
};