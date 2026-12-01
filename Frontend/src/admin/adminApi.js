const API_URL = "http://localhost:5000/api";

export const adminRequest = async (path, token, options = {}) => {
  const headers = new Headers(options.headers || {});
  const isFormData = options.body instanceof FormData;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body !== undefined && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  let data;
  try {
    const responseText = await response.text();
    data = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error("The server returned an unreadable response.");
  }

  if (!response.ok) {
    throw new Error(
      typeof data?.message === "string"
        ? data.message
        : "The request could not be completed. Please try again.",
    );
  }

  return data;
};

export const createProductFormData = ({
  name,
  description,
  price,
  category,
  stock,
  image,
  imageFile,
}) => {
  const formData = new FormData();
  formData.append("name", name);
  formData.append("description", description);
  formData.append("price", price);
  formData.append("category", category);
  formData.append("stock", stock);
  if (image) {
    formData.append("image", image);
  }
  if (imageFile) {
    formData.append("imageUrl", imageFile);
  }
  return formData;
};
