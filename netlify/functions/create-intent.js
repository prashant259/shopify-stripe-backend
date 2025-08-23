/*
// netlify/functions/create-intent.js
const Stripe = require("stripe");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const fetch = require("node-fetch"); // make sure node-fetch is installed

// Optional: fetch Shopify variant prices to prevent client tampering
async function fetchVariantPrice({ storeDomain, adminToken, variantId }) {
  const url = `https://${storeDomain}/admin/api/2024-07/variants/${variantId}.json`;
  const res = await fetch(url, {
    headers: { "X-Shopify-Access-Token": adminToken },
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Variant fetch failed: ${res.status} ${t}`);
  }
  const data = await res.json();
  return Math.round(parseFloat(data.variant.price) * 100); // cents
}

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  try {
    const { cartToken, lines = [], currency = "USD" } = JSON.parse(event.body || "{}");

    const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;
    const adminToken = process.env.SHOPIFY_ADMIN_TOKEN;

    let amount = 0;
    const enriched = [];
    for (const l of lines) {
      const unit = await fetchVariantPrice({ storeDomain, adminToken, variantId: l.variant_id });
      const qty = Number(l.quantity || 1);
      amount += unit * qty;
      enriched.push({ ...l, unit_amount: unit, line_amount: unit * qty });
    }

    if (amount <= 0) {
      return { statusCode: 400, body: JSON.stringify({ error: "Empty or invalid cart" }) };
    }

    const pi = await stripe.paymentIntents.create({
      amount,
      currency: String(currency).toLowerCase(),
      automatic_payment_methods: { enabled: true },
      metadata: {
        shopify_cart_token: cartToken || "",
        lines: JSON.stringify(enriched),
      },
    });

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientSecret: pi.client_secret,
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      }),
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ error: "Unable to create PaymentIntent" }) };
  }
};
*/

// netlify/functions/create-intent.js

const Stripe = require("stripe");
const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== "POST") {
      return {
        statusCode: 405,
        body: JSON.stringify({ error: "Method Not Allowed" }),
      };
    }

    const data = JSON.parse(event.body);

    // Example: compute amount based on `lines` or set a placeholder
    const amount = 2000; // $20.00 for testing

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      metadata: {
        cartToken: data.cartToken || "no-cart",
      },
    });

    return {
      statusCode: 200,
      body: JSON.stringify({ clientSecret: paymentIntent.client_secret }),
    };
  } catch (err) {
    console.error("Stripe error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};

