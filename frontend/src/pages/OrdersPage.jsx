import { Link, useLocation } from 'react-router-dom';
import { getOrders } from '../api/orderService.js';
import { EmptyState, ErrorMessage, Loader } from '../components/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { deliveryLabels, formatCurrency, formatDate, orderStatusLabels, paymentLabels } from '../utils/format.js';

export default function OrdersPage() {
  const location = useLocation();
  const createdOrder = location.state?.createdOrder;
  const { data: orders, loading, error, reload } = useFetch((signal) => getOrders(signal), []);

  return (
    <section>
      <div className="page-header">
        <h1>Mis pedidos</h1>
        <p>Historial de compras y estado de cada pedido.</p>
      </div>
      {createdOrder && (
        <p className="alert alert--success" role="status">
          ¡Gracias por tu compra! Tu pedido {createdOrder} quedó registrado.
        </p>
      )}
      {loading && <Loader />}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {orders?.length === 0 && (
        <EmptyState title="Aún no tienes pedidos">
          <Link to="/" className="button">Ir al catálogo</Link>
        </EmptyState>
      )}
      <div className="order-list">
        {orders?.map((order) => (
          <article key={order.id} className="card order">
            <header className="order__header">
              <strong>{order.number}</strong>
              <span className={`status status--${order.status}`}>{orderStatusLabels[order.status]}</span>
            </header>
            <p className="muted">
              {formatDate(order.createdAt)} · {deliveryLabels[order.deliveryMethod]} · {paymentLabels[order.paymentMethod]}
            </p>
            <ul>
              {order.items.map((item) => (
                <li key={item.productId}>
                  {item.quantity} × {item.name} — {formatCurrency(item.price * item.quantity)}
                </li>
              ))}
            </ul>
            <p className="order__total">Total: {formatCurrency(order.total)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
