const nodemailer = require("nodemailer");

const HTML_ENTITIES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};

const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);

const renderEmailHtml = (subject, message) => {
    const paragraphs = String(message)
        .trim()
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((paragraph) => {
            const safeParagraph = escapeHtml(paragraph)
                .replace(
                    /(Your ShopNest verification code is )(\d{6})/i,
                    (_, prefix, code) =>
                        `${prefix}<strong style="display:inline-block;padding:3px 9px;border-radius:6px;color:#9a3412;background-color:#fff1e5;font-size:18px;letter-spacing:3px;">${code}</strong>`,
                )
                .replace(/\n/g, "<br>");
            return `<p style="margin:0 0 16px;color:#44403c;font-size:15px;line-height:1.7;">${safeParagraph}</p>`;
        })
        .join("");

    return `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f7fb;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:#f5f7fb;">
        <tr>
            <td align="center" style="padding:32px 16px;">
                <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #e7e5e4;border-radius:16px;overflow:hidden;">
                    <tr>
                        <td style="padding:24px 32px;background-color:#c2410c;">
                            <p style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.4px;">ShopNest</p>
                            <p style="margin:5px 0 0;color:#ffedd5;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;">Good finds, all in one place</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:32px;">
                            <p style="margin:0 0 8px;color:#c2410c;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">ShopNest update</p>
                            <h1 style="margin:0 0 24px;color:#1c1917;font-size:24px;line-height:1.3;">${escapeHtml(subject)}</h1>
                            ${paragraphs}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:18px 32px;border-top:1px solid #e7e5e4;background-color:#fafaf9;">
                            <p style="margin:0;color:#78716c;font-size:12px;line-height:1.6;">Thanks for being part of ShopNest.<br>This is an automated account or order update.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
};

const sendEmail = async (to, subject, message) => {
    try {
        const transporter = nodemailer.createTransport({
            service: "Gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
        await transporter.sendMail({
            from: {
                name: "ShopNest",
                address: process.env.EMAIL_USER,
            },
            to,
            subject,
            text: message,
            html: renderEmailHtml(subject, message),
        });
    } catch (error) {
        console.error("Error sending email:", error);
        throw new Error("Failed to send email");
    }
};

module.exports = sendEmail;