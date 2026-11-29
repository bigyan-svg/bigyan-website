"use client";

import type { ReactNode } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-theme"
      defaultTheme="dark"
      disableTransitionOnChange
      enableColorScheme
      enableSystem={false}
      storageKey="bigyan-website-theme"
      themes={["light", "dark"]}
    >
      {children}
    </NextThemesProvider>
  );
}
