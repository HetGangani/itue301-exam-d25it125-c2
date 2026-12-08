import { useState } from 'react';

const PLACEHOLDER_HUBS = [
  { id: 'ahmedabad', label: 'Ahmedabad Central (Ahmedabad)' },
  { id: 'surat', label: 'Surat Central (Surat)' },
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(PLACEHOLDER_HUBS[0].id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');
  const [message, setMessage] = useState('');

  // Derive estimated charge directly during render (not stored in separate state)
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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!originHubId || !destinationCity.trim() || !isValidWeight) {
      setMessage('Please select an origin hub, enter destination city, and provide weight (0.1–30 kg).');
      return;
    }

    // Task 2 will connect this form to POST /api/v1/parcels
    setMessage(
      `Booking payload ready for ${destinationCity.trim()} (${numericWeight} kg, ${serviceType}). API submission will be wired in Task 2.`
    );
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="subtitle">Enter parcel details to calculate an instant rate estimate.</p>

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="origin-hub">Origin Hub</label>
            <select
              id="origin-hub"
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
            >
              {PLACEHOLDER_HUBS.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.label}
                </option>
              ))}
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
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="service-type">Service Type</label>
              <select
                id="service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </div>
          </div>

          <div className="estimate-banner" aria-live="polite">
            Estimated charge: ₹{estimatedCharge !== null ? estimatedCharge : '__'}
          </div>

          {message && <p className="alert alert-info">{message}</p>}

          <button type="submit" className="btn btn-primary">
            Book Parcel
          </button>
        </form>
      </div>
    </section>
  );
}
