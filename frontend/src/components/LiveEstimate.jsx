import { useEffect, useState } from "react";
import { Alert, Box, Card, LinearProgress, Slider, Typography } from "@mui/material";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";
import { predictPrice } from "../api/client";

const KM = [0, 25000, 50000, 75000, 100000, 150000, 200000];
const usd = (v) => `$${Math.round(v).toLocaleString()}`;

export default function LiveEstimate({ form, setForm }) {
  const [state, setState] = useState({ price: null, curve: [], error: null, loading: true });

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, loading: true }));
      const base = {
        ...form, year: Number(form.year), mileage: Number(form.mileage),
        accidents_or_damage: Number(form.accidents_or_damage),
        one_owner: Number(form.one_owner), personal_use_only: Number(form.personal_use_only),
      };
      try {
        const points = [...new Set([...KM, base.mileage])].sort((a, b) => a - b);
        const curve = await Promise.all(points.map(async (mileage) =>
          ({ mileage, price: (await predictPrice({ ...base, mileage })).data.price_usd })));
        if (!stale) setState({ curve, price: curve.find((p) => p.mileage === base.mileage).price, error: null, loading: false });
      } catch (e) {
        const d = e?.response?.data?.detail;
        if (!stale) setState({ price: null, curve: [], loading: false, error: typeof d === "string" ? d : e.message });
      }
    }, 350);
    return () => { stale = true; clearTimeout(timer); };
  }, [form]);

  const slider = (name, label, min, max, step, format) => (
    <Box sx={{ mb: 1 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{label} : {format(Number(form[name]))}</Typography>
      <Slider aria-label={label} min={min} max={max} step={step} value={Number(form[name])}
        onChange={(_, v) => setForm((f) => ({ ...f, [name]: v }))} />
    </Box>
  );

  return (
    <Card sx={{ p: 3, mt: 3 }}>
      <Typography variant="h6">Estimation en direct</Typography>
      <Typography variant="h3" className="grad-text" sx={{ my: 1, fontWeight: 700 }}>
        {state.price == null ? "—" : usd(state.price)}
      </Typography>
      <Box sx={{ height: 4 }}>{state.loading && <LinearProgress />}</Box>
      {state.error && <Alert severity="error">{state.error}</Alert>}
      {slider("year", "Année", 2000, 2024, 1, String)}
      {slider("mileage", "Kilométrage", 0, 200000, 1000, (v) => `${v.toLocaleString()} mi`)}
      <Typography variant="caption" color="text.secondary">Valeur estimée selon le kilométrage</Typography>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={state.curve} margin={{ top: 10, right: 16 }}>
          <XAxis dataKey="mileage" type="number" domain={[0, "dataMax"]} tickFormatter={(v) => `${v / 1000}k`} />
          <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
          <Tooltip formatter={(v) => [usd(v), "Prix"]} labelFormatter={(v) => `${v.toLocaleString()} mi`}
            contentStyle={{ background: "var(--pop)", borderRadius: 12 }} />
          <Area dataKey="price" type="monotone" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.2} />
          {state.price != null && <ReferenceDot x={Number(form.mileage)} y={state.price} r={6} fill="#EC4899" />}
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}
