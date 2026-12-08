import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  fetchHubs,
  toggleHubOperational,
  updateParcelStatus,
} from '../services/api';

const NEXT_STATUS_OPTIONS = ['in-transit', 'out-for-delivery', 'delivered'];

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubError, setHubError] = useState('');

  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [statusError, setStatusError] = useState('');

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  useEffect(() => {
    let isActive = true;

    const loadHubs = async () => {
      setHubsLoading(true);
      setHubError('');
      try {
        const response = await fetchHubs();
        if (isActive) {
          setHubs(Array.isArray(response?.data) ? response.data : []);
        }
      } catch (err) {
        if (isActive) {
          setHubError(err.message || 'Unable to load hubs.');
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

  const handleToggleHub = async (hubId) => {
    setHubError('');
    try {
      const response = await toggleHubOperational(hubId, token, handleUnauthorized);
      const updatedHub = response?.data;
      if (updatedHub?._id) {
        setHubs((prev) =>
          prev.map((hub) => (hub._id === updatedHub._id ? updatedHub : hub))
        );
      }
    } catch (err) {
      if (err.status !== 401) {
        setHubError(err.message || 'Failed to update hub operational status.');
      }
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setStatusError('');
    setStatusFeedback('');

    if (!parcelId.trim()) {
      setStatusError('Please enter a Parcel MongoDB ID.');
      return;
    }

    setStatusLoading(true);
    try {
      const response = await updateParcelStatus(
        parcelId.trim(),
        nextStatus,
        token,
        handleUnauthorized
      );
      const updated = response?.data;
      setStatusFeedback(
        `Parcel ${updated?.trackingId || parcelId.trim()} updated to "${updated?.status || nextStatus}".`
      );
      setParcelId('');
    } catch (err) {
      if (err.status !== 401) {
        setStatusError(err.message || 'Failed to update parcel status.');
      }
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card">
        <h1>Agent Panel</h1>
        <p className="subtitle">
          Delivery agent workspace for advancing parcel statuses and toggling hub operations.
        </p>

        <div className="agent-placeholder-grid">
          <div className="placeholder-box">
            <h2>Parcel Status Updates</h2>
            <p className="subtitle">
              Workflow: booked → in-transit → out-for-delivery → delivered
            </p>
            <form onSubmit={handleStatusUpdate} className="form-stack" noValidate>
              <div className="form-group">
                <label htmlFor="agent-parcel-id">Parcel ID</label>
                <input
                  id="agent-parcel-id"
                  type="text"
                  value={parcelId}
                  onChange={(e) => setParcelId(e.target.value)}
                  placeholder="MongoDB Parcel _id"
                  disabled={statusLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="agent-next-status">Next Status</label>
                <select
                  id="agent-next-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  disabled={statusLoading}
                >
                  {NEXT_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {statusError && (
                <p className="alert alert-error" role="alert">
                  {statusError}
                </p>
              )}
              {statusFeedback && (
                <p className="alert alert-success" role="status">
                  {statusFeedback}
                </p>
              )}

              <button type="submit" className="btn btn-primary" disabled={statusLoading}>
                {statusLoading ? 'Updating...' : 'Update Status'}
              </button>
            </form>
          </div>

          <div className="placeholder-box">
            <h2>Hub Operational Controls</h2>
            {hubsLoading && <p className="subtitle">Loading hubs...</p>}
            {hubError && (
              <p className="alert alert-error" role="alert">
                {hubError}
              </p>
            )}
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong> ({hub.city})
                    <div className="user-pill">
                      Status: {hub.isOperational ? 'Operational' : 'Non-operational'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {hub.isOperational ? 'Disable' : 'Enable'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
