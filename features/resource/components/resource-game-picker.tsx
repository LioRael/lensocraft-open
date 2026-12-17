"use client";
import { useCallback } from "react";
import type { ChangeEvent } from "react";

import type { GameId } from "@/features/resource/types";

export const ResourceGamePicker = ({
  value,
  onChange,
  label,
}: {
  value: GameId;
  onChange: (value: GameId) => void;
  label: string;
}) => {
  const change = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) =>
      onChange(event.target.value === "hytale" ? "hytale" : "minecraft"),
    [onChange]
  );
  return (
    <label className="flex flex-col gap-2" htmlFor="resource-game">
      {label}
      <select
        id="resource-game"
        className="rounded-md border bg-background px-3 py-2"
        value={value}
        onChange={change}
      >
        <option value="minecraft">Minecraft</option>
        <option value="hytale">Hytale</option>
      </select>
    </label>
  );
};
