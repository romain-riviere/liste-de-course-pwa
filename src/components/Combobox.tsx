import { useId, useMemo, useState, type Ref } from "react";
import { aisleOf, type CatItem } from "../data/aisles";
import { search } from "../lib/search";

export function Combobox({
  value,
  onChange,
  onPick,
  onSubmit,
  placeholder,
  label,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (item: CatItem) => void;
  onSubmit: () => void;
  placeholder: string;
  label: string;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const items = useMemo(() => search(value, 8), [value]);
  const shown = open && items.length > 0;

  const pick = (c: CatItem) => {
    setOpen(false);
    setActive(-1);
    onPick(c);
  };

  return (
    <div className="cb">
      <input
        ref={inputRef}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        aria-label={label}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && items.length) {
            e.preventDefault();
            setOpen(true);
            setActive((a) => (a + 1) % items.length);
          } else if (e.key === "ArrowUp" && items.length) {
            e.preventDefault();
            setOpen(true);
            setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
          } else if (e.key === "Escape") {
            setOpen(false);
            setActive(-1);
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (shown && active >= 0) pick(items[active]);
            else {
              setOpen(false);
              onSubmit();
            }
          }
        }}
      />
      {shown && (
        <ul className="cb-list" id={listId} role="listbox" aria-label={label}>
          {items.map((c, i) => (
            <li
              key={c.k}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span className="em">{c.e}</span>
              <span>{c.n}</span>
              <small>{aisleOf(c.a).n}</small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
