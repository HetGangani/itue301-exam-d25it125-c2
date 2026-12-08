const mongoose = require('mongoose');

/**
 * Validates parcel booking payload before any database operation.
 * Ensures server-controlled fields (charge, customerId, trackingId, status) cannot be trusted from input.
 */
const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || typeof originHubId !== 'string' || !mongoose.isValidObjectId(originHubId)) {
    return res.status(400).json({
      success: false,
      message: 'originHubId is required and must be a valid MongoDB ObjectId.',
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string.',
    });
  }

  const parsedWeight =
    weightKg === '' || weightKg === null || typeof weightKg === 'boolean'
      ? NaN
      : Number(weightKg);

  if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number between 0.1 and 30.',
    });
  }

  if (!['standard', 'express'].includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: "serviceType must be either 'standard' or 'express'.",
    });
  }

  return next();
};

module.exports = validateParcel;
