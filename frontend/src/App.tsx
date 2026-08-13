import React, { FormEvent, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ResponsiveMicroModuleLoader } from './components/ResponsiveMicroModuleLoader';
import './App.css';

const AuthGate: React.FC = () => {
  const { user, login, register, logout } = useAuth();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('changeme');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (
    event: FormEvent<HTMLFormElement>,
    mode: 'login' | 'register',
  ) => {
    event.preventDefault();

    try {
      setError(null);
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  if (!user) {
    return (
      <section className="shell">
        <h1>Permission-Guarded Todo</h1>
        <p className="subtitle">Login to load only the chunks your role can access.</p>
        <form className="authForm" onSubmit={(e) => void onSubmit(e, 'login')}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
          />
          <div className="actions">
            <button type="submit">Login</button>
            <button
              type="button"
              onClick={async () => {
                try {
                  setError(null);
                  await register(email, password);
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Authentication failed');
                }
              }}
            >
              Register
            </button>
          </div>
        </form>
        {error && <p className="errorText">{error}</p>}
      </section>
    );
  }

  return (
    <section className="shell">
      <header className="header">
        <div>
          <h1>Permission-Guarded Todo</h1>
          <p className="subtitle">
            Signed in as <strong>{user.email}</strong> ({user.role})
          </p>
        </div>
        <button onClick={logout}>Logout</button>
      </header>

      <ResponsiveMicroModuleLoader moduleId="todo-module" />
      <ResponsiveMicroModuleLoader moduleId="admin-panel" />
    </section>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
};

export default App;
