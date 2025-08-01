import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.FROM_EMAIL;
const internalTeamEmail = process.env.INTERNAL_SALES_EMAIL;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).end('Method Not Allowed');
  }

  try {
    const { contactInfo, cart } = req.body;

    // --- Validate incoming data ---
    if (
        !contactInfo ||
        !contactInfo.email ||
        !contactInfo.name ||
        !cart ||
        !Array.isArray(cart) ||
        cart.length === 0
    ) {
      return res.status(400).json({ error: 'Faltan datos de contacto o del carrito.' });
    }

    // --- Generate the professional email content ---
    const { subject, htmlBody } = generateEmailContent(contactInfo, cart);

    // --- Send the email ---
    const { data, error } = await resend.emails.send({
      from: `Tu Empresa <${fromEmail}>`, // "Your Company Name <quotes@yourdomain.com>"
      to: [contactInfo.email], // Send to the customer
      bcc: [internalTeamEmail], // BCC your internal sales team
      reply_to: contactInfo.email, // When your team replies, it goes to the customer
      subject: subject,
      html: htmlBody,
    });

    if (error) {
      console.error('Resend API Error:', { error });
      return res.status(500).json({ error: 'Error al enviar el correo.' });
    }

    return res.status(200).json({ message: 'Cotización enviada exitosamente!' });
  } catch (error) {
    console.error('Server Error:', error);
    return res.status(500).json({ error: 'Ocurrió un error inesperado en el servidor.' });
  }
}

// --- Helper function to build the HTML email ---
function generateEmailContent(contactInfo, cart) {
  const subject = `Solicitud de Cotización Recibida - ${contactInfo.company || contactInfo.name}`;

  // Create HTML table rows for each cart item
  const itemsHtml = cart
      .map(
          (item) => `
    <tr style="border-bottom: 1px solid #eaeaea;">
      <td style="padding: 12px;">${item.name}</td>
      <td style="padding: 12px;">${item.model}</td>
      <td style="padding: 12px; text-align: center;">${item.quantity}</td>
    </tr>
  `
      )
      .join('');

  const htmlBody = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #333; }
        .container { max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px; }
        .header { text-align: center; padding-bottom: 20px; border-bottom: 1px solid #eaeaea; }
        .details-section { margin-top: 20px; }
        .details-section h3 { margin-bottom: 10px; color: #555; }
        .details-table { width: 100%; border-collapse: collapse; }
        .details-table th { background-color: #f7f7f7; padding: 12px; text-align: left; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #888; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Confirmación de Solicitud de Cotización</h1>
        </div>
        <div class="details-section">
          <p>Hola <strong>${contactInfo.name}</strong>,</p>
          <p>Hemos recibido tu solicitud de cotización y te agradecemos tu interés. Nuestro equipo la revisará y se pondrá en contacto contigo a la brevedad posible.</p>
          <p>A continuación, un resumen de tu solicitud:</p>
        </div>
        <div class="details-section">
          <h3>Productos Solicitados</h3>
          <table class="details-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Modelo / No. Parte</th>
                <th style="text-align: center;">Cantidad</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
        </div>
        <div class="details-section">
          <h3>Tus Datos de Contacto</h3>
          <p>
            <strong>Empresa:</strong> ${contactInfo.company || 'No especificada'}<br>
            <strong>Cargo:</strong> ${contactInfo.jobTitle || 'No especificado'}<br>
            <strong>Correo:</strong> ${contactInfo.email}<br>
            <strong>Teléfono:</strong> ${contactInfo.phone || 'No especificado'}
          </p>
        </div>
        <div class="footer">
          <p>Este es un correo de confirmación automático. Si no solicitaste esta cotización, por favor ignora este mensaje.</p>
          <p><strong>Nombre de tu Empresa</strong> | tuwebsite.com</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return { subject, htmlBody };
}
