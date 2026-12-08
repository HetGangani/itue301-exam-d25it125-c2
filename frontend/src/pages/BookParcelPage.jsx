import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { createParcel, fetchHubs } from '../services/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  useEffect(() => {
    let isActive = true;

    const loadHubs = async () => {
      setHubsLoading(true);
      setHubsError('');

      try {
        const response = await fetchHubs();
        const list = Array.isArray(response?.data) ? response.data : [];

        if (isActive) {
          setHubs(list);
          const firstOperational = list.find((hub) => hub.isOperational);
          setOriginHubId(firstOperational ? firstOperational._id : '');
        }
      } catch (err) {
        if (isActive) {
          setHubsError(err.message || 'Unable to load origin hubs.');
        }
      } finally {
        if (isActive) {
          setHubsLoading(false);
        }
      }
    };

    loadHubs();

    return () => {
      isActive = false;
    };
  }, []);

  // Derive informational charge preview during render (backend remains authoritative)
  const numericWeight = Number(weightKg);
  const isValidWeight =
    weightKg !== '' &&
    Number.isFinite(numericWeight) &&
    numericWeight >= 0.1 &&
    numericWeight <= 30;
  const baseCharge = isValidWeight ? 50 + 20 * numericWeight : null;
  const estimatedCharge =
    baseCharge !== null
      ? serviceType === 'express'
        ? Math.round(baseCharge * 1.5)
        : Math.round(baseCharge)
      : null;

  const selectedHub = hubs.find((hub) => hub._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookingResult(null);

    if (!originHubId || !selectedHub?.isOperational) {
      setSubmitError('Please select an operational origin hub.');
      return;
    }

    if (!destinationCity.trim()) {
      setSubmitError('Please enter a destination city.');
      return;
    }

    if (!isValidWeight) {
      setSubmitError('Weight must be a valid number between 0.1 and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await createParcel(
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: numericWeight,
          serviceType,
        },
        token,
        handleUnauthorized
      );

      setBookingResult(response?.data || null);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      if (err.status !== 401) {
        setSubmitError(err.message || 'Failed to book parcel. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="subtitle">Enter parcel details to book a shipment.</p>

        {hubsLoading && <p className="alert alert-info">Loading origin hubs...</p>}
        {hubsError && (
          <p className="alert alert-error" role="alert">
            {hubsError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="origin-hub">Origin Hub</label>
            <select
              id="origin-hub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading || submitting || hubs.length === 0}
            >
              {hubs.length === 0 ? (
                <option value="">No hubs available</option>
              ) : (
                hubs.map((hub) => (
                  <option
                    key={hub._id}
                    value={hub._id}
                    disabled={!hub.isOperational}
                  >
                    {hub.name} ({hub.city})
                    {!hub.isOperational ? ' — Non-operational' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="destination-city">Destination City</label>
            <input
              id="destination-city"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              disabled={submitting}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="weight-kg">Weight (kg)</label>
              <input
                id="weight-kg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="0.1 – 30"
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="service-type">Service Type</label>
              <select
                id="service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                disabled={submitting}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </div>
          </div>

          <div className="estimate-banner" aria-live="polite">
            Estimated charge: ₹{estimatedCharge !== null ? estimatedCharge : '__'}
          </div>

          {submitError && (
            <p className="alert alert-error" role="alert">
              {submitError}
            </p>
          )}

          {bookingResult && (
            <div className="alert alert-success" role="status">
              <strong>Parcel booked successfully!</strong>
              <div>Tracking ID: {bookingResult.trackingId}</div>
              <div>Final Charge: ₹{bookingResult.charge}</div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || hubsLoading || !originHubId}
          >
            {submitting ? 'Booking Parcel...' : 'Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
