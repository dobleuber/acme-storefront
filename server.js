'use strict';
// Acme Storefront: an Express API for the shop's web front end.
require('dotenv').config({ quiet: true });
const http = require('node:http');
const express = require('express');
const { orderConfirmation } = require('./lib/mailer');
const { seedPricing } = require('./lib/seed');

seedPricing();

const app = express();
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/prices', require('./routes/prices'));
app.use('/api/recommendations', require('./routes/recommendations'));
app.get('/health', (req, res) => res.send('ok'));
app.get('/api/orders/:id/confirm', async (req, res) => {
  const sent = await orderConfirmation('customer@acme.example', req.params.id);
  res.json({ queued: true, messageId: sent.messageId });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, '127.0.0.1', () => {
  console.log(`acme-storefront listening on http://127.0.0.1:${port}`);
  // `node server.js --traffic`: the shop's own customers, for tools that don't send load.
  if (process.argv.includes('--traffic')) startTraffic(port);
});

function startTraffic(port) {
  const get = (path) => http.get({ host: '127.0.0.1', port, path }, (r) => r.resume()).on('error', () => {});
  let n = 0;
  setInterval(() => get(`/api/invoices/${n % 500}`), 2000).unref();
  setInterval(() => get(`/api/prices?region=eu&sku=sku-${n++ % 500}`), 100).unref();
  setInterval(() => get(`/api/recommendations?user=u${n % 500}&_=${Date.now()}${n % 1000}`), 40).unref();
  console.log('sending its own traffic (--traffic)');
}

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
