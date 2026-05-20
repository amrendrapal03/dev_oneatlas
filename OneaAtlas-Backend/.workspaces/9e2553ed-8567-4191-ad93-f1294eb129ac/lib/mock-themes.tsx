import * as React from 'react';

export function ThemeProvider({ children }: any) {
  return <>{children}</>;
}

export function useTheme() {
  return {
    theme: 'light',
    setTheme: () => {},
  };
}
