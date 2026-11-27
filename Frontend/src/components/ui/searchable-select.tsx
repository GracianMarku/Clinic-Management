import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

interface Props<Item> extends Pick<ComponentProps<typeof Combobox.Trigger>, "id" | "className" | "aria-invalid" | "aria-describedby"> {
  items: readonly Item[];
  value?: Item;
  onValueChange: (item: Item | null) => void;
  getItemId: (item: Item) => number | string;
  getItemLabel: (item: Item) => string;
  getItemDescription?: (item: Item) => string;
  placeholder: string;
  searchLabel: string;
  listLabel: string;
  emptyMessage: string;
  disabled?: boolean;
  required?: boolean;
}

export function SearchableSelect<Item>({
  items, value, onValueChange, getItemId, getItemLabel, getItemDescription,
  placeholder, searchLabel, listLabel, emptyMessage, disabled, required, className, ...triggerProps
}: Props<Item>) {
  return <Combobox.Root<Item>
    items={items}
    value={value ?? null}
    onValueChange={onValueChange}
    itemToStringLabel={getItemLabel}
    itemToStringValue={(item) => String(getItemId(item))}
    isItemEqualToValue={(item, selected) => getItemId(item) === getItemId(selected)}
    disabled={disabled}
    required={required}
  >
    <Combobox.Trigger
      {...triggerProps}
      type="button"
      className={`${className ?? ""} flex items-center justify-between gap-2 text-left disabled:opacity-60`}
    >
      <span className="truncate">{value ? getItemLabel(value) : placeholder}</span>
      <ChevronDown className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
    </Combobox.Trigger>
    <Combobox.Portal>
      <Combobox.Positioner sideOffset={4} className="z-60 w-(--anchor-width)">
        <Combobox.Popup className="rounded-lg border border-slate-200 bg-white p-1 shadow-md">
          <Combobox.Input
            aria-label={searchLabel}
            placeholder={searchLabel}
            className="w-full rounded-md border border-input px-2 py-1.5 text-sm outline-none focus-visible:border-primary"
          />
          <Combobox.Empty className="px-2 py-2 text-sm text-slate-500 empty:hidden">{emptyMessage}</Combobox.Empty>
          <Combobox.List aria-label={listLabel} className="max-h-48 overflow-y-auto overscroll-contain">
            {(item: Item) => <Combobox.Item key={getItemId(item)} value={item} className="flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm data-highlighted:bg-accent">
              <span>{getItemLabel(item)} {getItemDescription && <span className="text-xs text-slate-500">{getItemDescription(item)}</span>}</span>
              <Combobox.ItemIndicator><Check className="size-4" aria-hidden="true" /></Combobox.ItemIndicator>
            </Combobox.Item>}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  </Combobox.Root>;
}
