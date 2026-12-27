import { useState } from "react";
import {
  Alert, Box, Button, Card, Chip, Grid, Stack,
  Tab, Tabs, TextField, Typography, CircularProgress,
} from "@mui/material";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import BuildRoundedIcon from "@mui/icons-material/BuildRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { searchParts, checkCompatibility } from "../api/client";
import PageHeader from "../components/PageHeader";
import PartDetailModal from "../components/PartDetailModal";

export default function Parts() {
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState("oil filter");
  const [make, setMake] = useState("Toyota");
  const [model, setModel] = useState("Corolla");
  const [year, setYear] = useState(2019);
  const [searchResults, setSearchResults] = useState([]);
  const [compatParts, setCompatParts] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [checked, setChecked] = useState(false);
  const [selectedPart, setSelectedPart] = useState(null);
  const [modalMode, setModalMode] = useState("search");

  const doSearch = async () => {
    setLoading(true); setError(null); setSearched(true);
    try {
      const r = await searchParts({ q });
      setSearchResults(r.data.results || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const doCompat = async () => {
    setLoading(true); setError(null); setChecked(true);
    try {
      const r = await checkCompatibility({ make, model, year: Number(year) });
      setCompatParts(r.data.parts || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const renderSkeletonGrid = (n = 12) => (
    <Grid container spacing={2}>
      {Array.from({ length: n }).map((_, i) => (
        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
          <Box className="skeleton" sx={{ height: 130, borderRadius: 3 }} />
        </Grid>
      ))}
    </Grid>
  );

  const renderEmpty = (icon, title, subtitle, color = "#8B5CF6") => (
    <Card sx={{
      p: 5, textAlign: "center",
      border: "1px dashed rgba(var(--ink),0.15)",
      background: "rgba(var(--ink),0.02)",
    }}>
      <Box sx={{ color, mb: 2, "& svg": { fontSize: 56 } }}>{icon}</Box>
      <Typography variant="h6" fontWeight={700}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 400, mx: "auto" }}>
        {subtitle}
      </Typography>
    </Card>
  );

  return (
    <Box className="fade-up">
      <PageHeader
        title="Pièces détachées"
        subtitle="Recherchez et vérifiez la compatibilité des pièces avec votre véhicule"
      />

      {/* Tabs */}
      <Card sx={{
        mb: 3, p: 0.5,
        background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.04))",
        border: "1px solid rgba(139,92,246,0.2)",
      }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{
            "& .MuiTab-root": {
              textTransform: "none", fontWeight: 600, fontSize: 14,
              color: "text.secondary",
              "&.Mui-selected": { color: "#A78BFA" },
            },
            "& .MuiTabs-indicator": {
              backgroundColor: "#8B5CF6", height: 3, borderRadius: 2,
            },
          }}
        >
          <Tab icon={<SearchRoundedIcon />} iconPosition="start" label="Recherche par nom" />
          <Tab icon={<VerifiedRoundedIcon />} iconPosition="start" label="Compatibilité véhicule" />
        </Tabs>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* ================= ONGLET 0 : RECHERCHE ================= */}
      {tab === 0 && (
        <Box>
          {/* Barre de recherche horizontale - pleine largeur */}
          <Card sx={{
            p: 3, mb: 3, position: "relative", overflow: "hidden",
            background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.05))",
            border: "1px solid rgba(139,92,246,0.3)",
          }}>
            <Box sx={{
              position: "absolute", top: -50, right: -50, width: 200, height: 200,
              background: "radial-gradient(circle, #8B5CF6 0%, transparent 70%)",
              opacity: 0.2, filter: "blur(30px)",
            }} />
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "stretch", md: "center" }}
              sx={{ position: "relative" }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0 }}>
                <Box sx={{
                  width: 40, height: 40, borderRadius: 2,
                  background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: "0 6px 20px rgba(99,102,241,0.4)",
                }}>
                  <BuildRoundedIcon sx={{ color: "#fff", fontSize: 20 }} />
                </Box>
                <Typography variant="h6" fontWeight={700}>Recherche</Typography>
              </Stack>
              <TextField
                value={q} onChange={(e) => setQ(e.target.value)}
                size="small" label="Mot-clé (ex: oil filter, brake…)"
                sx={{ flex: 1, minWidth: 200 }}
              />
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <SearchRoundedIcon />}
                onClick={doSearch} disabled={loading}
                sx={{ py: 1.2, px: 3, flexShrink: 0 }}
              >
                {loading ? "Recherche…" : "Rechercher"}
              </Button>
            </Stack>
          </Card>

          {/* Résultats pleine largeur */}
          {loading ? renderSkeletonGrid(12) : !searched ? (
            renderEmpty(
              <BuildRoundedIcon />,
              "Lancez une recherche",
              "Entrez un mot-clé pour explorer le catalogue de pièces"
            )
          ) : searchResults.length === 0 ? (
            renderEmpty(
              <BuildRoundedIcon />,
              "Aucune pièce trouvée",
              "Essayez un autre mot-clé (brand, référence OEM…)"
            )
          ) : (
            <>
              <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap" }} useFlexGap>
                <Chip
                  label={`${searchResults.length} pièces trouvées`}
                  size="small"
                  sx={{
                    bgcolor: "rgba(139,92,246,0.15)", color: "var(--soft)",
                    fontWeight: 600, border: "1px solid rgba(139,92,246,0.3)",
                  }}
                />
              </Stack>
              <Grid container spacing={2}>
  {searchResults.slice(0, 24).map((p, i) => {
    const isFit = p.kind === "fitment";
    return (
      <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
        <Card
          onClick={() => { setSelectedPart(p); setModalMode("search"); }}
          sx={{
            p: 2.5, height: 160, display: "flex", flexDirection: "column",
            cursor: "pointer", transition: "all 0.25s",
            background: isFit
              ? "linear-gradient(135deg, rgba(16,185,129,0.06), rgba(var(--ink),0.02))"
              : "rgba(var(--ink),0.03)",
            border: isFit ? "1px solid rgba(16,185,129,0.2)" : "1px solid rgba(var(--ink),0.08)",
            "&:hover": {
              borderColor: isFit ? "rgba(16,185,129,0.5)" : "rgba(139,92,246,0.4)",
              transform: "translateY(-3px)",
              boxShadow: isFit ? "0 12px 32px rgba(16,185,129,0.25)" : "0 12px 32px rgba(99,102,241,0.25)",
            },
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} sx={{
            mb: 1.5, minHeight: 40,
            display: "-webkit-box", WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical", overflow: "hidden",
          }}>
            {p.title || "Pièce"}
          </Typography>
          <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", mt: "auto" }} useFlexGap>
            {isFit && (
              <Chip label="MANN" size="small"
                sx={{ bgcolor: "rgba(16,185,129,0.15)", color: "#10B981", fontWeight: 600, fontSize: 10, height: 22 }} />
            )}
            {!isFit && p.brand && (
              <Chip label={p.brand} size="small"
                sx={{ bgcolor: "rgba(139,92,246,0.15)", color: "#A78BFA", fontWeight: 600, fontSize: 10, height: 22 }} />
            )}
            {p.oe_number && (
              <Chip label={`${isFit ? 'MANN' : 'OEM'} ${p.oe_number}`} size="small"
                sx={{ bgcolor: "rgba(var(--ink),0.06)", color: "#94A3B8", fontSize: 10, height: 22 }} />
            )}
          </Stack>
        </Card>
      </Grid>
    );
  })}
</Grid>
            </>
          )}
        </Box>
      )}

      {/* ================= ONGLET 1 : COMPATIBILITÉ ================= */}
      {tab === 1 && (
        <Box>
          {/* Barre véhicule horizontale - pleine largeur */}
          <Card sx={{
            p: 3, mb: 3, position: "relative", overflow: "hidden",
            background: "linear-gradient(135deg, rgba(16,185,129,0.12), rgba(5,150,105,0.05))",
            border: "1px solid rgba(16,185,129,0.3)",
          }}>
            <Box sx={{
              position: "absolute", top: -50, right: -50, width: 200, height: 200,
              background: "radial-gradient(circle, #10B981 0%, transparent 70%)",
              opacity: 0.2, filter: "blur(30px)",
            }} />
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "stretch", md: "center" }}
              sx={{ position: "relative" }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0 }}>
                <Box sx={{
                  width: 40, height: 40, borderRadius: 2,
                  background: "linear-gradient(135deg, #10B981, #059669)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  boxShadow: "0 6px 20px rgba(16,185,129,0.4)",
                }}>
                  <VerifiedRoundedIcon sx={{ color: "#fff", fontSize: 20 }} />
                </Box>
                <Typography variant="h6" fontWeight={700}>Votre véhicule</Typography>
              </Stack>
              <TextField
                value={make} onChange={(e) => setMake(e.target.value)}
                size="small" label="Marque" sx={{ flex: 1, minWidth: 120 }}
              />
              <TextField
                value={model} onChange={(e) => setModel(e.target.value)}
                size="small" label="Modèle" sx={{ flex: 1, minWidth: 120 }}
              />
              <TextField
                type="number" value={year} onChange={(e) => setYear(e.target.value)}
                size="small" label="Année" sx={{ width: 110, flexShrink: 0 }}
              />
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <VerifiedRoundedIcon />}
                onClick={doCompat} disabled={loading}
                sx={{ py: 1.2, px: 3, flexShrink: 0 }}
              >
                {loading ? "Vérification…" : "Vérifier"}
              </Button>
            </Stack>
          </Card>

          {/* Résultats pleine largeur */}
          {loading ? renderSkeletonGrid(12) : !checked ? (
            renderEmpty(
              <VerifiedRoundedIcon />,
              "Vérifiez la compatibilité",
              "Entrez votre véhicule pour découvrir les pièces compatibles",
              "#10B981"
            )
          ) : compatParts.length === 0 ? (
            renderEmpty(
              <VerifiedRoundedIcon />,
              "Aucune pièce compatible",
              "Ce véhicule n'est pas couvert par notre catalogue actuel",
              "#10B981"
            )
          ) : (
            <>
              <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: "wrap" }} useFlexGap>
                <Chip label={`${compatParts.length} pièces compatibles`} size="small"
                  sx={{ bgcolor: "rgba(16,185,129,0.15)", color: "#10B981", fontWeight: 600, border: "1px solid rgba(16,185,129,0.3)" }} />
                <Chip label={`${make} ${model} · ${year}`} size="small"
                  sx={{ bgcolor: "rgba(139,92,246,0.15)", color: "#A78BFA", fontWeight: 600, border: "1px solid rgba(139,92,246,0.3)" }} />
              </Stack>
              <Grid container spacing={2}>
                {compatParts.slice(0, 24).map((p, i) => (
                  <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={i}>
                    <Card
                      onClick={() => { setSelectedPart(p); setModalMode("compat"); }}
                      sx={{
                      p: 2.5, height: 130, display: "flex", flexDirection: "column",
                      cursor: "pointer",
                      transition: "all 0.25s",
                      background: "linear-gradient(135deg, rgba(16,185,129,0.06), rgba(var(--ink),0.02))",
                      border: "1px solid rgba(16,185,129,0.2)",
                      "&:hover": {
                        borderColor: "rgba(16,185,129,0.5)",
                        transform: "translateY(-3px)",
                        boxShadow: "0 12px 32px rgba(16,185,129,0.25)",
                      },
                    }}>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                        <Box sx={{
                          width: 26, height: 26, borderRadius: 1.5, flexShrink: 0,
                          background: "linear-gradient(135deg, #10B981, #059669)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}>
                          <VerifiedRoundedIcon sx={{ color: "#fff", fontSize: 15 }} />
                        </Box>
                        <Typography
                          variant="subtitle2" fontWeight={700}
                          sx={{
                            flex: 1, minWidth: 0, fontSize: 13,
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          }}
                        >
                          {p.filter_type?.replace(/_/g, " ").toUpperCase() || "Pièce"}
                        </Typography>
                      </Stack>

                      <Typography variant="caption" color="text.secondary" noWrap
                        sx={{ mb: 1.5, minHeight: 16, fontSize: 11 }}>
                        {p.engine_description || "Moteur compatible"}
                      </Typography>

                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: "auto" }}>
                        <Chip label={p.mann_number || "—"} size="small"
                          sx={{ bgcolor: "rgba(99,102,241,0.15)", color: "#A78BFA", fontWeight: 700, fontSize: 10, height: 22 }} />
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                          {p.production_window || "—"}
                        </Typography>
                      </Stack>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </>
          )}
        </Box>
      )}

      {/* Note pédagogique */}
      <Box sx={{
        mt: 4, p: 2.5, borderRadius: 2,
        bgcolor: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)",
        display: "flex", gap: 1.5, alignItems: "flex-start",
      }}>
        <InfoOutlinedIcon sx={{ color: "#F59E0B", fontSize: 20, mt: 0.2 }} />
        <Typography variant="caption" color="text.secondary">
          <strong>À propos des compatibilités :</strong> les données proviennent du catalogue MANN+Hummel (filtres) et du catalogue vendeur.
          La compatibilité exacte peut dépendre du moteur, de la génération et du VIN.
        </Typography>
      </Box>

      <PartDetailModal
        part={selectedPart}
        open={!!selectedPart}
        onClose={() => setSelectedPart(null)}
        mode={modalMode}
      />
    </Box>
  );
}
