'use client';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Accessible tooltip primitive built on @radix-ui/react-tooltip.
 *
 * - Keyboard focus + hover open it on desktop.
 * - On touch, a long-press opens it (Radix default).
 * - Animations are kept to plain CSS transitions so we don't need
 *   tailwindcss-animate as an extra dependency.
 */

function TooltipProvider({
  delayDuration = 180,
  skipDelayDuration = 100,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      {...props}
    />
  );
}

function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root {...props} />;
}

function TooltipTrigger(props: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger {...props} />;
}

function TooltipContent({
  className,
  sideOffset = 6,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'z-50 max-w-[22rem] rounded-lg border border-border bg-popover text-popover-foreground shadow-lg',
          'px-3.5 py-3 text-[0.8125rem] leading-relaxed',
          'transition-opacity duration-150',
          'data-[state=closed]:opacity-0 data-[state=delayed-open]:opacity-100',
          className,
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="fill-popover stroke-border" width={10} height={5} />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
