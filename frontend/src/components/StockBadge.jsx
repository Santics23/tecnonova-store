export default function StockBadge({ stock, lowStock }) {
  if (stock === 0) {
    return <span className="stock stock--out">Agotado</span>;
  }
  if (lowStock) {
    return <span className="stock stock--low">{stock === 1 ? 'Última unidad' : `Últimas ${stock} unidades`}</span>;
  }
  return <span className="stock stock--ok">Disponible ({stock})</span>;
}
