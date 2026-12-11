import { useState } from 'react';
import { getWarranties, updateWarrantyStatus } from '../../api/orderService.js';
import { EmptyState, ErrorMessage, Loader } from '../../components/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { useStoreSettings } from '../../hooks/useStoreSettings.js';
import { formatDate, warrantyStatusLabels, warrantyTypeLabels } from '../../utils/format.js';

export default function AdminWarrantiesPage() {
  const { data: warranties, setData: setWarranties, loading, error, reload } = useFetch((signal) => getWarranties(signal), []);
  const { settings, loading: loadingSettings, error: settingsError, reload: reloadSettings } = useStoreSettings();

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

  if (loading || loadingSettings) {
    return <Loader text="Cargando solicitudes..." />;
  }
  if (error || settingsError) {
    return <ErrorMessage message={error ?? settingsError} onRetry={error ? reload : reloadSettings} />;
  }
  if (warranties.length === 0) {
    return <EmptyState title="No hay solicitudes de garantía" />;
  }

  return (
    <div className="stack">
      {actionError && <ErrorMessage message={actionError} />}
      {warranties.map((warranty) => {
        // Solo se ofrecen el estado actual y los siguientes permitidos; los estados finales no se pueden cambiar.
        const nextStatuses = settings.warrantyStatusTransitions[warranty.status] ?? [];
        return (
          <article key={warranty.id} className="card order">
            <header className="order__header">
              <strong>{warranty.caseNumber} · {warrantyTypeLabels[warranty.type]}</strong>
              <select
                value={warranty.status}
                onChange={(event) => changeStatus(warranty.id, event.target.value)}
                disabled={nextStatuses.length === 0}
                aria-label={`Estado de ${warranty.caseNumber}`}
              >
                {[warranty.status, ...nextStatuses].map((value) => (
                  <option key={value} value={value}>{warrantyStatusLabels[value] ?? value}</option>
                ))}
              </select>
            </header>
            <p>{warranty.productName} · Pedido {warranty.orderNumber}</p>
            <p className="muted">{formatDate(warranty.createdAt)} — {warranty.description}</p>
          </article>
        );
      })}
    </div>
  );
}
