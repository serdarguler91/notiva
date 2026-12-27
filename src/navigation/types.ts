import type { NavigatorScreenParams } from '@react-navigation/native';

export type TabParams = {
  Today: undefined;
  Upcoming: undefined;
  Completed: undefined;
  /** Sekme değil düğme: yeni hatırlatıcı penceresini açar. */
  Add: undefined;
};

export interface EditorParams {
  /** Düzenlenen hatırlatıcı; yeni kayıt için boş */
  id?: string;
  /** Yeni kayıt için önerilen zaman */
  dueAt?: number;
}

export interface ConfirmParams {
  title: string;
  message?: string;
  /** Onay düğmesinin yazısı */
  confirm: string;
}

export type RootParams = {
  Tabs: NavigatorScreenParams<TabParams> | undefined;
  Editor: EditorParams | undefined;
  Actions: { id: string };
  Viewer: { path: string };
  /** Yalnızca web önizlemesi; iOS'ta sistem uyarısı açılır. */
  Confirm: ConfirmParams;
};

declare global {
  // useNavigation tipleri kök yığından türesin.
  namespace ReactNavigation {
    interface RootParamList extends RootParams {}
  }
}
