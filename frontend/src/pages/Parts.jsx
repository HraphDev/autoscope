import { useState } from "react";
import { Box, Typography, Grid, TextField, Button, Card, CardContent, Alert, CircularProgress } from "@mui/material";
import { searchParts, checkCompatibility } from "../api/client";

export default function Parts() {
  const [q, setQ] = useState("oil filter");
  const [make, setMake] = useState("Toyota");
  const [model, setModel] = useState("Corolla");
  const [year, setYear] = useState(2019);
  const [searchResults, setSearchResults] = useState([]);
  const [compatParts, setCompatParts] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const doSearch = async () => {
    setLoading(true); setError(null);
    try { const r = await searchParts({ q }); setSearchResults(r.data.results || []); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  const doCompat = async () => {
    setLoading(true); setError(null);
    try { const r = await checkCompatibility({ make, model, year: Number(year) }); setCompatParts(r.data.parts || []); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Pieces detachees</Typography>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" gutterBottom>Recherche</Typography>
            <TextField fullWidth value={q} onChange={(e) => setQ(e.target.value)} size="small" label="Mot-cle" sx={{ mb: 2 }} />
            <Button variant="contained" onClick={doSearch} disabled={loading}>Rechercher</Button>
            {searchResults.slice(0, 10).map((p, i) => (
              <Box key={i} sx={{ mt: 1, p: 1, bgcolor: "#f5f5f5", borderRadius: 1 }}>
                <Typography variant="body2"><strong>{p.title}</strong> — {p.brand} — {p.oe_number}</Typography>
              </Box>
            ))}
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" gutterBottom>Compatibilite vehicule</Typography>
            <Grid container spacing={1}>
              <Grid item xs={6}><TextField fullWidth value={make} onChange={(e) => setMake(e.target.value)} label="Marque" size="small" /></Grid>
              <Grid item xs={6}><TextField fullWidth value={model} onChange={(e) => setModel(e.target.value)} label="Modele" size="small" /></Grid>
              <Grid item xs={6}><TextField fullWidth type="number" value={year} onChange={(e) => setYear(e.target.value)} label="Annee" size="small" /></Grid>
              <Grid item xs={6}><Button variant="contained" fullWidth onClick={doCompat} disabled={loading}>Verifier</Button></Grid>
            </Grid>
            {compatParts.slice(0, 10).map((p, i) => (
              <Box key={i} sx={{ mt: 1, p: 1, bgcolor: "#e3f2fd", borderRadius: 1 }}>
                <Typography variant="body2"><strong>{p.filter_type}</strong> — {p.mann_number} — {p.production_window}</Typography>
              </Box>
            ))}
          </CardContent></Card>
        </Grid>
      </Grid>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    </Box>
  );
}
