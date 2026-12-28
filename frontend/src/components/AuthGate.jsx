import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, Stack, TextField, Typography } from "@mui/material";
import { authRequest } from "../api/client";

export function logout() { window.dispatchEvent(new Event("logout")); }

export default function AuthGate({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const out = () => { localStorage.removeItem("token"); localStorage.removeItem("name"); setToken(null); };
    window.addEventListener("logout", out);
    return () => window.removeEventListener("logout", out);
  }, []);

  if (token) return children;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const { data } = await authRequest(mode, form);
      localStorage.setItem("token", data.token); localStorage.setItem("name", data.name);
      setForm({ name: "", email: "", password: "" }); setToken(data.token);
    } catch (err) {
      const d = err.response?.data?.detail;
      setError(typeof d === "string" ? d : "Vérifie l'e-mail et le mot de passe (8 caractères minimum)");
    } finally { setBusy(false); }
  };
  const field = (name, label, type = "text") => (
    <TextField required label={label} type={type} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
  );

  return (
    <Box sx={{ minHeight: "100vh", display: "grid", placeItems: "center", p: 2 }}>
      <Card component="form" onSubmit={submit} sx={{ p: 4, width: "100%", maxWidth: 400 }}>
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ textAlign: "center" }}>AutoScope</Typography>
          <Typography color="text.secondary" sx={{ textAlign: "center" }}>{mode === "login" ? "Connecte-toi à ton espace" : "Crée ton compte"}</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          {mode === "register" && field("name", "Nom")}
          {field("email", "E-mail", "email")}
          {field("password", "Mot de passe", "password")}
          <Button type="submit" variant="contained" size="large" disabled={busy}>{mode === "login" ? "Se connecter" : "S'inscrire"}</Button>
          <Button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(null); }}>
            {mode === "login" ? "Pas de compte ? S'inscrire" : "J'ai déjà un compte"}
          </Button>
        </Stack>
      </Card>
    </Box>
  );
}
