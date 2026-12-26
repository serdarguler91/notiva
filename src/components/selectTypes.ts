import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface SelectOption<K extends string> {
  key: K;
  label: string;
}

export interface SelectProps<K extends string> {
  /** Seçili değer; eylem menülerinde (ör. ertele) verilmez */
  value?: K;
  options: SelectOption<K>[];
  onChange: (key: K) => void;
  /** Menü başlığı */
  title?: string;
  /** Erişilebilirlik etiketi */
  label: string;
  style?: StyleProp<ViewStyle>;
  /** Dokunulunca menüyü açan görünüm */
  children: ReactNode;
}
