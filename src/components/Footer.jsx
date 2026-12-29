
export default function Footer() {
  return (
    <footer className="faculty-footer">
      <span>© {new Date().getFullYear()} Faculty Portal</span>

      <span className="footer-divider">|</span>

      <span className="footer-credit">
        Developed by <strong>Somnath Mapa</strong>
      </span>

      <span className="footer-divider">|</span>

      <span className="footer-credit">
        Guidance by <strong>Dr. Debendranath Das</strong>
      </span>
    </footer>
  );
}
