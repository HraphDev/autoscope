import { BrowserRouter, Routes, Route, Link as RouterLink } from "react-router-dom";
import { AppBar, Toolbar, Typography, Button, Container } from "@mui/material";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import Explorer from "./pages/Explorer";
import Recommend from "./pages/Recommend";
import Parts from "./pages/Parts";
import Market from "./pages/Market";

export default function App() {
  return (
    <BrowserRouter>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>AutoScope</Typography>
          <Button color="inherit" component={RouterLink} to="/">Dashboard</Button>
          <Button color="inherit" component={RouterLink} to="/predict">Estimer</Button>
          <Button color="inherit" component={RouterLink} to="/explore">Explorer</Button>
          <Button color="inherit" component={RouterLink} to="/recommend">Recommander</Button>
          <Button color="inherit" component={RouterLink} to="/parts">Pieces</Button>
          <Button color="inherit" component={RouterLink} to="/market">Marche</Button>
        </Toolbar>
      </AppBar>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/explore" element={<Explorer />} />
          <Route path="/recommend" element={<Recommend />} />
          <Route path="/parts" element={<Parts />} />
          <Route path="/market" element={<Market />} />
        </Routes>
      </Container>
    </BrowserRouter>
  );
}
