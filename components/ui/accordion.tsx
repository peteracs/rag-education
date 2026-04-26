'use client';

import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { ChevronDown } from 'lucide-react';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      className={cn('border-b border-border/60 last:border-b-0', className)}
      {...props}
    />
  );
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn(
          'group flex flex-1 items-center justify-between gap-4 py-5 text-left text-base font-medium text-foreground transition-colors hover:text-brand focus-visible:outline-none focus-visible:text-brand [&[data-state=open]]:text-foreground',
          className,
        )}
        {...props}
      >
        <span className="flex-1">{children}</span>
        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border bg-background transition-colors group-hover:border-brand/50 group-hover:bg-brand/5 group-data-[state=open]:border-brand/50 group-data-[state=open]:bg-brand/10">
          <ChevronDown
            aria-hidden="true"
            className="size-4 text-muted-foreground transition-transform duration-300 group-hover:text-brand group-data-[state=open]:rotate-180 group-data-[state=open]:text-brand"
          />
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div
        className={cn('pb-5 pr-10 text-[0.95rem] leading-relaxed text-muted-foreground', className)}
      >
        {children}
      </div>
    </AccordionPrimitive.Content>
  );
}
