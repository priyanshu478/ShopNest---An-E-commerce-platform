import { Link } from "react-router-dom";

const values = [
  {
    number: "01",
    title: "Thoughtful choices",
    description:
      "A useful, considered selection makes it easier to find something that fits your day.",
  },
  {
    number: "02",
    title: "A simpler experience",
    description:
      "From browsing to checkout, shopping should feel clear, convenient, and easy to enjoy.",
  },
  {
    number: "03",
    title: "People come first",
    description:
      "Every detail starts with the people on the other side of the screen and what they need.",
  },
];

const About = () => (
  <main className="about-page">
    <section className="about-hero" aria-labelledby="about-title">
      <div className="about-hero-content">
        <p className="about-eyebrow">A little about us</p>
        <h1 id="about-title">
          A better kind of
          <span> everyday shopping.</span>
        </h1>
        <p className="about-hero-copy">
          ShopNest brings the things you need and the finds you love together
          in one welcoming place.
        </p>
        <Link className="about-cta" to="/">
          Explore ShopNest
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div className="about-hero-art" aria-hidden="true">
        <div className="about-art-orbit about-art-orbit-one" />
        <div className="about-art-orbit about-art-orbit-two" />
        <div className="about-art-card">
          <span className="about-art-sparkle">✳</span>
          <span className="about-art-bag">
            <svg viewBox="0 0 96 96" fill="none">
              <path
                d="M22 35h52l-5 47H27l-5-47Z"
                fill="currentColor"
                opacity=".14"
              />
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
          <span className="about-art-label">A little something for you</span>
        </div>
        <span className="about-art-dot about-art-dot-one" />
        <span className="about-art-dot about-art-dot-two" />
      </div>
    </section>

    <section className="about-story" aria-labelledby="about-story-title">
      <div className="about-story-heading">
        <p className="about-eyebrow">The ShopNest story</p>
        <h2 id="about-story-title">Good finds. A smoother day.</h2>
      </div>
      <div className="about-story-copy">
        <p>
          We believe online shopping can feel personal, practical, and
          enjoyable all at once. ShopNest is here to make discovering everyday
          essentials and new favorites feel a little less like a chore.
        </p>
        <p>
          So we keep the experience simple, put care into what we offer, and
          make room for the small discoveries that make a day better. Whether
          you know exactly what you need or are just browsing, there’s a place
          for you here.
        </p>
      </div>
    </section>

    <section className="about-values" aria-labelledby="about-values-title">
      <div className="about-values-heading">
        <p className="about-eyebrow">What matters to us</p>
        <h2 id="about-values-title">The little things make the difference.</h2>
      </div>
      <div className="about-values-grid">
        {values.map((value) => (
          <article className="about-value-card" key={value.number}>
            <span className="about-value-number">{value.number}</span>
            <h3>{value.title}</h3>
            <p>{value.description}</p>
          </article>
        ))}
      </div>
    </section>

    <section className="about-bottom" aria-label="Shop at ShopNest">
      <div>
        <p className="about-eyebrow">Your next find is waiting</p>
        <h2>Make yourself at home.</h2>
      </div>
      <Link className="about-cta about-cta-light" to="/">
        Start exploring
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  </main>
);

export default About;
