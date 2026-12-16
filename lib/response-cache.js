'use strict';
// Remembers responses by URL, so a repeated request skips the work.
// A Map that keeps its newest `max` entries: the least recently used go first.
class BoundedMap extends Map {
  constructor(max) {
    super();
    this.max = max;
  }
  get(key) {
    if (!super.has(key)) return undefined;
    const value = super.get(key);
    super.delete(key);
    super.set(key, value);
    return value;
  }
  set(key, value) {
    super.delete(key);
    super.set(key, value);
    while (this.size > this.max) super.delete(super.keys().next().value);
    return this;
  }
}

const responses = new BoundedMap(100);

function cached(key, compute) {
  if (responses.has(key)) return responses.get(key);
  const value = compute();
  responses.set(key, value);
  return value;
}

module.exports = { cached };
