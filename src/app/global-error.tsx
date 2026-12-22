"use client"; // Error boundaries must be Client Components

// The root layout failed, so this page brings its own html and body and plain styles.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  console.error(error);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100svh", display: "grid", placeItems: "center", background: "#faf9f6", color: "#1b1c20", fontFamily: "Georgia, serif", textAlign: "center", padding: 24 }}>
        <div style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 40, fontWeight: 500, margin: "0 0 16px" }}>Something went <em style={{ color: "#8f3e29" }}>wrong.</em></h1>
          <p style={{ fontFamily: "system-ui, sans-serif", color: "#595a60", fontSize: 18, lineHeight: 1.5 }}>Lacuna could not load. Nothing was saved or sent.</p>
          <button onClick={() => retry()} style={{ marginTop: 16, padding: "10px 18px", borderRadius: 10, border: 0, background: "#202227", color: "#faf9f6", fontSize: 16, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
