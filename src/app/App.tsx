import { NavLink, Route, Routes, Link } from "react-router";
import { sideNavigation, topNavigation } from "./navigation";
import { Icon } from "../shared/components/Icon";
import type { IconName } from "../shared/components/Icon";
import { DemoProvider } from "../shared/demo";
import { FinanceProvider } from "../modules/finance/data/FinanceProvider";
import { FitnessProvider } from "../modules/fitness/data/FitnessProvider";
import { HomePage } from "../modules/home/routes";
import { HealthPage, SleepPage } from "../modules/health/routes";
import { FinancePage } from "../modules/finance/routes";
import { FitnessPage } from "../modules/fitness/routes";
import { NutritionPage } from "../modules/nutrition/routes";
import { AgendaPage } from "../modules/agenda/routes";
import { CommunityPage } from "../modules/community/routes";
import { ConfidentialPage } from "../modules/confidential/routes";
import { CharacterPage } from "../modules/character/routes";
function AppContent() {
  return (
    <>
      <a className="skip-link" href="#content">
        Saltar al contenido
      </a>
      <header className="topbar">
        <Link to="/" className="brand">
          <svg
            aria-hidden="true"
            width="34"
            height="34"
            viewBox="0 0 40 40"
            fill="none"
            stroke="#8B5CF6"
            strokeWidth="2"
          >
            <path d="M20 3 37 33H3Z" strokeLinejoin="round" />
            <circle cx="20" cy="24" r="9" />
          </svg>
          LifeOS
        </Link>
        <nav className="top-navigation" aria-label="Navegación superior">
          {topNavigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
            >
              <Icon name={routeIcons[item.path]} />
              <span className="top-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <details className="profile">
          <summary aria-label="Abrir menú de perfil">
            <span className="avatar">L</span>
            <span>Mi perfil</span>⌄
          </summary>
          <div className="profile-menu">
            <Link
              to="/mi-personaje"
              onClick={(event) => {
                const menu = event.currentTarget.closest("details");
                if (menu) menu.open = false;
              }}
            >
              Mi personaje
            </Link>
          </div>
        </details>
      </header>
      <div className="layout">
        <nav aria-label="Navegación principal" className="sidebar">
          {sideNavigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                isActive ? "nav-item active" : "nav-item"
              }
            >
              <Icon name={routeIcons[item.path]} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <main id="content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/salud" element={<HealthPage />} />
            <Route path="/salud/sueno" element={<SleepPage />} />
            <Route path="/finanzas" element={<FinancePage />} />
            <Route path="/fitness" element={<FitnessPage />} />
            <Route path="/alimentacion" element={<NutritionPage />} />
            <Route path="/agenda" element={<AgendaPage />} />
            <Route path="/comunidad" element={<CommunityPage />} />
            <Route path="/confidencial" element={<ConfidentialPage />} />
            <Route path="/mi-personaje" element={<CharacterPage />} />
            <Route
              path="*"
              element={
                <section className="card">
                  <h1>Página no encontrada</h1>
                  <Link to="/">Volver al inicio</Link>
                </section>
              }
            />
          </Routes>
        </main>
      </div>
    </>
  );
}

const routeIcons: Record<string, IconName> = {
  "/": "home",
  "/salud": "health",
  "/finanzas": "money",
  "/fitness": "fitness",
  "/alimentacion": "food",
  "/agenda": "calendar",
  "/comunidad": "people",
  "/confidencial": "lock",
};
export function App() {
  return (
    <FitnessProvider>
      <FinanceProvider>
        <DemoProvider>
          <AppContent />
        </DemoProvider>
      </FinanceProvider>
    </FitnessProvider>
  );
}
