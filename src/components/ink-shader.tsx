"use client";
import { useSyncExternalStore } from "react";
import { GrainGradient } from "@paper-design/shaders-react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Slow, dim light with grain, behind a painting. Without WebGL the ink colour behind it stays. */
export function InkShader({ className }: { className?: string }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => true);
  return (
    <div aria-hidden className={className}>
      <GrainGradient className="size-full" colorBack="#15171c" colors={["#33404a", "#1d1e22", "#6b4227"]} shape="corners" softness={1} intensity={0.25} noise={0.25} speed={still ? 0 : 0.35} maxPixelCount={900000} />
    </div>
  );
}
