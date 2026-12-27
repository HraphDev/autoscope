import { Box, CircularProgress, Typography } from "@mui/material";

export default function Loading({ label = "Chargement…" }) {
  return (
    <Box role="status" sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, py: 8 }}>
      <CircularProgress size={32} />
      <Typography variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
    </Box>
  );
}
