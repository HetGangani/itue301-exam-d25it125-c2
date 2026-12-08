import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/useAuth';
import { cancelParcel, fetchMyParcels } from '../services/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelMessage, setCancelMessage] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  useEffect(() => {
    let isActive = true;

    const loadParcels = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetchMyParcels(token, handleUnauthorized);
        if (isActive) {
          setParcels(Array.isArray(response?.data) ? response.data : []);
        }
      } catch (err) {
        if (isActive && err.status !== 401) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    loadParcels();

    return () => {
      isActive = false;
    };
  }, [token, handleUnauthorized]);

  const handleCancel = async (trackingId) => {
    setCancelMessage('');

    const targetParcel = parcels.find((parcel) => parcel.trackingId === trackingId);
    if (!targetParcel?._id) {
      setCancelMessage('Unable to locate parcel ID for cancellation.');
      return;
    }

    try {
      const response = await cancelParcel(targetParcel._id, token, handleUnauthorized);
      const updatedParcel = response?.data;

      if (updatedParcel?._id) {
        setParcels((prev) =>
          prev.map((parcel) =>
            parcel._id === updatedParcel._id ? updatedParcel : parcel
          )
        );
      }
    } catch (err) {
      if (err.status !== 401) {
        setCancelMessage(err.message || 'Unable to cancel parcel. Please try again.');
      }
    }
  };

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="subtitle">Track your shipments and manage booked deliveries.</p>
        </div>

        <div className="filter-group">
          <label htmlFor="status-filter">Filter by status</label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {cancelMessage && (
        <p className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
          {cancelMessage}
        </p>
      )}

      {loading ? (
        <div className="card empty-state" aria-live="polite">
          <p>Loading your parcels...</p>
        </div>
      ) : error ? (
        <div className="card empty-state" role="alert">
          <p className="alert alert-error">{error}</p>
        </div>
      ) : parcels.length === 0 ? (
        <div className="card empty-state">
          <p>You have not booked any parcels yet.</p>
          <Link to="/book" className="btn btn-primary">
            Book a Parcel
          </Link>
        </div>
      ) : filteredParcels.length === 0 ? (
        <div className="card empty-state">
          <p>No parcels match the selected status filter ({statusFilter}).</p>
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
