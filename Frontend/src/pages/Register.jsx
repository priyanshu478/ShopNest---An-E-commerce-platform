import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import BackButton from "../components/BackButton";
import { useToast } from "../context/toastContext";

const initialForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const Register = () => {
  const location = useLocation();
  const routeEmail =
    typeof location.state?.email === "string" ? location.state.email : "";
  const initialEmail =
    routeEmail || sessionStorage.getItem("shopnestVerificationEmail") || "";
  const startsWithVerification =
    (location.state?.verificationRequired === true || Boolean(initialEmail)) &&
    initialEmail.length > 0;
  const [form, setForm] = useState(initialForm);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [stage, setStage] = useState(startsWithVerification ? "verify" : "register");
  const [verificationEmail, setVerificationEmail] = useState(initialEmail);
  const [verificationCode, setVerificationCode] = useState("");
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const toast = useToast();

  useEffect(() => {
    if (startsWithVerification && routeEmail) {
      sessionStorage.setItem("shopnestVerificationEmail", routeEmail);
    }
  }, [routeEmail, startsWithVerification]);

  const setPendingVerificationEmail = (email) => {
    sessionStorage.setItem("shopnestVerificationEmail", email);
    setVerificationEmail(email);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((currentForm) => ({ ...currentForm, [name]: value }));
    setFormError("");
    setSuccessMessage("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!form.name.trim()) {
      setFormError("Please enter your name.");
      return;
    }

    const emailInput = event.currentTarget.elements.namedItem("email");
    if (
      !(emailInput instanceof HTMLInputElement) ||
      !emailInput.validity.valid
    ) {
      setFormError("Please enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setFormError("Your password must be at least 8 characters long.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setFormError("Your passwords don’t match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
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
        throw new Error(
          typeof responseData.message === "string"
            ? responseData.message
            : "We couldn’t create your account. Please try again.",
        );
      }

      if (typeof responseData.email !== "string" || !responseData.email) {
        throw new Error(
          typeof responseData.message === "string"
            ? responseData.message
            : "The server didn’t confirm your verification email. Please try again.",
        );
      }

      setPendingVerificationEmail(responseData.email);
      setVerificationCode("");
      setStage("verify");
      setSuccessMessage(
        typeof responseData.message === "string"
          ? responseData.message
          : "Enter the verification code sent to your email.",
      );
      setForm(initialForm);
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

  const handleVerify = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!/^\d{6}$/.test(verificationCode)) {
      setFormError("Enter the 6-digit code sent to your email.");
      return;
    }

    setIsVerifying(true);
    try {
      const response = await fetch("http://localhost:5000/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: verificationEmail.trim().toLowerCase(),
          otp: verificationCode,
        }),
      });
      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof responseData.message === "string"
            ? responseData.message
            : "We couldn’t verify your email. Please try again.",
        );
      }

      setStage("complete");
      sessionStorage.removeItem("shopnestVerificationEmail");
      setSuccessMessage("Your email is verified. You can now sign in to ShopNest.");
      toast.success("Your email has been verified.");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "We couldn’t reach ShopNest. Please try again.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    setFormError("");
    setSuccessMessage("");
    setIsResending(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/resend-verification",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: verificationEmail.trim().toLowerCase() }),
        },
      );
      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof responseData.message === "string"
            ? responseData.message
            : "We couldn’t resend the code. Please try again.",
        );
      }

      setSuccessMessage(
        typeof responseData.message === "string"
          ? responseData.message
          : "If your account needs verification, a new code is on its way.",
      );
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "We couldn’t reach ShopNest. Please try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  const passwordsDoNotMatch =
    form.confirmPassword.length > 0 &&
    form.password !== form.confirmPassword;

  return (
    <main className="register-page">
      <section className="register-panel" aria-labelledby="register-title">
        <div className="register-intro">
          <Link className="register-brand" to="/" aria-label="ShopNest home">
            <span className="register-brand-mark" aria-hidden="true">
              S
            </span>
            <span>ShopNest</span>
          </Link>
          <p className="register-eyebrow">Make room for good finds</p>
          <h1 id="register-title">
            Your next favorite thing is just around the corner.
          </h1>
          <p className="register-intro-copy">
            Create an account and make yourself at home at ShopNest.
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
              <span>Something good is waiting</span>
            </span>
          </div>
        </div>

        <div className="register-form-wrap">
          <BackButton fallbackTo="/" />
          <div className="register-form-heading">
            <p className="register-eyebrow">
              {stage === "verify" ? "One quick security step" : "Join the nest"}
            </p>
            <h2>
              {stage === "verify"
                ? "Verify your email"
                : stage === "complete"
                  ? "Your account is ready"
                  : "Create your account"}
            </h2>
            <p>
              {stage === "verify"
                ? "Enter the code we sent to finish creating your account."
                : stage === "complete"
                  ? "Sign in to start exploring ShopNest."
                  : "It only takes a moment to get started."}
            </p>
          </div>

          {stage === "complete" ? (
            <div className="register-success" role="status">
              <span className="register-success-icon" aria-hidden="true">
                ✓
              </span>
              <h3>Email verified</h3>
              <p>{successMessage}</p>
              <Link
                className="register-submit"
                state={{ email: verificationEmail }}
                to="/login"
              >
                Sign in to ShopNest
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : stage === "verify" ? (
            <form className="register-form" onSubmit={handleVerify} noValidate>
              <div className="register-field">
                <label htmlFor="verification-email">Email address</label>
                <input
                  autoComplete="email"
                  id="verification-email"
                  readOnly
                  type="email"
                  value={verificationEmail}
                />
              </div>
              <div className="register-field">
                <label htmlFor="verification-code">6-digit verification code</label>
                <input
                  autoComplete="one-time-code"
                  autoFocus
                  id="verification-code"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(event) => {
                    setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                    setFormError("");
                  }}
                  pattern="[0-9]{6}"
                  placeholder="Enter your code"
                  required
                  type="text"
                  value={verificationCode}
                />
              </div>
              {successMessage && (
                <p className="register-feedback register-feedback-success" role="status">
                  {successMessage}
                </p>
              )}
              {formError && (
                <p className="register-feedback register-feedback-error" role="alert">
                  {formError}
                </p>
              )}
              <button className="register-submit" disabled={isVerifying} type="submit">
                {isVerifying ? "Verifying…" : "Verify email"}
                {!isVerifying && <span aria-hidden="true">→</span>}
              </button>
              <button
                className="register-secondary-action"
                disabled={isResending}
                onClick={handleResend}
                type="button"
              >
                {isResending ? "Requesting a new code…" : "Resend verification code"}
              </button>
              <p className="register-form-note">
                Codes expire after 10 minutes. Check your spam folder if the email
                isn’t in your inbox.
              </p>
            </form>
          ) : (
            <form className="register-form" onSubmit={handleSubmit} noValidate>
              <div className="register-field">
                <label htmlFor="register-name">Full name</label>
                <input
                  autoComplete="name"
                  id="register-name"
                  name="name"
                  onChange={handleChange}
                  placeholder="Your name"
                  required
                  value={form.name}
                />
              </div>

              <div className="register-field">
                <label htmlFor="register-email">Email address</label>
                <input
                  autoComplete="email"
                  id="register-email"
                  name="email"
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={form.email}
                />
              </div>

              <div className="register-field">
                <label htmlFor="register-password">Password</label>
                <input
                  autoComplete="new-password"
                  id="register-password"
                  minLength={8}
                  name="password"
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  required
                  type={isPasswordVisible ? "text" : "password"}
                  value={form.password}
                />
              </div>

              <div className="register-field">
                <div className="register-label-row">
                  <label htmlFor="register-confirm-password">
                    Confirm password
                  </label>
                  <button
                    aria-pressed={isPasswordVisible}
                    className="register-password-toggle"
                    onClick={() =>
                      setIsPasswordVisible((isVisible) => !isVisible)
                    }
                    type="button"
                  >
                    {isPasswordVisible ? "Hide passwords" : "Show passwords"}
                  </button>
                </div>
                <input
                  aria-invalid={passwordsDoNotMatch}
                  autoComplete="new-password"
                  id="register-confirm-password"
                  name="confirmPassword"
                  onChange={handleChange}
                  placeholder="Enter your password again"
                  required
                  type={isPasswordVisible ? "text" : "password"}
                  value={form.confirmPassword}
                />
                {passwordsDoNotMatch && (
                  <span className="register-field-hint" role="status">
                    Passwords don’t match yet.
                  </span>
                )}
              </div>

              {formError && (
                <p className="register-feedback register-feedback-error" role="alert">
                  {formError}
                </p>
              )}

              <button
                className="register-submit"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Creating your account…" : "Create account"}
                {!isSubmitting && <span aria-hidden="true">→</span>}
              </button>
              <p className="register-form-note">
                By creating an account, you agree to shop responsibly and keep
                your sign-in details secure.
              </p>
            </form>
          )}
          {stage === "verify" ? (
            <p className="login-register-link">
              Already verified? <Link to="/login">Sign in</Link>
            </p>
          ) : stage === "complete" ? null : (
            <p className="login-register-link">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
};

export default Register;
