import { ImageResponse } from "next/og";

export const alt =
  "After Hours · Felix Nampanya · Evenmint, Utamado, and Floating Scratchpad";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 72,
          background: "linear-gradient(145deg, #14110f 0%, #3d291d 60%, #162737 100%)",
          color: "#fbf2e6",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
          After Hours
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 28,
            fontWeight: 500,
            opacity: 0.92,
            maxWidth: 900,
            lineHeight: 1.35,
          }}
        >
          Felix Nampanya · Software engineer
        </div>
        <div
          style={{
            marginTop: 36,
            fontSize: 22,
            fontWeight: 500,
            opacity: 0.88,
            paddingTop: 28,
            borderTop: "1px solid rgba(248,250,252,0.35)",
            maxWidth: 920,
            lineHeight: 1.4,
          }}
        >
          Evenmint &nbsp; / &nbsp; Utamado &nbsp; / &nbsp; Floating Scratchpad
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
