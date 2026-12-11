import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ErrorMessage } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const emptyForm = { name: '', email: '', password: '' };

export default function LoginPage() {
  const { isAuthenticated, isAdmin, login, register } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const redirectTo = location.state?.from ?? '/';

  if (isAuthenticated) {
    return <Navigate to={isAdmin && redirectTo === '/' ? '/admin' : redirectTo} replace />;
  }

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }
    } catch (requestError) {
      setError(requestError.message);
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setMode((current) => (current === 'login' ? 'register' : 'login'));
    setError(null);
  }

  return (
    <section className="auth">
      <form className="card form" onSubmit={handleSubmit}>
        <h1>{mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</h1>
        {mode === 'register' && (
          <label>
            Nombre completo
            <input name="name" value={form.name} onChange={handleChange} required autoComplete="name" />
          </label>
        )}
        <label>
          Correo electrónico
          <input name="email" type="email" value={form.email} onChange={handleChange} required autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            required
            minLength={mode === 'register' ? 8 : undefined}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        {error && <ErrorMessage message={error} />}
        <button type="submit" className="button button--block" disabled={submitting}>
          {submitting ? 'Enviando...' : mode === 'login' ? 'Ingresar' : 'Registrarme'}
        </button>
        <button type="button" className="button button--ghost button--block" onClick={toggleMode}>
          {mode === 'login' ? '¿No tienes cuenta? Regístrate' : '¿Ya tienes cuenta? Inicia sesión'}
        </button>
        <p className="muted small">
          Prueba: cliente@tecnonova.co / Cliente123* · admin@tecnonova.co / Admin123*
        </p>
      </form>
    </section>
  );
}
