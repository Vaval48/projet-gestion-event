import "dotenv/config";

export const config = {
    jwtSecret: process.env.JWT_SECRET || "dev-secret-a-changer",
    // Adresse du site, utilisée dans le lien envoyé par email
    appUrl: process.env.APP_URL || "http://localhost:3000",
    // Si SMTP_HOST est vide, les emails sont simplement affichés dans la console (mode dev)
    smtp: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
        from: process.env.SMTP_FROM || "Vie associative <no-reply@ecole.fr>",
    },
};