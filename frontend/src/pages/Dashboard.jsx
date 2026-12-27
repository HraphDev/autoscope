import { useEffect, useState } from "react";
import { Box, Card, Chip, Grid, Stack, Typography, LinearProgress } from "@mui/material";
import {
  ResponsiveContainer, ComposedChart, Area, Bar, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, PieChart, Pie, Cell, BarChart,
} from "recharts";
import { marketDashboard } from "../api/client";
import PageHeader from "../components/PageHeader";
import BrandLogo from "../components/BrandLogo";

const COLORS = ["#8B5CF6", "#6366F1", "#10B981", "#F59E0B", "#EC4899", "#38BDF8", "#94A3B8"];

function KpiBlock({ label, value, sub, accent = "#8B5CF6", children }) {
  return (
    <Card sx={{
      p: 2.5, position: "relative", overflow: "hidden", height: "100%", width: "100%",
      background: "linear-gradient(145deg, rgba(var(--ink),0.045), rgba(var(--ink),0.015))",
      border: "1px solid rgba(var(--ink),0.08)",
      transition: "transform 0.2s, border-color 0.2s",
      "&:hover": { transform: "translateY(-2px)", borderColor: `${accent}60` },
    }}>
      <Box sx={{
        position: "absolute", top: -30, right: -30, width: 110, height: 110,
        background: `radial-gradient(circle, ${accent} 0%, transparent 70%)`,
        opacity: 0.22, filter: "blur(22px)", pointerEvents: "none",
      }} />
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, fontSize: 11 }}>
        {label}
      </Typography>
      <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: -1, mt: 0.5, lineHeight: 1.1 }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
          {sub}
        </Typography>
      )}
      {children}
    </Card>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    marketDashboard()
      .then((r) => setData(r.data))
      .catch((e) => setError(e?.response?.data?.detail || e.message));
  }, []);

  if (error) {
    return (
      <Box>
        <PageHeader title="Tableau de bord" subtitle="Erreur de chargement des données" />
        <Card sx={{ p: 3, borderColor: "rgba(239,68,68,0.4)" }}>
          <Typography color="error.main">{error}</Typography>
        </Card>
      </Box>
    );
  }

  if (!data) {
    return (
      <Box>
        <PageHeader title="Tableau de bord" subtitle="Chargement du cockpit automobile…" />
        <Grid container spacing={2.5}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
              <Box className="skeleton" sx={{ height: 120, borderRadius: 3 }} />
            </Grid>
          ))}
          <Grid size={{ xs: 12, md: 8 }}><Box className="skeleton" sx={{ height: 340, borderRadius: 3 }} /></Grid>
          <Grid size={{ xs: 12, md: 4 }} sx={{ display: "flex" }}><Box className="skeleton" sx={{ height: 340, borderRadius: 3 }} /></Grid>
        </Grid>
      </Box>
    );
  }

  const k = data.kpis || {};
  const total = k.total_cars || 1;
  const maxMakeCount = Math.max(...(data.top_makes_us || []).map((m) => m.count || 1), 1);
  const maxMaModels = Math.max(...(data.top_makes_ma || []).map((m) => m.n_modeles || 1), 1);
  const totalParts = (data.parts_distribution || []).reduce((s, p) => s + (p.count || 0), 0) || 1;

  return (
    <Box className="fade-up" sx={{ width: "100%" }}>
     <PageHeader
        title="Cockpit Marché AutoScope"
        subtitle="Intelligence dynamique temps réel — 749 328 annonces US, référentiel Maroc, catalogue pièces MANN"
      />

      {/* ===== KPI ROW (sans icônes génériques) ===== */}
      <Grid container spacing={2.5} sx={{ mb: 3, width: "100%" }}>
       <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex" }}>
          <KpiBlock
            label="Annonces analysées"
            value={(k.total_cars || 0).toLocaleString()}
            sub="Dataset Cars.com (avril 2023) · USD"
            accent="#8B5CF6"
          >
            <LinearProgress
              variant="determinate"
              value={100}
              sx={{ mt: 1.5, height: 4, borderRadius: 2, bgcolor: "rgba(var(--ink),0.06)",
                    "& .MuiLinearProgress-bar": { background: "linear-gradient(90deg,#6366F1,#8B5CF6)" } }}
            />
          </KpiBlock>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex" }}>
          <KpiBlock
            label="Prix moyen / médian"
            value={`$${Math.round(k.avg_price || 0).toLocaleString()}`}
            sub={`Médiane : $${Math.round(k.median_price || 0).toLocaleString()} · Marché US`}
            accent="#10B981"
          >
            <LinearProgress
              variant="determinate"
              value={Math.min(100, ((k.avg_price || 0) / 80000) * 100)}
              sx={{ mt: 1.5, height: 4, borderRadius: 2, bgcolor: "rgba(var(--ink),0.06)",
                    "& .MuiLinearProgress-bar": { background: "linear-gradient(90deg,#059669,#10B981)" } }}
            />
          </KpiBlock>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex" }}>
          <KpiBlock
            label="Kilométrage moyen"
            value={`${Math.round(k.avg_mileage || 0).toLocaleString()} mi`}
            sub={`Médiane : ${Math.round(k.median_mileage || 0).toLocaleString()} mi`}
            accent="#F59E0B"
          >
            <LinearProgress
              variant="determinate"
              value={Math.min(100, ((k.avg_mileage || 0) / 120000) * 100)}
              sx={{ mt: 1.5, height: 4, borderRadius: 2, bgcolor: "rgba(var(--ink),0.06)",
                    "& .MuiLinearProgress-bar": { background: "linear-gradient(90deg,#D97706,#F59E0B)" } }}
            />
          </KpiBlock>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: "flex" }}>
          <KpiBlock
            label="Marques & Pièces"
            value={`${k.makes_us || 0} US · ${k.makes_ma || 0} MA`}
            sub={`${(k.fitments_total || 0).toLocaleString()} compatibilités filtres`}
            accent="#EC4899"
          >
            <LinearProgress
              variant="determinate"
              value={100}
              sx={{ mt: 1.5, height: 4, borderRadius: 2, bgcolor: "rgba(var(--ink),0.06)",
                    "& .MuiLinearProgress-bar": { background: "linear-gradient(90deg,#DB2777,#EC4899)" } }}
            />
          </KpiBlock>
        </Grid>
      </Grid>

      {/* ===== LIGNE 2 : HISTORIQUE PAR ANNÉE + CARBURANT ===== */}
      <Grid container spacing={2.5} sx={{ mb: 3, width: "100%" }}>
        <Grid size={{ xs: 12, lg: 8 }} sx={{ display: "flex" }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  Évolution historique du marché (2000 – 2024)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Prix médian, prix moyen et volume d'annonces par année de fabrication
                </Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                <Chip label="Prix médian" size="small" sx={{ bgcolor: "rgba(139,92,246,0.15)", color: "var(--soft)", fontWeight: 600 }} />
                <Chip label="Volume" size="small" sx={{ bgcolor: "rgba(16,185,129,0.15)", color: "#10B981", fontWeight: 600 }} />
              </Stack>
            </Stack>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={data.by_year || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="histPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--ink),0.06)" vertical={false} />
                <XAxis dataKey="year" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: "#94A3B8", fontSize: 11 }}
                  axisLine={false} tickLine={false}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ background: "var(--pop)", border: "1px solid rgba(139,92,246,0.4)", borderRadius: 12 }}
                  labelStyle={{ color: "var(--text)", fontWeight: 700 }}
                />
                <Bar yAxisId="right" dataKey="count" name="Annonces" fill="rgba(16,185,129,0.35)" radius={[4, 4, 0, 0]} />
                <Area yAxisId="left" type="monotone" dataKey="median_price" name="Prix médian"
                  stroke="#A78BFA" strokeWidth={2.5} fill="url(#histPrice)" />
                <Line yAxisId="left" type="monotone" dataKey="avg_price" name="Prix moyen"
                  stroke="#F59E0B" strokeWidth={2} dot={false} strokeDasharray="4 3" />
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} sx={{ display: "flex" }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Répartition carburants
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Distribution réelle des annonces par motorisation
            </Typography>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={data.fuel_distribution || []}
                  dataKey="count"
                  nameKey="fuel"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  stroke="none"
                >
                  {(data.fuel_distribution || []).map((entry, index) => (
                    <Cell key={entry.fuel} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "var(--pop)", border: "1px solid rgba(139,92,246,0.4)", borderRadius: 12 }}
                  formatter={(v) => [`${v.toLocaleString()} annonces`, ""]}
                />
              </PieChart>
            </ResponsiveContainer>
            <Stack spacing={0.8} sx={{ mt: 1 }}>
              {(data.fuel_distribution || []).slice(0, 5).map((f, i) => (
                <Stack key={f.fuel} direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: COLORS[i % COLORS.length] }} />
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>{f.fuel}</Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {((f.count / total) * 100).toFixed(1)}%
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Card>
        </Grid>
      </Grid>

      {/* ===== LIGNE 3 : TOP MARQUES US (LOGOS) + TOP MARQUES MAROC (LOGOS) ===== */}
      <Grid container spacing={2.5} sx={{ mb: 3, width: "100%" }}>
       <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Top Marques — Marché US (volume & prix)
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
              Logos officiels · part de marché · prix moyen
            </Typography>
            <Stack spacing={1.4}>
              {(data.top_makes_us || []).map((m, idx) => {
                const pct = ((m.count / total) * 100).toFixed(1);
                const barW = Math.round((m.count / maxMakeCount) * 100);
                return (
                  <Stack key={m.make} direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <BrandLogo make={m.make} size={34} radius={8} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "baseline" }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
                          {idx + 1}. {m.make}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {m.count.toLocaleString()} annonces ({pct}%) · moy ${Math.round(m.avg_price).toLocaleString()}
                        </Typography>
                      </Stack>
                      <Box sx={{ mt: 0.6, height: 5, borderRadius: 3, bgcolor: "rgba(var(--ink),0.06)", overflow: "hidden" }}>
                        <Box sx={{
                          height: "100%", width: `${barW}%`,
                          background: "linear-gradient(90deg, #6366F1, #8B5CF6)",
                          borderRadius: 3,
                        }} />
                      </Box>
                    </Box>
                  </Stack>
                );
              })}
            </Stack>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Référentiel Maroc — Top Marques
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
              Catalogue local (Wandaloo, Moteur.ma) — nombre de modèles commercialisés
            </Typography>
            <Stack spacing={1.3}>
              {(data.top_makes_ma || []).map((m, idx) => {
                const barW = Math.round((m.n_modeles / maxMaModels) * 100);
                return (
                  <Stack key={m.make} direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                    <BrandLogo make={m.make} size={30} radius={7} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
                          {idx + 1}. {m.make}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                          {m.n_modeles} modèles
                        </Typography>
                      </Stack>
                      <Box sx={{ mt: 0.5, height: 4, borderRadius: 2, bgcolor: "rgba(var(--ink),0.06)", overflow: "hidden" }}>
                        <Box sx={{
                          height: "100%", width: `${barW}%`,
                          background: "linear-gradient(90deg, #10B981, #34D399)",
                          borderRadius: 2,
                        }} />
                      </Box>
                    </Box>
                  </Stack>
                );
              })}
            </Stack>
          </Card>
        </Grid>
      </Grid>

      {/* ===== LIGNE 4 : KILOMÉTRAGE + TRANSMISSION + PIÈCES MANN ===== */}
      <Grid container spacing={2.5} sx={{ mb: 3, width: "100%" }}>
        <Grid size={{ xs: 12, md: 4 }} sx={{ display: "flex" }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Distribution Kilométrage
            </Typography>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.mileage_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--ink),0.06)" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94A3B8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "var(--pop)", border: "1px solid rgba(139,92,246,0.4)", borderRadius: 12 }}
                  formatter={(v) => [v.toLocaleString(), "Annonces"]}
                />
                <Bar dataKey="count" fill="url(#kmBar)" radius={[6, 6, 0, 0]}>
                  <defs>
                    <linearGradient id="kmBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#D97706" stopOpacity={0.5} />
                    </linearGradient>
                  </defs>
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }} sx={{ display: "flex" }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Transmissions dominantes
            </Typography>
            <Stack spacing={1.6}>
              {(data.transmission_distribution || []).map((t, i) => (
                <Box key={t.transmission}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.5 }}>
                    <Typography variant="caption" noWrap sx={{ fontWeight: 600 }}>{t.transmission}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {((t.count / total) * 100).toFixed(1)}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (t.count / total) * 100)}
                    sx={{ height: 6, borderRadius: 3, bgcolor: "rgba(var(--ink),0.06)",
                          "& .MuiLinearProgress-bar": { background: `linear-gradient(90deg, ${COLORS[i % COLORS.length]}, ${COLORS[(i + 1) % COLORS.length]})` } }}
                  />
                </Box>
              ))}
            </Stack>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }} sx={{ display: "flex" }}>
          <Card sx={{ p: 3, height: "100%", width: "100%" }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>
              Catalogue Pièces MANN
            </Typography>
            <Stack spacing={1.5}>
              {(data.parts_distribution || []).map((p, i) => {
                const label = (p.filter_type || "other").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
                const pct = ((p.count / totalParts) * 100).toFixed(1);
                return (
                  <Box key={p.filter_type}>
                    <Stack direction="row" sx={{ justifyContent: "space-between", mb: 0.5 }}>
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>{label}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {p.count.toLocaleString()} ({pct}%)
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(100, (p.count / totalParts) * 100)}
                      sx={{ height: 6, borderRadius: 3, bgcolor: "rgba(var(--ink),0.06)",
                            "& .MuiLinearProgress-bar": { background: `linear-gradient(90deg, ${COLORS[i % COLORS.length]}, ${COLORS[(i + 2) % COLORS.length]})` } }}
                    />
                  </Box>
                );
              })}
            </Stack>
          </Card>
        </Grid>
      </Grid>

      {/* ===== LIGNE 5 : SPOTLIGHT VÉHICULES DYNAMIQUES ===== */}
      <Card sx={{ p: 3, height: "100%", width: "100%" }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
          Spotlight — Véhicules récents du catalogue
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
          Sélection dynamique d'annonces récentes (2020+) à fort potentiel
        </Typography>
      <Grid container spacing={2}>
          {(data.spotlight_cars || []).map((car) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 2 }} key={car.car_id} sx={{ display: "flex" }}>
              <Card sx={{
                p: 2, height: "100%", width: "100%",
                background: "linear-gradient(145deg, rgba(139,92,246,0.08), rgba(var(--ink),0.02))",
                border: "1px solid rgba(139,92,246,0.2)",
                transition: "transform 0.2s, border-color 0.2s",
                "&:hover": { transform: "translateY(-3px)", borderColor: "rgba(139,92,246,0.5)" },
              }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 1 }}>
                  <BrandLogo make={car.manufacturer_canonical} size={28} radius={6} />
                  <Typography variant="caption" noWrap sx={{ fontWeight: 700 }}>
                    {car.manufacturer_canonical}
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ mb: 1, fontSize: 12 }}>
                  {car.model_canonical}
                </Typography>
                <Stack direction="row" spacing={0.5} sx={{ mb: 1 }}>
                  <Chip label={car.year} size="small" sx={{ height: 18, fontSize: 10, bgcolor: "rgba(var(--ink),0.06)" }} />
                  <Chip label={`${Math.round(car.mileage / 1000)}k mi`} size="small"
                    sx={{ height: 18, fontSize: 10, bgcolor: "rgba(var(--ink),0.06)" }} />
                </Stack>
                <Typography variant="h6" className="grad-text" sx={{ fontWeight: 800 }}>
                  ${Math.round(car.price).toLocaleString()}
                </Typography>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Card>
    </Box>
  );
}