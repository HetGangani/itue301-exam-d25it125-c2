import { useState } from 'react';
import { AuthContext } from './useAuth';

const STORAGE_KEY = 'swiftparcel_auth';

const readInitialAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { customer: null, token: null, role: null };
    }
    const parsed = JSON.parse(raw);
    return {
      customer: parsed.customer || null,
      token: parsed.token || null,
      role: parsed.role || parsed.customer?.role || null,
    };
  } catch {
    return { customer: null, token: null, role: null };
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readInitialAuth);

  /**
   * Stores authenticated user details, JWT token, and role in state and localStorage.
   * Accepts either ({ customer, token, role }) or (customer, token).
   */
  const login = (payloadOrCustomer, maybeToken) => {
    const nextAuth =
      typeof maybeToken === 'string'
        ? {
            customer: payloadOrCustomer || null,
            token: maybeToken,
            role: payloadOrCustomer?.role || null,
          }
        : {
            customer: payloadOrCustomer?.customer || null,
            token: payloadOrCustomer?.token || null,
            role: payloadOrCustomer?.role || payloadOrCustomer?.customer?.role || null,
          };

    setAuth(nextAuth);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    } catch {
      // Ignore storage write errors in restricted browser modes
    }
  };

  /**
   * Clears authentication state and removes persisted session data.
   */
  const logout = () => {
    setAuth({ customer: null, token: null, role: null });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  };

  return (
    <AuthContext.Provider
      value={{
        customer: auth.customer,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
