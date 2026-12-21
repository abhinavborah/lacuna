"use client";
import { useSyncExternalStore } from "react";
import { GrainGradient } from "@paper-design/shaders-react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** Slow light in dark ink, with grain. Without WebGL the ink gradient behind it stays. */
export function InkShader({ className }: { className?: string }) {
  const still = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => true);
  return (
    <div aria-hidden className={className}>
      <GrainGradient className="size-full" colorBack="#0b0d2a" colors={["#262e8c", "#14174c", "#54213a"]} shape="corners" softness={1} intensity={0.25} noise={0.22} speed={still ? 0 : 0.35} maxPixelCount={900000} />
    </div>
  );
}
