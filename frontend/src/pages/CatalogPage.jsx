import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getCategories, getProducts } from '../api/productService.js';
import { EmptyState, ErrorMessage, Loader } from '../components/Feedback.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { useFetch } from '../hooks/useFetch.js';

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? '';
  const [searchInput, setSearchInput] = useState(search);

  const { data: categories } = useFetch((signal) => getCategories(signal), []);
  const { data: products, loading, error, reload } = useFetch(
    (signal) => getProducts({ search: search || undefined, category: category || undefined, sort: sort || undefined }, signal),
    [search, category, sort]
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchInput !== search) {
        updateFilter('search', searchInput.trim());
      }
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  function updateFilter(name, value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) {
        next.set(name, value);
      } else {
        next.delete(name);
      }
      return next;
    });
  }

  return (
    <section>
      <div className="hero">
        <h1>Tecnología con respaldo local</h1>
        <p>Computadores, celulares, periféricos y componentes con garantía y servicio técnico en Sogamoso.</p>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Buscar por nombre o marca..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Buscar productos"
        />
        <select value={sort} onChange={(event) => updateFilter('sort', event.target.value)} aria-label="Ordenar">
          <option value="">Ordenar por</option>
          <option value="price_asc">Menor precio</option>
          <option value="price_desc">Mayor precio</option>
        </select>
      </div>

      <div className="chips" role="group" aria-label="Categorías">
        <button type="button" className={`chip ${category === '' ? 'chip--active' : ''}`} onClick={() => updateFilter('category', '')}>
          Todas
        </button>
        {categories?.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chip ${category === item.slug ? 'chip--active' : ''}`}
            onClick={() => updateFilter('category', item.slug)}
          >
            {item.icon} {item.name}
          </button>
        ))}
      </div>

      {loading && <Loader text="Cargando catálogo..." />}
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {!loading && !error && products?.length === 0 && (
        <EmptyState title="Sin resultados">
          <p>No encontramos productos con esos filtros.</p>
        </EmptyState>
      )}
      {!loading && !error && products?.length > 0 && (
        <div className="grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
