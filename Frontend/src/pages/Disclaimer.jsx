import { Link } from "react-router-dom";
import "../App.css";

const notices = [
  {
    number: "01",
    title: "Product details",
    paragraphs: [
      "We do our best to present product descriptions and images clearly. Actual colors, appearance, or packaging may vary depending on your screen, the product, or the supplier.",
      "Please review the details on the product page and your order summary before completing a purchase.",
    ],
  },
  {
    number: "02",
    title: "Pricing and availability",
    paragraphs: [
      "Product prices and availability may change. The price and order details shown during checkout are the ones to review before you place your order.",
    ],
  },
  {
    number: "03",
    title: "Website information",
    paragraphs: [
      "The information on this website is provided for general shopping purposes. We work to keep it useful and up to date, but details may occasionally be incomplete or out of date.",
    ],
  },
  {
    number: "04",
    title: "Third-party websites",
    paragraphs: [
      "If ShopNest links to an external website, that site is operated independently. We are not responsible for its content, availability, or policies, so please review its terms and privacy information.",
    ],
  },
];

const Disclaimer = () => (
  <main className="disclaimer-page">
    <header className="disclaimer-hero">
      <p className="disclaimer-eyebrow">ShopNest information</p>
      <h1>Disclaimer</h1>
      <p>
        A few helpful notes about the information you see while shopping with
        us.
      </p>
    </header>

    <div className="disclaimer-content">
      <section
        className="disclaimer-notice"
        aria-labelledby="disclaimer-notice-title"
      >
        <span className="disclaimer-notice-icon" aria-hidden="true">
          i
        </span>
        <div>
          <h2 id="disclaimer-notice-title">Before you shop</h2>
          <p>
            Please use product pages and the checkout summary to confirm the
            latest details for your order. This notice is general information
            and does not limit any rights you may have under applicable law.
          </p>
        </div>
      </section>

      <section
        className="disclaimer-details"
        aria-labelledby="disclaimer-details-title"
      >
        <div className="disclaimer-section-heading">
          <p className="disclaimer-eyebrow">A little clarity</p>
          <h2 id="disclaimer-details-title">What to keep in mind</h2>
        </div>
        <div className="disclaimer-grid">
          {notices.map((notice) => (
            <article className="disclaimer-card" key={notice.number}>
              <span className="disclaimer-card-number">{notice.number}</span>
              <h3>{notice.title}</h3>
              {notice.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </article>
          ))}
        </div>
      </section>

      <footer className="disclaimer-footer">
        <p>Ready to find something you love?</p>
        <Link to="/">
          Continue to ShopNest <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </div>
  </main>
);

export default Disclaimer;