
export default function Footer() {
  return (
    <footer className="faculty-footer">
      <span>© {new Date().getFullYear()} Faculty Portal</span>
      <span className="footer-divider">|</span>
      <span className="footer-credit">
        Developed by <strong>Somnath</strong>
      </span>
    </footer>
  );
}
