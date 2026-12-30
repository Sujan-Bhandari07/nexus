"use client";

import { Moon, Sun } from "lucide-react";
import { useNexusTheme } from "../../../../components/providers";

export default function AppearanceSettingsPage() {
  const { theme, setTheme } = useNexusTheme();
  return <>
    <div className="page-heading"><div><h1>Appearance</h1><p>Choose how Nexus looks on this device.</p></div></div>
    <section className="card settings-panel appearance-panel">
      <h2>Theme</h2>
      <p>Choose a comfortable contrast for your workspace.</p>
      <div className="theme-options" role="group" aria-label="Color theme">
        <button type="button" className={`theme-option ${theme === "light" ? "selected" : ""}`} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>
          <span className="theme-swatch light-swatch"><Sun size={17} /></span><span><strong>Light</strong><small>Bright neutral surfaces</small></span>
        </button>
        <button type="button" className={`theme-option ${theme === "dark" ? "selected" : ""}`} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>
          <span className="theme-swatch dark-swatch"><Moon size={17} /></span><span><strong>Dark</strong><small>Low light workspace</small></span>
        </button>
      </div>
    </section>
  </>;
}
