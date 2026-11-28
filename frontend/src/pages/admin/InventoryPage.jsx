import { useState } from 'react';
import { getProducts, updateProductStock } from '../../api/productService.js';
import { ErrorMessage, Loader } from '../../components/Feedback.jsx';
import StockBadge from '../../components/StockBadge.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatCurrency } from '../../utils/format.js';

export default function InventoryPage() {
  const { data: products, setData: setProducts, loading, error, reload } = useFetch((signal) => getProducts({}, signal), []);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [saveError, setSaveError] = useState(null);

  async function saveStock(product) {
    setSavingId(product.id);
    setSaveError(null);
    try {
      const updated = await updateProductStock(product.id, Number(drafts[product.id]));
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setDrafts(({ [product.id]: removed, ...rest }) => rest);
    } catch (requestError) {
      setSaveError(requestError.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <Loader text="Cargando inventario..." />;
  }
  if (error) {
    return <ErrorMessage message={error} onRetry={reload} />;
  }

  return (
    <div className="card table-wrapper">
      {saveError && <ErrorMessage message={saveError} />}
      <table className="table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Producto</th>
            <th>Precio</th>
            <th>Estado</th>
            <th>Existencias</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const draft = drafts[product.id];
            const changed = draft !== undefined && Number(draft) !== product.stock;
            return (
              <tr key={product.id} className={product.lowStock ? 'row--warning' : ''}>
                <td>{product.sku}</td>
                <td>{product.name}</td>
                <td>{formatCurrency(product.price)}</td>
                <td><StockBadge stock={product.stock} lowStock={product.lowStock} /></td>
                <td>
                  <div className="inline-form">
                    <input
                      type="number"
                      min="0"
                      value={draft ?? product.stock}
                      onChange={(event) => setDrafts((current) => ({ ...current, [product.id]: event.target.value }))}
                      aria-label={`Existencias de ${product.name}`}
                    />
                    <button type="button" className="button" disabled={!changed || savingId === product.id} onClick={() => saveStock(product)}>
                      {savingId === product.id ? '...' : 'Guardar'}
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
