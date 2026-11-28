import { Link } from 'react-router-dom';
import { getSalesReport } from '../../api/orderService.js';
import { ErrorMessage, Loader } from '../../components/Feedback.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { formatCurrency } from '../../utils/format.js';

export default function ReportsPage() {
  const { data: report, loading, error, reload } = useFetch((signal) => getSalesReport(signal), []);

  if (loading) {
    return <Loader text="Generando reporte..." />;
  }
  if (error) {
    return <ErrorMessage message={error} onRetry={reload} />;
  }

  const kpis = [
    { label: 'Ventas totales', value: formatCurrency(report.totalSales) },
    { label: 'Pedidos', value: report.ordersCount },
    { label: 'Ticket promedio', value: formatCurrency(report.averageTicket) },
    { label: 'Pendientes de pago', value: report.pendingOrders }
  ];

  return (
    <div className="stack">
      <div className="kpis">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card kpi">
            <span className="muted">{kpi.label}</span>
            <strong>{kpi.value}</strong>
          </div>
        ))}
      </div>
      <div className="two-columns two-columns--even">
        <div className="card">
          <h2>Productos más vendidos</h2>
          {report.topProducts.length === 0 ? (
            <p className="muted">Todavía no hay ventas registradas.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Producto</th><th>Unidades</th><th>Ingresos</th></tr>
              </thead>
              <tbody>
                {report.topProducts.map((item) => (
                  <tr key={item.productId}>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h2>Alertas de existencias mínimas</h2>
          <ul className="alert-list">
            {report.lowStock.map((item) => (
              <li key={item.id}>
                <span>{item.name}</span>
                <span className={item.stock === 0 ? 'stock stock--out' : 'stock stock--low'}>
                  {item.stock} / mín. {item.minStock}
                </span>
              </li>
            ))}
          </ul>
          <Link to="/admin/inventory" className="button button--secondary">Ir al inventario</Link>
        </div>
      </div>
    </div>
  );
}
