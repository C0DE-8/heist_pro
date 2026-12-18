// src/components/SkeletonGrid/SkeletonGrid.jsx
import React from "react";
import { motion as Motion } from "framer-motion";
import styles from "./SkeletonGrid.module.css";

export default function SkeletonGrid({ count = 9 }) {
  const items = Array.from({ length: count });
  return (
    <Motion.section className={styles.grid} initial={{ opacity: 0.6 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }}>
      {items.map((_, idx) => (
        <Motion.article key={idx} className={styles.card} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: Math.min(idx * 0.025, 0.15) }}>
          <div className={styles.top}>
            <div className={styles.shimmer} />
          </div>
          <div className={styles.body}>
            <div className={styles.line1} />
            <div className={styles.line2} />
            <div className={styles.row}>
              <div className={styles.box} />
              <div className={styles.box} />
              <div className={styles.box} />
            </div>
            <div className={styles.btnRow}>
              <div className={styles.btn} />
              <div className={styles.btn} />
            </div>
          </div>
        </Motion.article>
      ))}
    </Motion.section>
  );
}
