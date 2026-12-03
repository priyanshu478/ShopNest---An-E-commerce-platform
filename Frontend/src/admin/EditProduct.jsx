import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import ProductForm from "./ProductForm";
import { adminRequest, createProductFormData } from "./adminApi";

const EditProduct = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadProduct = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await adminRequest(
          `/products/admin/${encodeURIComponent(id)}`,
          user.token,
          { signal: controller.signal },
        );
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("The product service returned unexpected data.");
        }
        setProduct(data);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Product details could not be loaded.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadProduct();
    return () => controller.abort();
  }, [id, toast, user.token]);

  const handleSubmit = async (values) => {
    setIsSaving(true);
    setError("");

    try {
      await adminRequest(
        `/products/${encodeURIComponent(id)}`,
        user.token,
        {
          method: "PUT",
          body: createProductFormData(values),
        },
      );
      toast.success("Product details updated.");
      navigate("/admin/products");
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "The product could not be updated.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <section className="admin-panel admin-loading" role="status">
        <span className="admin-spinner" aria-hidden="true" />
        Loading product details…
      </section>
    );
  }

  if (!product) {
    return (
      <section className="admin-state" role="alert">
        <h2>Product unavailable</h2>
        <p>{error || "This product could not be found."}</p>
        <Link className="admin-button" to="/admin/products">
          Return to products
        </Link>
      </section>
    );
  }

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalog management</p>
          <h2>Edit product</h2>
          <p>Update listing details, pricing, stock, or its image.</p>
        </div>
        <Link className="admin-button-secondary" to="/admin/products">
          ← All products
        </Link>
      </header>

      <ProductForm
        error={error}
        initialValues={{
          name: product.name ?? "",
          description: product.description ?? "",
          price: String(product.price ?? ""),
          category: product.category ?? "",
          stock: String(product.stock ?? ""),
          image: product.imageUrl ?? "",
        }}
        isSaving={isSaving}
        key={product._id}
        onClearError={() => setError("")}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
      />
    </section>
  );
};

export default EditProduct;