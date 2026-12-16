'use strict';
// GET /api/recommendations?user=u12: products picked for a user. The front
// end adds `_=<timestamp>` to every request so browsers don't cache it.
const express = require('express');
const { cached } = require('../lib/response-cache');

const router = express.Router();

router.get('/', function recommend(req, res) {
  const user = String(req.query.user ?? 'anonymous');
  const picks = cached(req.originalUrl, () => buildPicks(user));
  res.json(picks);
});

function buildPicks(user) {
  let seed = [...user].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed;
  };
  return {
    user,
    picks: Array.from({ length: 400 }, () => {
      const id = next() % 16_000;
      return { sku: `sku-${id}`, score: (next() % 1000) / 1000, reason: `Because you viewed sku-${(id * 7) % 16_000}` };
    }),
  };
}

module.exports = router;
