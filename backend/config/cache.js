const NodeCache = require('node-cache');

const HUBS_CACHE_KEY = 'hubs:all';

// Standard TTL of 60 seconds for cached hub listings
const cache = new NodeCache({ stdTTL: 60 });

module.exports = {
  cache,
  HUBS_CACHE_KEY,
};
