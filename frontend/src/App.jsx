import { BrowserRouter, Routes, Route, Link as RouterLink } from "react-router-dom";
import { Button } from "@mui/material";
import Layout from "./components/Layout";
import EmptyState from "./components/EmptyState";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import Explorer from "./pages/Explorer";
import Recommend from "./pages/Recommend";
import GoodDeal from "./pages/GoodDeal";
import Parts from "./pages/Parts";
import Market from "./pages/Market";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/explore" element={<Explorer />} />
          <Route path="/recommend" element={<Recommend />} />
          <Route path="/good-deal" element={<GoodDeal />} />
          <Route path="/parts" element={<Parts />} />
          <Route path="/market" element={<Market />} />
          <Route
            path="*"
            element={
              <EmptyState
                title="Page introuvable"
                message="Cette adresse ne correspond à aucune page d'AutoScope."
                action={<Button variant="contained" component={RouterLink} to="/">Retour au tableau de bord</Button>}
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}