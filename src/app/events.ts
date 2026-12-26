/**
 * Bildirime dokunulduğunda ilgili hatırlatıcıyı açma isteği. Uygulama henüz
 * çizilmemişse istek bekletilir ve ilk dinleyiciye teslim edilir.
 */
type Listener = (reminderId: string) => void;

let listener: Listener | null = null;
let pending: string | null = null;

export function requestOpenReminder(reminderId: string): void {
  if (listener) {
    listener(reminderId);
  } else {
    pending = reminderId;
  }
}

export function onOpenReminder(next: Listener): () => void {
  listener = next;
  if (pending) {
    const id = pending;
    pending = null;
    next(id);
  }
  return () => {
    if (listener === next) {
      listener = null;
    }
  };
}
