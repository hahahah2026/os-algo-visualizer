/**
 * Simple footer component for module pages.
 * Shows copyright and version info in a compact bar.
 */
export default function Footer() {
  return (
    <footer className="border-t border-cell-border bg-bg-panel px-6 py-3">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] tracking-[0.05em] text-text-muted">
          OS ALGORITHM VISUALIZER
        </p>
        <p className="font-mono text-[11px] tracking-[0.05em] text-text-muted">
          v1.0.0
        </p>
      </div>
    </footer>
  );
}
