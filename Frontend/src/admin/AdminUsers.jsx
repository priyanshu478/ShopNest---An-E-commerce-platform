import { useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { adminRequest } from "./adminApi";

const formatDate = (value) => {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? "—"
    : new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(timestamp);
};

const AdminUsers = () => {
  const { user } = useContext(AuthContext);
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const loadUsers = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await adminRequest("/auth/users", user.token, {
          signal: controller.signal,
        });
        if (!Array.isArray(data)) {
          throw new Error("The user service returned an invalid customer list.");
        }
        setUsers(data);
      } catch (loadError) {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          loadError instanceof Error
            ? loadError.message
            : "Customers could not be loaded.";
        setError(message);
        toast.error(message);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    loadUsers();
    return () => controller.abort();
  }, [reloadCount, toast, user.token]);

  const visibleUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return [...users]
      .filter((account) =>
        `${account.name ?? ""} ${account.email ?? ""} ${account.role ?? ""}`
          .toLowerCase()
          .includes(normalizedSearch),
      )
      .sort(
        (first, second) =>
          Date.parse(second.createdAt) - Date.parse(first.createdAt),
      );
  }, [search, users]);

  return (
    <section className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">People</p>
          <h2>User accounts</h2>
          <p>View customer and administrator accounts and registration dates.</p>
        </div>
        <button
          className="admin-button-secondary"
          disabled={isLoading}
          onClick={() => setReloadCount((count) => count + 1)}
          type="button"
        >
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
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

      <section className="admin-panel" aria-label="ShopNest customer accounts">
        <div className="admin-toolbar">
          <input
            aria-label="Search customers"
            className="admin-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email, or role"
            type="search"
            value={search}
          />
          <span className="admin-field-hint">
            {visibleUsers.length} of {users.length} accounts
          </span>
        </div>

        {isLoading ? (
          <div className="admin-loading" role="status">
            <span className="admin-spinner" aria-hidden="true" />
            Loading customer accounts…
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="admin-state">
            <h3>{users.length ? "No matching accounts." : "No customer accounts yet."}</h3>
            <p>
              {users.length
                ? "Try another search term."
                : "Registered ShopNest users will appear here."}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Verified</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map((account) => (
                  <tr key={account._id}>
                    <td>
                      <span className="admin-table-primary">
                        {account.name || "Unnamed account"}
                      </span>
                    </td>
                    <td>{account.email || "—"}</td>
                    <td>
                      <span
                        className={`admin-role-badge ${
                          account.role === "admin" ? "is-admin" : ""
                        }`}
                      >
                        {account.role === "admin" ? "Administrator" : "Customer"}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`admin-verification ${
                          account.verified ? "is-verified" : "is-unverified"
                        }`}
                      >
                        {account.verified ? "Verified" : "Unverified"}
                      </span>
                    </td>
                    <td>{formatDate(account.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
};

export default AdminUsers;