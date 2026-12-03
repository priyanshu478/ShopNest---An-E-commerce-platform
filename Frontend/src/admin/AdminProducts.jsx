import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import ConfirmDialog from "../components/ConfirmDialog";
import { formatCurrency } from "../utils/formatCurrency";
import { adminRequest } from "./adminApi";

const AdminProducts = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState("");
  const [productToDelete, setProductToDelete] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await adminRequest("/products/admin", user.token, {
          signal: controller.signal,
        });
        if (!Array.isArray(data)) {
          throw new Error("The product service returned an invalid catalog.");
        }
        setProducts(data);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Products could not be loaded.";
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
  }, [reloadCount, toast, user.token]);

  const categories = useMemo(
    () =>
      [...new Set(products.map((product) => product.category).filter(Boolean))]
        .sort((first, second) => first.localeCompare(second)),
    [products],
  );
  const visibleProducts = products.filter((product) => {
    const searchText = `${product.name ?? ""} ${product.category ?? ""}`
      .toLowerCase();
    const matchesSearch = searchText.includes(search.trim().toLowerCase());
    const stock = Number(product.stock) || 0;
    const matchesStock =
      stockFilter === "all" ||
      (stockFilter === "in-stock" && stock > 0) ||
      (stockFilter === "out-of-stock" && stock === 0);
    return matchesSearch && matchesStock;
  });

  const confirmDelete = async () => {
    if (!productToDelete || isDeleting) {
      return;
    }

    const product = productToDelete;
    const productId = String(product._id);
    setIsDeleting(productId);
    try {
      await adminRequest(
        `/products/${encodeURIComponent(productId)}`,
        user.token,
        { method: "DELETE" },
      );
      setProducts((currentProducts) =>
        currentProducts.filter(
          (currentProduct) => String(currentProduct._id) !== String(product._id),
        ),
      );
      setProductToDelete(null);
      toast.success(`${product.name} was removed from the catalog.`);
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "The product could not be deleted.",
      );
      setProductToDelete(null);
    } finally {
      setIsDeleting("");
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalog management</p>
          <h2>Products</h2>
          <p>
            Manage products you added. Other admins’ listings are read-only.
          </p>
        </div>
        <Link className="admin-button" to="/admin/products/new">
          <span aria-hidden="true">＋</span> Add product
        </Link>
      </header>

      {error && (
        <div className="admin-feedback" role="alert">
          {error}{" "}
          <button
            className="admin-inline-link"
            onClick={() => setReloadCount((count) => count + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      <section className="admin-panel" aria-label="Product catalog">
        <div className="admin-toolbar">
          <input
            aria-label="Search products"
            className="admin-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or category"
            type="search"
            value={search}
          />
          <select
            aria-label="Filter products by stock"
            className="admin-select"
            onChange={(event) => setStockFilter(event.target.value)}
            value={stockFilter}
          >
            <option value="all">All stock levels</option>
            <option value="in-stock">In stock</option>
            <option value="out-of-stock">Out of stock</option>
          </select>
          <span className="admin-field-hint">
            {visibleProducts.length} of {products.length} products
          </span>
        </div>

        {isLoading ? (
          <div className="admin-loading" role="status">
            <span className="admin-spinner" aria-hidden="true" />
            Loading products…
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="admin-state">
            <h3>{products.length ? "No matching products." : "Your catalog is empty."}</h3>
            <p>
              {products.length
                ? "Try a different search or stock filter."
                : "Add your first product to start building the ShopNest catalog."}
            </p>
            {!products.length && (
              <Link className="admin-button" to="/admin/products/new">
                Add your first product
              </Link>
            )}
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => {
                  const stock = Number(product.stock) || 0;
                  const stockClass =
                    stock === 0 ? "is-out" : stock <= 5 ? "is-low" : "";
                  const isOwner =
                    String(product.createdBy ?? "") === String(user._id);
                  return (
                    <tr key={product._id}>
                      <td>
                        <div className="admin-product-cell">
                          <img
                            alt=""
                            className="admin-product-image"
                            loading="lazy"
                            src={product.imageUrl}
                          />
                          <span className="admin-table-primary">
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td>{product.category || "—"}</td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>
                        <span className={`admin-stock ${stockClass}`}>
                          {stock === 0 ? "Out of stock" : `${stock} available`}
                        </span>
                      </td>
                      <td>
                        {isOwner ? (
                          <div className="admin-table-actions">
                            <Link
                              className="action-edit"
                              to={`/admin/products/${product._id}/edit`}
                            >
                              Edit
                            </Link>
                            <button
                              className="action-delete"
                              disabled={isDeleting === String(product._id)}
                              onClick={() => setProductToDelete(product)}
                              type="button"
                            >
                              {isDeleting === String(product._id)
                                ? "Deleting…"
                                : "Delete"}
                            </button>
                          </div>
                        ) : (
                          <span className="admin-field-hint">
                            {product.createdBy
                              ? "Read-only · another admin"
                              : "Read-only · unassigned"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {categories.length > 0 && (
        <p className="admin-field-hint">
          Categories: {categories.join(" · ")}
        </p>
      )}
      <ConfirmDialog
        cancelLabel="Keep product"
        confirmLabel="Delete product"
        isLoading={Boolean(
          productToDelete &&
            isDeleting === String(productToDelete._id),
        )}
        loadingLabel="Deleting…"
        message={
          productToDelete
            ? `“${productToDelete.name}” will be permanently removed from the catalog.`
            : ""
        }
        onCancel={() => setProductToDelete(null)}
        onConfirm={confirmDelete}
        open={Boolean(productToDelete)}
        title="Delete this product?"
        variant="danger"
      />
    </section>
  );
};

export default AdminProducts;