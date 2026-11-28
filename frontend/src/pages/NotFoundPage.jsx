import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback.jsx';

export default function NotFoundPage() {
  return (
    <EmptyState title="Página no encontrada">
      <p>La dirección que buscas no existe.</p>
      <Link to="/" className="button">Volver al inicio</Link>
    </EmptyState>
  );
}
