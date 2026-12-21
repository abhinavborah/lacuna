"use client"

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"

function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn("flex w-full flex-col rounded-xl border bg-card", className)}
      {...props}
    />
  )
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b last:border-b-0", className)}
      {...props}
    />
  )
}

/** Title on the left, one summary line under it, a chevron on the right. */
function AccordionTrigger({
  className,
  children,
  summary,
  ...props
}: AccordionPrimitive.Trigger.Props & { summary?: React.ReactNode }) {
  return (
    <AccordionPrimitive.Header className="m-0 flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/trigger flex flex-1 items-start justify-between gap-4 rounded-xl px-4 py-3.5 text-left outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50",
          className
        )}
        {...props}
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-base font-semibold">{children}</span>
          {summary && <span className="text-sm font-normal text-muted-foreground">{summary}</span>}
        </span>
        <ChevronDownIcon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open/trigger:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({ className, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className={cn("overflow-hidden text-sm", className)}
      {...props}
    />
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
