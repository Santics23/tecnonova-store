export const SHIPPING_COST = 15000;
export const FREE_SHIPPING_FROM = 300000;

export const cartActions = {
  addItem: 'cart/addItem',
  removeItem: 'cart/removeItem',
  updateQuantity: 'cart/updateQuantity',
  clear: 'cart/clear'
};

export const initialCartState = { items: [] };

function clampQuantity(quantity, stock) {
  return Math.max(1, Math.min(quantity, stock));
}

export function cartReducer(state, action) {
  switch (action.type) {
    case cartActions.addItem: {
      const { product, quantity = 1 } = action.payload;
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
    case cartActions.removeItem:
      return { ...state, items: state.items.filter((item) => item.productId !== action.payload.productId) };
    case cartActions.clear:
      return initialCartState;
    default:
      return state;
  }
}

export function calculateShipping(subtotal, deliveryMethod) {
  if (deliveryMethod !== 'shipping' || subtotal >= FREE_SHIPPING_FROM) {
    return 0;
  }
  return SHIPPING_COST;
}

export function getCartSummary(items) {
  return {
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  };
}
