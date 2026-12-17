"use client";

import { useTheme } from "next-themes";
import { useCallback } from "react";

import { ThemeIcon } from "@/components/common/icons/theme";
import { Button } from "@/components/ui/button";

export const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();

  const handleToggle = useCallback(() => {
    setTheme(theme === "light" ? "dark" : "light");
  }, [theme, setTheme]);

  return (
    <Button onClick={handleToggle} size="icon" variant="ghost">
      <ThemeIcon />
    </Button>
  );
};
