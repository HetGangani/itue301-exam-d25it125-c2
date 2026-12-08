const mongoose = require('mongoose');
const Hub = require('../models/Hub');

/**
 * Lists all courier hubs from MongoDB.
 */
const getAllHubs = async (req, res, next) => {
  try {
    const hubs = await Hub.find().sort({ name: 1 });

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
