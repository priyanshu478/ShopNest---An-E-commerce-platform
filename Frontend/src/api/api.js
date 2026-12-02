const apiOrigin = import.meta.env.VITE_API_URL;

if (!apiOrigin) {
  throw new Error("VITE_API_URL must be configured for the frontend.");
}

export const API_URL = `${apiOrigin.replace(/\/+$/, "")}/api`;
