import { useContext, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ProductForm from "./ProductForm";
import { adminRequest, createProductFormData } from "./adminApi";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";

const AddProduct = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (values) => {
    setIsSaving(true);
    setError("");

    try {
      await adminRequest("/products", user.token, {
        method: "POST",
        body: createProductFormData(values),
      });
      toast.success("Product added to your catalog.");
      navigate("/admin/products");
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "The product could not be created.";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Catalog management</p>
          <h2>Add product</h2>
          <p>Enter product details and choose an image for your storefront.</p>
        </div>
        <Link className="admin-button-secondary" to="/admin/products">
          ← All products
        </Link>
      </header>

      <ProductForm
        error={error}
        isSaving={isSaving}
        onClearError={() => setError("")}
        onSubmit={handleSubmit}
        submitLabel="Create product"
      />
    </section>
  );
};

export default AddProduct;