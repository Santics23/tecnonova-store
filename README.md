# TecnoNova Store

Aplicación web de comercio electrónico para **TecnoNova**, tienda de tecnología (ficticia) ubicada en Sogamoso, Boyacá.
Proyecto del curso *Electiva – Desarrollo de Aplicaciones Web*, Corporación Universitaria Iberoamericana.
Actividad 4: Tecnología front-end en la construcción de una aplicación web II.

**Autores:** Cristian Arismendy y Jairo Castillo · **Docente:** Diana Toquica.

## Estructura

```
tecnonova-store/
├── backend/            API REST (Node.js + Express + PostgreSQL) documentada con Swagger / OpenAPI 3
│   ├── api/index.js    Punto de entrada para Vercel (función serverless)
│   ├── openapi.yaml    Contrato de la API
│   ├── src/db/         Conexión (pg / PGlite), esquema SQL y preparación de la base
│   ├── src/            app, rutas, middlewares, servicios y datos de ejemplo
│   ├── scripts/        db:reset para reiniciar la base con los datos de ejemplo
│   └── test/           Pruebas de los servicios contra PostgreSQL (node:test + PGlite)
├── frontend/           Aplicación React (Vite)
│   └── src/
│       ├── api/        Cliente Axios e interceptores, servicios por recurso
│       ├── context/    AuthContext (useState + useContext) y CartContext (useReducer)
│       ├── hooks/      useFetch (useEffect + AbortController)
│       ├── reducers/   cartReducer y sus pruebas
│       ├── layouts/    MainLayout y AdminLayout (rutas anidadas con <Outlet />)
│       ├── components/ Navbar, ProductCard, ProtectedRoute, etc.
│       └── pages/      Catálogo, detalle, carrito, pago, pedidos, garantías y panel admin
├── docs/               Documento de la actividad (Word, APA 7)
└── docker-compose.yml  Despliegue local con contenedores
```

## Requisitos

- Node.js 22.9 o superior
- (Opcional) Docker y Docker Compose

## Ejecución en desarrollo

```bash
cd backend
npm install
npm start
```

La API queda en `http://localhost:4000/api` y la documentación Swagger en `http://localhost:4000/api-docs`.

### Base de datos

La API usa **PostgreSQL**. Al arrancar crea las tablas si no existen y carga los datos de ejemplo cuando la base está vacía.

- **Sin configurar nada**, usa [PGlite](https://pglite.dev) (PostgreSQL compilado a WebAssembly) y guarda los datos en `backend/.data/pglite`. No hay que instalar PostgreSQL.
- **Con un PostgreSQL real** (por ejemplo, Neon), copie `backend/.env.example` como `backend/.env` y defina `DATABASE_URL`.
- `npm run db:reset` borra todo y vuelve a cargar los datos de ejemplo (en la base que indique `DATABASE_URL`, o en la local).

Tablas: `categories`, `products`, `users`, `sessions` (solo el hash del token), `login_attempts`, `orders`, `order_items` y `warranties`. Los pedidos se crean en una transacción: el inventario se descuenta de forma atómica y, si un producto no alcanza, no se descuenta ninguno.

En otra terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

La tienda queda en `http://localhost:5173`.

### Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@tecnonova.co | Admin123* |
| Cliente | cliente@tecnonova.co | Cliente123* |

## Pruebas

```bash
cd backend && npm test
cd frontend && npm test
```

## Funcionalidades

- Catálogo con búsqueda, filtro por categoría y orden por precio (filtros en la URL).
- Ficha técnica del producto, estado de existencias y garantía.
- Carrito persistente (localStorage) con control de existencias, sincronizado con el catálogo al abrir el carrito y el pago, y asociado al usuario de la sesión.
- Registro e inicio de sesión con token Bearer; las sesiones vencen a las 8 horas y el correo se bloquea 15 minutos tras 5 intentos fallidos.
- Reglas de negocio (envío, medios de pago, estados) centralizadas en la API y expuestas en `GET /api/settings`.
- Pago simulado (tarjeta, PSE, contra entrega) y entrega en tienda o a domicilio.
- Historial de pedidos del cliente y solicitudes de garantía / servicio técnico.
- Panel administrativo: reportes de ventas, alertas de existencias mínimas, inventario, estados de pedidos y garantías.

## Seguridad y limitaciones del prototipo

- El token se guarda en `localStorage` para mantener el esquema Bearer con interceptores de Axios. Para reducir el riesgo de XSS, nginx y Vercel envían una política de seguridad de contenido (CSP) que solo permite scripts propios. En Docker, la variable `API_ORIGIN` del contenedor `web` define el origen de la API permitido.
- El bloqueo de inicio de sesión es por correo; en producción conviene complementarlo con límites por IP (por ejemplo, con el firewall de Vercel).
- El esquema se crea con `CREATE TABLE IF NOT EXISTS` en cada arranque. Si más adelante cambian las tablas, conviene usar una herramienta de migraciones.
