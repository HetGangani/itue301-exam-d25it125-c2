/**
 * Calculates the parcel delivery charge in INR.
 * Base charge = 50 + (20 * weightKg).
 * Express service multiplies the base charge by 1.5 and rounds to the nearest rupee.
 *
 * @param {number} weightKg - Parcel weight in kg (0.1 to 30).
 * @param {string} [serviceType='standard'] - Delivery speed ('standard' | 'express').
 * @returns {number} Final charge in INR.
 */
const calculateCharge = (weightKg, serviceType = 'standard') => {
  const numericWeight = Number(weightKg);

  if (!Number.isFinite(numericWeight) || numericWeight < 0.1 || numericWeight > 30) {
    throw new Error('weightKg must be a valid number between 0.1 and 30.');
  }

  if (!['standard', 'express'].includes(serviceType)) {
    throw new Error("serviceType must be either 'standard' or 'express'.");
  }

  const baseCharge = 50 + 20 * numericWeight;
  const finalCharge =
    serviceType === 'express' ? Math.round(baseCharge * 1.5) : Math.round(baseCharge);

  return finalCharge;
};

module.exports = { calculateCharge };
