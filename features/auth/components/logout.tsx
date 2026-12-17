"use client";

import { useCallback } from "react";

import { MenuItem } from "@/components/ui/menu";
import { useLogout } from "@/features/auth/mutations";

export const Logout = ({ children }: { children: React.ReactNode }) => {
  const logout = useLogout();

  const signOut = useCallback(async () => {
    await logout();
  }, [logout]);

  return <MenuItem onClick={signOut}>{children}</MenuItem>;
};
