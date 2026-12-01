import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/productCard.css";

const ProductCard = ({ product }) => {
  const productId = product._id ?? product.id;
  const rating = Math.min(5, Math.max(0, Number(product.rating) || 0));
  const reviewCount = Math.max(0, Number(product.numReviews) || 0);

  return (
    <div className="product-card">
      <div className="product-image-wrap">
        <img
          src={product.imageUrl}
          alt={product.name}
          className="product-image"
          loading="lazy"
        />
        {Number(product.stock) === 0 && (
          <span className="product-stock-badge">Out of stock</span>
        )}
      </div>
      <div className="product-info">
        {product.category && (
          <p className="product-category">{product.category}</p>
        )}
        <h3 className="product-name">{product.name}</h3>
        <div className="product-card-rating">
          <span
            aria-label={
              reviewCount
                ? `${rating.toFixed(1)} out of 5 from ${reviewCount} ${
                    reviewCount === 1 ? "review" : "reviews"
                  }`
                : "No reviews yet"
            }
            className="product-card-stars"
            role="img"
            style={{ "--rating-fill": `${(rating / 5) * 100}%` }}
          >
            <span aria-hidden="true">★★★★★</span>
          </span>
          <span className="product-rating-number">
            {reviewCount ? rating.toFixed(1) : "Unrated"}
          </span>
          <span className="product-review-count">
            {reviewCount
              ? `(${reviewCount} ${reviewCount === 1 ? "review" : "reviews"})`
              : "No reviews"}
          </span>
        </div>
        <p className="product-price">{formatCurrency(product.price)}</p>
        <Link to={`/product/${productId}`}>View Details</Link>
      </div>
    </div>
  );
};

export default ProductCard;
