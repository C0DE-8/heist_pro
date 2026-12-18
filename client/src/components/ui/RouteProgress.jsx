import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import styles from "./RouteProgress.module.css";

export default function RouteProgress() {
  const location = useLocation();
  const previousKey = useRef(location.key);
  const [activeKey, setActiveKey] = useState(null);

  useEffect(() => {
    if (previousKey.current === location.key) return undefined;
    previousKey.current = location.key;
    const frame = window.requestAnimationFrame(() => setActiveKey(location.key));
    const timeout = window.setTimeout(() => {
      setActiveKey((currentKey) => currentKey === location.key ? null : currentKey);
    }, 520);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [location.key]);

  return (
    <AnimatePresence>
      {activeKey ? (
        <Motion.div
          key={activeKey}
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