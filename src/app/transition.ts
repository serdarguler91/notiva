/**
 * Bir pencere açılırken ya da kapanırken LayoutAnimation kullanılmaz: iOS'ta
 * yerel ekranın kaldırılmasıyla aynı güncellemeye denk gelirse, silinen
 * görünümler animasyon bitene kadar bekletilir ve pencere yığını bozulabilir.
 */
const QUIET_MS = 800;
let quietUntil = 0;

/** Gezinme durumu değişti ya da değişmek üzere. */
export function markTransition(): void {
  quietUntil = Date.now() + QUIET_MS;
}

export const inTransition = (): boolean => Date.now() < quietUntil;
