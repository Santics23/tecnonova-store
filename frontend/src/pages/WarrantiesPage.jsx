import { useMemo, useState } from 'react';
import { createWarranty, getOrders, getWarranties } from '../api/orderService.js';
import { ErrorMessage, Loader } from '../components/Feedback.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDate, warrantyStatusLabels, warrantyTypeLabels } from '../utils/format.js';

const initialForm = { orderNumber: '', productId: '', type: 'warranty', description: '' };

export default function WarrantiesPage() {
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const { data: orders } = useFetch((signal) => getOrders(signal), []);
  const { data: warranties, setData: setWarranties, loading } = useFetch((signal) => getWarranties(signal), []);

  const eligibleOrders = useMemo(() => orders?.filter((order) => order.status !== 'cancelled') ?? [], [orders]);
  const selectedOrder = eligibleOrders.find((order) => order.number === form.orderNumber);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === 'orderNumber' ? { productId: '' } : {}) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    try {
      const warranty = await createWarranty({ ...form, productId: Number(form.productId) });
      setWarranties((current) => [warranty, ...(current ?? [])]);
      setMessage(`Solicitud ${warranty.caseNumber} registrada. Te contactaremos pronto.`);
      setForm(initialForm);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Garantías y servicio técnico</h1>
        <p>Registra una solicitud sobre un producto que hayas comprado.</p>
      </div>
      <div className="two-columns">
        <form className="card form" onSubmit={handleSubmit}>
          <label>
            Pedido
            <select name="orderNumber" value={form.orderNumber} onChange={handleChange} required>
              <option value="">Selecciona un pedido</option>
              {eligibleOrders.map((order) => (
                <option key={order.id} value={order.number}>{order.number}</option>
              ))}
            </select>
          </label>
          <label>
            Producto
            <select name="productId" value={form.productId} onChange={handleChange} required disabled={!selectedOrder}>
              <option value="">Selecciona un producto</option>
              {selectedOrder?.items.map((item) => (
                <option key={item.productId} value={item.productId}>{item.name}</option>
              ))}
            </select>
          </label>
          <label>
            Tipo de solicitud
            <select name="type" value={form.type} onChange={handleChange}>
              {Object.entries(warrantyTypeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Descripción del problema
            <textarea name="description" rows="4" minLength={10} value={form.description} onChange={handleChange} required />
          </label>
          {message && <p className="alert alert--success">{message}</p>}
          {error && <ErrorMessage message={error} />}
          <button type="submit" className="button">Enviar solicitud</button>
        </form>

        <div>
          <h2>Mis solicitudes</h2>
          {loading && <Loader />}
          {warranties?.length === 0 && <p className="muted">No has registrado solicitudes.</p>}
          {warranties?.map((warranty) => (
            <article key={warranty.id} className="card order">
              <header className="order__header">
                <strong>{warranty.caseNumber}</strong>
                <span className={`status status--${warranty.status}`}>{warrantyStatusLabels[warranty.status]}</span>
              </header>
              <p>{warrantyTypeLabels[warranty.type]} · {warranty.productName} · Pedido {warranty.orderNumber}</p>
              <p className="muted">{formatDate(warranty.createdAt)} — {warranty.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
