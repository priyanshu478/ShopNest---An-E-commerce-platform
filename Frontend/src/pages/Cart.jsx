import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  clearCart,
  decrementCartQuantity,
  incrementCartQuantity,
  removeFromCart,
} from "../redux/cartSlice";
import { useToast } from "../context/toastContext";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/cart.css";

const Cart = () => {
  const dispatch = useDispatch();
  const toast = useToast();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price) * (Number(item.cartQuantity) || 0),
    0,
  );
  const totalItems = cartItems.reduce(
    (total, item) => total + (Number(item.cartQuantity) || 0),
    0,
  );

  const handleDecrement = (item) => {
    const itemId = item.id ?? item._id;
    const quantity = Number(item.cartQuantity) || 0;
    dispatch(decrementCartQuantity(itemId));
    if (quantity <= 1) {
      toast.info(`${item.name} removed from your cart.`);
    }
  };

  const handleClearCart = () => {
    dispatch(clearCart());
    toast.info("Your cart has been cleared.");
  };

  const handleRemove = (item) => {
    dispatch(removeFromCart(item.id ?? item._id));
    toast.info(`${item.name} removed from your cart.`);
  };

  return (
    <main className="cart-page">
      <div className="cart-container">
        <div className="cart-heading">
          <div className="cart-heading-copy">
            <p className="cart-eyebrow">Your ShopNest picks</p>
            <h1>My Shopping Cart</h1>
            <p className="cart-heading-count" aria-live="polite">
              {totalItems} {totalItems === 1 ? "item" : "items"} in your cart
            </p>
          </div>
          <div className="cart-heading-actions">
            <Link className="cart-continue-button" to="/shop">
              Continue shopping
            </Link>
            {cartItems.length > 0 && (
              <button
                className="cart-clear-button"
                onClick={handleClearCart}
                type="button"
              >
                Clear cart
              </button>
            )}
          </div>
        </div>

        {cartItems.length === 0 ? (
          <section className="cart-empty">
            <span className="cart-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 72 72" fill="none">
                <path
                  d="M13 16h5l5 27a5 5 0 0 0 5 4h21a5 5 0 0 0 4.8-3.7L60 27H21"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="31" cy="57" r="3" fill="currentColor" />
                <circle cx="50" cy="57" r="3" fill="currentColor" />
                <path
                  d="M35 10v10m-5-5h10"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h2>Your cart is waiting for something special!</h2>
            <p>Explore ShopNest and find something you’ll love.</p>
            <Link className="cart-empty-button" to="/shop">
              Start shopping <span aria-hidden="true">→</span>
            </Link>
          </section>
        ) : (
          <div className="cart-content">
            <section className="cart-items" aria-label="Items in your cart">
              {cartItems.map((item) => {
                const itemId = item.id ?? item._id;
                const quantity = Number(item.cartQuantity) || 0;
                const price = Number(item.price) || 0;
                const stock = Number(item.stock);
                const canIncrease =
                  !Number.isFinite(stock) || quantity < stock;

                return (
                  <article className="cart-item" key={itemId}>
                    <img
                      alt={item.name}
                      className="cart-item-image"
                      src={item.imageUrl}
                    />
                    <div className="cart-item-details">
                      <p className="cart-item-category">{item.category}</p>
                      <h2>{item.name}</h2>
                      <p className="cart-item-unit-price">
                        {formatCurrency(price)} each
                      </p>
                      <div className="cart-item-actions">
                        <Link
                          className="cart-item-details-button"
                          to={`/product/${itemId}`}
                        >
                          View Details
                        </Link>
                        <button
                          className="cart-item-remove"
                          onClick={() => handleRemove(item)}
                          type="button"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="cart-item-total">
                      <div
                        aria-label={`Quantity controls for ${item.name}`}
                        className="cart-item-quantity-control"
                      >
                        <button
                          aria-label={`Remove one ${item.name}`}
                          className="cart-quantity-button"
                          onClick={() => handleDecrement(item)}
                          type="button"
                        >
                          −
                        </button>
                        <span aria-live="polite" className="cart-quantity-value">
                          {quantity}
                        </span>
                        <button
                          aria-label={`Add one ${item.name}`}
                          className="cart-quantity-button"
                          disabled={!canIncrease}
                          onClick={() => dispatch(incrementCartQuantity(itemId))}
                          type="button"
                        >
                          +
                        </button>
                      </div>
                      <div className="cart-item-line-total">
                        <span>Item total</span>
                        <strong>{formatCurrency(price * quantity)}</strong>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <section className="cart-summary" aria-label="Cart summary">
              <div className="cart-summary-heading">
                <h2>Order summary</h2>
                <span>{totalItems} {totalItems === 1 ? "item" : "items"}</span>
              </div>
              <div className="cart-summary-rows">
                <p>
                  <span>Subtotal</span>
                  <strong>{formatCurrency(subtotal)}</strong>
                </p>
                <p>
                  <span>Delivery charges</span>
                  <strong>Not added</strong>
                </p>
                <p className="cart-summary-total">
                  <span>Total</span>
                  <strong>{formatCurrency(subtotal)}</strong>
                </p>
              </div>
              <small className="cart-summary-note">
                Delivery and taxes aren’t calculated or charged by this checkout.
              </small>
              <Link className="cart-checkout-button" to="/checkout">
                Proceed to checkout <span aria-hidden="true">→</span>
              </Link>
              <p className="cart-secure-note">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <rect
                    x="4"
                    y="8"
                    width="12"
                    height="9"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M7 8V6a3 3 0 0 1 6 0v2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                Secure checkout powered by Razorpay
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
};

export default Cart;
