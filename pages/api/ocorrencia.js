import nodemailer from 'nodemailer';

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' }, // Aumentado para suportar a imagem em base64
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { nome, local, categoria, desc, foto, severidade } = req.body;

  try {
    // 1. Configuração do Transportador SMTP (Outlook)
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: parseInt(process.env.EMAIL_SERVER_PORT),
      secure: false, // TLS
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
      tls: { ciphers: 'SSLv3' }
    });

    // 2. Disparo para o Discord
    await fetch(process.env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [{
          title: `⚠️ NOVA OCORRÊNCIA: ${categoria}`,
          color: severidade === 'alta' ? 15158332 : 15844367,
          fields: [
            { name: "Relator", value: nome, inline: true },
            { name: "Local", value: local, inline: true },
            { name: "Descrição", value: desc || "Sem descrição" },
          ],
          footer: { text: "Sistema de Ocorrências Maglog" },
          timestamp: new Date().toISOString()
        }]
      })
    });

    // 3. Disparo de E-mail
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: process.env.EMAIL_TO,
      subject: `⚠️ Registro de Ocorrência - ${local}`,
      html: `
        <div style="font-family: sans-serif; border: 1px solid #eee; padding: 20px; border-radius: 10px;">
          <h2 style="color: #b91c1c;">Relato de Ocorrência</h2>
          <p><strong>Relator:</strong> ${nome}</p>
          <p><strong>Localização:</strong> ${local}</p>
          <p><strong>Categoria:</strong> ${categoria}</p>
          <p><strong>Descrição:</strong> ${desc}</p>
          <hr />
          <p style="font-size: 10px; color: #666;">Enviado automaticamente pelo App Maglog Ocorrências.</p>
        </div>
      `
    };

    // Se houver foto (base64), anexa no e-mail
    if (foto) {
      mailOptions.attachments = [{
        filename: 'ocorrencia.jpg',
        content: foto.split("base64,")[1],
        encoding: 'base64'
      }];
    }

    await transporter.sendMail(mailOptions);

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erro ao processar envio.' });
  }
}