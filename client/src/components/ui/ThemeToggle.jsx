import { useEffect, useState } from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { Contrast, Moon } from "lucide-react";
import styles from "./ThemeToggle.module.css";

const THEME_KEY = "copupbid-theme";
const THEME_EVENT = "copupbid-theme-change";

function readTheme() {
  return localStorage.getItem(THEME_KEY) === "contrast" ? "contrast" : "standard";
}

function applyTheme(theme) {
  if (theme === "contrast") {
    document.documentElement.dataset.copupTheme = "contrast";
  } else {
    delete document.documentElement.dataset.copupTheme;
  }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  const isContrast = theme === "contrast";

  useEffect(() => {
    applyTheme(theme);
    const syncTheme = () => setTheme(readTheme());
    window.addEventListener("storage", syncTheme);
    window.addEventListener(THEME_EVENT, syncTheme);
    return () => {
      window.removeEventListener("storage", syncTheme);
      window.removeEventListener(THEME_EVENT, syncTheme);
    };
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = isContrast ? "standard" : "contrast";
    localStorage.setItem(THEME_KEY, nextTheme);
    applyTheme(nextTheme);
    setTheme(nextTheme);
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={toggleTheme}
      aria-label={`Switch to ${isContrast ? "standard" : "high contrast"} theme`}
      aria-pressed={isContrast}
      title={`Switch to ${isContrast ? "standard" : "high contrast"} theme`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <Motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -35, scale: 0.75 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 35, scale: 0.75 }}
          transition={{ duration: 0.16 }}
          aria-hidden="true"
        >
          {isContrast ? <Contrast size={17} /> : <Moon size={17} />}
        </Motion.span>
      </AnimatePresence>
    </button>
  );
}