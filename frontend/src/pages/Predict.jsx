import { useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Grid, Stack, TextField, Typography,
} from "@mui/material";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { predictPrice } from "../api/client";
import PageHeader from "../components/PageHeader";
import LiveEstimate from "../components/LiveEstimate";

const TEMPLATES = [
  { label: "Corolla 2019", emoji: "🚗",
    form: { manufacturer: "Toyota", model: "Corolla", year: 2019, mileage: 60000, fuel_type: "Gasoline", transmission: "Automatic", drivetrain: "FWD", accidents_or_damage: 0, one_owner: 1, personal_use_only: 1 } },
  { label: "Civic 2020", emoji: "🚙",
    form: { manufacturer: "Honda", model: "Civic", year: 2020, mileage: 45000, fuel_type: "Gasoline", transmission: "Automatic", drivetrain: "FWD", accidents_or_damage: 0, one_owner: 1, personal_use_only: 1 } },
  { label: "Model 3 2022", emoji: "⚡",
    form: { manufacturer: "Tesla", model: "Model 3", year: 2022, mileage: 20000, fuel_type: "Electric", transmission: "Automatic", drivetrain: "RWD", accidents_or_damage: 0, one_owner: 1, personal_use_only: 1 } },
];

const FIELDS = [
  ["manufacturer", "Marque", "text"],
  ["model", "Modèle", "text"],
  ["year", "Année", "number"],
  ["mileage", "Kilométrage (miles)", "number"],
  ["fuel_type", "Carburant", "text"],
  ["transmission", "Transmission", "text"],
  ["drivetrain", "Traction", "text"],
];

export default function Predict() {
  const [form, setForm] = useState(TEMPLATES[0].form);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handlePredict = async () => {
    setLoading(true); setError(null); setResult(null);
    try {
      const r = await predictPrice({
        ...form,
        year: Number(form.year),
        mileage: Number(form.mileage),
        accidents_or_damage: Number(form.accidents_or_damage),
        one_owner: Number(form.one_owner),
        personal_use_only: Number(form.personal_use_only),
      });
      setResult(r.data);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box className="fade-up">
      <PageHeader
        title="Estimation de prix"
        subtitle="L'IA XGBoost analyse 749 328 annonces pour estimer la valeur de votre véhicule"
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card sx={{ p: 3 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
              <AutoAwesomeRoundedIcon sx={{ color: "#A78BFA" }} />
              <Typography variant="subtitle2" color="text.secondary" fontWeight={600}>
                Templates rapides
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: "wrap" }} useFlexGap>
              {TEMPLATES.map((t) => (
                <Chip
                  key={t.label} label={`${t.emoji} ${t.label}`}
                  onClick={() => { setForm(t.form); setResult(null); }}
                  sx={{
                    bgcolor: "rgba(139,92,246,0.12)", color: "var(--soft)",
                    border: "1px solid rgba(139,92,246,0.3)",
                    "&:hover": { bgcolor: "rgba(139,92,246,0.25)" },
                    fontWeight: 600, cursor: "pointer",
                  }}
                />
              ))}
            </Stack>

            <Grid container spacing={2}>
              {FIELDS.map(([name, label, type]) => (
                <Grid size={{ xs: 12, sm: 6 }} key={name}>
                  <TextField fullWidth label={label} name={name} type={type}
                    value={form[name]} onChange={handleChange} size="small" />
                </Grid>
              ))}
              <Grid size={{ xs: 12 }}>
                <Button
                  variant="contained" size="large" fullWidth
                  startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <BoltRoundedIcon />}
                  onClick={handlePredict} disabled={loading}
                  sx={{ py: 1.5, mt: 1 }}
                >
                  {loading ? "Analyse en cours…" : "Estimer le prix"}
                </Button>
              </Grid>
            </Grid>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {result ? (
            <Card sx={{
              p: 3, position: "relative", overflow: "hidden",
              background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.08))",
              border: "1px solid rgba(139,92,246,0.35)",
            }}>
              <Box sx={{
                position: "absolute", top: -40, right: -40, width: 200, height: 200,
                background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)",
                opacity: 0.25, filter: "blur(30px)",
              }} />
              <Box sx={{ position: "relative" }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <BoltRoundedIcon sx={{ color: "#A78BFA", fontSize: 20 }} />
                  <Typography variant="caption" color="text.secondary" fontWeight={600}
                    textTransform="uppercase" letterSpacing={1}>Prix estimé</Typography>
                </Stack>
                <Typography variant="h2" fontWeight={800} letterSpacing={-2}
                  className="grad-text" sx={{ my: 1 }}>
                  ${result.price_usd?.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Fourchette indicative ± 15 %
                </Typography>

                <Stack direction="row" spacing={1} sx={{ mt: 3, flexWrap: "wrap" }} useFlexGap>
                  <Chip label={result.currency || "USD"} size="small"
                    sx={{ bgcolor: "rgba(16,185,129,0.15)", color: "#10B981", fontWeight: 600 }} />
                  <Chip label={result.model_version} size="small"
                    sx={{ bgcolor: "rgba(139,92,246,0.15)", color: "#A78BFA", fontWeight: 600 }} />
                </Stack>

                <Box sx={{
                  mt: 3, p: 2, borderRadius: 2,
                  bgcolor: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)",
                  display: "flex", gap: 1.5, alignItems: "flex-start",
                }}>
                  <InfoOutlinedIcon sx={{ color: "#F59E0B", fontSize: 18, mt: 0.2 }} />
                  <Typography variant="caption" color="text.secondary">
                    {result.disclaimer || "Estimation à titre indicatif basée sur le marché américain."}
                  </Typography>
                </Box>
              </Box>
            </Card>
          ) : !loading && (
            <Card sx={{
              p: 4, textAlign: "center",
              border: "1px dashed rgba(var(--ink),0.12)",
              background: "rgba(var(--ink),0.02)",
            }}>
              <BoltRoundedIcon sx={{ fontSize: 56, color: "rgba(139,92,246,0.4)", mb: 1 }} />
              <Typography variant="h6" fontWeight={600}>Prêt à estimer</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Remplis le formulaire à gauche ou clique sur un template rapide
              </Typography>
            </Card>
          )}
        </Grid>
      </Grid>

      <LiveEstimate form={form} setForm={setForm} />
    </Box>
  );
}
