'use strict';
// GET /api/invoices/:id.pdf: an invoice, compressed for download.
const express = require('express');
const zlib = require('node:zlib');
const { promisify } = require('node:util');

const router = express.Router();

// Every invoice carries the full terms and line items (about 5 MB uncompressed).
const lines = Array.from({ length: 200_000 }, (_, i) => `${i},sku-${i % 997},${(i * 31) % 500},${((i * 7919) % 100_000) / 100}\n`);
const body = Buffer.from(lines.join(''));

router.get('/:id', async function downloadInvoice(req, res) {
  const header = Buffer.from(`invoice ${req.params.id}\n`);
  const compressed = await promisify(zlib.gzip)(Buffer.concat([header, body]), { level: 9 });
  res.set('content-type', 'application/gzip');
  res.send(compressed);
});

module.exports = router;
