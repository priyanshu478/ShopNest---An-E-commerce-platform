import { createContext, useState } from "react";

const getStoredUser = () => {
  const storedUser = localStorage.getItem("user");
  if (!storedUser) {
    return null;
  }

  try {
    const userData = JSON.parse(storedUser);
    if (
      userData &&
      typeof userData === "object" &&
      typeof userData.token === "string"
    ) {
      return userData;
    }

    console.error("Saved user data is invalid. Signing out.");
  } catch (error) {
    console.error("Could not read saved user data. Signing out.", error);
  }

  localStorage.removeItem("user");
  return null;
};

export const AuthContext = createContext(null);
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};