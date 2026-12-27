import { useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Dialog, DialogContent, Grid, IconButton, Stack, TextField, Typography,
} from "@mui/material";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import TrendingDownRoundedIcon from "@mui/icons-material/TrendingDownRounded";
import TrendingUpRoundedIcon from "@mui/icons-material/TrendingUpRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { goodDeal } from "../api/client";
import PageHeader from "../components/PageHeader";

const VERDICTS = {
  good_deal:  { label: "BONNE AFFAIRE", color: "#10B981", bg: "rgba(16,185,129,0.12)", icon: <TrendingDownRoundedIcon /> },
  fair:       { label: "PRIX CORRECT",  color: "#F59E0B", bg: "rgba(245,158,11,0.12)", icon: <VerifiedRoundedIcon /> },
  overpriced: { label: "TROP CHER",     color: "#EF4444", bg: "rgba(239,68,68,0.12)",  icon: <TrendingUpRoundedIcon /> },
};

const FIELDS = [
  ["manufacturer", "Marque", "text"],
  ["model", "Modèle", "text"],
  ["year", "Année", "number"],
  ["mileage", "Kilométrage (miles)", "number"],
  ["fuel_type", "Carburant", "text"],
  ["transmission", "Transmission", "text"],
  ["drivetrain", "Traction", "text"],
  ["listed_price", "Prix demandé ($)", "number"],
];

export default function GoodDeal() {
  const [form, setForm] = useState({
    manufacturer: "Toyota", model: "Corolla", year: 2019, mileage: 60000,
    fuel_type: "Gasoline", transmission: "Automatic", drivetrain: "FWD",
    listed_price: 15000,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCheck = async () => {
    setLoading(true); setError(null); setResult(null);
    try {
      const r = await goodDeal({
        ...form,
        year: Number(form.year),
        mileage: Number(form.mileage),
        listed_price: Number(form.listed_price),
        accidents_or_damage: 0, one_owner: 1, personal_use_only: 1,
      });
      setResult(r.data);
      setOpen(true);
    } catch (e) {
      setError(e?.response?.data?.detail || e.message);
    } finally {
      setLoading(false);
    }
  };

  const verdict = result ? (VERDICTS[result.verdict] || VERDICTS.fair) : null;
  const isBelowMarket = result && result.listed_price < result.estimated_price;

  return (
    <Box className="fade-up">
      <PageHeader
        title="Good Deal Detection"
        subtitle="Comparez le prix demandé au prix estimé par l'IA et détectez les bonnes affaires"
      />

      <Grid container spacing={3}>
        <Grid size={{ xs: 12 }}>
          <Card sx={{ p: 3 }}>
            <Typography variant="subtitle2" color="text.secondary" fontWeight={600} sx={{ mb: 2 }}>
              Véhicule et prix demandé
            </Typography>
            <Grid container spacing={2}>
              {FIELDS.map(([name, label, type]) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={name}>
                  <TextField
                    fullWidth label={label} name={name} type={type}
                    value={form[name]} onChange={handleChange} size="small"
                    sx={name === "listed_price" ? {
                      "& .MuiOutlinedInput-root": { bgcolor: "rgba(245,158,11,0.06)" },
                    } : {}}
                  />
                </Grid>
              ))}
              <Grid size={{ xs: 12 }}>
                <Button
                  variant="contained" size="large"
                  startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <VerifiedRoundedIcon />}
                  onClick={handleCheck} disabled={loading}
                  sx={{ py: 1.5, px: 4, mt: 1 }}
                >
                  {loading ? "Analyse…" : "Vérifier l'annonce"}
                </Button>
              </Grid>
            </Grid>
          </Card>
        </Grid>
      </Grid>

      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

      {/* ============ MODAL RÉSULTAT ============ */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            background: "var(--pop)",
            backdropFilter: "blur(20px)",
            borderRadius: 3,
            overflow: "hidden",
            position: "relative",
            border: `1px solid ${verdict?.color || "#8B5CF6"}40`,
          },
        }}
      >
        {result && verdict && (
          <>
            {/* Glow arrière-plan */}
            <Box sx={{
              position: "absolute", top: -60, right: -60, width: 220, height: 220,
              background: `radial-gradient(circle, ${verdict.color} 0%, transparent 70%)`,
              opacity: 0.35, filter: "blur(40px)", pointerEvents: "none",
            }} />

            {/* Header avec icône + verdict + bouton fermer */}
            <Box sx={{
              p: 3, position: "relative",
              background: `linear-gradient(135deg, ${verdict.bg}, rgba(var(--ink),0.02))`,
              borderBottom: "1px solid rgba(var(--ink),0.06)",
            }}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box sx={{
                  width: 56, height: 56, borderRadius: 2.5, flexShrink: 0,
                  background: verdict.color, color: "#fff",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: `0 8px 24px ${verdict.color}60`,
                }}>
                  {verdict.icon}
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary"
                    fontWeight={600} textTransform="uppercase" letterSpacing={1}>
                    Verdict
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color={verdict.color}>
                    {verdict.label}
                  </Typography>
                </Box>
                <IconButton onClick={() => setOpen(false)} size="small"
                  sx={{ color: "text.secondary", "&:hover": { color: "text.primary", bgcolor: "rgba(var(--ink),0.05)" } }}>
                  <CloseRoundedIcon />
                </IconButton>
              </Stack>
            </Box>

            <DialogContent sx={{ p: 3, position: "relative" }}>
              {/* Prix demandé vs estimé */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: "rgba(var(--ink),0.04)",
                    border: "1px solid rgba(var(--ink),0.06)" }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      PRIX DEMANDÉ
                    </Typography>
                    <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
                      ${result.listed_price?.toLocaleString()}
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, borderRadius: 2,
                    bgcolor: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.25)" }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      PRIX ESTIMÉ IA
                    </Typography>
                    <Typography variant="h5" fontWeight={800} className="grad-text" sx={{ mt: 0.5 }}>
                      ${result.estimated_price?.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              {/* Écart + score */}
              <Box sx={{ mt: 2.5, p: 2.5, borderRadius: 2, bgcolor: "rgba(var(--ink),0.03)",
                border: "1px solid rgba(var(--ink),0.06)" }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    Écart vs marché
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color={verdict.color}>
                    {isBelowMarket ? "−" : "+"}{Math.abs(result.difference_pct).toFixed(1)} %
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                  soit {isBelowMarket ? "−" : "+"}${Math.abs(result.difference_usd).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  {isBelowMarket ? " sous le prix du marché" : " au-dessus du prix du marché"}
                </Typography>

                {/* Barre de score animée */}
                <Box sx={{ mt: 2, height: 10, borderRadius: 5,
                  bgcolor: "rgba(var(--ink),0.06)", overflow: "hidden" }}>
                  <Box sx={{
                    height: "100%", width: `${result.score}%`,
                    background: `linear-gradient(90deg, ${verdict.color}, ${verdict.color}80)`,
                    transition: "width 0.9s ease",
                    boxShadow: `0 0 12px ${verdict.color}80`,
                  }} />
                </Box>
                <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Score d'attractivité
                  </Typography>
                  <Typography variant="caption" fontWeight={800} color={verdict.color}>
                    {result.score}/100
                  </Typography>
                </Stack>
              </Box>

              {/* Note de prudence */}
              <Box sx={{
                mt: 2.5, p: 2, borderRadius: 2,
                bgcolor: "rgba(245,158,11,0.08)",
                border: "1px solid rgba(245,158,11,0.25)",
                display: "flex", gap: 1.5, alignItems: "flex-start",
              }}>
                <InfoOutlinedIcon sx={{ color: "#F59E0B", fontSize: 18, mt: 0.2 }} />
                <Typography variant="caption" color="text.secondary">
                  Un prix inférieur à l'estimation ne garantit pas une bonne affaire.
                  Vérifiez l'état mécanique, l'historique d'accidents et le kilométrage réel avant achat.
                </Typography>
              </Box>

              {/* Bouton fermer */}
              <Button
                fullWidth variant="contained" size="large"
                onClick={() => setOpen(false)}
                sx={{ mt: 3, py: 1.3 }}
              >
                Fermer
              </Button>
            </DialogContent>
          </>
        )}
      </Dialog>
    </Box>
  );
}
