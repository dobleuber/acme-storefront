'use strict';
// GET /api/prices?region=eu&sku=sku-12: one product's price in a region.
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');

const router = express.Router();

// Built once, on first use: it doesn't depend on the request.
let cachedPricing;

router.get('/', function lookupPrice(req, res) {
  const region = String(req.query.region ?? 'us');
  const pricing = (cachedPricing ??= JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'pricing.json'), 'utf8')));
  const list = pricing.lists[region] ?? [];
  const item = list.find((p) => p.sku === req.query.sku);
  if (!item) return res.status(404).json({ error: 'unknown sku' });
  res.json({ ...item, updatedAt: pricing.updatedAt });
});

module.exports = router;
