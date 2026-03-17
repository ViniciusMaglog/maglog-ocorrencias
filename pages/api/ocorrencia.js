import nodemailer from 'nodemailer';

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' },
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { nome, local, categoria, desc, foto, severidade } = req.body;

  try {
    // 1. Configuração do Transportador SMTP
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: parseInt(process.env.EMAIL_SERVER_PORT),
      secure: process.env.EMAIL_SERVER_PORT === '465', // true para 465, false para outras
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
      // TLS é importante para Outlook/Office365
      tls: {
        rejectUnauthorized: false 
      }
    });

    // 2. Disparo para o Discord (Melhorado para exibir imagem se houver)
    const discordBody = {
      embeds: [{
        title: `⚠️ NOVA OCORRÊNCIA: ${categoria}`,
        color: severidade === 'alta' ? 15158332 : (severidade === 'media' ? 15844367 : 3066993),
        fields: [
          { name: "Relator", value: nome, inline: true },
          { name: "Local", value: local, inline: true },
          { name: "Urgência", value: severidade.toUpperCase(), inline: true },
          { name: "Descrição", value: desc || "Sem descrição" },
        ],
        footer: { text: "Sistema de Ocorrências Maglog" },
        timestamp: new Date().toISOString()
      }]
    };

    // Obs: Webhooks do Discord não aceitam base64 direto no JSON de forma simples.
    // Para a imagem aparecer no Discord, o ideal seria subir para o Supabase Storage antes.
    
    await fetch(process.env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(discordBody)
    });

    // 3. Preparação do E-mail
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: process.env.EMAIL_TO,
      subject: `⚠️ [${severidade.toUpperCase()}] Ocorrência - ${local}`,
      html: `
        <div style="font-family: sans-serif; border: 1px solid #eee; padding: 20px; border-radius: 10px; max-width: 600px;">
          <h2 style="color: #b91c1c;">Relato de Ocorrência</h2>
          <p><strong>Status:</strong> <span style="text-transform: uppercase;">${severidade}</span></p>
          <p><strong>Relator:</strong> ${nome}</p>
          <p><strong>Localização:</strong> ${local}</p>
          <p><strong>Categoria:</strong> ${categoria}</p>
          <p><strong>Descrição:</strong> ${desc || "Não informada"}</p>
          ${foto ? '<p><strong>A foto foi anexada a este e-mail.</strong></p>' : ''}
          <hr />
          <p style="font-size: 10px; color: #666;">Enviado automaticamente pelo App Maglog Ocorrências.</p>
        </div>
      `
    };

    if (foto && foto.includes("base64,")) {
      mailOptions.attachments = [{
        filename: `ocorrencia_${Date.now()}.jpg`,
        content: foto.split("base64,")[1],
        encoding: 'base64',
        contentType: 'image/jpeg'
      }];
    }

    // Envia o e-mail
    await transporter.sendMail(mailOptions);

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Erro na API de Ocorrência:", error);
    return res.status(500).json({ error: 'Erro ao processar envio.', details: error.message });
  }
}