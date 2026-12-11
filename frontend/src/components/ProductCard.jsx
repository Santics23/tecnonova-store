import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/format.js';
import StockBadge from './StockBadge.jsx';

export default function ProductCard({ product }) {
  const { addItem } = useCart();

  return (
    <article className="card product-card">
      <Link to={`/products/${product.id}`} className="product-card__image" aria-label={product.name}>
        <span aria-hidden="true">{product.category?.icon}</span>
      </Link>
      <div className="product-card__body">
        <p className="product-card__brand">{product.brand}</p>
        <h3 className="product-card__title">
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h3>
        <p className="product-card__price">{formatCurrency(product.price)}</p>
        <StockBadge stock={product.stock} lowStock={product.lowStock} />
      </div>
      <button type="button" className="button" disabled={product.stock === 0} onClick={() => addItem(product)}>
        {product.stock === 0 ? 'Agotado' : 'Agregar al carrito'}
      </button>
    </article>
  );
}
