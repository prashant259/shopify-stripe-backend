// /.netlify/functions/finalize
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { paymentIntentId } = JSON.parse(event.body || '{}');
    if (!paymentIntentId) return { statusCode: 400, body: JSON.stringify({ error: 'Missing PI' }) };

    const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (pi.status !== 'succeeded') {
      return { statusCode: 400, body: JSON.stringify({ error: 'Payment not succeeded' }) };
    }

    const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;     // myshop.myshopify.com
    const adminToken  = process.env.SHOPIFY_ADMIN_TOKEN;
    const lines = JSON.parse(pi.metadata?.lines || '[]');

    const orderPayload = {
      order: {
        line_items: lines.map(l => ({ variant_id: l.variant_id, quantity: l.quantity })),
        financial_status: 'paid',
        transactions: [{
          kind: 'sale',
          status: 'success',
          amount: (pi.amount / 100).toFixed(2),
          gateway: 'stripe',
          authorization: paymentIntentId
        }]
      }
    };

    const res = await fetch(`https://${storeDomain}/admin/api/2024-07/orders.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': adminToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderPayload)
    });

    if (!res.ok) {
      const t = await res.text();
      console.error('Shopify order error:', res.status, t);
      return { statusCode: 500, body: JSON.stringify({ error: 'Order creation failed' }) };
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: 'Finalize failed' }) };
  }
};
