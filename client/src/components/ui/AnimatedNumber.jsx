import { useEffect } from "react";
import { animate, motion as Motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

export default function AnimatedNumber({ value }) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const count = useMotionValue(0);
  const prefersReducedMotion = useReducedMotion();
  const formattedCount = useTransform(count, (current) =>
    (current === target ? target : Math.trunc(current)).toLocaleString()
  );

  useEffect(() => {
    if (prefersReducedMotion) {
      count.set(target);
      return undefined;
    }

    const controls = animate(count, target, { duration: 0.7, ease: "easeOut" });
    return () => controls.stop();
  }, [count, prefersReducedMotion, target]);

  if (prefersReducedMotion) return <span>{target.toLocaleString()}</span>;

  return <Motion.span>{formattedCount}</Motion.span>;
}