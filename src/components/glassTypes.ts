import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface GlassProps {
  style?: StyleProp<ViewStyle>;
  /** Renkli cam (ör. vurgu renginde artı düğmesi) */
  tint?: string;
  /** Dokunulduğunda camın tepki vermesi (iOS 26+) */
  interactive?: boolean;
  children?: ReactNode;
}
