import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar__content">
        <Link to="/" className="navbar__brand" aria-label="Inicio TecnoNova Store">
          <span className="navbar__logo">T</span>
          TecnoNova <strong>Store</strong>
        </Link>
        <nav className="navbar__links" aria-label="Navegación principal">
          <NavLink to="/" end>Catálogo</NavLink>
          {isAuthenticated && <NavLink to="/orders">Mis pedidos</NavLink>}
          {isAuthenticated && <NavLink to="/warranties">Garantías</NavLink>}
          {isAdmin && <NavLink to="/admin">Panel</NavLink>}
          <NavLink to="/cart" className="navbar__cart">
            Carrito <span className="badge">{itemCount}</span>
          </NavLink>
          {isAuthenticated ? (
            <button type="button" className="button button--ghost" onClick={handleLogout} title={user.email}>
              Salir
            </button>
          ) : (
            <NavLink to="/login">Ingresar</NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}
