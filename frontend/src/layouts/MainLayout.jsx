import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

export default function MainLayout() {
  return (
    <>
      <Navbar />
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container">
          <p>TecnoNova Store · Tienda de tecnología y servicio técnico · Sogamoso, Boyacá</p>
          <p className="footer__legal">
            Tratamiento de datos según la Ley 1581 de 2012 · Derecho de retracto según la Ley 1480 de 2011
          </p>
        </div>
      </footer>
    </>
  );
}
