import { useEffect, useState } from "react";
import { Box, Typography, CircularProgress, Alert, Card, CardContent } from "@mui/material";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { marketMedian } from "../api/client";

export default function Market() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    marketMedian().then((r) => setRows(r.data.results || [])).catch((e) => setError(e.message));
  }, []);
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!rows.length) return <Box sx={{ p: 4 }}><CircularProgress /></Box>;
  const data = rows.slice(0, 15).map((r) => ({ name: r.manufacturer_canonical, prix: Math.round(r.prix_moyen) }));
  return (
    <Box>
      <Typography variant="h4" gutterBottom>Analyse du marche</Typography>
      <Typography color="text.secondary" gutterBottom>Prix moyen par marque (top 15)</Typography>
      <Card sx={{ mt: 2 }}><CardContent>
        <ResponsiveContainer width="100%" height={420}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-25} textAnchor="end" height={80} interval={0} />
            <YAxis />
            <Tooltip formatter={(v) => `$${v.toLocaleString()}`} />
            <Bar dataKey="prix" fill="#1976d2" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent></Card>
    </Box>
  );
}
