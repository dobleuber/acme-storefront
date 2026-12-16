'use strict';
// Writes data/pricing.json (regional price lists, about 12 MB) the first time.
const fs = require('node:fs');
const path = require('node:path');

const file = path.join(__dirname, '..', 'data', 'pricing.json');
const regions = ['us', 'eu', 'uk', 'latam', 'apac'];

function seedPricing() {
  if (fs.existsSync(file)) return;
  const lists = {};
  for (const region of regions) {
    lists[region] = Array.from({ length: 16_000 }, (_, i) => ({
      sku: `sku-${i}`,
      region,
      price: ((i * 7919) % 100_000) / 100,
      currency: region === 'eu' ? 'EUR' : region === 'uk' ? 'GBP' : 'USD',
      tiers: [1, 10, 100].map((qty) => ({ qty, discount: qty / 1000 })),
    }));
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ updatedAt: '2026-12-01', lists }));
}

module.exports = { seedPricing };
