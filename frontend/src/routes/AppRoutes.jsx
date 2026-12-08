import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import BookParcelPage from '../pages/BookParcelPage';
import LoginPage from '../pages/LoginPage';
import MyParcelsPage from '../pages/MyParcelsPage';

// Lazy-load AgentPanel so its bundle chunk downloads only when /agent is visited
const AgentPanel = lazy(() => import('../pages/AgentPanel'));

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />

      <Route
        path="/book"
        element={
          <ProtectedRoute>
            <BookParcelPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/my-parcels"
        element={
          <ProtectedRoute>
            <MyParcelsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/agent"
        element={
          <ProtectedRoute allowedRoles={['agent']} redirectTo="/my-parcels">
            <Suspense fallback={<div className="suspense-fallback">Loading agent tools...</div>}>
              <AgentPanel />
            </Suspense>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
