import { Link } from "react-router-dom";

const returnSteps = [
  {
    number: "01",
    title: "Email ShopNest support",
    description:
      "Include your order number, the product’s condition, and clear photos of the item.",
  },
  {
    number: "02",
    title: "Get return instructions",
    description:
      "Our team will review your request and share the next steps for sending the item back.",
  },
  {
    number: "03",
    title: "Item inspection",
    description:
      "Once the returned item is received, its condition will be checked before the refund is approved.",
  },
];

const ReturnPolicy = () => (
  <main className="return-policy-page">
    <header className="return-policy-hero">
      <p className="return-policy-eyebrow">Here to help</p>
      <h1>Returns, made clear.</h1>
      <p>
        If something isn’t quite right, here’s what to know about requesting a
        return at ShopNest.
      </p>
    </header>

    <div className="return-policy-content">
      <section
        className="return-policy-summary"
        aria-label="Return policy highlights"
      >
        <article className="return-policy-highlight">
          <span className="return-policy-highlight-icon" aria-hidden="true">
            7
          </span>
          <div>
            <h2>7-day return window</h2>
            <p>Request a return within 7 days of delivery.</p>
          </div>
        </article>
        <article className="return-policy-highlight">
          <span className="return-policy-highlight-icon" aria-hidden="true">
            ✓
          </span>
          <div>
            <h2>Keep it sealed</h2>
            <p>Items must be sealed, undamaged, and in proper condition.</p>
          </div>
        </article>
        <article className="return-policy-highlight">
          <span className="return-policy-highlight-icon" aria-hidden="true">
            ↩
          </span>
          <div>
            <h2>Shipping covered</h2>
            <p>Return shipping costs are covered by the product owner.</p>
          </div>
        </article>
      </section>

      <section
        className="return-policy-steps"
        aria-labelledby="return-policy-steps-title"
      >
        <div className="return-policy-section-heading">
          <p className="return-policy-eyebrow">The process</p>
          <h2 id="return-policy-steps-title">How to request a return</h2>
        </div>
        <div className="return-policy-step-grid">
          {returnSteps.map((step) => (
            <article className="return-policy-step" key={step.number}>
              <span className="return-policy-step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="return-policy-refund"
        aria-labelledby="return-policy-refund-title"
      >
        <div className="return-policy-refund-mark" aria-hidden="true">
          ↗
        </div>
        <div>
          <p className="return-policy-eyebrow">After approval</p>
          <h2 id="return-policy-refund-title">Your refund</h2>
          <p>
            Approved refunds are sent to the original payment method within
            5–7 business days after the returned item has been inspected. Your
            bank or payment provider may take additional time to show the
            funds.
          </p>
        </div>
      </section>

      <footer className="return-policy-footer">
        <div>
          <h2>Need help with a return?</h2>
          <p>
            Email ShopNest support with your order number, the product’s
            condition, and photos of the item.
          </p>
        </div>
        <Link to="/">Back to shopping <span aria-hidden="true">→</span></Link>
      </footer>
    </div>
  </main>
);

export default ReturnPolicy;  