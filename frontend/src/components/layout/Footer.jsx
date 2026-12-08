/** Page footer (scrolls with the page, not sticky) */
export default function Footer() {
  return (
    <footer className="footer">
      <span>&copy; {new Date().getFullYear()} Tickbox</span>
    </footer>
  );
}
