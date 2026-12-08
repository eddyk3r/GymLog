import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import ExercitiiPage from "./pages/ExercitiiPage.jsx";
import ExercitiuDetaliuPage from "./pages/ExercitiuDetaliuPage.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import AntrenamentPage from "./pages/AntrenamentPage.jsx";
import HartaPage from "./pages/HartaPage.jsx";
import StatisticiPage from "./pages/StatisticiPage.jsx";
import RankPage from "./pages/RankPage.jsx";
import SecuritatePage from "./pages/SecuritatePage.jsx";
import DesprePage from "./pages/DesprePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Harta rutelor. Layout înconjoară fiecare pagină.
// Ruta de detaliu folosește resursa din tw.json: /exercitii/:id
// Etapa 11: paginile care citesc sau schimbă jurnalul și istoricul sunt private.
// Vizitatorii (fără cont) pot răsfoi catalogul de exerciții și pagina Despre.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Publice */}
        <Route path="/despre" element={<DesprePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Private: doar pentru utilizatori autentificați */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<ExercitiiPage />} />
          <Route path="/exercitii/:id" element={<ExercitiuDetaliuPage />} />
          <Route path="/antrenament" element={<AntrenamentPage />} />
          <Route path="/harta" element={<HartaPage />} />
          <Route path="/statistici" element={<StatisticiPage />} />
          <Route path="/rank" element={<RankPage />} />
          <Route path="/securitate" element={<SecuritatePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
