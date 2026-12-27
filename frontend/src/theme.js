import { createTheme } from "@mui/material/styles";

// Palette du design system AutoScope (dark, indigo/violet).
export const colors = {
  bg: "#0A0C16",
  panel: "#12152A",
  indigo: "#6366F1",
  violet: "#8B5CF6",
  line: "rgba(255,255,255,0.08)",
  glass: "rgba(255,255,255,0.04)",
};

const heading = '"Space Grotesk", "Inter", system-ui, sans-serif';
const headingStyle = { fontFamily: heading, fontWeight: 600, letterSpacing: "-0.01em" };

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#818CF8" },
    secondary: { main: "#A78BFA" },
    success: { main: "#34D399" },
    warning: { main: "#FBBF24" },
    error: { main: "#F87171" },
    background: { default: colors.bg, paper: colors.panel },
    text: { primary: "#E8EAF6", secondary: "#A0A5C0" },
    divider: colors.line,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h1: headingStyle,
    h2: headingStyle,
    h3: headingStyle,
    h4: headingStyle,
    h5: headingStyle,
    h6: headingStyle,
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          minHeight: "100vh",
          backgroundColor: colors.bg,
          backgroundAttachment: "fixed",
          backgroundImage:
            "radial-gradient(1100px 560px at 88% -8%, rgba(99,102,241,0.20), transparent 60%)," +
            "radial-gradient(900px 480px at -8% 8%, rgba(139,92,246,0.13), transparent 55%)",
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: colors.glass,
          border: `1px solid ${colors.line}`,
          backdropFilter: "blur(12px)",
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        containedPrimary: {
          background: `linear-gradient(135deg, ${colors.indigo}, ${colors.violet})`,
          color: "#fff",
          "&:hover": { filter: "brightness(1.1)" },
          "&.Mui-disabled": { background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.35)" },
        },
      },
    },
    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
  },
});

export default theme;
