import { fi } from './fi';

/** Muuttaa fi-objektin literaalityypit yleisiksi: string → string, taulukot → string[]. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? Widen<U>[]
    : { [K in keyof T]: Widen<T[K]> };

/** Käännösten muoto. Jokaisen kielen pitää täyttää tämä: puuttuva avain on TypeScript-virhe. */
export type Messages = Widen<typeof fi>;
