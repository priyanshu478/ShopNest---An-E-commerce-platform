import { useNavigate } from "react-router-dom";

const BackButton = ({ fallbackTo = "/", label = "Back" }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    const historyIndex = window.history.state?.idx;
    navigate(Number.isInteger(historyIndex) && historyIndex > 0 ? -1 : fallbackTo);
  };

  return (
    <button className="back-button" onClick={handleBack} type="button">
      <span aria-hidden="true">←</span> {label}
    </button>
  );
};

export default BackButton;
