export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
      <div>
        <p style={{ color: "var(--green)", fontWeight: 800, letterSpacing: ".18em", fontSize: 12 }}>404</p>
        <h1 style={{ fontFamily: "var(--display)", fontSize: 40, margin: "8px 0 16px" }}>Page not found</h1>
        <a href="/" style={{ fontWeight: 700 }}>Back to registration</a>
      </div>
    </main>
  );
}
