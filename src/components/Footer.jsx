
export default function Footer() {
  return (
    <footer className="faculty-footer">
      <span>© {new Date().getFullYear()} Faculty Portal</span>
      <span className="footer-divider">|</span>
      <span>
        Developed by <strong>Somnath Mapa</strong>
      </span>
      <span className="footer-divider">|</span>
      <span>
        Guidance by <strong>Dr. Debendranath Das</strong>
      </span>
    </footer>
  );
}
