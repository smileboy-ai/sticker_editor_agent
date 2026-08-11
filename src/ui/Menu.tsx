import { ReactNode } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import * as Context from '@radix-ui/react-context-menu';
import { ChevronDown, ChevronRight, LucideIcon } from 'lucide-react';

export type MenuEntry =
  | { kind: 'divider' }
  | { kind: 'label'; label: string }
  | { kind: 'sub'; label: string; icon?: LucideIcon; items: MenuEntry[] }
  | {
      kind?: 'item';
      label: string;
      icon?: LucideIcon;
      shortcut?: string;
      danger?: boolean;
      disabled?: boolean;
      onClick: () => void;
    };

/** Both dropdown and context menus expose the same primitives. */
interface MenuParts {
  Item: typeof Dropdown.Item;
  Separator: typeof Dropdown.Separator;
  Label: typeof Dropdown.Label;
  Sub: typeof Dropdown.Sub;
  SubTrigger: typeof Dropdown.SubTrigger;
  SubContent: typeof Dropdown.SubContent;
  Portal: typeof Dropdown.Portal;
}

function renderEntries(entries: MenuEntry[], C: MenuParts) {
  return entries.map((e, i) => {
    if (e.kind === 'divider') return <C.Separator key={`d${i}`} className="menu-divider" />;
    if (e.kind === 'label')
      return (
        <C.Label key={`l${i}`} className="menu-label">
          {e.label}
        </C.Label>
      );
    if (e.kind === 'sub') {
      const SubIcon = e.icon;
      return (
        <C.Sub key={`s${e.label}`}>
          <C.SubTrigger className="menu-item menu-sub-trigger">
            <span className="menu-item-icon">{SubIcon ? <SubIcon size={14} /> : null}</span>
            <span className="menu-item-label">{e.label}</span>
            <ChevronRight size={13} className="menu-sub-caret" />
          </C.SubTrigger>
          <C.Portal>
            <C.SubContent className="menu-dropdown" sideOffset={4} collisionPadding={8}>
              {renderEntries(e.items, C)}
            </C.SubContent>
          </C.Portal>
        </C.Sub>
      );
    }
    const Icon = e.icon;
    return (
      <C.Item
        key={e.label}
        className={`menu-item${e.danger ? ' danger' : ''}`}
        disabled={e.disabled}
        onSelect={e.onClick}
      >
        <span className="menu-item-icon">{Icon ? <Icon size={14} /> : null}</span>
        <span className="menu-item-label">{e.label}</span>
        {e.shortcut && <span className="menu-item-key">{e.shortcut}</span>}
      </C.Item>
    );
  });
}

interface MenuProps {
  label: string;
  icon?: LucideIcon;
  items: MenuEntry[];
  align?: 'start' | 'center' | 'end';
}

/** Topbar dropdown. Keyboard nav, focus trap, and collision flipping come from Radix. */
export function Menu({ label, icon: Icon, items, align = 'start' }: MenuProps) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button type="button" className="ghost menu-trigger">
          {Icon && <Icon size={14} />}
          {label}
          <ChevronDown size={12} className="menu-caret" />
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content className="menu-dropdown" align={align} sideOffset={6} collisionPadding={8}>
          {renderEntries(items, Dropdown)}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

interface ContextMenuProps {
  items: MenuEntry[];
  children: ReactNode;
}

/** Right-click menu. Wraps its trigger — position is measured by Radix, not guessed. */
export function ContextMenu({ items, children }: ContextMenuProps) {
  return (
    <Context.Root>
      <Context.Trigger asChild>{children}</Context.Trigger>
      <Context.Portal>
        <Context.Content className="menu-dropdown" collisionPadding={8}>
          {renderEntries(items, Context)}
        </Context.Content>
      </Context.Portal>
    </Context.Root>
  );
}
