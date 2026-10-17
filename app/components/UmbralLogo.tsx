export default function UmbralLogo() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="5"
          stroke="#38bdf8"
          strokeWidth="1.8"
        />
        <path
          d="M9 12h6"
          stroke="#38bdf8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      <span
        style={{
          fontSize: "18px",
          fontWeight: 500,
          letterSpacing: "-0.3px",
        }}
      >
        Umbral
      </span>
    </div>
  );
}

