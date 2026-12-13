"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { useMotionPreference } from "./useMotionPreference";

/** Smoothly counts from the previous value to `target` (Count Up motion). */
export function useCountUp(target: number, duration = 0.9) {
  const { reduced } = useMotionPreference();
  const [value, setValue] = useState(target);
  const previous = useRef(target);

  useEffect(() => {
    if (reduced) {
      previous.current = target;
      // Reduced motion: jump straight to the final value.
      const frame = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(frame);
    }
    const controls = animate(previous.current, target, {
      duration,
      ease: "easeOut",
      onUpdate: (latest) => setValue(Math.round(latest)),
      onComplete: () => {
        previous.current = target;
      },
    });
    return () => {
      previous.current = target;
      controls.stop();
    };
  }, [target, duration, reduced]);

  return value;
}
