require('dotenv').config();
const express = require('express');
const {Resend} = require('resend'); // Using Resend for email

// --- Initialize Express App ---
const app = express();

// --- Middleware ---
// This is the modern replacement for body-parser to handle JSON payloads.
app.use(express.json());

// --- Resend Configuration ---
// These are loaded from your Vercel Environment Variables
const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = process.env.FROM_EMAIL;
const internalTeamEmail = process.env.INTERNAL_SALES_EMAIL;

// --- API Endpoint for Sending Quote ---
app.post('/api/send-quote', async (req, res) => {
  try {
    const {contactInfo, cart} = req.body;

    // --- Validate incoming data ---
    if (!contactInfo || !contactInfo.email || !contactInfo.name || !cart || !Array.isArray(cart) || cart.length === 0) {
      // Use .json() to send a structured error message back
      return res.status(400).json({error: 'Faltan datos de contacto o del carrito.'});
    }

    // --- Generate the professional email content ---
    const {subject, htmlBody} = generateEmailContent(contactInfo, cart);

    // --- Send the email via Resend ---
    const {data, error} = await resend.emails.send({
      from: `Tu Empresa <${fromEmail}>`,
      to: [contactInfo.email],
      bcc: [internalTeamEmail],
      reply_to: contactInfo.email,
      subject: subject,
      html: htmlBody,
    });

    // Handle potential errors from the Resend API
    if (error) {
      console.error('Resend API Error:', error);
      return res.status(500).json({error: 'Error al enviar el correo.'});
    }

    // Send a success response
    res.status(200).json({message: 'Cotización enviada exitosamente!'});

  } catch (error) {
    console.error('Server Error:', error);
    res.status(500).json({error: 'Ocurrió un error inesperado en el servidor.'});
  }
});


// --- Local Development Listener ---
// This part is ignored by Vercel, but is useful for testing locally.
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server ready on http://localhost:${PORT}`));
}


// --- Export the app for Vercel ---
// This is the crucial part that allows Vercel to run the Express app.
module.exports = app;


// --- Helper function to build the HTML email (copied from previous solution) ---
function generateEmailContent(contactInfo, cart) {
  const subject = `Solicitud de Cotización Recibida - ${contactInfo.company || contactInfo.name}`;

  const itemsHtml = cart.map(item => `
    <tr style="border-bottom: 1px solid #eaeaea;">
      <td style="padding: 12px;">${item.name}</td>
      <td style="padding: 12px;">${item.model}</td>
      <td style="padding: 12px; text-align: center;">${item.quantity}</td>
    </tr>
  `).join('');

  const htmlBody = `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <style> body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #333; } .container { max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 8px; } .header { text-align: center; padding-bottom: 20px; border-bottom: 1px solid #eaeaea; } .details-section { margin-top: 20px; } h3 { color: #555; } .details-table { width: 100%; border-collapse: collapse; } .details-table th { background-color: #f7f7f7; padding: 12px; text-align: left; } .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #888; } </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h1>Confirmación de Solicitud de Cotización</h1></div>
        <div class="details-section"><p>Hola <strong>${contactInfo.name}</strong>,</p><p>Hemos recibido tu solicitud de cotización. Nuestro equipo la revisará y se pondrá en contacto contigo a la brevedad posible.</p><p>A continuación, un resumen de tu solicitud:</p></div>
        <div class="details-section"><h3>Productos Solicitados</h3><table class="details-table"><thead><tr><th>Producto</th><th>Modelo / No. Parte</th><th style="text-align: center;">Cantidad</th></tr></thead><tbody>${itemsHtml}</tbody></table></div>
        <div class="details-section"><h3>Tus Datos de Contacto</h3><p><strong>Empresa:</strong> ${contactInfo.company || 'No especificada'}<br><strong>Cargo:</strong> ${contactInfo.jobTitle || 'No especificado'}<br><strong>Correo:</strong> ${contactInfo.email}<br><strong>Teléfono:</strong> ${contactInfo.phone || 'No especificado'}</p></div>
        <div class="footer"><p>Este es un correo de confirmación automático.</p><p><strong>Nombre de tu Empresa</strong> | tuwebsite.com</p></div>
      </div>
    </body>
    </html>
  `;

  return {subject, htmlBody};
}
