# TecnoNova Store

Aplicación web de comercio electrónico para **TecnoNova**, tienda de tecnología (ficticia) ubicada en Sogamoso, Boyacá.
Proyecto del curso *Electiva – Desarrollo de Aplicaciones Web*, Corporación Universitaria Iberoamericana.
Actividad 4: Tecnología front-end en la construcción de una aplicación web II.

**Autores:** Cristian Arismendy y Jairo Castillo · **Docente:** Diana Toquica

## Estructura

```
tecnonova-store/
├── backend/            API REST (Node.js + Express) documentada con Swagger / OpenAPI 3
│   ├── openapi.yaml    Contrato de la API
│   ├── src/            app, rutas, middlewares, servicios y datos de ejemplo
│   └── test/           Pruebas unitarias de los servicios (node:test)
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

- Node.js 20 o superior
- (Opcional) Docker y Docker Compose

## Ejecución en desarrollo

```bash
cd backend
npm install
npm start
```

La API queda en `http://localhost:4000/api` y la documentación Swagger en `http://localhost:4000/api-docs`.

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

Los datos se guardan en memoria: al reiniciar la API se restablece el catálogo y se borran pedidos y garantías.

## Pruebas

```bash
cd backend && npm test
cd frontend && npm test
```

## Despliegue

**Con Docker Compose:**

```bash
docker compose up --build
```

Tienda en `http://localhost:8080`, API en `http://localhost:4000`.

**En la nube (alternativa gratuita):**

1. API en Render (Web Service): raíz `backend`, comando de inicio `npm start`, variable `CORS_ORIGIN` con la URL del front-end.
2. Front-end en Vercel o Netlify: raíz `frontend`, comando `npm run build`, carpeta de salida `dist`, variable `VITE_API_URL=https://<api>.onrender.com/api`. El archivo `vercel.json` redirige todas las rutas a `index.html` para que funcione React Router.

## Funcionalidades

- Catálogo con búsqueda, filtro por categoría y orden por precio (filtros en la URL).
- Ficha técnica del producto, estado de existencias y garantía.
- Carrito persistente (localStorage) con control de existencias.
- Registro e inicio de sesión con token Bearer.
- Pago simulado (tarjeta, PSE, contra entrega) y entrega en tienda o a domicilio.
- Historial de pedidos del cliente y solicitudes de garantía / servicio técnico.
- Panel administrativo: reportes de ventas, alertas de existencias mínimas, inventario, estados de pedidos y garantías.
