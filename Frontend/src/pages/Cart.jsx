import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import BackButton from "../components/BackButton";
import { clearCart, removeFromCart } from "../redux/cartSlice";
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

  const handleRemove = (item) => {
    dispatch(removeFromCart(item.id ?? item._id));
    toast.info(`${item.name} removed from your cart.`);
  };

  const handleClearCart = () => {
    dispatch(clearCart());
    toast.info("Your cart has been cleared.");
  };

  return (
    <main className="cart-page">
      <div className="cart-container">
        <div className="cart-heading">
          <div>
            <BackButton fallbackTo="/shop" label="Back to shopping" />
            <p className="cart-eyebrow">Your ShopNest picks</p>
            <h1>Your cart</h1>
          </div>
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

        {cartItems.length === 0 ? (
          <section className="cart-empty">
            <span className="cart-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.5L22 8H6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="20" r="1" fill="currentColor" />
                <circle cx="18" cy="20" r="1" fill="currentColor" />
              </svg>
            </span>
            <h2>Your cart is waiting for a good find.</h2>
            <p>Browse ShopNest and add something you love.</p>
            <Link to="/">Continue shopping</Link>
          </section>
        ) : (
          <>
            <section className="cart-items" aria-label="Items in your cart">
              {cartItems.map((item) => {
                const itemId = item.id ?? item._id;
                const quantity = Number(item.cartQuantity) || 0;
                const price = Number(item.price) || 0;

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
                    </div>
                    <div className="cart-item-total">
                      <span>Qty {quantity}</span>
                      <strong>{formatCurrency(price * quantity)}</strong>
                    </div>
                    <button
                      aria-label={`Remove ${item.name} from cart`}
                      className="cart-remove-button"
                      onClick={() => handleRemove(item)}
                      type="button"
                    >
                      Remove
                    </button>
                  </article>
                );
              })}
            </section>

            <section className="cart-summary" aria-label="Cart summary">
              <p>
                <span>Subtotal</span>
                <strong>{formatCurrency(subtotal)}</strong>
              </p>
              <small>
                Subtotal reflects product prices only; shipping and taxes are
                not included.
              </small>
              <Link className="cart-checkout-button" to="/checkout">
                Proceed to checkout <span aria-hidden="true">→</span>
              </Link>
              <Link className="cart-continue-link" to="/">
                Continue shopping
              </Link>
            </section>
          </>
        )}
      </div>
    </main>
  );
};

export default Cart;
