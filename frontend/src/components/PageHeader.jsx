import { Box, Typography } from "@mui/material";

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 2, mb: 4 }}>
      <Box>
        <Typography variant="h4" component="h1">{title}</Typography>
        {subtitle && (
          <Typography sx={{ color: "text.secondary", mt: 0.75, maxWidth: "70ch" }}>{subtitle}</Typography>
        )}
      </Box>
      {actions && <Box>{actions}</Box>}
    </Box>
  );
}
