import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, Chip, Dialog, DialogContent, Grid, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { listCars, goodDeal } from "../api/client";
import BrandLogo from "../components/BrandLogo";
import PageHeader from "../components/PageHeader";

const usd = (v) => `$${Math.round(v || 0).toLocaleString()}`;
const miles = (v) => `${Math.round(v || 0).toLocaleString()} mi`;
const SORTS = { "Prix croissant": (a, b) => a.price - b.price, "Plus récentes": (a, b) => b.year - a.year, "Moins de kilomètres": (a, b) => a.mileage - b.mileage };
const VERDICTS = { good_deal: ["Bonne affaire", "success"], fair: ["Prix correct", "info"], overpriced: ["Trop cher", "warning"] };
const FIELDS = [["make", "Marque"], ["model", "Modèle"], ["year_min", "Année min"], ["price_min", "Prix min $"], ["price_max", "Prix max $"], ["mileage_max", "Miles max"]];
const errorText = (e) => (typeof e?.response?.data?.detail === "string" ? e.response.data.detail : e.message);

function CarDetail({ car, onClose }) {
  const [ai, setAi] = useState({});
  useEffect(() => {
    goodDeal({
      manufacturer: car.manufacturer_canonical, model: car.model_canonical || "Unknown", year: car.year, mileage: car.mileage,
      fuel_type: car.fuel_type || "Gasoline", transmission: car.transmission || "Automatic", drivetrain: car.drivetrain || "FWD",
      accidents_or_damage: Number(car.accidents_or_damage || 0), one_owner: Number(car.one_owner || 0),
      personal_use_only: Number(car.personal_use_only || 0), listed_price: car.price,
    }).then((r) => setAi({ data: r.data })).catch((e) => setAi({ error: errorText(e) }));
  }, [car]);
  const [label, color] = VERDICTS[ai.data?.verdict] || [ai.data?.verdict, "info"];
  const rows = [["Année", car.year], ["Kilométrage", miles(car.mileage)], ["Carburant", car.fuel_type], ["Transmission", car.transmission], ["Traction", car.drivetrain]];
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogContent>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 2 }}>
          <BrandLogo make={car.manufacturer_canonical} size={44} radius={10} />
          <Typography variant="h6">{car.manufacturer_canonical} {car.model_canonical}</Typography>
        </Stack>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>{usd(car.price)}</Typography>
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <Stack key={k} direction="row" sx={{ justifyContent: "space-between", py: 0.5 }}>
            <Typography variant="body2" color="text.secondary">{k}</Typography>
            <Typography variant="body2">{v}</Typography>
          </Stack>
        ))}
        <Box sx={{ mt: 2 }}>
          {ai.error && <Alert severity="error">{ai.error}</Alert>}
          {ai.data && <Alert severity={color}>{label} : estimation du modèle {usd(ai.data.estimated_price)} (prix {Math.abs(ai.data.difference_pct).toFixed(1)} % {ai.data.difference_pct > 0 ? "moins cher" : "plus cher"})</Alert>}
          {!ai.data && !ai.error && <LinearProgress />}
        </Box>
        <Button fullWidth sx={{ mt: 2 }} onClick={onClose}>Fermer</Button>
      </DialogContent>
    </Dialog>
  );
}

export default function Explorer() {
  const [filters, setFilters] = useState({ make: "Toyota", model: "", year_min: 2015, price_min: 3000, price_max: 50000, mileage_max: "" });
  const [rows, setRows] = useState([]);
  const [sort, setSort] = useState("Prix croissant");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const search = async (e) => {
    e?.preventDefault();
    setLoading(true); setError(null);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ""));
      setRows((await listCars({ ...params, limit: 60 })).data.results || []);
    } catch (err) { setRows([]); setError(errorText(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { search(); }, []);

  return (
    <Box>
      <PageHeader title="Explorer" subtitle="Parcourez les annonces et vérifiez chaque prix avec le modèle" />
      <Card sx={{ p: 2, mb: 3 }}>
        <Box component="form" onSubmit={search} sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
          {FIELDS.map(([name, label]) => (
            <TextField key={name} label={label} type={name === "make" || name === "model" ? "text" : "number"}
              value={filters[name]} onChange={(e) => setFilters({ ...filters, [name]: e.target.value })} />
          ))}
          <TextField select label="Trier" value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.keys(SORTS).map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </TextField>
          <Button type="submit" variant="contained">Rechercher</Button>
        </Box>
      </Card>
      {error && <Alert severity="error">{error}</Alert>}
      {loading && <LinearProgress />}
      {!loading && !error && <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>{rows.length} annonces affichées (les moins chères correspondant aux filtres)</Typography>}
      <Grid container spacing={2}>
        {!loading && [...rows].sort(SORTS[sort]).map((car) => (
          <Grid key={car.car_id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
            <Card component="button" onClick={() => setSelected(car)} sx={{ p: 2, width: "100%", height: "100%", textAlign: "left", color: "inherit", font: "inherit", cursor: "pointer", transition: "transform .2s, border-color .2s", "&:hover": { transform: "translateY(-4px)", borderColor: "#8B5CF6" } }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", mb: 1.5 }}>
                <BrandLogo make={car.manufacturer_canonical} size={36} radius={8} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" noWrap>{car.manufacturer_canonical}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>{car.model_canonical || "Modèle non renseigné"}</Typography>
                </Box>
              </Stack>
              <Stack direction="row" spacing={0.5} sx={{ mb: 1 }}>
                <Chip size="small" label={car.year} /><Chip size="small" label={miles(car.mileage)} />
              </Stack>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>{usd(car.price)}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>
      {selected && <CarDetail car={selected} onClose={() => setSelected(null)} />}
    </Box>
  );
}
