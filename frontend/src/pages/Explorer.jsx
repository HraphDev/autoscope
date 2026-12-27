import { useEffect, useState } from "react";
import { Box, Typography, TextField, Button, Grid, Card, CardContent, CircularProgress, Alert } from "@mui/material";
import { listCars } from "../api/client";

export default function Explorer() {
  const [filters, setFilters] = useState({ make: "Toyota", year_min: 2015, price_max: 50000 });
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fetchCars = async () => {
    setLoading(true); setError(null);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v !== "" && v !== null) params[k] = v; });
      const r = await listCars(params);
      setRows(r.data.results || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { fetchCars(); }, []);
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Explorer</Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 3 }}><TextField label="Marque" fullWidth value={filters.make} onChange={(e) => setFilters({ ...filters, make: e.target.value })} size="small" /></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><TextField label="Annee min" type="number" fullWidth value={filters.year_min} onChange={(e) => setFilters({ ...filters, year_min: e.target.value })} size="small" /></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><TextField label="Prix max $" type="number" fullWidth value={filters.price_max} onChange={(e) => setFilters({ ...filters, price_max: e.target.value })} size="small" /></Grid>
        <Grid size={{ xs: 12, sm: 3 }}><Button variant="contained" fullWidth onClick={fetchCars}>Rechercher</Button></Grid>
      </Grid>
      {error && <Alert severity="error">{error}</Alert>}
      {loading ? <CircularProgress /> : (
        <Grid container spacing={2}>
          {rows.slice(0, 20).map((car) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={car.car_id}>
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
