import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function LoginPage() {
  const { token, role } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      setFeedback('Please enter both email and password.');
      return;
    }

    // Task 2 will connect this form to POST /api/v1/auth/login
    setFeedback('Form validated. Backend login integration will be connected in Task 2.');
  };

  return (
    <section className="page-container auth-wrapper">
      <div className="card auth-card">
        <h1>Sign in to SwiftParcel</h1>
        <p className="subtitle">Book parcels, track deliveries, and manage dispatches.</p>

        {token && (
          <div className="alert alert-info">
            You are already signed in as <strong>{role}</strong>.{' '}
            <Link to={role === 'agent' ? '/agent' : '/my-parcels'}>Go to dashboard</Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          {feedback && <p className="alert alert-info">{feedback}</p>}

          <button type="submit" className="btn btn-primary">
            Login
          </button>
        </form>
      </div>
    </section>
  );
}
