import { useEffect, useState } from "react";
import { Box } from "@mui/material";
import { getLogoUrl } from "../utils/brandLogos";

export default function BrandLogo({ make, size = 36, radius = 10 }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setUrl(null);
    setFailed(false);
    getLogoUrl(make).then((u) => { if (alive) setUrl(u); });
    return () => { alive = false; };
  }, [make]);

  const initials = (make || "?")
    .split(/[\s-]+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (!url || failed) {
    return (
      <Box sx={{
        width: size, height: size, borderRadius: `${radius}px`, flexShrink: 0,
        background: "linear-gradient(135deg, #6366F1, #8B5CF6)",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#fff", fontWeight: 800, fontSize: size * 0.36,
        boxShadow: "0 6px 18px rgba(99,102,241,0.35)",
      }}>
        {initials}
      </Box>
    );
  }

  return (
    <Box sx={{
      width: size, height: size, flexShrink: 0,
      display: "flex", alignItems: "center", justifyContent: "center",
      filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.45))",
    }}>
      <img
        src={url}
        alt={`${make} logo`}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block", background: "transparent" }}
      />
    </Box>
  );
}
