import type { ReactElement, ReactNode } from 'react';

import type { IconName } from './Icon';

/** Gezinme çubuğu düğmelerinde kullanılan SF Symbol adları. */
export type HeaderSymbol = 'plus' | 'xmark' | 'checkmark' | 'trash';

export interface HeaderAction {
  label: string;
  /** Web önizlemesindeki ikon */
  icon: IconName;
  /** iOS'taki SF Symbol karşılığı */
  symbol: HeaderSymbol;
  onPress: () => void;
  /** Vurgulu düğme: kaydet / ekle */
  prominent?: boolean;
  disabled?: boolean;
}

export interface SearchField {
  placeholder: string;
  label: string;
  value: string;
  onChange: (text: string) => void;
}

export interface ScreenProps {
  title: string;
  left?: HeaderAction;
  /** Sol üstte düğme olmayan öğe (logo) */
  leading?: ReactElement;
  /** Gezinme çubuğundaki arama alanı */
  search?: SearchField;
  /** Sağ üstteki düğmeler; ilki en sağda durur */
  right?: HeaderAction[];
  /** Sekme çubuğunun altında kalan ekran */
  inTab?: boolean;
  children: ReactNode;
}
