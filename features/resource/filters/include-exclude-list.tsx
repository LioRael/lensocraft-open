"use client";

import { Ban, Check } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { RefObject } from "react";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

type ToggleState = "neutral" | "include" | "exclude";

/* ---------------------------------------------------------------------------
 * Context
 * --------------------------------------------------------------------------*/

interface IncludeExcludeListContextValue {
  states: Record<string, ToggleState>;
  getState: (id: string) => ToggleState;
  toggleInclude: (id: string) => void;
  toggleExclude: (id: string) => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

const IncludeExcludeListContext =
  createContext<IncludeExcludeListContextValue | null>(null);

const useIncludeExcludeList = () => {
  const context = useContext(IncludeExcludeListContext);
  if (!context) {
    throw new Error(
      "IncludeExcludeList components must be used within IncludeExcludeList.Root"
    );
  }
  return context;
};

/* ---------------------------------------------------------------------------
 * IncludeExcludeList.Root
 * --------------------------------------------------------------------------*/

interface IncludeExcludeListRootProps {
  children: React.ReactNode;
  defaultStates?: Record<string, ToggleState>;
  onStatesChange?: (states: Record<string, ToggleState>) => void;
}

const IncludeExcludeListRoot = ({
  children,
  defaultStates = {},
  onStatesChange,
}: IncludeExcludeListRootProps) => {
  const [states, setStates] =
    useState<Record<string, ToggleState>>(defaultStates);
  const [expanded, setExpanded] = useState(false);

  const setState = useCallback(
    (id: string, next: ToggleState) => {
      setStates((prev) => {
        const nextState = { ...prev };
        if (next === "neutral") {
          const { [id]: _, ...rest } = nextState;
          onStatesChange?.(rest);
          return rest;
        }
        nextState[id] = next;
        onStatesChange?.(nextState);
        return nextState;
      });
    },
    [onStatesChange]
  );

  const getState = useCallback(
    (id: string): ToggleState => states[id] ?? "neutral",
    [states]
  );

  const toggleInclude = useCallback(
    (id: string) => {
      const current = states[id] ?? "neutral";
      const next = current === "include" ? "neutral" : "include";
      setState(id, next);
    },
    [states, setState]
  );

  const toggleExclude = useCallback(
    (id: string) => {
      const current = states[id] ?? "neutral";
      const next = current === "exclude" ? "neutral" : "exclude";
      setState(id, next);
    },
    [states, setState]
  );

  const contextValue: IncludeExcludeListContextValue = useMemo(
    () => ({
      expanded,
      getState,
      setExpanded,
      states,
      toggleExclude,
      toggleInclude,
    }),
    [states, getState, toggleInclude, toggleExclude, expanded]
  );

  return (
    <IncludeExcludeListContext.Provider value={contextValue}>
      <Collapsible onOpenChange={setExpanded} open={expanded}>
        <div className="flex flex-col gap-1">{children}</div>
      </Collapsible>
    </IncludeExcludeListContext.Provider>
  );
};
IncludeExcludeListRoot.displayName = "IncludeExcludeList";

/* ---------------------------------------------------------------------------
 * IncludeExcludeList.Item
 * --------------------------------------------------------------------------*/

interface IncludeExcludeListItemProps extends React.HTMLAttributes<HTMLDivElement> {
  id: string;
  excludeLabel?: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

const getColorClass = (state: ToggleState) => {
  if (state === "include") {
    return "border-primary/10 bg-primary/15";
  }
  if (state === "exclude") {
    return "border-rose-200 bg-rose-100";
  }
  return "";
};

const IncludeExcludeListItem = ({
  id,
  excludeLabel,
  icon: Icon,
  children,
  className,
  ref,
  ...props
}: IncludeExcludeListItemProps & {
  ref?: RefObject<HTMLDivElement | null>;
}) => {
  const { getState, toggleInclude, toggleExclude } = useIncludeExcludeList();

  const state = getState(id);
  const isIncluded = state === "include";
  const isExcluded = state === "exclude";
  const colorClass = getColorClass(state);
  const handleIncludeClick = useCallback(
    () => toggleInclude(id),
    [toggleInclude, id]
  );
  const handleExcludeClick = useCallback(
    () => toggleExclude(id),
    [toggleExclude, id]
  );

  const containerClassName = cn(
    "group box-border flex items-center gap-1.5 border border-transparent",
    isExcluded ? colorClass : "",
    isExcluded ? "rounded-md" : "",
    className
  );

  const buttonClassName = cn(
    "group flex w-full items-center justify-between rounded-md border border-transparent px-1.5 py-0.5 text-left font-semibold text-muted-foreground/80 text-sm transition-colors",
    isIncluded || isExcluded ? "" : "hover:bg-muted hover:text-foreground",
    isIncluded ? "border text-foreground" : "",
    isIncluded ? colorClass : "",
    isExcluded ? "text-rose-900" : ""
  );

  return (
    <div className={containerClassName} ref={ref} {...props}>
      <button
        aria-pressed={isIncluded}
        className={buttonClassName}
        id={id}
        onClick={handleIncludeClick}
        type="button"
      >
        <span className="flex items-center gap-1.5">
          {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
          <span>{children}</span>
        </span>
        <Check
          aria-hidden
          className={cn(
            "size-4 shrink-0",
            isIncluded ? "block" : "hidden group-hover:text-primary",
            !(isIncluded || isExcluded) && "group-hover:block"
          )}
        />
      </button>
      <button
        aria-label={excludeLabel}
        aria-pressed={isExcluded}
        className={cn(
          "invisible flex size-[26px] shrink-0 items-center justify-center rounded-md border transition-colors group-hover:visible",
          isExcluded
            ? "visible border-none"
            : "border-input text-muted-foreground hover:bg-muted/80"
        )}
        onClick={handleExcludeClick}
        type="button"
      >
        <Ban aria-hidden className="size-4" />
      </button>
    </div>
  );
};
IncludeExcludeListItem.displayName = "IncludeExcludeList.Item";

/* ---------------------------------------------------------------------------
 * IncludeExcludeList.Group
 * --------------------------------------------------------------------------*/

interface IncludeExcludeListGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const IncludeExcludeListGroup = ({
  children,
  className,
  ref,
  ...props
}: IncludeExcludeListGroupProps & {
  ref?: RefObject<HTMLDivElement | null>;
}) => (
  <div className={cn("flex flex-col gap-1", className)} ref={ref} {...props}>
    {children}
  </div>
);
IncludeExcludeListGroup.displayName = "IncludeExcludeList.Group";

/* ---------------------------------------------------------------------------
 * IncludeExcludeList.Collapsed
 * --------------------------------------------------------------------------*/

interface IncludeExcludeListCollapsedProps {
  children: React.ReactNode;
}

const IncludeExcludeListCollapsed = ({
  children,
}: IncludeExcludeListCollapsedProps) => (
  <CollapsiblePanel className="flex flex-col gap-1">
    {children}
  </CollapsiblePanel>
);
IncludeExcludeListCollapsed.displayName = "IncludeExcludeList.Collapsed";

/* ---------------------------------------------------------------------------
 * IncludeExcludeList.Trigger
 * --------------------------------------------------------------------------*/

const IncludeExcludeListTrigger = ({
  showMoreLabel,
  showFewerLabel,
  className,
  ...props
}: React.ComponentProps<typeof CollapsibleTrigger> & {
  showMoreLabel: string;
  showFewerLabel: string;
}) => {
  const { expanded } = useIncludeExcludeList();
  const label = expanded ? showFewerLabel : showMoreLabel;

  return (
    <CollapsibleTrigger
      className={cn(
        "flex w-full items-center gap-2 px-4 py-2 text-left font-medium text-foreground/80 text-sm hover:text-foreground",
        className
      )}
      type="button"
      {...props}
    >
      {label}
    </CollapsibleTrigger>
  );
};
IncludeExcludeListTrigger.displayName = "IncludeExcludeList.Trigger";

/* ---------------------------------------------------------------------------
 * Compound Component Export
 * --------------------------------------------------------------------------*/

export const IncludeExcludeList = Object.assign(IncludeExcludeListRoot, {
  Collapsed: IncludeExcludeListCollapsed,
  Group: IncludeExcludeListGroup,
  Item: IncludeExcludeListItem,
  Trigger: IncludeExcludeListTrigger,
});

export { useIncludeExcludeList };
export type { ToggleState };
