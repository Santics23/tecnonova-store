import { badRequest, notFound } from '../utils/httpError.js';

function normalizeText(value) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function createProductService(db) {
  function withCategory(product) {
    const category = db.categories.find((item) => item.id === product.categoryId);
    return { ...product, category, lowStock: product.stock <= product.minStock };
  }

  function listCategories() {
    return db.categories;
  }

  function listProducts({ search, category, minPrice, maxPrice, sort } = {}) {
    let result = db.products.map(withCategory);
    if (search) {
      const term = normalizeText(search);
      result = result.filter((product) =>
        normalizeText(`${product.name} ${product.brand} ${product.description}`).includes(term)
      );
    }
    if (category) {
      result = result.filter((product) => product.category?.slug === category);
    }
    if (minPrice) {
      result = result.filter((product) => product.price >= Number(minPrice));
    }
    if (maxPrice) {
      result = result.filter((product) => product.price <= Number(maxPrice));
    }
    if (sort === 'price_asc') {
      result.sort((a, b) => a.price - b.price);
    }
    if (sort === 'price_desc') {
      result.sort((a, b) => b.price - a.price);
    }
    return result;
  }

  function getProduct(id) {
    const product = db.products.find((item) => item.id === Number(id));
    if (!product) {
      throw notFound('El producto no existe');
    }
    return withCategory(product);
  }

  function createProduct(data = {}) {
    const { sku, name, brand, categoryId, price, stock = 0, minStock = 0, description = '', specs = {}, warrantyMonths = 12 } = data;
    if (!sku || !name || !brand || !categoryId || !price) {
      throw badRequest('SKU, nombre, marca, categoría y precio son obligatorios');
    }
    if (!db.categories.some((item) => item.id === Number(categoryId))) {
      throw badRequest('La categoría no existe');
    }
    if (db.products.some((item) => item.sku === sku)) {
      throw badRequest('Ya existe un producto con ese SKU');
    }
    const product = {
      id: Math.max(0, ...db.products.map((item) => item.id)) + 1,
      sku,
      name,
      brand,
      categoryId: Number(categoryId),
      price: Number(price),
      stock: Number(stock),
      minStock: Number(minStock),
      warrantyMonths: Number(warrantyMonths),
      description,
      specs
    };
    db.products.push(product);
    return withCategory(product);
  }

  function updateStock(id, stock) {
    const product = db.products.find((item) => item.id === Number(id));
    if (!product) {
      throw notFound('El producto no existe');
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw badRequest('Las existencias deben ser un número entero mayor o igual a cero');
    }
    product.stock = stock;
    return withCategory(product);
  }

  return { listCategories, listProducts, getProduct, createProduct, updateStock };
}
