import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Landing
import Navbar       from './landing/Navbar.jsx';
import LandingPage  from './landing/LandingPage.jsx';

// Inner app — use the original light Nav wrapper for app pages
import Nav            from './components/Nav.jsx';
import BriefingPage   from './pages/BriefingPage.jsx';
import EventRiskPage  from './pages/EventRiskPage.jsx';
import ClaimCheckPage from './pages/ClaimCheckPage.jsx';
import TradeReadyPage from './pages/TradeReadyPage.jsx';

// Wrapper that adds the inner-app nav above page content
function AppPage({ children }) {
  return (
    <>
      <Nav />
      {children}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing — has its own full-width Navbar */}
        <Route
          path="/"
          element={
            <>
              <Navbar />
              <LandingPage />
            </>
          }
        />

        {/* Inner app pages — use compact Nav */}
        <Route path="/briefing"    element={<AppPage><BriefingPage /></AppPage>}   />
        <Route path="/events"      element={<AppPage><EventRiskPage /></AppPage>}  />
        <Route path="/claims"      element={<AppPage><ClaimCheckPage /></AppPage>} />
        <Route path="/trade-ready" element={<AppPage><TradeReadyPage /></AppPage>} />

        {/* Catch-all */}
        <Route path="*" element={<><Navbar /><LandingPage /></>} />
      </Routes>
    </BrowserRouter>
  );
}
