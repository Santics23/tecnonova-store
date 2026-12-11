import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { createOrder } from '../api/orderService.js';
import { ErrorMessage, Loader } from '../components/Feedback.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useCartSync } from '../hooks/useCartSync.js';
import { useStoreSettings } from '../hooks/useStoreSettings.js';
import { calculateShipping } from '../reducers/cartReducer.js';
import { deliveryLabels, formatCurrency, paymentLabels } from '../utils/format.js';

const initialForm = { deliveryMethod: 'pickup', paymentMethod: 'card', address: '', phone: '', acceptTerms: false };

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [placedOrder, setPlacedOrder] = useState(null);
  const { adjusted } = useCartSync();
  const { settings, loading: loadingSettings, error: settingsError, reload: reloadSettings } = useStoreSettings();

  if (placedOrder) {
    return <p className="alert alert--success">Pedido {placedOrder} registrado. Redirigiendo...</p>;
  }
  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  if (loadingSettings) {
    return <Loader text="Preparando el pago..." />;
  }
  if (settingsError) {
    return <ErrorMessage message={settingsError} onRetry={reloadSettings} />;
  }

  const shipping = calculateShipping(subtotal, form.deliveryMethod, settings);
  const availablePayments = settings.paymentMethods.filter(
    (method) => method !== 'cash_on_delivery' || form.deliveryMethod === 'shipping'
  );

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: type === 'checkbox' ? checked : value };
      if (name === 'deliveryMethod' && value === 'pickup' && current.paymentMethod === 'cash_on_delivery') {
        next.paymentMethod = 'card';
      }
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const order = await createOrder({
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        paymentMethod: form.paymentMethod,
        deliveryMethod: form.deliveryMethod,
        address: form.address,
        phone: form.phone
      });
      setPlacedOrder(order.number);
      clearCart();
      navigate('/orders', { replace: true, state: { createdOrder: order.number } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <div className="page-header">
        <h1>Finalizar compra</h1>
        <p>Comprando como {user.name}</p>
      </div>
      {adjusted && (
        <p className="alert alert--warning" role="status">
          Ajustamos tu pedido con las existencias y precios vigentes. Revisa el resumen antes de confirmar.
        </p>
      )}
      <form className="two-columns" onSubmit={handleSubmit}>
        <div className="card form">
          <fieldset>
            <legend>Entrega</legend>
            {settings.deliveryMethods.map((value) => (
              <label key={value} className="radio">
                <input type="radio" name="deliveryMethod" value={value} checked={form.deliveryMethod === value} onChange={handleChange} />
                {deliveryLabels[value] ?? value}
              </label>
            ))}
          </fieldset>

          {form.deliveryMethod === 'shipping' && (
            <label>
              Dirección de envío
              <input name="address" value={form.address} onChange={handleChange} placeholder="Calle 11 # 10-25, Sogamoso" required />
            </label>
          )}

          <label>
            Teléfono de contacto
            <input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="3001234567" required />
          </label>

          <fieldset>
            <legend>Medio de pago</legend>
            {availablePayments.map((value) => (
              <label key={value} className="radio">
                <input type="radio" name="paymentMethod" value={value} checked={form.paymentMethod === value} onChange={handleChange} />
                {paymentLabels[value] ?? value}
              </label>
            ))}
            <p className="muted">El pago con tarjeta y PSE se simula en este prototipo; no se almacenan datos de tarjetas.</p>
          </fieldset>

          <label className="radio">
            <input type="checkbox" name="acceptTerms" checked={form.acceptTerms} onChange={handleChange} required />
            Acepto los términos, la política de tratamiento de datos y conozco mi derecho de retracto.
          </label>

          {error && <ErrorMessage message={error} />}
        </div>

        <aside className="card summary">
          <h2>Tu pedido</h2>
          {items.map((item) => (
            <p key={item.productId} className="summary__row">
              <span>{item.quantity} × {item.name}</span>
              <span>{formatCurrency(item.price * item.quantity)}</span>
            </p>
          ))}
          <p className="summary__row"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></p>
          <p className="summary__row"><span>Envío</span><span>{shipping ? formatCurrency(shipping) : 'Gratis'}</span></p>
          <p className="summary__row summary__total"><span>Total</span><strong>{formatCurrency(subtotal + shipping)}</strong></p>
          <button type="submit" className="button button--block" disabled={submitting}>
            {submitting ? 'Procesando...' : 'Confirmar pedido'}
          </button>
        </aside>
      </form>
    </section>
  );
}
