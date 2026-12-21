"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ACCESS_EVENT } from "@/lib/api";

export function AccessDialog() {
  const [open, setOpen] = useState(false);
  const answer = useRef<((code: string | null) => void) | null>(null);

  useEffect(() => {
    const onAsk = (e: Event) => {
      answer.current?.(null);
      answer.current = (e as CustomEvent).detail;
      setOpen(true);
    };
    window.addEventListener(ACCESS_EVENT, onAsk);
    return () => window.removeEventListener(ACCESS_EVENT, onAsk);
  }, []);

  function close(code: string | null) {
    answer.current?.(code);
    answer.current = null;
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close(null)}>
      <DialogContent>
        <form
          className="contents"
          onSubmit={(e) => {
            e.preventDefault();
            close(String(new FormData(e.currentTarget).get("code") ?? "").trim() || null);
          }}
        >
          <DialogHeader>
            <DialogTitle>Enter the access code</DialogTitle>
            <DialogDescription>You can read everything without a code. Runs and decisions need one.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="code">Access code</Label>
            <Input id="code" name="code" type="password" autoComplete="off" autoFocus />
          </div>
          <DialogFooter>
            <Button type="submit">Continue</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
