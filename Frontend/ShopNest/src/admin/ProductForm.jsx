import { useState } from "react";
import { Link } from "react-router-dom";

const emptyValues = {
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "",
  image: "",
};

const ProductForm = ({
  initialValues = emptyValues,
  isSaving,
  submitLabel,
  error,
  onSubmit,
  onClearError,
  onCancel = "/admin/products",
}) => {
  const [form, setForm] = useState(() => ({ ...emptyValues, ...initialValues }));
  const [imageFile, setImageFile] = useState(null);
  const [formError, setFormError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
    setFormError("");
    onClearError?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.name.trim() || !form.description.trim() || !form.category.trim()) {
      setFormError("Complete the product name, description, and category.");
      return;
    }
    if (!imageFile && !form.image.trim()) {
      setFormError("Add an image URL or choose an image file.");
      return;
    }

    await onSubmit({
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      image: form.image.trim(),
      imageFile,
    });
  };

  return (
    <form className="admin-panel admin-form" onSubmit={handleSubmit}>
      <div className="admin-form-grid">
        <label className="admin-field admin-field-wide">
          Product name
          <input
            autoComplete="off"
            className="admin-input"
            maxLength="160"
            name="name"
            onChange={handleChange}
            required
            value={form.name}
          />
        </label>

        <label className="admin-field admin-field-wide">
          Description
          <textarea
            className="admin-textarea"
            maxLength="3000"
            name="description"
            onChange={handleChange}
            required
            value={form.description}
          />
        </label>

        <label className="admin-field">
          Price (INR)
          <input
            className="admin-input"
            min="0.01"
            name="price"
            onChange={handleChange}
            required
            step="0.01"
            type="number"
            value={form.price}
          />
        </label>

        <label className="admin-field">
          Stock quantity
          <input
            className="admin-input"
            min="0"
            name="stock"
            onChange={handleChange}
            required
            step="1"
            type="number"
            value={form.stock}
          />
        </label>

        <label className="admin-field admin-field-wide">
          Category
          <input
            className="admin-input"
            maxLength="100"
            name="category"
            onChange={handleChange}
            required
            value={form.category}
          />
        </label>

        <label className="admin-field admin-field-wide">
          Image URL
          <input
            className="admin-input"
            name="image"
            onChange={handleChange}
            placeholder="https://example.com/product.jpg"
            required={!imageFile}
            type="url"
            value={form.image}
          />
          <span className="admin-field-hint">
            Use a public image URL or select a file below. A selected file takes
            precedence over the URL.
          </span>
        </label>

        <label className="admin-field admin-field-wide">
          Upload image
          <input
            accept="image/*"
            className="admin-file-input"
            onChange={(event) => {
              setImageFile(event.target.files?.[0] ?? null);
              setFormError("");
              onClearError?.();
            }}
            type="file"
          />
          {imageFile && (
            <span className="admin-field-hint">
              Selected file: {imageFile.name}
            </span>
          )}
        </label>
      </div>

      {(formError || error) && (
        <p className="admin-feedback" role="alert">
          {formError || error}
        </p>
      )}

      <div className="admin-form-actions">
        <button className="admin-button" disabled={isSaving} type="submit">
          {isSaving ? "Saving product…" : submitLabel}
        </button>
        <Link className="admin-button-secondary" to={onCancel}>
          Cancel
        </Link>
      </div>
    </form>
  );
};

export default ProductForm;
