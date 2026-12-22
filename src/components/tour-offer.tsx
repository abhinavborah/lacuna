"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Tour } from "@/components/tour";
import { answerOffer, shouldOffer } from "@/components/tour/offer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** On the first visit to an app page, offer the tour once. The sidebar button stays the main way in. */
export function TourOffer() {
  // Not while a tour already runs (driver.js marks the body), and not on a not-found or error page.
  const offer = useSyncExternalStore(() => () => {}, () => shouldOffer(localStorage) && !document.body.classList.contains("driver-active") && !document.querySelector("[data-status-page]"), () => false);
  const [closed, setClosed] = useState(false);
  const [tour, setTour] = useState(false);
  const start = useRef(false);

  const answer = (choice: "start" | "later") => {
    start.current = choice === "start";
    answerOffer(localStorage, choice);
    setClosed(true);
  };

  return (
    <>
      {/* Escape and a click on the overlay count as "Not now". The tour starts once the dialog has closed, so focus is not pulled back. */}
      <Dialog open={offer && !closed} onOpenChange={(o) => !o && answer("later")} onOpenChangeComplete={(o) => { if (!o && start.current) setTour(true); }}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle className="font-serif text-xl leading-tight">New here? Take the 1 minute tour</DialogTitle>
            <DialogDescription>It points out the parts of this page and what each one is for.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Not now</DialogClose>
            <Button onClick={() => answer("start")}>Start the tour</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Tour open={tour} onOpen={setTour} />
    </>
  );
}
