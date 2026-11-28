export function createReportService(db) {
  function getSalesReport() {
    const validOrders = db.orders.filter((order) => order.status !== 'cancelled');
    const totalSales = validOrders.reduce((sum, order) => sum + order.total, 0);
    const soldByProduct = new Map();

    validOrders.forEach((order) => {
      order.items.forEach(({ productId, name, quantity, price }) => {
        const current = soldByProduct.get(productId) ?? { productId, name, quantity: 0, revenue: 0 };
        current.quantity += quantity;
        current.revenue += quantity * price;
        soldByProduct.set(productId, current);
      });
    });

    const topProducts = [...soldByProduct.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
    const lowStock = db.products
      .filter((product) => product.stock <= product.minStock)
      .map(({ id, sku, name, stock, minStock }) => ({ id, sku, name, stock, minStock }));

    return {
      totalSales,
      ordersCount: validOrders.length,
      averageTicket: validOrders.length ? Math.round(totalSales / validOrders.length) : 0,
      pendingOrders: db.orders.filter((order) => order.status === 'pending').length,
      topProducts,
      lowStock
    };
  }

  return { getSalesReport };
}
