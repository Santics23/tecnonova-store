export function createReportService(db) {
  async function getSalesReport() {
    const [[totals], [{ pendingOrders }], topProducts, lowStock] = await Promise.all([
      db.query(`SELECT COALESCE(SUM(total), 0) AS "totalSales", COUNT(*) AS "ordersCount"
                FROM orders WHERE status <> 'cancelled'`),
      db.query(`SELECT COUNT(*) AS "pendingOrders" FROM orders WHERE status = 'pending'`),
      db.query(`SELECT i.product_id AS "productId", MIN(i.name) AS name,
                       SUM(i.quantity) AS quantity, SUM(i.quantity::bigint * i.price) AS revenue
                FROM order_items i
                JOIN orders o ON o.id = i.order_id
                WHERE o.status <> 'cancelled'
                GROUP BY i.product_id
                ORDER BY quantity DESC, i.product_id
                LIMIT 5`),
      db.query(`SELECT id, sku, name, stock, min_stock AS "minStock"
                FROM products WHERE stock <= min_stock ORDER BY id`)
    ]);

    return {
      totalSales: totals.totalSales,
      ordersCount: totals.ordersCount,
      averageTicket: totals.ordersCount ? Math.round(totals.totalSales / totals.ordersCount) : 0,
      pendingOrders,
      topProducts,
      lowStock
    };
  }

  return { getSalesReport };
}
