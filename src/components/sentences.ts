// Vaihetekstin pilkkominen lauseiksi rakennustilan kohta kohdalta -listaa varten.

/**
 * Jakaa tekstin lauseisiin. Lause päättyy pisteeseen, huutomerkkiin tai kysymysmerkkiin, jota seuraa
 * välilyönti ja iso kirjain. Lyhenne ja luku ("n. 2 022 mm") tai desimaali ("4.5×50") eivät katkaise.
 */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
