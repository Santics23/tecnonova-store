import { NavLink, Outlet } from 'react-router-dom';

export default function AdminLayout() {
  return (
    <section className="admin">
      <div className="page-header">
        <h1>Panel administrativo</h1>
        <p>Gestión de inventario, pedidos y garantías de TecnoNova.</p>
      </div>
      <nav className="tabs" aria-label="Secciones del panel">
        <NavLink to="/admin" end>Reportes</NavLink>
        <NavLink to="/admin/inventory">Inventario</NavLink>
        <NavLink to="/admin/orders">Pedidos</NavLink>
        <NavLink to="/admin/warranties">Garantías</NavLink>
      </nav>
      <Outlet />
    </section>
  );
}
