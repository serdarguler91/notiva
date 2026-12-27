import type { ReactNode } from 'react';
import React from 'react';
import { FullWindowOverlay } from 'react-native-screens';

/** Açık pencerelerin (modal, formSheet) de üstünde duran katman. */
export const WindowOverlay = ({ children }: { children: ReactNode }) => (
  <FullWindowOverlay>{children}</FullWindowOverlay>
);
