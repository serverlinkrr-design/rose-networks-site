export function StatusBanner({ text }: { text: string }) {
  return (
    <div className="status-banner">
      <span className="status-dot" />
      <span>{text}</span>
    </div>
  );
}
