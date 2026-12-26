import { createContext, useContext } from 'react';

/**
 * Uygulama kök görünümünün ölçüsü. Pencere ölçüsü yerine bu kullanılır;
 * çünkü web'de uygulama, pencereden küçük bir telefon çerçevesinde durur.
 */
export interface AppLayout {
  width: number;
  height: number;
}

export const LayoutContext = createContext<AppLayout>({
  width: 390,
  height: 844,
});

export const useAppLayout = () => useContext(LayoutContext);
