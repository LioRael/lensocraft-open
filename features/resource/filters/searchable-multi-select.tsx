"use client";

import { Check, Search } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { RefObject } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Context
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectContextValue {
  query: string;
  setQuery: (query: string) => void;
  selected: Set<string>;
  toggle: (id: string) => void;
  isSelected: (id: string) => boolean;
  showAll: boolean;
  setShowAll: (showAll: boolean) => void;
  filteredItems: { id: string; label: string }[];
  visibleItems: { id: string; label: string }[];
}

const SearchableMultiSelectContext =
  createContext<SearchableMultiSelectContextValue | null>(null);

const useSearchableMultiSelect = () => {
  const context = useContext(SearchableMultiSelectContext);
  if (!context) {
    throw new Error(
      "SearchableMultiSelect components must be used within SearchableMultiSelect.Root"
    );
  }
  return context;
};

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.Root
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectRootProps {
  children: React.ReactNode;
  items: { id: string; label: string }[];
  defaultVisible?: number;
  defaultSelected?: string[];
  onSelectionChange?: (selected: string[]) => void;
}

const SearchableMultiSelectRoot = ({
  children,
  items,
  defaultVisible = 7,
  defaultSelected = [],
  onSelectionChange,
}: SearchableMultiSelectRootProps) => {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(defaultSelected)
  );

  const filteredItems = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) {
      return items;
    }
    return items.filter((item) => item.label.toLowerCase().includes(value));
  }, [items, query]);

  const visibleItems = useMemo(
    () => (showAll ? filteredItems : filteredItems.slice(0, defaultVisible)),
    [defaultVisible, filteredItems, showAll]
  );

  const toggle = useCallback(
    (id: string) => {
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        onSelectionChange?.([...next]);
        return next;
      });
    },
    [onSelectionChange]
  );

  const isSelected = useCallback((id: string) => selected.has(id), [selected]);

  const contextValue = useMemo<SearchableMultiSelectContextValue>(
    () => ({
      filteredItems,
      isSelected,
      query,
      selected,
      setQuery,
      setShowAll,
      showAll,
      toggle,
      visibleItems,
    }),
    [filteredItems, isSelected, query, selected, showAll, toggle, visibleItems]
  );

  return (
    <SearchableMultiSelectContext.Provider value={contextValue}>
      <div className="flex flex-col gap-4">{children}</div>
    </SearchableMultiSelectContext.Provider>
  );
};
SearchableMultiSelectRoot.displayName = "SearchableMultiSelect";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.Search
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectSearchProps {
  label?: string;
  placeholder?: string;
}

const SearchableMultiSelectSearch = ({
  label,
  placeholder,
  ref,
}: SearchableMultiSelectSearchProps & {
  ref?: RefObject<HTMLInputElement | null>;
}) => {
  const { query, setQuery } = useSearchableMultiSelect();
  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setQuery(event.target.value);
    },
    [setQuery]
  );

  return (
    <InputGroup>
      <InputGroupAddon>
        <InputGroupText>
          <Search aria-hidden className="size-4" />
        </InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        onChange={handleChange}
        placeholder={placeholder}
        ref={ref}
        type="search"
        value={query}
      />
    </InputGroup>
  );
};
SearchableMultiSelectSearch.displayName = "SearchableMultiSelect.Search";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.List
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectListProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const SearchableMultiSelectList = ({
  children,
  className,
  ref,
  ...props
}: SearchableMultiSelectListProps & {
  ref?: RefObject<HTMLDivElement | null>;
}) => (
  <ScrollArea className={cn("max-h-64 pr-1", className)} {...props}>
    <div className="flex flex-col gap-1" ref={ref}>
      {children}
    </div>
  </ScrollArea>
);
SearchableMultiSelectList.displayName = "SearchableMultiSelect.List";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.Items
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectItemsProps {
  children: (item: {
    id: string;
    label: string;
    isSelected: boolean;
    toggle: () => void;
  }) => React.ReactNode;
  noResults?: React.ReactNode;
}

const SearchableMultiSelectItems = ({
  children,
  noResults,
}: SearchableMultiSelectItemsProps) => {
  const { visibleItems, isSelected, toggle } = useSearchableMultiSelect();

  if (visibleItems.length === 0) {
    return noResults ?? null;
  }

  return (
    <>
      {visibleItems.map((item) => (
        <div key={item.id}>
          {children({
            id: item.id,
            isSelected: isSelected(item.id),
            label: item.label,
            toggle: () => toggle(item.id),
          })}
        </div>
      ))}
    </>
  );
};
SearchableMultiSelectItems.displayName = "SearchableMultiSelect.Items";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.Item
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectItemProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "id"
> {
  id: string;
  children: React.ReactNode;
}

const SearchableMultiSelectItem = ({
  id,
  children,
  className,
  ref,
  ...props
}: SearchableMultiSelectItemProps & {
  ref?: RefObject<HTMLButtonElement | null>;
}) => {
  const { isSelected, toggle } = useSearchableMultiSelect();
  const selected = isSelected(id);
  const handleClick = useCallback(() => toggle(id), [toggle, id]);

  return (
    <button
      aria-pressed={selected}
      className={cn(
        "group flex w-full items-center justify-between rounded-md border px-1.5 py-0.5 text-left font-semibold text-sm transition-colors",
        selected
          ? "border-primary/10 bg-primary/15 text-foreground"
          : "border-transparent text-muted-foreground/80 hover:bg-muted hover:text-foreground",
        className
      )}
      id={id}
      onClick={handleClick}
      ref={ref}
      type="button"
      {...props}
    >
      <span>{children}</span>
      <Check
        aria-hidden
        className={cn(
          "size-4 shrink-0",
          selected
            ? "block"
            : "hidden group-hover:block group-hover:text-primary"
        )}
      />
    </button>
  );
};
SearchableMultiSelectItem.displayName = "SearchableMultiSelect.Item";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.Empty
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectEmptyProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode;
}

const SearchableMultiSelectEmpty = ({
  children,
  className,
  ref,
  ...props
}: SearchableMultiSelectEmptyProps & {
  ref?: RefObject<HTMLParagraphElement | null>;
}) => (
  <p
    className={cn("text-muted-foreground text-sm", className)}
    ref={ref}
    {...props}
  >
    {children}
  </p>
);
SearchableMultiSelectEmpty.displayName = "SearchableMultiSelect.Empty";

/* ---------------------------------------------------------------------------
 * SearchableMultiSelect.ShowAll
 * --------------------------------------------------------------------------*/

interface SearchableMultiSelectShowAllProps {
  id: string;
  children: React.ReactNode;
}

const SearchableMultiSelectShowAll = ({
  id,
  children,
  ref,
}: SearchableMultiSelectShowAllProps & {
  ref?: RefObject<HTMLLabelElement | null>;
}) => {
  const { showAll, setShowAll } = useSearchableMultiSelect();
  const handleCheckedChange = useCallback(
    (checked: boolean | "indeterminate") => {
      setShowAll(checked === true);
    },
    [setShowAll]
  );

  return (
    <label
      className="flex items-center gap-3 font-medium text-sm"
      htmlFor={id}
      ref={ref}
    >
      <Checkbox
        checked={showAll}
        id={id}
        onCheckedChange={handleCheckedChange}
      />
      <span>{children}</span>
    </label>
  );
};
SearchableMultiSelectShowAll.displayName = "SearchableMultiSelect.ShowAll";

/* ---------------------------------------------------------------------------
 * Compound Component Export
 * --------------------------------------------------------------------------*/

export const SearchableMultiSelect = Object.assign(SearchableMultiSelectRoot, {
  Empty: SearchableMultiSelectEmpty,
  Item: SearchableMultiSelectItem,
  Items: SearchableMultiSelectItems,
  List: SearchableMultiSelectList,
  Search: SearchableMultiSelectSearch,
  ShowAll: SearchableMultiSelectShowAll,
});

export { useSearchableMultiSelect };
