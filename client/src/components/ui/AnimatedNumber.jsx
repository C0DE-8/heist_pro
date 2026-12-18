import { useEffect } from "react";
import { animate, motion as Motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

export default function AnimatedNumber({ value }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const count = useMotionValue(0);
  const prefersReducedMotion = useReducedMotion();
  const formattedCount = useTransform(count, (current) => Math.round(current).toLocaleString());

  useEffect(() => {
    if (prefersReducedMotion) {
      count.set(target);
      return undefined;
    }

    const controls = animate(count, target, { duration: 0.7, ease: "easeOut" });
    return () => controls.stop();
  }, [count, prefersReducedMotion, target]);

  return <Motion.span>{formattedCount}</Motion.span>;
}