// Latausvirheen automaattinen uudelleenlataus (käyttää LoadErrorBoundary).

/** sessionStorage-lippu: automaattinen uudelleenlataus tehdään vain kerran, ettei synny kierrettä. */
const RELOAD_FLAG = 'rakennusapp:load-error-reload';

/**
 * Yrittää kerran ladata sivun uudelleen uusimpaan versioon. Ei tee mitään ilman verkkoa
 * (selain näyttäisi muuten oman virhesivunsa) eikä jos uudelleenlataus on jo yritetty.
 */
export function reloadOnce(): boolean {
  if (!navigator.onLine) return false;
  try {
    if (sessionStorage.getItem(RELOAD_FLAG)) return false;
    sessionStorage.setItem(RELOAD_FLAG, '1');
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** Onnistuneen latauksen jälkeen seuraava virhe saa taas yrittää automaattista uudelleenlatausta. */
export function clearReloadFlag(): void {
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    // sessionStorage ei käytettävissä
  }
}
