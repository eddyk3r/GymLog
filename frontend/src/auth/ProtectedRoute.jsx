import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useLimba } from "../i18n/limba.js";
import { useAuth } from "./AuthContext.jsx";

// Înconjoară rutele private; trimite la /login și reține pagina cerută
export default function ProtectedRoute() {
  const { user, verificare, iesire } = useAuth();
  const { t } = useLimba();
  const location = useLocation();

  if (verificare) {
    return (
      <div className="wrap">
        <p className="info">{t("auth.verificare")}</p>
      </div>
    );
  }

  if (!user) {
    // după „Ieșire” nu se reține pagina (următorul utilizator începe de la jurnal)
    return <Navigate to="/login" replace state={iesire ? undefined : { from: location }} />;
  }

  return <Outlet />;
}
