import React, { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';

export default function App() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('');
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);

  async function login(e) {
    e.preventDefault();
    setStatus('Logging in...');
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email })
    });
    if (res.ok) {
      setStatus('Logged in');
      await loadMe();
      await loadUsers();
    } else {
      setStatus('Login failed');
    }
  }

  async function loadMe() {
    const res = await fetch(`${API}/api/me`, { credentials: 'include' });
    if (res.ok) setMe(await res.json());
  }

  async function loadUsers() {
    const res = await fetch(`${API}/api/users`, { credentials: 'include' });
    if (res.ok) setUsers(await res.json());
  }

  useEffect(() => {
    (async () => {
      const h = await fetch(`${API}/api/health`);
      if (h.ok) setStatus('API healthy');
    })();
  }, []);

  return (
    <div style={{ padding: 24, fontFamily: 'ui-sans-serif, system-ui' }}>
      <h1>Fullstack Demo</h1>
      <p>Status: {status}</p>
      <form onSubmit={login} style={{ display: 'flex', gap: 8 }}>
        <input
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ padding: 8 }}
        />
        <button type="submit">Login</button>
      </form>

      {me && (
        <>
          <h3>Me</h3>
          <pre>{JSON.stringify(me, null, 2)}</pre>
        </>
      )}

      <h3>Users</h3>
      <ul>
        {users.map((u) => (
          <li key={u.id}>{u.email} · {new Date(u.created_at).toLocaleString()}</li>
        ))}
      </ul>
    </div>
  );
}