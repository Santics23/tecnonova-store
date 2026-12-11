export const cartActions = {
  addItem: 'cart/addItem',
  removeItem: 'cart/removeItem',
  updateQuantity: 'cart/updateQuantity',
  syncStock: 'cart/syncStock',
  setOwner: 'cart/setOwner',
  clear: 'cart/clear'
};

// ownerId identifica al usuario dueño del carrito (null mientras se compra como invitado).
export const initialCartState = { items: [], ownerId: null };

function clampQuantity(quantity, stock) {
  return Math.min(Math.max(1, quantity), stock);
}

export function cartReducer(state, action) {
  switch (action.type) {
    case cartActions.addItem: {
      const { product, quantity = 1 } = action.payload;
      if (product.stock < 1) {
        return state;
      }
      const existing = state.items.find((item) => item.productId === product.id);
      if (existing) {
        return {
          ...state,
          items: state.items.map((item) =>
            item.productId === product.id
              ? { ...item, stock: product.stock, quantity: clampQuantity(item.quantity + quantity, product.stock) }
              : item
          )
        };
      }
      const newItem = {
        productId: product.id,
        name: product.name,
        price: product.price,
        icon: product.category?.icon ?? '📦',
        stock: product.stock,
        quantity: clampQuantity(quantity, product.stock)
      };
      return { ...state, items: [...state.items, newItem] };
    }
    case cartActions.updateQuantity: {
      const { productId, quantity } = action.payload;
      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === productId ? { ...item, quantity: clampQuantity(quantity, item.stock) } : item
        )
      };
    }
    case cartActions.syncStock: {
      // Actualiza existencias y precios con el catálogo vigente; retira productos agotados o eliminados.
      const catalog = new Map(action.payload.products.map((product) => [product.id, product]));
      const items = state.items
        .map((item) => {
          const product = catalog.get(item.productId);
          if (!product || product.stock < 1) {
            return null;
          }
          return {
            ...item,
            name: product.name,
            price: product.price,
            stock: product.stock,
            quantity: clampQuantity(item.quantity, product.stock)
          };
        })
        .filter(Boolean);
      const unchanged =
        items.length === state.items.length &&
        items.every((item, index) => {
          const previous = state.items[index];
          return item.quantity === previous.quantity && item.price === previous.price && item.stock === previous.stock && item.name === previous.name;
        });
      return unchanged ? state : { ...state, items };
    }
    case cartActions.setOwner: {
      const { ownerId } = action.payload;
      if (state.ownerId === ownerId) {
        return state;
      }
      // Un invitado que inicia sesión conserva su carrito; si cambia el usuario o se cierra la sesión, se vacía.
      if (state.ownerId === null) {
        return { ...state, ownerId };
      }
      return { items: [], ownerId };
    }
    case cartActions.removeItem:
      return { ...state, items: state.items.filter((item) => item.productId !== action.payload.productId) };
    case cartActions.clear:
      return { ...initialCartState, ownerId: state.ownerId };
    default:
      return state;
  }
}

export function calculateShipping(subtotal, deliveryMethod, { shippingCost, freeShippingFrom }) {
  if (deliveryMethod !== 'shipping' || subtotal >= freeShippingFrom) {
    return 0;
  }
  return shippingCost;
}

export function getCartSummary(items) {
  return {
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  };
}
