import React, { createContext, useContext } from 'react';
import { Colors } from './tokens';

interface ThemeContextValue {
  accentColor: string;
  glowColor: string;
  gradientColors: readonly string[];
}

const ThemeContext = createContext<ThemeContextValue>({
  accentColor: Colors.brand.primary,
  glowColor: Colors.glow,
  gradientColors: Colors.gradient,
});

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const value: ThemeContextValue = {
    accentColor: Colors.brand.primary,
    glowColor: Colors.glow,
    gradientColors: Colors.gradient,
  };
  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
