import { useEffect, useState } from "react";
import { Alert, Box, Card, Grid, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { marketDashboard, marketMedian } from "../api/client";
import BrandLogo from "../components/BrandLogo";
import PageHeader from "../components/PageHeader";

const usd = (v) => `$${Math.round(v || 0).toLocaleString()}`;

function Panel({ title, size, children }) {
  return (
    <Grid size={size}>
      <Card sx={{ p: 3, height: "100%" }}>
        <Typography variant="h6" sx={{ mb: 2 }}>{title}</Typography>
        {children}
      </Card>
    </Grid>
  );
}

function Chart({ data, x, y, color = "#8B5CF6", height = 280 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(var(--ink),0.08)" vertical={false} />
        <XAxis dataKey={x} interval={0} angle={data.length > 6 ? -30 : 0} textAnchor={data.length > 6 ? "end" : "middle"} height={data.length > 6 ? 80 : 30} tick={{ fontSize: 11 }} />
        <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
        <Tooltip formatter={(v) => [usd(v), "Prix"]} cursor={{ fill: "rgba(var(--ink),0.06)" }} contentStyle={{ background: "var(--pop)", borderRadius: 12 }} />
        <Bar dataKey={y} fill={color} radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function Ranking({ rows, label }) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Stack spacing={1.5}>
      {rows.map((r) => (
        <Stack key={`${r.make}-${r.model || ""}`} direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <BrandLogo make={r.make} size={30} radius={7} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between" }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{label(r)}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap>{r.count.toLocaleString()} · {usd(r.avg_price)}</Typography>
            </Stack>
            <LinearProgress variant="determinate" value={(r.count / max) * 100} sx={{ mt: 0.5, height: 5, borderRadius: 3 }} />
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

export default function Market() {
  const [data, setData] = useState(null);
  const [brands, setBrands] = useState([]);
  const [duel, setDuel] = useState(["Toyota", "BMW"]);
  const [prices, setPrices] = useState([null, null]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([marketDashboard(), marketMedian()])
      .then(([d, m]) => { setData(d.data); setBrands(m.data.results || []); })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    let stale = false;
    setPrices([null, null]);
    Promise.all(duel.map((make) => marketMedian(make)))
      .then((res) => { if (!stale) setPrices(res.map((r) => r.data.results?.[0] || null)); })
      .catch((e) => setError(e.message));
    return () => { stale = true; };
  }, [duel]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!data) return <LinearProgress />;

  const makes = [...new Set([...data.top_makes_us.map((m) => m.make), ...duel])].sort();
  const half = { xs: 12, lg: 6 };

  return (
    <Box>
      <PageHeader title="Analyse du marché" subtitle="Annonces américaines, prix en USD" />
      <Grid container spacing={2.5}>
        <Panel title="Duel de marques (prix moyen)" size={{ xs: 12 }}>
          <Grid container spacing={2}>
            {duel.map((make, i) => (
              <Grid key={i} size={{ xs: 12, sm: 6 }}>
                <Stack spacing={1.5} sx={{ alignItems: "center" }}>
                  <TextField select label={`Marque ${i + 1}`} value={make} onChange={(e) => setDuel(duel.map((d, j) => (j === i ? e.target.value : d)))}>
                    {makes.map((m) => <MenuItem key={m} value={m}>{m}</MenuItem>)}
                  </TextField>
                  <BrandLogo make={make} size={56} radius={12} />
                  <Typography variant="h3" sx={{ fontWeight: 700 }}>{prices[i] ? usd(prices[i].prix_moyen) : "…"}</Typography>
                  <Typography variant="caption" color="text.secondary">{prices[i] ? `${prices[i].n.toLocaleString()} annonces` : " "}</Typography>
                </Stack>
              </Grid>
            ))}
          </Grid>
        </Panel>
        <Panel title="Marques les plus chères en moyenne" size={{ xs: 12 }}>
          <Chart data={brands.slice(0, 15)} x="manufacturer_canonical" y="prix_moyen" height={340} />
        </Panel>
        <Panel title="Modèles les plus annoncés" size={half}>
          <Ranking rows={data.top_models} label={(r) => `${r.make} ${r.model}`} />
        </Panel>
        <Panel title="Électriques et hybrides par marque" size={half}>
          <Ranking rows={data.ev_hybrid_makes} label={(r) => r.make} />
        </Panel>
        <Panel title="Prix médian par décennie" size={half}>
          <Chart data={data.price_by_decade} x="decade" y="median_price" color="#10B981" />
        </Panel>
        <Panel title="Impact d'un accident (prix médian)" size={half}>
          <Chart data={data.condition_price} x="label" y="median_price" color="#F59E0B" />
        </Panel>
      </Grid>
    </Box>
  );
}
