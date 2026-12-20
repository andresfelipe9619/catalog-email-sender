# Catalog Email Sender

A small serverless API for a product catalog's "request a quote" form. The site posts the visitor's contact details and their cart; the API emails them a confirmation with a table of the products they asked about, and sends a hidden copy to the sales team so someone can follow up.

It runs as one Express app on Vercel and sends mail through [Resend](https://resend.com). The email text is in Spanish.

## The endpoint

`POST /api/send-quote`

```json
{
  "contactInfo": {
    "name": "Ana Pérez",
    "email": "ana@example.com",
    "company": "Example S.A.S.",
    "jobTitle": "Compras",
    "phone": "+57 300 000 0000"
  },
  "cart": [
    { "name": "Sensor de presión", "model": "SP-200", "quantity": 4 }
  ]
}
```

`name`, `email` and at least one cart item are required; the rest is optional. It answers `200` when the email went out, `400` when data is missing, and `500` when Resend or the server fails, each with a short message in Spanish.

## Configuration

Set these in Vercel's environment variables, or in a `.env` file to run it locally:

| Variable | What it is |
| --- | --- |
| `RESEND_API_KEY` | Your Resend API key |
| `FROM_EMAIL` | The sender address, on a domain verified in Resend |
| `INTERNAL_SALES_EMAIL` | Where the hidden copy of every quote goes |

The company name and website in the email footer are placeholders in `generateEmailContent` (`api/index.js`); replace them with yours.

## Running it

```bash
npm install
node api/index.js        # http://localhost:3000
```

Deploy with `vercel`; `vercel.json` sends every path to the Express app.

## Before you put it in front of real traffic

- Escape the visitor's fields before they go into the email's HTML.
- Accept requests only from your own site (CORS) and add a rate limit, so the endpoint can't be used to send mail to arbitrary addresses.

## Author

Andrés Suárez, independent consultant and Forward Deployed Engineer in Cali, Colombia: [andressuarez.dev](https://www.andressuarez.dev)
