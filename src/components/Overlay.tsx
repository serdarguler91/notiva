import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StyleSheet, View } from 'react-native';

type Render = (close: () => void) => React.ReactNode;

interface OverlayApi {
  /** Kök görünümün üstünde, tüm içeriğin önünde bir katman açar. */
  open: (render: Render) => void;
  /** Konum hesabı için kök görünüm. */
  rootRef: React.RefObject<React.ComponentRef<typeof View> | null>;
}

const OverlayContext = createContext<OverlayApi | null>(null);

export const useOverlay = () => useContext(OverlayContext);

/**
 * Açılır menü gibi kaydırma alanlarından taşması gereken öğeler için kök
 * katman. (iOS'ta menüler yerel UIMenu olduğundan yalnızca web kullanır.)
 */
export function OverlayProvider({ children }: { children: React.ReactNode }) {
  const [render, setRender] = useState<Render | null>(null);
  const rootRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const close = useCallback(() => setRender(null), []);
  const api = useMemo<OverlayApi>(
    () => ({ open: r => setRender(() => r), rootRef }),
    [],
  );
  return (
    <OverlayContext.Provider value={api}>
      <View ref={rootRef} style={styles.root} collapsable={false}>
        {children}
        {render && (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {render(close)}
          </View>
        )}
      </View>
    </OverlayContext.Provider>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
