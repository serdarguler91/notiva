import { createContext, useContext } from 'react';

/**
 * Satır yana kaydırılırken ekranın dikey kaydırması durdurulur; yoksa iOS
 * iki hareketi birlikte işler ve liste titrer.
 */
export const ScrollLockContext = createContext<(locked: boolean) => void>(
  () => {},
);

export const useScrollLock = () => useContext(ScrollLockContext);
