import { useState } from 'react';
import { getWarranties, updateWarrantyStatus } from '../../api/orderService.js';
import { EmptyState, ErrorMessage, Loader } from '../../components/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatDate, warrantyStatusLabels, warrantyTypeLabels } from '../../utils/format.js';

export default function AdminWarrantiesPage() {
  const { data: warranties, setData: setWarranties, loading, error, reload } = useFetch((signal) => getWarranties(signal), []);

  const [actionError, setActionError] = useState(null);

  async function changeStatus(id, status) {
    setActionError(null);
    try {
      const updated = await updateWarrantyStatus(id, status);
      setWarranties((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (requestError) {
      setActionError(requestError.message);
    }
  }

  if (loading) {
    return <Loader text="Cargando solicitudes..." />;
  }
  if (error) {
    return <ErrorMessage message={error} onRetry={reload} />;
  }
  if (warranties.length === 0) {
    return <EmptyState title="No hay solicitudes de garantía" />;
  }

  return (
    <div className="stack">
      {actionError && <ErrorMessage message={actionError} />}
      {warranties.map((warranty) => (
        <article key={warranty.id} className="card order">
          <header className="order__header">
            <strong>{warranty.caseNumber} · {warrantyTypeLabels[warranty.type]}</strong>
            <select
              value={warranty.status}
              onChange={(event) => changeStatus(warranty.id, event.target.value)}
              aria-label={`Estado de ${warranty.caseNumber}`}
            >
              {Object.entries(warrantyStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </header>
          <p>{warranty.productName} · Pedido {warranty.orderNumber}</p>
          <p className="muted">{formatDate(warranty.createdAt)} — {warranty.description}</p>
        </article>
      ))}
    </div>
  );
}
