const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const { calculateCharge } = require('../utils/charge');

const STATUS_FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const generateTrackingId = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
};

/**
 * Books a new parcel for the authenticated customer.
 * Verifies operational origin hub and computes charge and trackingId on the server.
 */
const createParcel = async (req, res, next) => {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const hub = await Hub.findById(originHubId);
    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist.',
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is currently not operational.',
      });
    }

    const numericWeight = Number(weightKg);
    const charge = calculateCharge(numericWeight, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge,
      status: 'booked',
    });

    // Fetch customer email and emit parcel-booked asynchronously without delaying HTTP 201
    const customer = await Customer.findById(req.user.id).select('email').lean();
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer ? customer.email : undefined,
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Lists all parcels booked by the authenticated customer, newest first.
 */
const getMyParcels = async (req, res, next) => {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcels retrieved successfully.',
      data: parcels,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Cancels a parcel owned by the authenticated customer if its status is 'booked'.
 */
const cancelParcel = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: you can only cancel your own parcels.',
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels with status "booked" can be cancelled.',
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Advances a parcel strictly to the next stage in the delivery workflow (agent-only).
 */
const updateParcelStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: nextStatus } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel ID.',
      });
    }

    if (typeof nextStatus !== 'string' || !nextStatus.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const parcel = await Parcel.findById(id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.',
      });
    }

    if (parcel.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled parcels cannot progress to another status.',
      });
    }

    const currentIndex = STATUS_FLOW.indexOf(parcel.status);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus.trim());

    if (currentIndex === -1 || nextIndex === -1 || nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${nextStatus}'.`,
      });
    }

    parcel.status = nextStatus.trim();
    await parcel.save();

    return res.status(200).json({
      success: true,
      message: 'Parcel status updated successfully.',
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
