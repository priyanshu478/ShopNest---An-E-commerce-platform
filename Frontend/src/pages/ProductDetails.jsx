import { useContext, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useParams } from "react-router-dom";
import { API_URL } from "../api/api";
import BackButton from "../components/BackButton";
import { AuthContext } from "../context/AuthContext";
import { useToast } from "../context/toastContext";
import { addToCart } from "../redux/cartSlice";
import { formatCurrency } from "../utils/formatCurrency";
import "../styles/productDetails.css";

const ProductDetails = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const toast = useToast();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const [resource, setResource] = useState({
    id: null,
    product: null,
    error: "",
  });
  const [quantity, setQuantity] = useState("1");
  const [reviewResource, setReviewResource] = useState({
    productId: null,
    reviews: [],
    eligible: null,
    review: null,
    loading: false,
    error: "",
  });
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);
  const [reviewReloadCount, setReviewReloadCount] = useState(0);

  useEffect(() => {
    if (!id) {
      return;
    }

    const controller = new AbortController();
    const loadProduct = async () => {
      try {
        const response = await fetch(
          `${API_URL}/products/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "We couldn’t find that product."
              : "Product details couldn’t be loaded. Please try again.",
          );
        }

        const product = await response.json();
        if (
          !product ||
          typeof product !== "object" ||
          Array.isArray(product)
        ) {
          throw new Error("The product service returned unexpected data.");
        }

        setResource({ id, product, error: "" });
        setQuantity("1");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : "Product details couldn’t be loaded. Please try again.";
        setResource({ id, product: null, error: message });
        toast.error(message);
      }
    };

    loadProduct();
    return () => controller.abort();
  }, [id, toast]);

  const isCurrentProduct = resource.id === id;
  const product = isCurrentProduct ? resource.product : null;
  const loadError = isCurrentProduct ? resource.error : "";
  const loading = !isCurrentProduct;

  const productId = product ? product._id ?? product.id : null;
  const normalizedProductId = productId ? String(productId) : null;
  const currentReviewResource =
    reviewResource.productId === normalizedProductId
      ? reviewResource
      : {
          productId: normalizedProductId,
          reviews: [],
          eligible: null,
          review: null,
          loading: Boolean(normalizedProductId),
          error: "",
        };

  useEffect(() => {
    if (!normalizedProductId) {
      return;
    }

    const controller = new AbortController();
    const loadReviews = async () => {
      setReviewResource({
        productId: normalizedProductId,
        reviews: [],
        eligible: null,
        review: null,
        loading: true,
        error: "",
      });

      try {
        const reviewsResponse = await fetch(
          `${API_URL}/products/${encodeURIComponent(
            normalizedProductId,
          )}/reviews`,
          { signal: controller.signal },
        );
        const reviewsData = await reviewsResponse.json();
        if (!reviewsResponse.ok) {
          throw new Error(
            reviewsData.message || "Product reviews could not be loaded.",
          );
        }
        if (!reviewsData || !Array.isArray(reviewsData.reviews)) {
          throw new Error("The review service returned unexpected data.");
        }

        let eligibilityData = null;
        if (user?.token) {
          const eligibilityResponse = await fetch(
            `${API_URL}/products/${encodeURIComponent(
              normalizedProductId,
            )}/reviews/mine`,
            {
              headers: { Authorization: `Bearer ${user.token}` },
              signal: controller.signal,
            },
          );
          eligibilityData = await eligibilityResponse.json();
          if (!eligibilityResponse.ok) {
            throw new Error(
              eligibilityData.message ||
                "Review eligibility could not be checked.",
            );
          }
          if (
            !eligibilityData ||
            typeof eligibilityData.eligible !== "boolean" ||
            (eligibilityData.review !== null &&
              typeof eligibilityData.review !== "object")
          ) {
            throw new Error("The review service returned unexpected data.");
          }
        }

        const review = eligibilityData?.review ?? null;
        setReviewResource({
          productId: normalizedProductId,
          reviews: reviewsData.reviews,
          eligible: eligibilityData?.eligible ?? null,
          review,
          loading: false,
          error: "",
        });
        setReviewRating(review?.rating ?? 0);
        setReviewComment(review?.comment ?? "");
      } catch (reviewError) {
        if (controller.signal.aborted) {
          return;
        }

        const message =
          reviewError instanceof Error
            ? reviewError.message
            : "Product reviews could not be loaded.";
        setReviewResource({
          productId: normalizedProductId,
          reviews: [],
          eligible: null,
          review: null,
          loading: false,
          error: message,
        });
        toast.error(message);
      }
    };

    loadReviews();
    return () => controller.abort();
  }, [normalizedProductId, reviewReloadCount, toast, user?.token]);

  const cartItem = productId
    ? cartItems.find(
        (item) => String(item.id ?? item._id) === String(productId),
      )
    : null;
  const currentCartQuantity = Number(cartItem?.cartQuantity) || 0;
  const stock = product ? Number(product.stock) : 0;
  const availableQuantity = Number.isFinite(stock)
    ? Math.max(0, stock - currentCartQuantity)
    : 0;

  const handleAddToCart = () => {
    const requestedQuantity = Number(quantity);
    if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1) {
      toast.error("Choose a quantity of at least 1.");
      return;
    }

    if (!productId) {
      toast.error("This product can’t be added to your cart.");
      return;
    }

    if (requestedQuantity > availableQuantity) {
      toast.error(
        availableQuantity > 0
          ? `Only ${availableQuantity} more ${
              availableQuantity === 1 ? "item is" : "items are"
            } available.`
          : "No more units of this product are available.",
      );
      return;
    }

    dispatch(
      addToCart({
        ...product,
        id: String(productId),
        quantity: requestedQuantity,
      }),
    );
    toast.success(
      `${requestedQuantity} ${
        requestedQuantity === 1 ? "item" : "items"
      } added to your cart.`,
    );
    setQuantity("1");
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    if (!user?.token) {
      toast.error("Sign in to leave a product review.");
      return;
    }
    if (!Number.isInteger(reviewRating) || reviewRating < 1 || reviewRating > 5) {
      toast.error("Choose a star rating from 1 to 5.");
      return;
    }

    const comment = reviewComment.trim();
    if (!comment || comment.length > 1000) {
      toast.error("Write a review between 1 and 1000 characters.");
      return;
    }

    setIsReviewSubmitting(true);
    try {
      const response = await fetch(
        `${API_URL}/products/${encodeURIComponent(
          normalizedProductId,
        )}/reviews`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${user.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ rating: reviewRating, comment }),
        },
      );
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("The review service returned an unreadable response.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Your review could not be saved.");
      }
      if (
        !data ||
        !data.review ||
        !Number.isFinite(data.rating) ||
        !Number.isSafeInteger(data.numReviews)
      ) {
        throw new Error("The review service returned unexpected data.");
      }

      setResource((currentResource) =>
        currentResource.id === id && currentResource.product
          ? {
              ...currentResource,
              product: {
                ...currentResource.product,
                rating: data.rating,
                numReviews: data.numReviews,
              },
            }
          : currentResource,
      );
      setReviewResource((currentResource) =>
        currentResource.productId === normalizedProductId
          ? {
              ...currentResource,
              review: data.review,
              reviews: [
                data.review,
                ...currentResource.reviews.filter(
                  (review) => String(review._id) !== String(data.review._id),
                ),
              ],
            }
          : currentResource,
      );
      toast.success("Your review has been saved.");
    } catch (reviewError) {
      toast.error(
        reviewError instanceof Error
          ? reviewError.message
          : "Your review could not be saved.",
      );
    } finally {
      setIsReviewSubmitting(false);
    }
  };

  const productRating = Math.min(5, Math.max(0, Number(product?.rating) || 0));
  const productReviewCount = Math.max(
    0,
    Number(product?.numReviews) || 0,
  );

  if (loading) {
    return (
      <main className="product-details-page">
        <div className="product-details-container">
          <BackButton fallbackTo="/shop" label="Back to shop" />
        </div>
        <p className="product-details-state" role="status">
          Loading product…
        </p>
      </main>
    );
  }

  if (loadError || !product) {
    return (
      <main className="product-details-page">
        <section className="product-details-state product-details-error">
          <BackButton fallbackTo="/shop" label="Back to shop" />
          <h1>Product unavailable</h1>
          <p>{loadError || "We couldn’t find that product."}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="product-details-page">
      <div className="product-details-container">
        <BackButton fallbackTo="/shop" label="Back to shop" />
        <nav className="product-details-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>{product.category}</span>
        </nav>

        <section className="product-details-layout">
          <div className="product-details-image-wrap">
            <img
              className="product-details-image"
              src={product.imageUrl}
              alt={product.name}
            />
          </div>

          <div className="product-details-info">
            <p className="product-details-category">{product.category}</p>
            <h1>{product.name}</h1>
            <p className="product-details-price">
              {formatCurrency(product.price)}
            </p>
            <div className="product-details-rating-summary">
              <span
                aria-label={
                  productReviewCount
                    ? `${productRating.toFixed(1)} out of 5 stars`
                    : "No ratings yet"
                }
                className="product-details-rating-stars"
                role="img"
                style={{ "--rating-fill": `${(productRating / 5) * 100}%` }}
              >
                <span aria-hidden="true">★★★★★</span>
              </span>
              <strong>
                {productReviewCount ? productRating.toFixed(1) : "No rating yet"}
              </strong>
              <span>
                {productReviewCount
                  ? `(${productReviewCount} ${
                      productReviewCount === 1 ? "review" : "reviews"
                    })`
                  : "Be the first to review"}
              </span>
              {productReviewCount > 0 && (
                <a href="#product-reviews">Read reviews</a>
              )}
            </div>
            <p className="product-details-description">{product.description}</p>

            <p
              className={`product-details-stock ${
                availableQuantity > 0 ? "is-available" : "is-unavailable"
              }`}
              role="status"
            >
              <span aria-hidden="true">
                {availableQuantity > 0 ? "✓" : "!"}
              </span>
              {availableQuantity > 0
                ? `${availableQuantity} available`
                : currentCartQuantity > 0
                  ? "All available units are in your cart"
                  : "Currently out of stock"}
            </p>

            <div className="product-details-purchase">
              <div className="product-details-quantity">
                <label htmlFor="product-quantity">Quantity</label>
                <input
                  disabled={availableQuantity < 1}
                  id="product-quantity"
                  max={Math.max(availableQuantity, 1)}
                  min="1"
                  onChange={(event) => setQuantity(event.target.value)}
                  step="1"
                  type="number"
                  value={quantity}
                />
              </div>
              <button
                className="product-details-add-button"
                disabled={availableQuantity < 1}
                onClick={handleAddToCart}
                type="button"
              >
                {availableQuantity > 0 ? "Add to cart" : "Out of stock"}
              </button>
            </div>

            <p className="product-details-cart-note">
              Your cart is saved on this device while you shop.
            </p>
          </div>
        </section>

        <section
          aria-labelledby="product-reviews-title"
          className="product-review-section"
          id="product-reviews"
        >
          <div className="product-review-heading">
            <div>
              <p className="product-review-eyebrow">From verified shoppers</p>
              <h2 id="product-reviews-title">Customer reviews</h2>
            </div>
            <div
              className={`product-review-overview ${
                productReviewCount ? "is-rated" : "is-unrated"
              }`}
            >
              <span
                aria-label={
                  productReviewCount
                    ? `${productRating.toFixed(1)} out of 5 stars`
                    : "No ratings yet"
                }
                className="product-details-rating-stars"
                role="img"
                style={{ "--rating-fill": `${(productRating / 5) * 100}%` }}
              >
                <span aria-hidden="true">★★★★★</span>
              </span>
              <strong>
                {productReviewCount ? productRating.toFixed(1) : "—"}
              </strong>
              <span className="product-review-overview-label">
                {productReviewCount
                  ? `${productReviewCount} ${
                      productReviewCount === 1 ? "review" : "reviews"
                    }`
                  : "No ratings yet"}
              </span>
            </div>
          </div>

          {currentReviewResource.error && (
            <div className="product-review-error" role="alert">
              <span>{currentReviewResource.error}</span>
              <button
                onClick={() => setReviewReloadCount((count) => count + 1)}
                type="button"
              >
                Try again
              </button>
            </div>
          )}

          <div className="product-review-layout">
            <div className="product-review-form-card">
              {currentReviewResource.loading ? (
                <p className="product-review-loading" role="status">
                  Checking reviews…
                </p>
              ) : !user ? (
                <div className="product-review-signin">
                  <h3>Have you tried this product?</h3>
                  <p>Sign in to share a review after your order is delivered.</p>
                  <Link
                    state={{ from: location.pathname }}
                    to="/login"
                  >
                    Sign in to review <span aria-hidden="true">→</span>
                  </Link>
                </div>
              ) : currentReviewResource.eligible ? (
                <form
                  className="product-review-form"
                  onSubmit={handleReviewSubmit}
                >
                  <div>
                    <h3>
                      {currentReviewResource.review
                        ? "Update your review"
                        : "Share your experience"}
                    </h3>
                    <p>Your review helps other shoppers make a confident choice.</p>
                  </div>
                  <fieldset
                    className={`product-review-rating-field ${
                      reviewRating ? "is-rated" : "is-unrated"
                    }`}
                  >
                    <legend>Your rating</legend>
                    <div
                      aria-label="Choose a star rating"
                      className="product-review-star-picker"
                      role="group"
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                          aria-pressed={reviewRating === star}
                          className={
                            reviewRating >= star
                              ? "product-review-star is-selected"
                              : "product-review-star"
                          }
                          key={star}
                          onClick={() => setReviewRating(star)}
                          type="button"
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <p
                      aria-live="polite"
                      className="product-review-rating-caption"
                      role="status"
                    >
                      {reviewRating
                        ? `${reviewRating} out of 5 stars`
                        : "Choose a star rating"}
                    </p>
                  </fieldset>
                  <label
                    className="product-review-comment-label"
                    htmlFor="product-review-comment"
                  >
                    Your review
                  </label>
                  <textarea
                    id="product-review-comment"
                    maxLength={1000}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="What did you like about it?"
                    required
                    rows={4}
                    value={reviewComment}
                  />
                  <div className="product-review-form-footer">
                    <span>{reviewComment.length}/1000 characters</span>
                    <button
                      className="product-review-submit"
                      disabled={isReviewSubmitting}
                      type="submit"
                    >
                      {isReviewSubmitting
                        ? "Saving review…"
                        : currentReviewResource.review
                          ? "Update review"
                          : "Submit review"}
                    </button>
                  </div>
                </form>
              ) : currentReviewResource.eligible === false ? (
                <div className="product-review-signin">
                  <h3>Reviews from verified shoppers</h3>
                  <p>
                    You can review this product once an order containing it is
                    marked delivered.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="product-review-list" aria-live="polite">
              {currentReviewResource.loading ? (
                <p className="product-review-loading" role="status">
                  Loading customer reviews…
                </p>
              ) : currentReviewResource.reviews.length > 0 ? (
                currentReviewResource.reviews.map((review) => {
                  const rating = Number(review.rating) || 0;
                  const reviewDate = review.updatedAt || review.createdAt;
                  return (
                    <article
                      className="product-review-card"
                      key={review._id}
                    >
                      <div className="product-review-card-heading">
                        <strong>{review.user?.name || "Shopper"}</strong>
                        <span className="product-review-verified">
                          <span aria-hidden="true">✓</span> Verified purchase
                        </span>
                        <time dateTime={reviewDate}>
                          {new Date(reviewDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      </div>
                      <span
                        aria-label={`${rating} out of 5 stars`}
                        className="product-review-card-stars"
                        role="img"
                        style={{ "--rating-fill": `${(rating / 5) * 100}%` }}
                      >
                        <span aria-hidden="true">★★★★★</span>
                      </span>
                      <p>{review.comment}</p>
                    </article>
                  );
                })
              ) : currentReviewResource.error ? (
                <p className="product-review-empty">
                  Customer reviews are temporarily unavailable.
                </p>
              ) : (
                <p className="product-review-empty">
                  No reviews yet. Verified customers can be the first to share
                  their experience.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default ProductDetails;
