import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getProductById } from '../api/productService.js';
import { ErrorMessage, Loader } from '../components/Feedback.jsx';
import StockBadge from '../components/StockBadge.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatCurrency } from '../utils/format.js';

export default function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const { data: product, loading, error } = useFetch((signal) => getProductById(productId, signal), [productId]);

  if (loading) {
    return <Loader text="Cargando ficha técnica..." />;
  }
  if (error) {
    return <ErrorMessage message={error} />;
  }

  function handleBuy() {
    addItem(product, quantity);
    navigate('/cart');
  }

  return (
    <section className="detail">
      <Link to="/" className="back-link">← Volver al catálogo</Link>
      <div className="detail__layout">
        <div className="detail__image" aria-hidden="true">{product.category?.icon}</div>
        <div className="detail__info">
          <p className="product-card__brand">{product.brand} · {product.category?.name} · SKU {product.sku}</p>
          <h1>{product.name}</h1>
          <p className="detail__price">{formatCurrency(product.price)}</p>
          <StockBadge stock={product.stock} lowStock={product.lowStock} />
          <p>{product.description}</p>
          <p className="muted">Garantía de {product.warrantyMonths} meses con servicio técnico en tienda.</p>

          {product.stock > 0 && (
            <div className="detail__actions">
              <label>
                Cantidad
                <input
                  type="number"
                  min="1"
                  max={product.stock}
                  value={quantity}
                  onChange={(event) => setQuantity(Math.max(1, Math.min(product.stock, Number(event.target.value))))}
                />
              </label>
              <button type="button" className="button button--secondary" onClick={() => addItem(product, quantity)}>
                Agregar al carrito
              </button>
              <button type="button" className="button" onClick={handleBuy}>
                Comprar ahora
              </button>
            </div>
          )}

          <h2>Ficha técnica</h2>
          <table className="specs">
            <tbody>
              {Object.entries(product.specs).map(([name, value]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
