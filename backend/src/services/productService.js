import { badRequest, conflict, notFound } from '../utils/httpError.js';
import { isUniqueViolation, parseId } from '../utils/ids.js';

const PRODUCT_SELECT = `
  SELECT p.id, p.sku, p.name, p.brand, p.category_id AS "categoryId", p.price, p.stock,
         p.min_stock AS "minStock", p.warranty_months AS "warrantyMonths", p.description, p.specs,
         json_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'icon', c.icon) AS category,
         (p.stock <= p.min_stock) AS "lowStock"
  FROM products p
  JOIN categories c ON c.id = p.category_id`;

// Búsqueda sin tildes: se normaliza el término en JavaScript y el texto en SQL con translate().
// Se quitan las tildes antes de lower() porque con la intercalación "C" lower() solo cambia letras ASCII.
const ACCENTED = 'áéíóúüñàèìòùÁÉÍÓÚÜÑÀÈÌÒÙ';
const PLAIN = 'aeiouunaeiouAEIOUUNAEIOU';

function normalizeText(value) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, (match) => `\\${match}`);
}

function requireText(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw badRequest(`El campo ${field} es obligatorio`);
  }
  return value.trim();
}

// Acepta números o textos numéricos; rechaza vacíos, booleanos, decimales y valores por debajo del mínimo.
function toInteger(value, field, min) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isSafeInteger(number) || number < min) {
    throw badRequest(`El campo ${field} debe ser un número entero mayor o igual a ${min}`);
  }
  return number;
}

function optionalNumber(value) {
  if (value === undefined || value === '') {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function createProductService(db) {
  function listCategories() {
    return db.query('SELECT id, name, slug, icon FROM categories ORDER BY id');
  }

  function listProducts({ search, category, minPrice, maxPrice, sort } = {}) {
    const conditions = [];
    const params = [];
    const addParam = (value) => {
      params.push(value);
      return `$${params.length}`;
    };

    if (typeof search === 'string' && search.trim()) {
      const term = addParam(`%${escapeLike(normalizeText(search))}%`);
      conditions.push(
        `lower(translate(p.name || ' ' || p.brand || ' ' || p.description, '${ACCENTED}', '${PLAIN}')) LIKE ${term}`
      );
    }
    if (typeof category === 'string' && category) {
      conditions.push(`c.slug = ${addParam(category)}`);
    }
    const min = optionalNumber(minPrice);
    if (min !== null) {
      conditions.push(`p.price >= ${addParam(min)}`);
    }
    const max = optionalNumber(maxPrice);
    if (max !== null) {
      conditions.push(`p.price <= ${addParam(max)}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderBy = { price_asc: 'p.price ASC, p.id', price_desc: 'p.price DESC, p.id' }[sort] ?? 'p.id';
    return db.query(`${PRODUCT_SELECT} ${where} ORDER BY ${orderBy}`, params);
  }

  async function getProduct(id) {
    const productId = parseId(id, 'El producto no existe');
    const [product] = await db.query(`${PRODUCT_SELECT} WHERE p.id = $1`, [productId]);
    if (!product) {
      throw notFound('El producto no existe');
    }
    return product;
  }

  async function createProduct(data = {}) {
    const { stock = 0, minStock = 0, warrantyMonths = 12, description = '', specs = {} } = data;
    const sku = requireText(data.sku, 'SKU');
    const name = requireText(data.name, 'nombre');
    const brand = requireText(data.brand, 'marca');
    const categoryId = toInteger(data.categoryId, 'categoría', 1);
    const price = toInteger(data.price, 'precio', 1);
    const values = {
      stock: toInteger(stock, 'existencias', 0),
      minStock: toInteger(minStock, 'existencias mínimas', 0),
      warrantyMonths: toInteger(warrantyMonths, 'meses de garantía', 0)
    };
    if (typeof description !== 'string') {
      throw badRequest('La descripción debe ser texto');
    }
    if (!specs || typeof specs !== 'object' || Array.isArray(specs)) {
      throw badRequest('La ficha técnica debe ser un objeto');
    }
    const [category] = await db.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
    if (!category) {
      throw badRequest('La categoría no existe');
    }

    try {
      const [{ id }] = await db.query(
        `INSERT INTO products (sku, name, brand, category_id, price, stock, min_stock, warranty_months, description, specs)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [sku, name, brand, categoryId, price, values.stock, values.minStock, values.warrantyMonths, description.trim(), JSON.stringify(specs)]
      );
      return getProduct(id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw conflict('Ya existe un producto con ese SKU');
      }
      throw error;
    }
  }

  async function updateStock(id, stock) {
    const productId = parseId(id, 'El producto no existe');
    if (!Number.isSafeInteger(stock) || stock < 0) {
      throw badRequest('Las existencias deben ser un número entero mayor o igual a cero');
    }
    const updated = await db.query('UPDATE products SET stock = $2 WHERE id = $1 RETURNING id', [productId, stock]);
    if (updated.length === 0) {
      throw notFound('El producto no existe');
    }
    return getProduct(productId);
  }

  return { listCategories, listProducts, getProduct, createProduct, updateStock };
}
