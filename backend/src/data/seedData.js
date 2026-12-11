import { hashPassword } from '../utils/password.js';

const categories = [
  { id: 1, name: 'Computadores', slug: 'computadores', icon: '💻' },
  { id: 2, name: 'Celulares', slug: 'celulares', icon: '📱' },
  { id: 3, name: 'Periféricos', slug: 'perifericos', icon: '🖱️' },
  { id: 4, name: 'Accesorios', slug: 'accesorios', icon: '🎧' },
  { id: 5, name: 'Componentes', slug: 'componentes', icon: '🧩' }
];

const products = [
  {
    id: 1,
    sku: 'TN-COM-001',
    name: 'Portátil Lenovo IdeaPad Slim 3',
    brand: 'Lenovo',
    categoryId: 1,
    price: 2399000,
    stock: 8,
    minStock: 3,
    warrantyMonths: 12,
    description: 'Portátil liviano para estudio y trabajo, con buena autonomía y pantalla Full HD.',
    specs: { Procesador: 'AMD Ryzen 5', Memoria: '16 GB RAM', Almacenamiento: '512 GB SSD', Pantalla: '15,6" Full HD' }
  },
  {
    id: 2,
    sku: 'TN-COM-002',
    name: 'Portátil Gamer ASUS TUF A15',
    brand: 'ASUS',
    categoryId: 1,
    price: 4599000,
    stock: 3,
    minStock: 2,
    warrantyMonths: 12,
    description: 'Equipo para juegos y diseño con tarjeta gráfica dedicada y pantalla de alta frecuencia.',
    specs: { Procesador: 'AMD Ryzen 7', Memoria: '16 GB RAM', Almacenamiento: '1 TB SSD', Gráficos: 'NVIDIA GeForce RTX', Pantalla: '15,6" 144 Hz' }
  },
  {
    id: 3,
    sku: 'TN-COM-003',
    name: 'Computador de escritorio HP All-in-One 24',
    brand: 'HP',
    categoryId: 1,
    price: 3199000,
    stock: 2,
    minStock: 2,
    warrantyMonths: 12,
    description: 'Todo en uno ideal para oficina y hogar, con cámara integrada para videollamadas.',
    specs: { Procesador: 'Intel Core i5', Memoria: '8 GB RAM', Almacenamiento: '512 GB SSD', Pantalla: '23,8" Full HD' }
  },
  {
    id: 4,
    sku: 'TN-CEL-001',
    name: 'Celular Samsung Galaxy A55',
    brand: 'Samsung',
    categoryId: 2,
    price: 1649000,
    stock: 12,
    minStock: 4,
    warrantyMonths: 12,
    description: 'Gama media con pantalla AMOLED, buena cámara y resistencia al agua.',
    specs: { Pantalla: '6,6" AMOLED', Memoria: '8 GB RAM', Almacenamiento: '256 GB', Batería: '5000 mAh' }
  },
  {
    id: 5,
    sku: 'TN-CEL-002',
    name: 'Celular Xiaomi Redmi Note 13',
    brand: 'Xiaomi',
    categoryId: 2,
    price: 899000,
    stock: 15,
    minStock: 5,
    warrantyMonths: 12,
    description: 'Excelente relación precio-calidad, con carga rápida y pantalla de 120 Hz.',
    specs: { Pantalla: '6,67" AMOLED 120 Hz', Memoria: '8 GB RAM', Almacenamiento: '256 GB', Batería: '5000 mAh' }
  },
  {
    id: 6,
    sku: 'TN-PER-001',
    name: 'Teclado mecánico Redragon Kumara',
    brand: 'Redragon',
    categoryId: 3,
    price: 189000,
    stock: 20,
    minStock: 5,
    warrantyMonths: 6,
    description: 'Teclado mecánico compacto con iluminación LED y switches intercambiables.',
    specs: { Formato: 'TKL 87 teclas', Switches: 'Mecánicos', Conexión: 'USB', Iluminación: 'LED' }
  },
  {
    id: 7,
    sku: 'TN-PER-002',
    name: 'Mouse inalámbrico Logitech M170',
    brand: 'Logitech',
    categoryId: 3,
    price: 59000,
    stock: 4,
    minStock: 6,
    warrantyMonths: 12,
    description: 'Mouse inalámbrico compacto con receptor USB y larga duración de batería.',
    specs: { Conexión: 'Inalámbrica 2,4 GHz', Sensor: 'Óptico', Batería: 'AA' }
  },
  {
    id: 8,
    sku: 'TN-PER-003',
    name: 'Monitor LG 24" IPS',
    brand: 'LG',
    categoryId: 3,
    price: 579000,
    stock: 6,
    minStock: 2,
    warrantyMonths: 12,
    description: 'Monitor IPS Full HD con bordes delgados, ideal para trabajo y entretenimiento.',
    specs: { Tamaño: '24"', Panel: 'IPS', Resolución: '1920 x 1080', Conexiones: 'HDMI, VGA' }
  },
  {
    id: 9,
    sku: 'TN-ACC-001',
    name: 'Audífonos JBL Tune 520BT',
    brand: 'JBL',
    categoryId: 4,
    price: 219000,
    stock: 10,
    minStock: 4,
    warrantyMonths: 6,
    description: 'Audífonos Bluetooth on-ear con sonido JBL Pure Bass y hasta 50 horas de batería.',
    specs: { Conexión: 'Bluetooth 5.3', Batería: 'Hasta 50 h', Micrófono: 'Sí' }
  },
  {
    id: 10,
    sku: 'TN-ACC-002',
    name: 'Cargador USB-C 30 W',
    brand: 'Anker',
    categoryId: 4,
    price: 99000,
    stock: 1,
    minStock: 5,
    warrantyMonths: 6,
    description: 'Cargador de carga rápida compatible con celulares y tabletas.',
    specs: { Potencia: '30 W', Puerto: 'USB-C', Tecnología: 'Power Delivery' }
  },
  {
    id: 11,
    sku: 'TN-CMP-001',
    name: 'Memoria RAM Kingston Fury 16 GB DDR4',
    brand: 'Kingston',
    categoryId: 5,
    price: 229000,
    stock: 9,
    minStock: 3,
    warrantyMonths: 24,
    description: 'Módulo de memoria para escritorio con disipador de bajo perfil.',
    specs: { Capacidad: '16 GB', Tipo: 'DDR4', Velocidad: '3200 MHz' }
  },
  {
    id: 12,
    sku: 'TN-CMP-002',
    name: 'Unidad SSD Kingston NV2 1 TB',
    brand: 'Kingston',
    categoryId: 5,
    price: 289000,
    stock: 0,
    minStock: 3,
    warrantyMonths: 24,
    description: 'Unidad de estado sólido NVMe para acelerar el arranque y la carga de programas.',
    specs: { Capacidad: '1 TB', Interfaz: 'PCIe 4.0 NVMe', Formato: 'M.2 2280' }
  }
];

const users = [
  { id: 1, name: 'Administrador TecnoNova', email: 'admin@tecnonova.co', role: 'admin', password: 'Admin123*' },
  { id: 2, name: 'Cliente de prueba', email: 'cliente@tecnonova.co', role: 'customer', password: 'Cliente123*' }
];

// Inserta los datos de ejemplo con IDs fijos y ajusta las secuencias para que los nuevos registros continúen desde ahí.
export async function seedDatabase(tx) {
  for (const { id, name, slug, icon } of categories) {
    await tx.query('INSERT INTO categories (id, name, slug, icon) VALUES ($1, $2, $3, $4)', [id, name, slug, icon]);
  }
  for (const product of products) {
    await tx.query(
      `INSERT INTO products (id, sku, name, brand, category_id, price, stock, min_stock, warranty_months, description, specs)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        product.id,
        product.sku,
        product.name,
        product.brand,
        product.categoryId,
        product.price,
        product.stock,
        product.minStock,
        product.warrantyMonths,
        product.description,
        JSON.stringify(product.specs)
      ]
    );
  }
  for (const { id, name, email, role, password } of users) {
    await tx.query('INSERT INTO users (id, name, email, role, password_hash) VALUES ($1, $2, $3, $4, $5)', [
      id,
      name,
      email,
      role,
      hashPassword(password)
    ]);
  }
  for (const table of ['categories', 'products', 'users']) {
    await tx.query(`SELECT setval(pg_get_serial_sequence('${table}', 'id'), (SELECT MAX(id) FROM ${table}))`);
  }
}
