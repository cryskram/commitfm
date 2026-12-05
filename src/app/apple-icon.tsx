import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f0d18" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <circle cx="15" cy="17" r="12.5" fill="#07060b" />
          <circle cx="15" cy="17" r="11" fill="none" stroke="#ff5fa2" strokeWidth="1.3" strokeOpacity="0.95" />
          <circle cx="15" cy="17" r="8.8" fill="none" stroke="#ff5fa2" strokeWidth="1.3" strokeOpacity="0.6" />
          <circle cx="15" cy="17" r="6.6" fill="none" stroke="#ff5fa2" strokeWidth="1.3" strokeOpacity="0.35" />
          <circle cx="15" cy="17" r="4.4" fill="#ff5fa2" />
          <circle cx="15" cy="17" r="1.1" fill="#0f0d18" />
          <line x1="28" y1="3.5" x2="22.5" y2="13" stroke="#e4def5" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="28" cy="3.5" r="1.8" fill="#948cb3" />
        </svg>
      </div>
    ),
    size,
  );
}
