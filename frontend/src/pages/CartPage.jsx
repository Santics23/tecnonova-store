import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Feedback.jsx';
import { useCart } from '../context/CartContext.jsx';
import { FREE_SHIPPING_FROM } from '../reducers/cartReducer.js';
import { formatCurrency } from '../utils/format.js';

export default function CartPage() {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <EmptyState title="Tu carrito está vacío">
        <Link to="/" className="button">Ver catálogo</Link>
      </EmptyState>
    );
  }

  return (
    <section>
      <div className="page-header">
        <h1>Carrito de compras</h1>
        <p>{itemCount} producto(s)</p>
      </div>
      <div className="two-columns">
        <ul className="cart-list">
          {items.map((item) => (
            <li key={item.productId} className="card cart-item">
              <span className="cart-item__icon" aria-hidden="true">{item.icon}</span>
              <div className="cart-item__info">
                <Link to={`/products/${item.productId}`}>{item.name}</Link>
                <span className="muted">{formatCurrency(item.price)} c/u</span>
              </div>
              <div className="quantity" aria-label={`Cantidad de ${item.name}`}>
                <button type="button" onClick={() => updateQuantity(item.productId, item.quantity - 1)} aria-label="Disminuir">−</button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                  disabled={item.quantity >= item.stock}
                  aria-label="Aumentar"
                >
                  +
                </button>
              </div>
              <strong>{formatCurrency(item.price * item.quantity)}</strong>
              <button type="button" className="button button--ghost" onClick={() => removeItem(item.productId)}>
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <aside className="card summary">
          <h2>Resumen</h2>
          <p className="summary__row">
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </p>
          <p className="muted">Envío gratis en compras desde {formatCurrency(FREE_SHIPPING_FROM)}. Recoger en tienda no tiene costo.</p>
          <Link to="/checkout" className="button button--block">Continuar con el pago</Link>
          <button type="button" className="button button--ghost button--block" onClick={clearCart}>
            Vaciar carrito
          </button>
        </aside>
      </div>
    </section>
  );
}
