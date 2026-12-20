import { useState } from "react";
import { Box, Card, CardContent, TextField, Button, Typography, Grid, Alert, CircularProgress } from "@mui/material";
import { predictPrice } from "../api/client";

export default function Predict() {
  const [form, setForm] = useState({
    manufacturer: "Toyota", model: "Corolla", year: 2019, mileage: 60000,
    fuel_type: "Gasoline", transmission: "Automatic", drivetrain: "FWD",
    accidents_or_damage: 0, one_owner: 1, personal_use_only: 1,
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handlePredict = async () => {
    setLoading(true); setError(null);
    try {
      const r = await predictPrice({
        ...form, year: Number(form.year), mileage: Number(form.mileage),
        accidents_or_damage: Number(form.accidents_or_damage),
        one_owner: Number(form.one_owner), personal_use_only: Number(form.personal_use_only),
      });
      setResult(r.data);
    } catch (e) { setError(e?.response?.data?.detail || e.message); }
    finally { setLoading(false); }
  };
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Estimation de prix</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Grid container spacing={2}>
              {[["manufacturer","Marque"],["model","Modele"],["year","Annee"],["mileage","Kilometrage (miles)"],["fuel_type","Carburant"],["transmission","Transmission"],["drivetrain","Traction"]].map(([name,label]) => (
                <Grid item xs={12} sm={6} key={name}>
                  <TextField fullWidth label={label} name={name} value={form[name]} onChange={handleChange} size="small" />
                </Grid>
              ))}
              <Grid item xs={12}><Button variant="contained" onClick={handlePredict} disabled={loading}>
                {loading ? <CircularProgress size={20} /> : "Estimer le prix"}
              </Button></Grid>
            </Grid>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} md={6}>
          {error && <Alert severity="error">{error}</Alert>}
          {result && (
            <Card><CardContent>
              <Typography color="text.secondary">Prix estime</Typography>
              <Typography variant="h3" color="primary">${result.price_usd?.toLocaleString()}</Typography>
              <Typography variant="caption" display="block" sx={{ mt: 2 }}>Modele : {result.model_version}</Typography>
              <Typography variant="caption" color="text.secondary">{result.disclaimer}</Typography>
            </CardContent></Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
