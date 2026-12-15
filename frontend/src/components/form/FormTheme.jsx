import { findColor } from "./formTheme.js";
import "./form.css";

// Applies a form's chosen site/form background colors to the pages that show the form.
// Colors are scoped to this wrapper, so the navbar, footer and other pages stay white.
export default function FormTheme({ siteColor, formColor, children }) {
  return (
    <div
      className="form-theme"
      style={{
        "--site-bg": findColor(siteColor).hex,
        "--form-bg": findColor(formColor).hex,
      }}
    >
      {children}
    </div>
  );
}
