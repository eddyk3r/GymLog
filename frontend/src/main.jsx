import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Întâi stilurile globale, apoi componentele: așa regulile din *.module.css
// au prioritate față de cele globale, la aceeași specificitate.
import "./index.css";
import App from "./App.jsx";
import LimbaProvider from "./i18n/LimbaProvider.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <LimbaProvider>
        {/* Etapa 11: utilizatorul curent, disponibil în toată aplicația (în interiorul BrowserRouter) */}
        <AuthProvider>
          <App />
        </AuthProvider>
      </LimbaProvider>
    </BrowserRouter>
  </StrictMode>
);
