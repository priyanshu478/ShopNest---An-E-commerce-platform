import { useContext, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import ConfirmDialog from "./ConfirmDialog";
import "../styles/navbar.css";

const getInitials = (name) => {
  if (typeof name !== "string" || !name.trim()) {
    return "S";
  }

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
};

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const cartItems = useSelector((state) => state.cart.cartItems);
  const cartCount = cartItems.reduce(
    (total, item) => total + (Number(item.cartQuantity) || 0),
    0,
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);
  const [navSearch, setNavSearch] = useState("");
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || "light",
  );
  const navigate = useNavigate();
  const toast = useToast();
  const closeMenu = () => setIsMobileMenuOpen(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("shopnest-theme", theme);
  }, [theme]);

  const handleLogout = () => {
    setIsLogoutDialogOpen(true);
  };
  const confirmLogout = () => {
    setIsLogoutDialogOpen(false);
    closeMenu();
    logout();
    toast.success("You’ve been signed out.");
    navigate("/");
  };
  const submitSearch = (event) => {
    event.preventDefault();
    const query = navSearch.trim();
    closeMenu();
    navigate(query ? `/shop?search=${encodeURIComponent(query)}` : "/shop");
  };

  return (
    <>
    <nav aria-label="Main navigation" className="navbar">
      <div className="navbar-inner">
        <NavLink
          aria-label="ShopNest home"
          className="navbar-brand"
          end
          onClick={closeMenu}
          to="/"
        >
          <img alt="" src="/ShopNest.jpeg" />
        </NavLink>

        <form className="navbar-search" onSubmit={submitSearch} role="search">
          <label className="sr-only" htmlFor="navbar-product-search">
            Search products
          </label>
          <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
            <circle
              cx="10.8"
              cy="10.8"
              r="6.8"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="m16 16 4.2 4.2"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          </svg>
          <input
            id="navbar-product-search"
            onChange={(event) => setNavSearch(event.target.value)}
            placeholder="Search for products, brands and more"
            type="search"
            value={navSearch}
          />
          <button aria-label="Search" type="submit">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path
                d="M5 12h14m-6-6 6 6-6 6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </button>
        </form>

        <div className="navbar-main-links">
          <NavLink className="navbar-nav-link" end to="/shop">
            Shop
          </NavLink>
          <Link className="navbar-nav-link" to="/shop#shop-products">
            Categories
          </Link>
          <NavLink className="navbar-nav-link" end to="/about">
            Our story
          </NavLink>
        </div>

        <div className="navbar-actions">
          <button
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-pressed={theme === "dark"}
            className="navbar-theme-toggle"
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === "dark" ? "light" : "dark",
              )
            }
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            type="button"
          >
            {theme === "dark" ? (
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <circle
                  cx="12"
                  cy="12"
                  r="4"
                  stroke="currentColor"
                  strokeWidth="1.7"
                />
                <path
                  d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.7"
                />
              </svg>
            ) : (
              <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                <path
                  d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.7"
                />
              </svg>
            )}
          </button>

          <NavLink
            aria-label={
              cartCount > 0
                ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`
                : "Cart"
            }
            className="navbar-cart-link"
            end
            onClick={closeMenu}
            to="/cart"
          >
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path
                d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.5L22 8H6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
              />
              <circle cx="10" cy="20" r="1.35" fill="currentColor" />
              <circle cx="18" cy="20" r="1.35" fill="currentColor" />
            </svg>
            <span className="navbar-cart-label">Cart</span>
            {cartCount > 0 && (
              <span aria-hidden="true" className="navbar-cart-count">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </NavLink>

          <div className="navbar-desktop-account">
            {user ? (
              <>
                {user.role === "admin" && (
                  <NavLink
                    className="navbar-admin-link"
                    onClick={closeMenu}
                    to="/admin"
                  >
                    <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
                      <rect
                        x="2.5"
                        y="2.5"
                        width="6"
                        height="6"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                      <rect
                        x="11.5"
                        y="2.5"
                        width="6"
                        height="6"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                      <rect
                        x="2.5"
                        y="11.5"
                        width="6"
                        height="6"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                      <rect
                        x="11.5"
                        y="11.5"
                        width="6"
                        height="6"
                        rx="1.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </svg>
                    Admin
                  </NavLink>
                )}
                <div
                  className={`navbar-user-controls${
                    user.role === "admin" ? " is-separated" : ""
                  }`}
                >
                  <details className="navbar-account-dropdown">
                    <summary
                      aria-label={`Account menu for ${user.name || "your account"}`}
                      className="navbar-profile-link"
                    >
                      <span className="navbar-avatar" aria-hidden="true">
                        {getInitials(user.name)}
                      </span>
                      <span className="navbar-profile-copy">
                        <small>Welcome back</small>
                        <strong>{user.name?.split(/\s+/)[0] || "Account"}</strong>
                      </span>
                      <svg
                        aria-hidden="true"
                        className="navbar-account-chevron"
                        fill="none"
                        viewBox="0 0 20 20"
                      >
                        <path
                          d="m5 7.5 5 5 5-5"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.7"
                        />
                      </svg>
                    </summary>
                    <div className="navbar-account-menu">
                      <NavLink
                        className="navbar-account-menu-link"
                        onClick={closeMenu}
                        to="/profile"
                      >
                        My profile <span aria-hidden="true">→</span>
                      </NavLink>
                      <button
                        className="navbar-account-signout"
                        onClick={handleLogout}
                        type="button"
                      >
                        Sign out
                      </button>
                    </div>
                  </details>
                </div>
              </>
            ) : (
              <>
                <NavLink
                  className="navbar-login-link"
                  end
                  onClick={closeMenu}
                  to="/login"
                >
                  Sign in
                </NavLink>
                <NavLink
                  className="navbar-register-link"
                  end
                  onClick={closeMenu}
                  to="/register"
                >
                  Join ShopNest <span aria-hidden="true">→</span>
                </NavLink>
              </>
            )}
          </div>

          <button
            aria-controls="navbar-mobile-menu"
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            className={`navbar-menu-toggle${isMobileMenuOpen ? " is-open" : ""}`}
            onClick={() => setIsMobileMenuOpen((isOpen) => !isOpen)}
            type="button"
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        {isMobileMenuOpen && (
          <div className="navbar-mobile-menu" id="navbar-mobile-menu">
            <NavLink
              className="navbar-mobile-link"
              end
              onClick={closeMenu}
              to="/shop"
            >
              Shop all products <span aria-hidden="true">→</span>
            </NavLink>
            <NavLink
              className="navbar-mobile-link"
              end
              onClick={closeMenu}
              to="/about"
            >
              Our story <span aria-hidden="true">→</span>
            </NavLink>
            <Link
              className="navbar-mobile-link"
              onClick={closeMenu}
              to="/shop#shop-products"
            >
              Browse categories <span aria-hidden="true">→</span>
            </Link>
            {user ? (
              <>
                <NavLink
                  className="navbar-mobile-link"
                  end
                  onClick={closeMenu}
                  to="/profile"
                >
                  My profile <span aria-hidden="true">→</span>
                </NavLink>
                {user.role === "admin" && (
                  <NavLink
                    className="navbar-mobile-link"
                    onClick={closeMenu}
                    to="/admin"
                  >
                    Admin workspace <span aria-hidden="true">→</span>
                  </NavLink>
                )}
                <button
                  className="navbar-mobile-signout"
                  onClick={handleLogout}
                  type="button"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="navbar-mobile-auth">
                <NavLink
                  className="navbar-mobile-login"
                  end
                  onClick={closeMenu}
                  to="/login"
                >
                  Sign in
                </NavLink>
                <NavLink
                  className="navbar-register-link"
                  end
                  onClick={closeMenu}
                  to="/register"
                >
                  Join ShopNest <span aria-hidden="true">→</span>
                </NavLink>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
      <ConfirmDialog
        cancelLabel="Stay signed in"
        confirmLabel="Sign out"
        message="You’ll need to sign in again to access your account."
        onCancel={() => setIsLogoutDialogOpen(false)}
        onConfirm={confirmLogout}
        open={isLogoutDialogOpen}
        title="Sign out of ShopNest?"
        variant="warning"
      />
    </>
  );
};

export default Navbar;
