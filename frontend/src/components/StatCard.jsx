import { Box, Card, CardContent, Typography } from "@mui/material";
import { colors } from "../theme";

export default function StatCard({ label, value, hint, icon: Icon }) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>{label}</Typography>
          <Typography variant="h4" component="p" sx={{ mt: 0.5, fontWeight: 700 }}>{value}</Typography>
          {hint && <Typography variant="caption" sx={{ color: "text.secondary" }}>{hint}</Typography>}
        </Box>
        {Icon && (
          <Box
            sx={{
              width: 40, height: 40, borderRadius: 2, flexShrink: 0, display: "grid", placeItems: "center",
              backgroundColor: "rgba(129,140,248,0.14)", border: `1px solid ${colors.line}`,
            }}
          >
            <Icon sx={{ color: "primary.main" }} />
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
