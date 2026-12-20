import { useEffect, useState } from "react";
import { Box, Card, CardContent, Typography, Grid, CircularProgress, Alert } from "@mui/material";
import { marketStats } from "../api/client";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    marketStats().then((r) => setStats(r.data)).catch((e) => setError(e.message));
  }, []);
  if (error) return <Alert severity="error">Erreur : {error}</Alert>;
  if (!stats) return <Box sx={{ p: 4 }}><CircularProgress /></Box>;
  const c = stats.cars || {};
  const m = stats.vehicles_ref_maroc || {};
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Dashboard AutoScope</Typography>
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} sm={6} md={3}><Card><CardContent>
          <Typography color="text.secondary">Voitures analysees</Typography>
          <Typography variant="h4">{(c.total_cars || 0).toLocaleString()}</Typography>
        </CardContent></Card></Grid>
        <Grid item xs={12} sm={6} md={3}><Card><CardContent>
          <Typography color="text.secondary">Prix moyen</Typography>
          <Typography variant="h4">${(c.avg_price || 0).toLocaleString()}</Typography>
        </CardContent></Card></Grid>
        <Grid item xs={12} sm={6} md={3}><Card><CardContent>
          <Typography color="text.secondary">Kilometrage moyen</Typography>
          <Typography variant="h4">{(c.avg_mileage || 0).toLocaleString()} mi</Typography>
        </CardContent></Card></Grid>
        <Grid item xs={12} sm={6} md={3}><Card><CardContent>
          <Typography color="text.secondary">Marques (US / Maroc)</Typography>
          <Typography variant="h4">{c.makes_count || 0} / {m.makes_ma || 0}</Typography>
        </CardContent></Card></Grid>
      </Grid>
    </Box>
  );
}
