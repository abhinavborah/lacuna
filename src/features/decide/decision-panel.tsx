"use client";

import type { ClaimFile, Decision, Item } from "@/contract";

/** Contract between the claim packet (renders it) and the decide packet (writes it). */
export type DecisionPanelProps = {
  claim: ClaimFile;
  /** Items with decisions applied. */
  items: Item[];
  /** Oldest first. */
  decisions: Decision[];
  selectedItemId: string | null;
  onSelectItem: (itemId: string) => void;
  /** Shows an entry in the claim file next to the panel. */
  onOpenEntry: (entryId: string) => void;
};

export function DecisionPanel(props: DecisionPanelProps) {
  return <div>{props.items.length} items</div>;
}
