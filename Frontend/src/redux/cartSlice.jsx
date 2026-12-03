import {createSlice} from "@reduxjs/toolkit";
const initialState = {
  cartItems: localStorage.getItem("cartItems")
    ? JSON.parse(localStorage.getItem("cartItems"))
    : [],
  cartTotalQuantity: 0,
  cartTotalAmount: 0,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
    reducers: {
        addToCart: (state, action) => {
            const item = action.payload;
            const quantity = Number(item.quantity ?? 1);
            const product = {...item};
            delete product.quantity;
            const existingItem = state.cartItems.find(
                (cartItem) =>
                    String(cartItem.id ?? cartItem._id) ===
                    String(product.id ?? product._id)
            );
            if(existingItem) {
                existingItem.cartQuantity =
                    (Number(existingItem.cartQuantity) || 0) + quantity;
            } else {
                state.cartItems.push({
                    ...product,
                    id: String(product.id ?? product._id),
                    cartQuantity: quantity,
                });
            }
            localStorage.setItem("cartItems", JSON.stringify(state.cartItems));
        },
        removeFromCart: (state, action) => {
            const itemId = action.payload;
            state.cartItems = state.cartItems.filter(
                (item) => String(item.id ?? item._id) !== String(itemId)
            );
            localStorage.setItem("cartItems", JSON.stringify(state.cartItems));
        },
        incrementCartQuantity: (state, action) => {
            const item = state.cartItems.find(
                (cartItem) =>
                    String(cartItem.id ?? cartItem._id) === String(action.payload)
            );
            if (!item) {
                return;
            }

            const quantity = Number(item.cartQuantity) || 0;
            const stock = Number(item.stock);
            if (Number.isFinite(stock) && quantity >= stock) {
                return;
            }

            item.cartQuantity = quantity + 1;
            localStorage.setItem("cartItems", JSON.stringify(state.cartItems));
        },
        decrementCartQuantity: (state, action) => {
            const itemIndex = state.cartItems.findIndex(
                (cartItem) =>
                    String(cartItem.id ?? cartItem._id) === String(action.payload)
            );
            if (itemIndex === -1) {
                return;
            }

            const item = state.cartItems[itemIndex];
            const quantity = Number(item.cartQuantity) || 0;
            if (quantity <= 1) {
                state.cartItems.splice(itemIndex, 1);
            } else {
                item.cartQuantity = quantity - 1;
            }
            localStorage.setItem("cartItems", JSON.stringify(state.cartItems));
        },
        clearCart: (state) => {
            state.cartItems = [];
            localStorage.removeItem("cartItems");
        }
    },
});

export const {
    addToCart,
    removeFromCart,
    incrementCartQuantity,
    decrementCartQuantity,
    clearCart,
} = cartSlice.actions;
export default cartSlice.reducer;