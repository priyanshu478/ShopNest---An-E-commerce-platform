import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_URL } from "../api/api";
import ProductCard from "../components/ProductCard";
import { useToast } from "../context/toastContext";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/home.css";

const comparePopularity = (first, second) => {
  const firstReviews = Math.max(0, Number(first.numReviews) || 0);
  const secondReviews = Math.max(0, Number(second.numReviews) || 0);

  return (
    Number(secondReviews > 0) - Number(firstReviews > 0) ||
    (Number(second.rating) || 0) - (Number(first.rating) || 0) ||
    secondReviews - firstReviews
  );
};

const Home = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/products`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error("Products could not be loaded. Please try again.");
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("The product service returned unexpected data.");
        }

        setProducts(data);
        setError("");
      } catch (fetchError) {
        if (controller.signal.aborted) {
          return;
        }

        const message =
          fetchError instanceof Error
            ? fetchError.message
            : "Products could not be loaded. Please try again.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();
    return () => controller.abort();
  }, [reloadCount, toast]);

  const categories = useMemo(() => {
    const counts = new Map();
    products.forEach((product) => {
      if (product.category) {
        counts.set(
          product.category,
          (counts.get(product.category) || 0) + 1,
        );
      }
    });

    return [...counts.entries()].sort(([first], [second]) =>
      first.localeCompare(second),
    );
  }, [products]);

  const featuredProducts = useMemo(
    () =>
      [...products]
        .sort(comparePopularity)
        .slice(0, 4),
    [products],
  );
  const spotlightProduct = useMemo(() => {
    const inStockProducts = products.filter(
      (product) => Number(product.stock) > 0,
    );
    const availableProducts = inStockProducts.length
      ? inStockProducts
      : products;

    return [...availableProducts].sort(comparePopularity)[0];
  }, [products]);

  const totalReviews = products.reduce(
    (total, product) => total + (Number(product.numReviews) || 0),
    0,
  );
  const averageRating =
    totalReviews > 0
      ? products.reduce(
          (total, product) =>
            total +
            (Number(product.rating) || 0) *
              (Number(product.numReviews) || 0),
          0,
        ) / totalReviews
      : 0;

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/shop?search=${encodeURIComponent(query)}` : "/shop");
  };

  const retryLoadingProducts = () => {
    setError("");
    setLoading(true);
    setReloadCount((count) => count + 1);
  };

  return (
    <main className="home-page">
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-eyebrow">
              <span aria-hidden="true">✦</span> A little joy in every find
            </p>
            <h1 id="home-hero-title">
              Good things are
              <br />
              <span>closer than you think.</span>
            </h1>
            <p className="home-hero-description">
              Discover thoughtful finds for everyday life, all in one happy
              place.
            </p>

            <form className="home-search" onSubmit={submitSearch} role="search">
              <label className="sr-only" htmlFor="home-product-search">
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
                id="home-product-search"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="What are you looking for?"
                type="search"
                value={search}
              />
              <button type="submit">Search</button>
            </form>

            <div className="home-hero-actions">
              <Link className="home-primary-link" to="/shop">
                Explore the shop <span aria-hidden="true">→</span>
              </Link>
              <span>Everyday favorites, easy to find.</span>
            </div>
          </div>

          <div className="home-spotlight-wrap">
            <div className="home-spotlight-glow" aria-hidden="true" />
            {spotlightProduct ? (
              <Link
                aria-label={`Explore ${spotlightProduct.name}`}
                className="home-spotlight-card"
                to={`/product/${spotlightProduct._id ?? spotlightProduct.id}`}
              >
                <div className="home-spotlight-image">
                  {spotlightProduct.imageUrl ? (
                    <img
                      alt={spotlightProduct.name}
                      src={spotlightProduct.imageUrl}
                    />
                  ) : (
                    <span aria-hidden="true">✦</span>
                  )}
                  <span className="home-spotlight-badge">
                    {Number(spotlightProduct.numReviews) > 0
                      ? "Shopper-rated find"
                      : "A find to explore"}
                  </span>
                </div>
                <div className="home-spotlight-info">
                  <div>
                    <p>{spotlightProduct.category || "From the collection"}</p>
                    <h2>{spotlightProduct.name}</h2>
                  </div>
                  <span className="home-spotlight-price">
                    {formatCurrency(spotlightProduct.price)}
                  </span>
                </div>
                {Number(spotlightProduct.numReviews) > 0 && (
                  <p className="home-spotlight-rating">
                    <span aria-hidden="true">★</span>{" "}
                    {Number(spotlightProduct.rating || 0).toFixed(1)}
                    <span>
                      from {Number(spotlightProduct.numReviews)}{" "}
                      {Number(spotlightProduct.numReviews) === 1
                        ? "review"
                        : "reviews"}
                    </span>
                  </p>
                )}
              </Link>
            ) : (
              <div className="home-spotlight-placeholder" aria-hidden="true">
                <span>✦</span>
                <span>Find a little something lovely.</span>
              </div>
            )}
            <span className="home-hero-spark home-hero-spark-one" aria-hidden="true">
              ✦
            </span>
            <span className="home-hero-spark home-hero-spark-two" aria-hidden="true">
              ✳
            </span>
          </div>
        </div>
      </section>

      <section className="home-benefits" aria-label="Shopping at ShopNest">
        <div>
          <span className="home-benefit-icon" aria-hidden="true">✓</span>
          <p><strong>Secure checkout</strong><span>Pay safely with Razorpay</span></p>
        </div>
        <div>
          <span className="home-benefit-icon" aria-hidden="true">↺</span>
          <p><strong>7-day returns</strong><span>Shop with more confidence</span></p>
        </div>
        <div>
          <span className="home-benefit-icon" aria-hidden="true">★</span>
          <p><strong>Real shopper ratings</strong><span>See product feedback as you browse</span></p>
        </div>
      </section>

      <section className="home-section home-categories" aria-labelledby="home-categories-title">
        <div className="home-section-heading">
          <div>
            <p className="home-section-eyebrow">A good place to start</p>
            <h2 id="home-categories-title">Browse by category</h2>
            <p>Pick a corner of the collection and see what catches your eye.</p>
          </div>
          <Link className="home-text-link" to="/shop">
            See all products <span aria-hidden="true">→</span>
          </Link>
        </div>

        {categories.length > 0 ? (
          <div className="home-category-grid">
            {categories.slice(0, 6).map(([category, count], index) => (
              <Link
                className={`home-category-card home-category-card-${index % 4}`}
                key={category}
                to={`/shop?category=${encodeURIComponent(category)}`}
              >
                <span className="home-category-icon" aria-hidden="true">
                  {category.slice(0, 1).toUpperCase()}
                </span>
                <span className="home-category-details">
                  <strong>{category}</strong>
                  <span>{count} {count === 1 ? "product" : "products"}</span>
                </span>
                <span className="home-category-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="home-category-empty" aria-live="polite">
            {loading
              ? "Loading categories from the collection…"
              : "New categories will appear here as products are added."}
          </div>
        )}
      </section>

      <section
        className="home-section home-featured"
        aria-labelledby="home-featured-title"
      >
        <div className="home-section-heading">
          <div>
            <p className="home-section-eyebrow">Picked from the collection</p>
            <h2 id="home-featured-title">
              {totalReviews > 0
                ? "Favorites worth a closer look"
                : "Find your next favorite"}
            </h2>
            <p>
              {totalReviews > 0
                ? "Explore shopper-rated products from the collection."
                : "Explore a few finds from the ShopNest collection."}
            </p>
          </div>
          <Link className="home-text-link" to="/shop">
            Browse the full shop <span aria-hidden="true">→</span>
          </Link>
        </div>

        {error && (
          <div className="home-load-error" role="alert">
            <div>
              <strong>We couldn’t load the collection.</strong>
              <p>{error}</p>
            </div>
            <button
              disabled={loading}
              onClick={retryLoadingProducts}
              type="button"
            >
              {loading ? "Trying again…" : "Try again"}
            </button>
          </div>
        )}

        <div className="home-product-grid" aria-busy={loading}>
          {loading ? (
            Array.from({ length: 4 }, (_, index) => (
              <div
                aria-hidden="true"
                className="home-product-skeleton"
                key={index}
              >
                <span />
                <div><i /><i /><b /></div>
              </div>
            ))
          ) : featuredProducts.length > 0 ? (
            featuredProducts.map((product) => (
              <ProductCard
                key={product._id ?? product.id}
                product={product}
              />
            ))
          ) : error ? null : (
            <div className="home-product-empty">
              <span aria-hidden="true">✦</span>
              <strong>The collection is taking shape.</strong>
              <p>Check back soon for new products to explore.</p>
            </div>
          )}
        </div>
      </section>

      <section className="home-rating-banner" aria-labelledby="home-rating-title">
        <div className="home-rating-decoration" aria-hidden="true">✦</div>
        <div className="home-rating-copy">
          <p className="home-section-eyebrow">The little details matter</p>
          <h2 id="home-rating-title">Shop with confidence.</h2>
          <p>
            Browse honest product ratings, find the details you need, and check
            out securely when you find your favorite.
          </p>
        </div>
        <div className="home-rating-summary">
          {totalReviews > 0 ? (
            <>
              <strong><span aria-hidden="true">★</span> {averageRating.toFixed(1)}</strong>
              <span>average across {totalReviews.toLocaleString("en-IN")} product reviews</span>
            </>
          ) : (
            <>
              <strong>Made for discovery</strong>
              <span>Product ratings appear as shoppers share feedback.</span>
            </>
          )}
          <Link to="/shop">Find your next favorite <span aria-hidden="true">→</span></Link>
        </div>
      </section>
    </main>
  );
};

export default Home;
