import { useState } from "react";
import { Box, Typography, Grid, TextField, Button, Card, CardContent, CircularProgress, Alert } from "@mui/material";
import { recommend } from "../api/client";

export default function Recommend() {
  const [filters, setFilters] = useState({ budget: 20000, make: "", year_min: 2018, mileage_max: 80000 });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fetch = async () => {
    setLoading(true); setError(null);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v !== "") params[k] = v; });
      const r = await recommend(params);
      setRows(r.data.results || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Recommandations</Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={3}><TextField label="Budget max $" type="number" fullWidth value={filters.budget} onChange={(e) => setFilters({ ...filters, budget: e.target.value })} size="small" /></Grid>
        <Grid item xs={12} sm={3}><TextField label="Marque" fullWidth value={filters.make} onChange={(e) => setFilters({ ...filters, make: e.target.value })} size="small" /></Grid>
        <Grid item xs={12} sm={3}><TextField label="Annee min" type="number" fullWidth value={filters.year_min} onChange={(e) => setFilters({ ...filters, year_min: e.target.value })} size="small" /></Grid>
        <Grid item xs={12} sm={3}><Button variant="contained" fullWidth onClick={fetch}>Recommander</Button></Grid>
      </Grid>
      {error && <Alert severity="error">{error}</Alert>}
      {loading ? <CircularProgress /> : (
        <Grid container spacing={2}>
          {rows.map((car) => (
            <Grid item xs={12} sm={6} md={4} key={car.car_id}>
              <Card><CardContent>
                <Typography variant="h6">{car.manufacturer_canonical} {car.model_canonical}</Typography>
                <Typography color="text.secondary">{car.year} · {Math.round(car.mileage).toLocaleString()} mi</Typography>
                <Typography variant="h5" color="primary" sx={{ mt: 1 }}>${car.price?.toLocaleString()}</Typography>
              </CardContent></Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
