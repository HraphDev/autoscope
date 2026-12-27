import { useEffect, useState, useCallback } from "react";
import {
  Alert, Box, Button, Card, Chip, CircularProgress, Collapse,
  Grid, Stack, TextField, Typography,
} from "@mui/material";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import DirectionsCarRoundedIcon from "@mui/icons-material/DirectionsCarRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import EmojiEventsRoundedIcon from "@mui/icons-material/EmojiEventsRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { recommend } from "../api/client";
import PageHeader from "../components/PageHeader";
import BrandLogo from "../components/BrandLogo";
const PRESETS = [
  { label: "🎓 Petit budget", desc: "< 15k · 2015+",
    filters: { budget: 15000, year_min: 2015, mileage_max: 100000 } },
  { label: "👨‍👩‍👧 Famille", desc: "Toyota · < 25k · 2018+",
    filters: { budget: 25000, make: "Toyota", year_min: 2018, mileage_max: 80000 } },
  { label: "⚡ Électrique", desc: "Electric · < 40k",
    filters: { budget: 40000, fuel_type: "Electric", year_min: 2019 } },
  { label: "🏆 Premium", desc: "BMW · < 50k · 2020+",
    filters: { budget: 50000, make: "BMW", year_min: 2020, mileage_max: 50000 } },
  { label: "🚗 Premier achat", desc: "Honda · < 20k · 2018+",
    filters: { budget: 20000, make: "Honda", year_min: 2018, mileage_max: 70000 } },
];

const DEFAULT_FILTERS = {
  budget: 25000, make: "", year_min: 2018, mileage_max: 100000,
  fuel_type: "", transmission: "",
};

const FUEL_TYPES = ["", "Gasoline", "Diesel", "Hybrid", "Electric", "E85 Flex Fuel"];
const TRANSMISSIONS = ["", "Automatic", "Manual"];

export default function Recommend() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activePreset, setActivePreset] = useState(null);

  const fetch = useCallback(async (overrideFilters = null) => {
    setLoading(true); setError(null);
    try {
      const f = overrideFilters || filters;
      const params = { limit: 24 };
      Object.entries(f).forEach(([k, v]) => {
        if (v !== "" && v !== null && v !== undefined) params[k] = v;
      });
      const r = await recommend(params);
      setRows(r.data.results || []);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetch(DEFAULT_FILTERS); }, []);

  const handlePreset = (preset) => {
    setActivePreset(preset.label);
    const merged = { ...DEFAULT_FILTERS, ...preset.filters };
    setFilters(merged);
    fetch(merged);
  };

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
    setActivePreset(null);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setActivePreset(null);
    fetch(DEFAULT_FILTERS);
  };

  const stats = rows.length > 0 ? {
    count: rows.length,
    avgPrice: Math.round(rows.reduce((s, r) => s + r.price, 0) / rows.length),
    minPrice: Math.round(Math.min(...rows.map((r) => r.price))),
    maxPrice: Math.round(Math.max(...rows.map((r) => r.price))),
  } : null;

  return (
    <Box className="fade-up">
      <PageHeader
        title="Recommandations personnalisées"
        subtitle="Trouvez les véhicules adaptés à votre budget et à vos critères"
      />

      {/* Presets rapides */}
      <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: "wrap" }} useFlexGap>
        {PRESETS.map((p) => {
          const active = activePreset === p.label;
          return (
            <Chip
              key={p.label}
              label={`${p.label} · ${p.desc}`}
              onClick={() => handlePreset(p)}
              sx={{
                py: 2.2, height: "auto",
                bgcolor: active ? "rgba(139,92,246,0.30)" : "rgba(139,92,246,0.10)",
                color: active ? "#fff" : "var(--soft)",
                border: `1px solid ${active ? "rgba(139,92,246,0.6)" : "rgba(139,92,246,0.3)"}`,
                fontWeight: 600, cursor: "pointer", fontSize: 12,
                "&:hover": { bgcolor: "rgba(139,92,246,0.25)" },
              }}
            />
          );
        })}
      </Stack>

      {/* Formulaire de filtres */}
      <Card sx={{
        p: 3, mb: 3, position: "relative", overflow: "hidden",
        background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.05))",
        border: "1px solid rgba(139,92,246,0.3)",
      }}>
        <Box sx={{
          position: "absolute", top: -50, right: -50, width: 200, height: 200,
          background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)",
          opacity: 0.2, filter: "blur(30px)", pointerEvents: "none",
        }} />
        <Stack direction="row" alignItems="center" justifyContent="space-between"
          sx={{ mb: 2.5, position: "relative", flexWrap: "wrap", gap: 1 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{
              width: 40, height: 40, borderRadius: 2,
              background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 6px 20px rgba(99,102,241,0.4)",
            }}>
              <TuneRoundedIcon sx={{ color: "#fff", fontSize: 20 }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700}>Vos critères</Typography>
              <Typography variant="caption" color="text.secondary">
                Affinez votre recherche selon votre budget et préférences
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Button size="small" startIcon={<RefreshRoundedIcon />}
              onClick={handleReset}
              sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}>
              Réinitialiser
            </Button>
            <Button size="small"
              endIcon={showAdvanced ? <ExpandLessRoundedIcon /> : <ExpandMoreRoundedIcon />}
              onClick={() => setShowAdvanced(!showAdvanced)}
              sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}>
              {showAdvanced ? "Moins" : "Plus de filtres"}
            </Button>
          </Stack>
        </Stack>

        <Grid container spacing={2} sx={{ position: "relative" }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth label="Budget max ($)" name="budget" type="number"
              value={filters.budget} onChange={handleChange} size="small" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth label="Marque (optionnel)" name="make"
              value={filters.make} onChange={handleChange} size="small"
              placeholder="Toyota, BMW…" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth label="Année min" name="year_min" type="number"
              value={filters.year_min} onChange={handleChange} size="small" />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth label="Kilométrage max (mi)" name="mileage_max" type="number"
              value={filters.mileage_max} onChange={handleChange} size="small" />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Collapse in={showAdvanced}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth select label="Carburant" name="fuel_type"
                    value={filters.fuel_type} onChange={handleChange} size="small"
                    SelectProps={{ native: true }}>
                    {FUEL_TYPES.map((f) => (
                      <option key={f} value={f}>{f || "Tous"}</option>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField fullWidth select label="Transmission" name="transmission"
                    value={filters.transmission} onChange={handleChange} size="small"
                    SelectProps={{ native: true }}>
                    {TRANSMISSIONS.map((t) => (
                      <option key={t} value={t}>{t || "Toutes"}</option>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
            </Collapse>
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Button variant="contained" size="large"
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <AutoAwesomeRoundedIcon />}
              onClick={() => fetch()} disabled={loading}
              sx={{ py: 1.4, px: 4 }}>
              {loading ? "Recherche…" : "Recommander"}
            </Button>
          </Grid>
        </Grid>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* Stats bar */}
      {stats && !loading && (
        <Stack direction="row" spacing={1.5} sx={{ mb: 2, flexWrap: "wrap" }} useFlexGap alignItems="center">
          <Chip icon={<AutoAwesomeRoundedIcon sx={{ fontSize: 16 }} />}
            label={`${stats.count} véhicules recommandés`}
            sx={{
              bgcolor: "rgba(16,185,129,0.15)", color: "#10B981",
              fontWeight: 700, border: "1px solid rgba(16,185,129,0.3)",
              "& .MuiChip-icon": { color: "#10B981" },
            }} />
          <Chip label={`Prix moyen · $${stats.avgPrice.toLocaleString()}`}
            sx={{ bgcolor: "rgba(139,92,246,0.15)", color: "var(--soft)",
                  fontWeight: 600, border: "1px solid rgba(139,92,246,0.3)" }} />
          <Chip label={`Min · $${stats.minPrice.toLocaleString()}`}
            sx={{ bgcolor: "rgba(59,130,246,0.15)", color: "#60A5FA",
                  fontWeight: 600, border: "1px solid rgba(59,130,246,0.3)" }} />
          <Chip label={`Max · $${stats.maxPrice.toLocaleString()}`}
            sx={{ bgcolor: "rgba(245,158,11,0.15)", color: "#F59E0B",
                  fontWeight: 600, border: "1px solid rgba(245,158,11,0.3)" }} />
        </Stack>
      )}

      {/* Résultats */}
      {loading ? (
        <Grid container spacing={2}>
          {Array.from({ length: 8 }).map((_, i) => (
            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
              <Box className="skeleton" sx={{ height: 210, borderRadius: 3 }} />
            </Grid>
          ))}
        </Grid>
      ) : rows.length === 0 ? (
        <Card sx={{
          p: 5, textAlign: "center",
          border: "1px dashed rgba(var(--ink),0.15)",
          background: "rgba(var(--ink),0.02)",
        }}>
          <AutoAwesomeRoundedIcon sx={{ fontSize: 56, color: "rgba(139,92,246,0.4)", mb: 2 }} />
          <Typography variant="h6" fontWeight={700}>Aucune recommandation</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 400, mx: "auto" }}>
            Essayez d'augmenter votre budget, d'élargir l'année minimum ou de retirer des filtres
          </Typography>
          <Button variant="outlined" startIcon={<RefreshRoundedIcon />}
            onClick={handleReset} sx={{ mt: 3 }}>
            Réinitialiser les filtres
          </Button>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {rows.map((car, i) => {
            const isTop = i < 3;
            const rankColors = ["#F59E0B", "#94A3B8", "#92400E"];
            return (
              <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={car.car_id}>
                <Card sx={{
                  p: 2.5, height: 210, display: "flex", flexDirection: "column",
                  position: "relative", overflow: "hidden",
                  transition: "all 0.25s", cursor: "pointer",
                  "&:hover": {
                    borderColor: isTop ? "rgba(245,158,11,0.5)" : "rgba(139,92,246,0.4)",
                    transform: "translateY(-4px)",
                    boxShadow: isTop
                      ? "0 12px 32px rgba(245,158,11,0.25)"
                      : "0 12px 32px rgba(99,102,241,0.25)",
                  },
                }}>
                  {isTop && (
                    <Box sx={{
                      position: "absolute", top: 10, right: 10,
                      px: 1.2, py: 0.4, borderRadius: 1,
                      bgcolor: rankColors[i],
                      color: i === 0 ? "#000" : "#fff",
                      fontWeight: 800, fontSize: 11,
                      display: "flex", alignItems: "center", gap: 0.5,
                      boxShadow: `0 4px 12px ${rankColors[i]}80`,
                    }}>
                      <EmojiEventsRoundedIcon sx={{ fontSize: 14 }} />
                      Top {i + 1}
                    </Box>
                  )}

                  <Stack direction="row" alignItems="center" spacing={1.2} sx={{ mb: 1 }}>
  <BrandLogo make={car.manufacturer_canonical} size={36} />
  <Typography variant="subtitle2" fontWeight={700} noWrap
    sx={{ flex: 1, fontSize: 14 }}>
    {car.manufacturer_canonical}
  </Typography>
</Stack>

                  <Typography variant="body2" color="text.secondary" noWrap
                    sx={{ mb: 1.5, fontSize: 13 }}>
                    {car.model_canonical}
                  </Typography>

                  <Stack direction="row" spacing={0.5} sx={{ mb: 1.5, flexWrap: "wrap" }} useFlexGap>
                    <Chip label={car.year} size="small"
                      sx={{ bgcolor: "rgba(var(--ink),0.06)", fontSize: 10, height: 20, fontWeight: 600 }} />
                    <Chip label={`${Math.round(car.mileage / 1000)}k mi`} size="small"
                      sx={{ bgcolor: "rgba(var(--ink),0.06)", fontSize: 10, height: 20, fontWeight: 600 }} />
                    {car.fuel_type && car.fuel_type !== "Unknown" && (
                      <Chip label={car.fuel_type} size="small"
                        sx={{ bgcolor: "rgba(99,102,241,0.15)", color: "#A78BFA",
                              fontSize: 10, height: 20, fontWeight: 600 }} />
                    )}
                  </Stack>

                  <Box sx={{ mt: "auto" }}>
                    <Typography variant="caption" color="text.secondary"
                      sx={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.5 }}>
                      PRIX
                    </Typography>
                    <Typography variant="h5" fontWeight={800} className="grad-text"
                      sx={{ lineHeight: 1.1 }}>
                      ${car.price?.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </Typography>
                  </Box>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Note */}
      <Box sx={{
        mt: 4, p: 2.5, borderRadius: 2,
        bgcolor: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)",
        display: "flex", gap: 1.5, alignItems: "flex-start",
      }}>
        <InfoOutlinedIcon sx={{ color: "#F59E0B", fontSize: 20, mt: 0.2 }} />
        <Typography variant="caption" color="text.secondary">
          <strong>Note :</strong> Les recommandations sont basées sur le dataset américain
          (Cars.com, avril 2023) avec des prix en USD. Les véhicules sont triés par pertinence
          (prix croissant, année récente, faible kilométrage).
        </Typography>
      </Box>
    </Box>
  );
}
