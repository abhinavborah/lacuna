"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { pick, toursFor } from "@/components/tour/steps";

/** The id of the "Take the tour" button. Focus returns to it. */
export const TOUR_BUTTON = "take-tour";

/** A menu that is closed on a phone still has its element, so take the one that is on the screen. */
const find = (selector: string) => [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0);

/** The tour for the page you are on. Only the menu button starts it. */
export function Tour({ open, onOpen }: { open: boolean; onOpen: (open: boolean) => void }) {
  const path = usePathname();

  useEffect(() => {
    if (!open) return;
    let stop = () => {}, left = false;
    const steps = pick(toursFor(path), (s) => !!find(s));

    import("driver.js").then(({ driver }) => {
      if (left) return;
      const tour = driver({
        popoverClass: "tour-card",
        overlayColor: "#17181c",
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 12,
        disableActiveInteraction: true,
        allowKeyboardControl: true,
        showProgress: true,
        progressText: "{{current}} of {{total}}",
        nextBtnText: "Next",
        prevBtnText: "Back",
        doneBtnText: "Done",
        onPopoverRender: ({ closeButton, nextButton, previousButton, wrapper }) => {
          closeButton.textContent = "\u00d7";
          closeButton.ariaLabel = "Close the tour";
          closeButton.classList.add(...buttonVariants({ variant: "ghost", size: "icon-sm" }).split(" "));
          nextButton.classList.add(...buttonVariants().split(" "));
          previousButton.classList.add(...buttonVariants({ variant: "outline" }).split(" "));
          wrapper.setAttribute("role", "dialog");
          wrapper.ariaLabel = "Page tour";
          nextButton.focus();
        },
        onDestroyed: () => {
          onOpen(false);
          // On a phone the menu is closed, so the button is gone. Focus the menu trigger instead.
          ((document.getElementById(TOUR_BUTTON) ?? find('[data-sidebar="trigger"]')) as HTMLElement | null)?.focus();
        },
        steps: steps.map((s) => ({ element: s.on ? () => find(s.on!)! : undefined, popover: { title: s.title, description: s.body } })),
      });
      stop = () => tour.destroy();
      tour.drive();
    });
    return () => { left = true; stop(); };
  }, [open, onOpen, path]);

  return null;
}
