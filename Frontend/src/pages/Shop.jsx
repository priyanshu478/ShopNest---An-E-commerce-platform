import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL } from "../api/api";
import ProductCard from "../components/ProductCard";
import { useToast } from "../context/toastContext";
import "../styles/shop.css";

const PRODUCTS_PER_PAGE = 8;

const Shop = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [categories, setCategories] = useState([]);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get("search") || "",
  );
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get("category") || "All",
  );
  const [sortBy, setSortBy] = useState("featured");
  const [minimumRating, setMinimumRating] = useState("0");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);
  const autoSelectedCategory = useRef("");

  useEffect(() => {
    const query = searchParams.get("search") || "";
    setSearch(query);
    setDebouncedSearch(query);
    setCurrentPage(1);
  }, [searchParams]);

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(PRODUCTS_PER_PAGE),
          sortBy,
          minRating: minimumRating,
          inStockOnly: String(inStockOnly),
        });
        if (debouncedSearch.trim()) {
          params.set("search", debouncedSearch.trim());
        }
        if (selectedCategory !== "All") {
          params.set("category", selectedCategory);
        }

        const response = await fetch(
          `${API_URL}/products/catalog?${params.toString()}`,
          {
            signal: controller.signal,
          },
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(
            data.message || "Products could not be loaded. Please try again.",
          );
        }
        if (
          !data ||
          !Array.isArray(data.products) ||
          !Array.isArray(data.categories) ||
          !Number.isSafeInteger(data.total) ||
          !Number.isSafeInteger(data.page) ||
          !Number.isSafeInteger(data.pages)
        ) {
          throw new Error("The product service returned unexpected data.");
        }
        setProducts(data.products);
        setTotalProducts(data.total);
        setCategories(data.categories);
        setPageCount(data.pages);
        setCurrentPage(data.page);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Products could not be loaded. Please try again.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();
    return () => controller.abort();
  }, [
    currentPage,
    debouncedSearch,
    inStockOnly,
    minimumRating,
    reloadCount,
    selectedCategory,
    sortBy,
    toast,
  ]);
  const firstVisibleProduct =
    totalProducts === 0
      ? 0
      : (currentPage - 1) * PRODUCTS_PER_PAGE + 1;
  const lastVisibleProduct = Math.min(
    currentPage * PRODUCTS_PER_PAGE,
    totalProducts,
  );

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedCategory !== "All" ||
    sortBy !== "featured" ||
    minimumRating !== "0" ||
    inStockOnly;
  const hasNarrowingFilters =
    Boolean(search.trim()) ||
    selectedCategory !== "All" ||
    minimumRating !== "0" ||
    inStockOnly;
  const matchingSearchCategory = categories.find(
    (category) =>
      category.toLowerCase() === debouncedSearch.trim().toLowerCase(),
  );

  useEffect(() => {
    if (matchingSearchCategory) {
      autoSelectedCategory.current = matchingSearchCategory;
      setSelectedCategory(matchingSearchCategory);
      setCurrentPage(1);
      return;
    }

    if (autoSelectedCategory.current) {
      const previousAutoSelection = autoSelectedCategory.current;
      autoSelectedCategory.current = "";
      setSelectedCategory((currentCategory) =>
        currentCategory === previousAutoSelection ? "All" : currentCategory,
      );
    }
  }, [matchingSearchCategory]);

  const clearFilters = () => {
    setCurrentPage(1);
    setSearch("");
    setSelectedCategory("All");
    setSortBy("featured");
    setMinimumRating("0");
    setInStockOnly(false);
    setSearchParams({}, { replace: true });
  };

  return (
    <main className="shop-page">
      <section className="shop-hero">
        <div className="shop-hero-inner">
          <div className="shop-hero-copy">
            <p className="shop-eyebrow">
              <span aria-hidden="true">✦</span> The ShopNest collection
            </p>
            <h1>Find your next favorite.</h1>
            <p>
              Explore the whole collection, compare shopper ratings, and find
              something that feels just right.
            </p>
            <a className="shop-hero-cta" href="#shop-products">
              Browse all products <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="shop-hero-art" aria-hidden="true">
            <span className="shop-art-orbit shop-art-orbit-one" />
            <span className="shop-art-orbit shop-art-orbit-two" />
            <span className="shop-art-spark shop-art-spark-one">✦</span>
            <span className="shop-art-spark shop-art-spark-two">✳</span>
            <span className="shop-art-bag">
              <svg viewBox="0 0 140 140" fill="none">
                <path
                  d="M25 51h90l-9 72H34l-9-72Z"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <path
                  d="M47 54V38a23 23 0 0 1 46 0v16"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M54 82c7 8 25 8 32 0"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>
        </div>

        <div className="shop-stats" aria-label="Shop statistics">
          <div>
            <strong>{totalProducts}</strong>
            <span>matching products</span>
          </div>
          <div>
            <strong>{categories.length}</strong>
            <span>curated categories</span>
          </div>
          <div>
            <strong>{PRODUCTS_PER_PAGE}</strong>
            <span>products per page</span>
          </div>
        </div>
      </section>

      <section
        className="shop-catalog"
        id="shop-products"
        aria-labelledby="shop-title"
      >
        <div className="shop-catalog-heading">
          <div>
            <p className="shop-eyebrow">Good finds, all in one place</p>
            <h2 id="shop-title">Shop all products</h2>
            <p>Browse every listing in the ShopNest catalog.</p>
          </div>
          <div className="shop-rating-note">
            <span aria-hidden="true">★</span>
            Ratings and review counts from shoppers
          </div>
        </div>

        <div className="shop-filter-panel">
          <div className="shop-filter-top">
            <label className="shop-search">
              <span className="sr-only">Search products</span>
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
                onChange={(event) => {
                  setCurrentPage(1);
                  setSearch(event.target.value);
                }}
                placeholder="Search products or categories"
                type="search"
                value={search}
              />
            </label>

            <label className="shop-sort">
              <span>Sort by</span>
              <select
                onChange={(event) => {
                  setCurrentPage(1);
                  setSortBy(event.target.value);
                }}
                value={sortBy}
              >
                <option value="featured">Featured</option>
                <option value="top-rated">Top rated</option>
                <option value="most-reviewed">Most reviewed</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </label>
          </div>

          <div className="shop-category-row">
            <span className="shop-filter-label">Category</span>
            <div
              className="shop-category-list"
              aria-label="Product categories"
              role="group"
            >
              {["All", ...categories].map((item) => (
                <button
                  aria-pressed={selectedCategory === item}
                  className={`shop-category-chip${
                    selectedCategory === item ? " is-selected" : ""
                  }`}
                  key={item}
                  onClick={() => {
                    setCurrentPage(1);
                    autoSelectedCategory.current = "";
                    setSelectedCategory(item);
                  }}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="shop-extra-filters">
            <label className="shop-checkbox">
              <input
                checked={inStockOnly}
                onChange={(event) => {
                  setCurrentPage(1);
                  setInStockOnly(event.target.checked);
                }}
                type="checkbox"
              />
              <span>In stock only</span>
            </label>
            <label className="shop-rating-filter">
              <span>Minimum rating</span>
              <select
                onChange={(event) => {
                  setCurrentPage(1);
                  setMinimumRating(event.target.value);
                }}
                value={minimumRating}
              >
                <option value="0">Any rating</option>
                <option value="4">4 stars &amp; up</option>
                <option value="3">3 stars &amp; up</option>
              </select>
            </label>
          </div>
        </div>

        <div className="shop-results-bar">
          <p aria-live="polite">
            {isLoading
              ? "Finding your favorites…"
              : `Showing ${firstVisibleProduct}–${lastVisibleProduct} of ${totalProducts} products`}
          </p>
          {hasActiveFilters && (
            <button className="shop-clear-filters" onClick={clearFilters}>
              Clear filters <span aria-hidden="true">×</span>
            </button>
          )}
        </div>

        {error && (
          <div className="shop-error" role="alert">
            <div>
              <strong>We couldn’t load the collection.</strong>
              <p>{error}</p>
            </div>
            <button
              disabled={isLoading}
              onClick={() => {
                setCurrentPage(1);
                setReloadCount((count) => count + 1);
              }}
              type="button"
            >
              {isLoading ? "Retrying…" : "Try again"}
            </button>
          </div>
        )}

        <div className="shop-product-grid" aria-busy={isLoading}>
          {isLoading ? (
            Array.from({ length: PRODUCTS_PER_PAGE }, (_, index) => (
              <div aria-hidden="true" className="shop-product-skeleton" key={index}>
                <span />
                <div>
                  <i />
                  <i />
                  <i />
                  <b />
                </div>
              </div>
            ))
          ) : products.length > 0 ? (
            products.map((product) => (
              <ProductCard
                key={product._id ?? product.id}
                product={product}
              />
            ))
          ) : error ? null : products.length === 0 ? (
            hasNarrowingFilters ? (
              <div className="shop-empty-state">
                <span aria-hidden="true">⌕</span>
                <h3>No products match those filters.</h3>
                <p>Try a different search or clear some filters to see more finds.</p>
                <button onClick={clearFilters} type="button">
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="shop-empty-state">
                <span aria-hidden="true">✦</span>
                <h3>The shelves are getting ready.</h3>
                <p>There are no products in the catalog yet. Please check back soon.</p>
                <Link to="/">Back to ShopNest home</Link>
              </div>
            )
          ) : null}
        </div>

        {!isLoading && !error && pageCount > 1 && (
          <nav className="shop-pagination" aria-label="Product pages">
            <button
              aria-label="Previous page"
              className="shop-pagination-arrow"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              type="button"
            >
              <span aria-hidden="true">←</span> Previous
            </button>
            <div className="shop-pagination-pages">
              {Array.from({ length: pageCount }, (_, index) => {
                const page = index + 1;
                return (
                  <button
                    aria-current={currentPage === page ? "page" : undefined}
                    aria-label={`Go to page ${page}`}
                    className={`shop-pagination-page${
                      currentPage === page ? " is-current" : ""
                    }`}
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    type="button"
                  >
                    {page}
                  </button>
                );
              })}
            </div>
            <span className="shop-pagination-summary" aria-live="polite">
              Page {currentPage} of {pageCount}
            </span>
            <button
              aria-label="Next page"
              className="shop-pagination-arrow"
              disabled={currentPage === pageCount}
              onClick={() => setCurrentPage((page) => page + 1)}
              type="button"
            >
              Next <span aria-hidden="true">→</span>
            </button>
          </nav>
        )}
      </section>
    </main>
  );
};

export default Shop;
