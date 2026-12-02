import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { API_URL } from "../api/api";
import BackButton from "../components/BackButton";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const { login } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const emailInput = event.currentTarget.elements.namedItem("email");
    if (
      !(emailInput instanceof HTMLInputElement) ||
      !emailInput.validity.valid
    ) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (!form.password) {
      setFormError("Please enter your password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      let responseData;
      try {
        responseData = await response.json();
      } catch {
        throw new Error("The server returned an unreadable response. Please try again.");
      }

      if (
        !responseData ||
        typeof responseData !== "object" ||
        Array.isArray(responseData)
      ) {
        throw new Error("The server returned an unexpected response. Please try again.");
      }

      if (!response.ok) {
        if (responseData.code === "EMAIL_NOT_VERIFIED") {
          navigate("/register", {
            replace: true,
            state: {
              email: form.email.trim().toLowerCase(),
              verificationRequired: true,
            },
          });
          return;
        }
        throw new Error(
          typeof responseData.message === "string"
            ? responseData.message
            : "We couldn’t sign you in. Check your details and try again.",
        );
      }

      if (typeof responseData.token !== "string" || !responseData.token) {
        throw new Error("The server didn’t confirm your sign-in. Please try again.");
      }

      login(responseData);
      toast.success(
        typeof responseData.name === "string" && responseData.name
          ? `Welcome back, ${responseData.name}!`
          : "You’re signed in.",
      );
      const requestedPath = location.state?.from;
      const isProductReturnPath =
        typeof requestedPath === "string" &&
        /^\/product\/[a-f\d]{24}$/i.test(requestedPath);
      const returnPath =
        ["/checkout", "/profile"].includes(requestedPath) ||
        (typeof requestedPath === "string" &&
          /^\/admin(?:\/|$)/.test(requestedPath)) ||
        isProductReturnPath
          ? requestedPath
          : "/";
      navigate(returnPath, { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We couldn’t reach ShopNest. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="register-page login-page">
      <section className="register-panel" aria-labelledby="login-title">
        <div className="register-intro login-intro">
          <Link className="register-brand" to="/" aria-label="ShopNest home">
            <span className="register-brand-mark" aria-hidden="true">
              S
            </span>
            <span>ShopNest</span>
          </Link>
          <p className="register-eyebrow">Good to see you again</p>
          <h1 id="login-title">Welcome back to ShopNest.</h1>
          <p className="register-intro-copy">
            Sign in and pick up where you left off. Your next great find is
            waiting.
          </p>
          <div className="register-decoration" aria-hidden="true">
            <span className="register-decoration-circle" />
            <span className="register-decoration-star">✳</span>
            <span className="register-decoration-card">
              <span className="register-decoration-bag">
                <svg viewBox="0 0 96 96" fill="none">
                  <path
                    d="M22 35h52l-5 47H27l-5-47Z"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M35 37v-8a13 13 0 0 1 26 0v8"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M40 55c3 4 13 4 16 0"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span>Good to have you back</span>
            </span>
          </div>
        </div>

        <div className="register-form-wrap">
          <BackButton fallbackTo="/" />
          <div className="register-form-heading">
            <p className="register-eyebrow">Welcome back</p>
            <h2>Sign in to your account</h2>
            <p>Enter the email and password you registered with.</p>
          </div>

          <form className="register-form" onSubmit={handleSubmit} noValidate>
            <div className="register-field">
              <label htmlFor="login-email">Email address</label>
              <input
                autoComplete="username"
                id="login-email"
                name="email"
                onChange={handleChange}
                placeholder="you@example.com"
                required
                type="email"
                value={form.email}
              />
            </div>

            <div className="register-field">
              <div className="register-label-row">
                <label htmlFor="login-password">Password</label>
                <button
                  aria-pressed={isPasswordVisible}
                  className="register-password-toggle"
                  onClick={() =>
                    setIsPasswordVisible((isVisible) => !isVisible)
                  }
                  type="button"
                >
                  {isPasswordVisible ? "Hide password" : "Show password"}
                </button>
              </div>
              <input
                autoComplete="current-password"
                id="login-password"
                name="password"
                onChange={handleChange}
                placeholder="Enter your password"
                required
                type={isPasswordVisible ? "text" : "password"}
                value={form.password}
              />
            </div>

            {formError && (
              <p
                className="register-feedback register-feedback-error"
                role="alert"
              >
                {formError}
              </p>
            )}

            <button
              className="register-submit"
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? "Signing you in…" : "Sign in"}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="login-register-link">
            New to ShopNest? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>
    </main>
  );
};

export default Login;