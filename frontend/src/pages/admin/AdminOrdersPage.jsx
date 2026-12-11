import { useState } from 'react';
import { getOrders, updateOrderStatus } from '../../api/orderService.js';
import { EmptyState, ErrorMessage, Loader } from '../../components/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useStoreSettings } from '../../hooks/useStoreSettings.js';
import { deliveryLabels, formatCurrency, formatDate, orderStatusLabels, paymentLabels } from '../../utils/format.js';

export default function AdminOrdersPage() {
  const { data: orders, setData: setOrders, loading, error, reload } = useFetch((signal) => getOrders(signal), []);
  const { settings, loading: loadingSettings, error: settingsError, reload: reloadSettings } = useStoreSettings();
  const [statusFilter, setStatusFilter] = useState('');
  const [actionError, setActionError] = useState(null);

  async function changeStatus(order, status) {
    setActionError(null);
    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrders((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (requestError) {
      setActionError(requestError.message);
    }
  }

  if (loading || loadingSettings) {
    return <Loader text="Cargando pedidos..." />;
  }
  if (error || settingsError) {
    return <ErrorMessage message={error ?? settingsError} onRetry={error ? reload : reloadSettings} />;
  }

  const visibleOrders = statusFilter ? orders.filter((order) => order.status === statusFilter) : orders;

  return (
    <div className="stack">
      <div className="filters">
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          {Object.entries(orderStatusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      {actionError && <ErrorMessage message={actionError} />}
      {visibleOrders.length === 0 && <EmptyState title="No hay pedidos para mostrar" />}
      {visibleOrders.map((order) => (
        <article key={order.id} className="card order">
          <header className="order__header">
            <strong>{order.number} · {order.customerName}</strong>
            <span className={`status status--${order.status}`}>{orderStatusLabels[order.status]}</span>
          </header>
          <p className="muted">
            {formatDate(order.createdAt)} · {deliveryLabels[order.deliveryMethod]} · {paymentLabels[order.paymentMethod]}
            {order.address && ` · ${order.address}`}
          </p>
          <p>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</p>
          <div className="order__footer">
            <strong>{formatCurrency(order.total)}</strong>
            <div className="inline-form">
              {(settings.orderStatusTransitions[order.status] ?? []).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={status === 'cancelled' ? 'button button--ghost' : 'button button--secondary'}
                  onClick={() => changeStatus(order, status)}
                >
                  Marcar como {orderStatusLabels[status].toLowerCase()}
                </button>
              ))}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
