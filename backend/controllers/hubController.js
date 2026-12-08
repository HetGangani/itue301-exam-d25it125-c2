const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const { cache, HUBS_CACHE_KEY } = require('../config/cache');

/**
 * Lists all courier hubs, serving from NodeCache when warm and MongoDB on cache miss.
 */
const getAllHubs = async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);

    if (cachedHubs !== undefined) {
      res.setHeader('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        message: 'Hubs retrieved successfully.',
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().select('-__v').sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs, 60);
    res.setHeader('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      message: 'Hubs retrieved successfully.',
      data: hubs,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Toggles a hub's isOperational status (agent-only).
 */
const toggleHubOperational = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hub ID.',
      });
    }

    const hub = await Hub.findById(id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate cached hub list only after the database update succeeds
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub operational status updated.',
      data: hub,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAllHubs,
  toggleHubOperational,
};
