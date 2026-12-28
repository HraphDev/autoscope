import UserMenu from "./UserMenu";
import { useThemeMode } from "../ThemeMode";
import { NavLink, Outlet } from "react-router-dom";
import { AppBar, Toolbar, Typography, Box, Button } from "@mui/material";
import DirectionsCarRounded from "@mui/icons-material/DirectionsCarRounded";
import { colors } from "../theme";

const NAV = [
  { to: "/", label: "Tableau de bord", end: true },
  { to: "/predict", label: "Estimer" },
  { to: "/explore", label: "Explorer" },
  { to: "/recommend", label: "Recommander" },
  { to: "/good-deal", label: "Good Deal" },
  { to: "/parts", label: "Pièces" },
  { to: "/market", label: "Marché" },
];

export default function Layout() {
  const { mode, toggle } = useThemeMode();
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column", width: "100%", maxWidth: "none" }}>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backgroundColor: "var(--bar)",
          backdropFilter: "blur(14px)",
          borderBottom: `1px solid ${colors.line}`,
        }}
      >
        <Toolbar sx={{ gap: 3 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexShrink: 0 }}>
            <Box
              sx={{
                width: 32, height: 32, borderRadius: 1.5, display: "grid", placeItems: "center",
                background: `linear-gradient(135deg, ${colors.indigo}, ${colors.violet})`,
              }}
            >
              <DirectionsCarRounded sx={{ fontSize: 20, color: "#fff" }} />
            </Box>
            <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>AutoScope</Typography>
          </Box>
          <Box
            component="nav"
            aria-label="Navigation principale"
            sx={{ display: "flex", gap: 0.5, overflowX: "auto", flex: 1, py: 0.5 }}
          >
            {NAV.map(({ to, label, end }) => (
              <Button
                key={to}
                component={NavLink}
                to={to}
                end={end}
                color="inherit"
                size="small"
                sx={{
                  color: "text.secondary", whiteSpace: "nowrap", flexShrink: 0,
                  "&:hover": { color: "text.primary" },
                  "&.active": { color: "text.primary", backgroundColor: "rgba(129,140,248,0.16)" },
                }}
              >
                {label}
              </Button>
            ))}
          </Box>
          <Button onClick={toggle} color="inherit" aria-label="Changer de thème" sx={{ minWidth: 40, fontSize: 20 }}>
            {mode === "dark" ? "☀️" : "🌙"}
          </Button>
          <UserMenu pages={NAV} />
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ flex: 1, py: 4, px: { xs: 2, md: 4 }, width: "100%", maxWidth: "none" }}>
  <Outlet />
</Box>

      <Box component="footer" sx={{ borderTop: `1px solid ${colors.line}`, py: 2, px: 3 }}>
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          Prix en USD, calculés sur des annonces américaines (Cars.com, avril 2023). Estimations indicatives : elles ne reflètent pas le marché marocain.
        </Typography>
      </Box>
    </Box>
  );
}
