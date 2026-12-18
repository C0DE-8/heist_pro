import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import styles from "./RouteProgress.module.css";

export default function RouteProgress() {
  const location = useLocation();
  const previousKey = useRef(location.key);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (previousKey.current === location.key) return undefined;
    previousKey.current = location.key;
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 520);
    return () => window.clearTimeout(timeout);
  }, [location.key]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className={styles.progress}
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 0.88, opacity: 1 }}
          exit={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          aria-hidden="true"
        />
      ) : null}
    </AnimatePresence>
  );
}