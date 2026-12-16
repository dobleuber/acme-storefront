'use strict';
// Remembers responses by URL, so a repeated request skips the work.
const responses = new Map();

function cached(key, compute) {
  if (responses.has(key)) return responses.get(key);
  const value = compute();
  responses.set(key, value);
  return value;
}

module.exports = { cached };
