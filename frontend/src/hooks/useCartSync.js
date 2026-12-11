import { useEffect, useState } from 'react';
import axios from 'axios';
import { useCart } from '../context/CartContext.jsx';

// Sincroniza el carrito con el catálogo al montar la página que lo usa.
export function useCartSync() {
  const { syncWithCatalog } = useCart();
  const [adjusted, setAdjusted] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    syncWithCatalog(controller.signal)
      .then(setAdjusted)
      .catch((error) => {
        // Si falla la consulta se continúa: la API vuelve a validar existencias al crear el pedido.
        if (!axios.isCancel(error)) {
          setAdjusted(false);
        }
      });
    return () => controller.abort();
  }, [syncWithCatalog]);

  return { adjusted };
}
