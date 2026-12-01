import {Link} from "react-router-dom";
import "../styles/footer.css";

const Footer = () => {
  return (
    <footer className="footer">
        <div className="footer-content">
            <p>&copy; {new Date().getFullYear()} ShopNest. All rights reserved.</p>
            <div className="footer-links">
                <Link to="/about">About Us</Link>
                <Link to="/returnPolicy">Return Policy</Link>
                <Link to="/disclaimer">Disclaimer</Link>
                {/* <Link to="/contact">Contact</Link>
                <Link to="/faq">FAQ</Link>
                <Link to="/shipping">Shipping Policy</Link>
                <Link to="/returnPolicy">Returns &amp; Refunds</Link>
                <Link to="/privacy">Privacy Policy</Link>
                <Link to="/terms">Terms of Service</Link> */}
            </div>
        </div>
    </footer>
  );
}

export default Footer;