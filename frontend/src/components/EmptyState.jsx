import { Box, Typography } from "@mui/material";
import { colors } from "../theme";

export default function EmptyState({ title, message, action }) {
  return (
    <Box
      sx={{
        textAlign: "center", py: 8, px: 3, borderRadius: 3,
        border: `1px dashed ${colors.line}`, backgroundColor: colors.glass,
      }}
    >
      <Typography variant="h6" component="h2">{title}</Typography>
      {message && (
        <Typography sx={{ color: "text.secondary", mt: 1, mx: "auto", maxWidth: "60ch" }}>{message}</Typography>
      )}
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Box>
  );
}
