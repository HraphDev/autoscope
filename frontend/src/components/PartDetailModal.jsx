import {
  Box, Chip, Dialog, DialogContent, DialogTitle, IconButton,
  Stack, Typography, Divider, Button,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import BuildRoundedIcon from "@mui/icons-material/BuildRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";

export default function PartDetailModal({ part, open, onClose, mode = "search" }) {
  if (!part) return null;

  const isCompat = mode === "compat";
  const accent = isCompat ? "#10B981" : "#8B5CF6";
  const accentGradient = isCompat
    ? "linear-gradient(135deg, #10B981, #059669)"
    : "linear-gradient(135deg, #6366F1, #8B5CF6)";

  const title = isCompat
    ? part.filter_type?.replace(/_/g, " ").toUpperCase() || "Pièce"
    : part.title || "Pièce";

  const isFitment = part.kind === "fitment";

  const rows = isCompat || isFitment
  ? [
      ["Type de filtre", part.filter_type?.replace(/_/g, " ")],
      ["Référence MANN", part.mann_number],
      ["Période de production", part.production_window],
      ["Moteur compatible", part.engine_description],
      ["Marque véhicule", part.vehicle_make || part.make],
      ["Modèle véhicule", part.vehicle_model || part.model],
    ]
  : [
      ["Marque", part.brand],
      ["Référence OEM", part.oe_number],
      ["Référence fabricant", part.manufacturer_number],
      ["Numéro catalogue", part.catalog_number],
      ["Source", part.source_name || part.source],
      ["Marché", part.market],
    ];

  const cleanRows = rows.filter(([, v]) => v && String(v).trim() !== "" && String(v) !== "None");

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          background: "rgba(20,24,40,0.98)",
          backdropFilter: "blur(20px)",
          border: `1px solid ${accent}40`,
          borderRadius: 3,
          overflow: "hidden",
          position: "relative",
        },
      }}
    >
      {/* Glow d'arrière-plan */}
      <Box sx={{
        position: "absolute", top: -60, right: -60, width: 220, height: 220,
        background: `radial-gradient(circle, ${accent} 0%, transparent 70%)`,
        opacity: 0.35, filter: "blur(40px)", pointerEvents: "none",
      }} />

      <DialogTitle sx={{ position: "relative", pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <Box sx={{
            width: 44, height: 44, borderRadius: 2, flexShrink: 0,
            background: accentGradient,
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: `0 8px 24px ${accent}60`,
          }}>
            {isCompat
              ? <VerifiedRoundedIcon sx={{ color: "#fff", fontSize: 22 }} />
              : <BuildRoundedIcon sx={{ color: "#fff", fontSize: 22 }} />}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary"
              fontWeight={600} textTransform="uppercase" letterSpacing={1}>
              {isCompat ? "Pièce compatible" : "Détail pièce"}
            </Typography>
            <Typography variant="h6" fontWeight={800} sx={{
              overflow: "hidden", textOverflow: "ellipsis",
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical",
            }}>
              {title}
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small"
            sx={{ color: "text.secondary", "&:hover": { color: "text.primary", bgcolor: "rgba(255,255,255,0.05)" } }}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.08)", mx: 3 }} />

      <DialogContent sx={{ pt: 2.5, position: "relative" }}>
        <Stack spacing={1.5}>
          {cleanRows.map(([label, value]) => (
            <Stack
              key={label}
              direction="row"
              justifyContent="space-between"
              alignItems="flex-start"
              spacing={2}
              sx={{
                p: 1.5, borderRadius: 2,
                bgcolor: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.06)",
              }}
            >
              <Typography variant="caption" color="text.secondary"
                fontWeight={600} sx={{ flexShrink: 0, minWidth: 130 }}>
                {label}
              </Typography>
              <Typography variant="body2" fontWeight={600}
                sx={{ textAlign: "right", wordBreak: "break-word" }}>
                {String(value)}
              </Typography>
            </Stack>
          ))}
        </Stack>

        {cleanRows.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", py: 3 }}>
            Aucune information détaillée disponible pour cette pièce.
          </Typography>
        )}

        {/* Note de compatibilité */}
        <Box sx={{
          mt: 2.5, p: 1.5, borderRadius: 2,
          bgcolor: "rgba(245,158,11,0.08)",
          border: "1px solid rgba(245,158,11,0.25)",
          display: "flex", gap: 1, alignItems: "flex-start",
        }}>
          <Typography variant="caption" color="text.secondary">
            ⚠️ <strong>Vérification recommandée</strong> : la compatibilité exacte peut dépendre du moteur,
            de la génération et du VIN. Consultez toujours un professionnel avant achat.
          </Typography>
        </Box>

        {/* Action */}
        {!isCompat && part.part_url && (
          <Button
            fullWidth
            variant="outlined"
            endIcon={<OpenInNewRoundedIcon />}
            component="a"
            href={part.part_url}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              mt: 2, borderColor: `${accent}40`, color: accent,
              "&:hover": { borderColor: accent, bgcolor: `${accent}15` },
            }}
          >
            Voir sur le site source
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
