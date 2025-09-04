const Stripe = require('stripe');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event) => {
  // ✅ CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*', // For testing; restrict in production
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };

  // ✅ Handle preflight OPTIONS request
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: '',
    };
  }

  // ✅ Allow only POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const { amount } = JSON.parse(event.body || '{}');

    // ✅ Validate amount
    if (!amount || typeof amount !== 'number' || amount < 50) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid amount. Must be a number >= 50 (cents).' }),
      };
    }

    // ✅ Create the PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      }),
    };
  } catch (error) {
    console.error('❌ Error creating PaymentIntent:', error);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Unable to create PaymentIntent. Check server logs for details.',
      }),
    };
  }
};
