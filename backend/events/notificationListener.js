const parcelEvents = require('./parcelEvents');

let isRegistered = false;

/**
 * Handles the 'parcel-booked' event by simulating an asynchronous SMS notification
 * with a 2-second delay. Errors are caught and logged without crashing the server.
 *
 * @param {{ trackingId: string, destinationCity: string, email: string }} payload
 */
const handleParcelBooked = async (payload) => {
  try {
    const { trackingId, destinationCity, email } = payload || {};

    if (!trackingId || !destinationCity || !email) {
      throw new Error('Incomplete parcel-booked payload: trackingId, destinationCity, and email are required.');
    }

    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | trackingId=${trackingId} | destination=${destinationCity} | email=${email}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[NOTIFY] done | ${new Date().toISOString()} | trackingId=${trackingId} | email=${email}`
    );
  } catch (error) {
    console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${error.message}`);
  }
};

/**
 * Registers notification listeners once during server initialization.
 */
const registerNotificationListeners = () => {
  if (isRegistered) {
    return;
  }

  parcelEvents.on('parcel-booked', handleParcelBooked);
  isRegistered = true;
};

module.exports = {
  registerNotificationListeners,
  handleParcelBooked,
};
