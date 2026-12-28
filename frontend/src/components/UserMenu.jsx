import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, List, ListItemButton, Box, TextField } from "@mui/material";
import { logout } from "./AuthGate";

export default function UserMenu({ pages }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const found = pages.filter((p) => p.label.toLowerCase().includes(query.toLowerCase()));
  const go = (to) => { setOpen(false); setQuery(""); navigate(to); };
  return (
    <>
      <Button color="inherit" onClick={() => setOpen(true)} sx={{ flexShrink: 0 }}>Ctrl K</Button>
      <Box component="span" sx={{ whiteSpace: "nowrap", fontSize: 14 }}>{localStorage.getItem("name")}</Box>
      <Button color="error" variant="outlined" size="small" onClick={() => { navigate("/"); logout(); }} sx={{ flexShrink: 0 }}>Déconnexion</Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <Box component="form" sx={{ p: 2 }} onSubmit={(e) => { e.preventDefault(); if (found[0]) go(found[0].to); }}>
          <TextField autoFocus placeholder="Aller à…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <List>{found.map((p) => <ListItemButton key={p.to} onClick={() => go(p.to)}>{p.label}</ListItemButton>)}</List>
        </Box>
      </Dialog>
    </>
  );
}
