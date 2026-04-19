import GamblingPage from "./pages/GamblingPage";
import BlackjackPage from "./pages/BlackjackPage";
import CoinTossPage from "./pages/CoinTossPage";
import DoubleOrNothingPage from "./pages/DoubleOrNothingPage";
import RideTheBusPage from "./pages/RideTheBusPage";

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const page = params.get("page");

  if (page === "blackjack") return <BlackjackPage />;
  if (page === "cointoss") return <CoinTossPage />;
  if (page === "double") return <DoubleOrNothingPage />;
  if (page === "bus") return <RideTheBusPage />;

  return <GamblingPage />;
}