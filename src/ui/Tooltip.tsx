import { ReactElement, ReactNode } from 'react';
import * as T from '@radix-ui/react-tooltip';

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <T.Provider delayDuration={420} skipDelayDuration={260}>
      {children}
    </T.Provider>
  );
}

interface Props {
  content: ReactNode;
  shortcut?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: ReactElement;
}

export function Tip({ content, shortcut, side = 'bottom', children }: Props) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content className="tooltip" side={side} sideOffset={7} collisionPadding={8}>
          {content}
          {shortcut && <span className="tooltip-key">{shortcut}</span>}
          <T.Arrow className="tooltip-arrow" width={9} height={4.5} />
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
