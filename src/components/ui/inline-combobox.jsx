"use client"

import { Combobox, ComboboxInput, ComboboxEmpty, ComboboxList } from "@/components/ui/combobox"

export { ComboboxItem as InlineComboboxItem } from "@/components/ui/combobox"

// The surrounding popover owns visibility and focus restoration.
export function InlineCombobox({
  items, placeholder, empty, onChoose, children, listClassName, ...props
}) {
  return (
    <Combobox
      inline open autoHighlight
      items={items}
      value={null}
      onValueChange={item => { if (item != null) onChoose(item) }}
      {...props}
    >
      <ComboboxInput showTrigger={false} aria-label={placeholder} placeholder={placeholder} className="m-1" />
      <ComboboxEmpty className="flex empty:p-0">{empty}</ComboboxEmpty>
      <ComboboxList className={listClassName ?? "max-h-60"}>{children}</ComboboxList>
    </Combobox>
  )
}
