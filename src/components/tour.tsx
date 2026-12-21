"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { DriverHook } from "driver.js";
import "driver.js/dist/driver.css";

const CLAIM = "/claims/C-0502";
/** `on` names a `data-tour` element. */
const STOPS = [
  { path: "/worklist", on: "rows", title: "Refusals with no letter", body: "Each row is something the adjuster refused, and no letter followed. The quote comes from the claim file." },
  { path: "/worklist", on: "trays", title: "When the file is not clear", body: "Cannot tell holds the items that the file does not settle. A person checks those." },
  { path: CLAIM, on: "trail", title: "What happened, word for word", body: "The request, the refusal and then the letter, or the gap. Click a line to see it in the claim file." },
  { path: CLAIM, on: "decide", title: "You decide", body: "Write the letter, pay after all, or send it to counsel. This prototype sends nothing." },
  { path: CLAIM, on: "add", title: "Try another file", body: "Add a claim file here and Lacuna reads it. You can take this tour again from the menu." },
];
const SEEN = "lacuna-tour";
const ARROW = '<svg width="28" height="28" viewBox="0 0 24 24" fill="#17181c" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"><path d="M4 4l7.07 17 2.51-7.39L21 11.07z"/></svg>';

/** A menu that is closed on a phone still has its element, so take the one that is on the screen. */
const find = (name: string) => [...document.querySelectorAll(`[data-tour="${name}"]`)].find((el) => el.getClientRects().length > 0);

/** A short tour on the first visit to the worklist. The menu starts it again. */
export function Tour({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (path !== "/worklist") return;
    try { if (localStorage.getItem(SEEN)) return; } catch { return; }
    const t = setTimeout(() => onOpen(true), 700);
    return () => clearTimeout(t);
  }, [path, onOpen]);

  useEffect(() => {
    if (!open) return;
    let stop = () => {}, left = false;
    const pointer = document.createElement("span");
    pointer.className = "tour-pointer";
    pointer.ariaHidden = "true";
    pointer.innerHTML = ARROW;

    const point = () => {
      const r = find(STOPS[Number(pointer.dataset.at)]?.on)?.getBoundingClientRect();
      if (r) pointer.style.transform = `translate(${r.x + r.width * 0.6}px, ${r.y + Math.min(r.height * 0.6, 120)}px)`;
    };
    const go = (by: 1 | -1): DriverHook => (_el, _step, { driver, index = 0 }) => {
      const to = STOPS[index + by];
      if (!to) return driver.destroy();
      if (location.pathname !== to.path) router.push(to.path);
      driver.moveTo(index + by);
    };

    import("driver.js").then(({ driver }) => {
      if (left) return;
      const tour = driver({
        popoverClass: "tour-card",
        overlayColor: "#17181c",
        overlayOpacity: 0.55,
        overlayClickBehavior: "none",
        stagePadding: 6,
        stageRadius: 12,
        disableActiveInteraction: true,
        waitForElement: 5000,
        showProgress: true,
        progressText: "{{current}} of {{total}}",
        nextBtnText: "Next",
        prevBtnText: "Back",
        doneBtnText: "Done",
        onNextClick: go(1),
        onPrevClick: go(-1),
        onPopoverRender: ({ closeButton, footerButtons, wrapper }) => {
          closeButton.textContent = "Skip";
          closeButton.ariaLabel = "Skip the tour";
          footerButtons.prepend(closeButton);
          wrapper.dataset.last = String(tour.isLastStep());
        },
        onHighlighted: (_el, _step, { index = 0 }) => { pointer.dataset.at = String(index); document.body.append(pointer); requestAnimationFrame(point); },
        onPopoverPositioned: point,
        onDestroyed: () => { pointer.remove(); try { localStorage.setItem(SEEN, "1"); } catch {} onOpen(false); },
        steps: STOPS.map((s) => ({ element: () => find(s.on)!, popover: { title: s.title, description: s.body } })),
      });
      stop = tour.destroy;
      tour.drive();
    });
    return () => { left = true; stop(); };
  }, [open, onOpen, router]);

  return null;
}
