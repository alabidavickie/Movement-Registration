import { ImageResponse } from "next/og";

export const alt = "Join The Movement: registration is open";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const grid = [];
  for (let x = 0; x <= 1200; x += 60) grid.push(<div key={"x" + x} style={{ position: "absolute", left: x, top: 0, width: 1, height: 630, background: "rgba(0,231,1,0.09)" }} />);
  for (let y = 0; y <= 630; y += 60) grid.push(<div key={"y" + y} style={{ position: "absolute", top: y, left: 0, height: 1, width: 1200, background: "rgba(0,231,1,0.09)" }} />);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#000", position: "relative", color: "#fff", fontFamily: "sans-serif" }}>
        {grid}
        <div style={{ position: "absolute", right: -160, top: -220, width: 900, height: 900, borderRadius: 900, background: "radial-gradient(circle, rgba(0,231,1,0.35), rgba(0,231,1,0) 65%)", display: "flex" }} />
        <svg width="460" height="420" viewBox="0 0 220 200" style={{ position: "absolute", right: 70, top: 110 }}>
          <path d="M8 152 L95 10 L170 135 Q178 148 192 148 L212 148" fill="none" stroke="#00e701" strokeWidth="16" strokeLinejoin="round" strokeLinecap="square" />
          <path d="M8 152 L32 190" fill="none" stroke="#00e701" strokeWidth="16" strokeLinecap="square" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", padding: "70px 80px", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, letterSpacing: 6, color: "#00e701", fontWeight: 700 }}>
            <div style={{ width: 16, height: 16, borderRadius: 16, background: "#00e701", display: "flex" }} />
            REGISTRATION OPEN
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 128, fontWeight: 900, lineHeight: 0.95, letterSpacing: -3 }}>
            <span>JOIN</span>
            <span style={{ color: "#00e701" }}>THE</span>
            <span>MOVEMENT</span>
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#bdbdb8" }}>Community members and guests welcome</div>
        </div>
      </div>
    ),
    size
  );
}
