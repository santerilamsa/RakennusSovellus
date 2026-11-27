import { describe, expect, it } from "vitest";
import { MODELS, defaultValues } from "../models";
import { splitSentences } from "./sentences";

describe("splitSentences", () => {
  it("jakaa lauseisiin isosta kirjaimesta", () => {
    expect(
      splitSentences("Sahaa osat. Merkitse tolpat! Valmis? Ärsyttävän hyvä."),
    ).toEqual([
      "Sahaa osat.",
      "Merkitse tolpat!",
      "Valmis?",
      "Ärsyttävän hyvä.",
    ]);
  });

  it("lyhenne, luku ja desimaali eivät katkaise", () => {
    expect(
      splitSentences(
        "Mittaa lävistäjät (n. 2 022 mm) yhtä pitkiksi. Ruuvaa 2 × 4.5×50.",
      ),
    ).toEqual([
      "Mittaa lävistäjät (n. 2 022 mm) yhtä pitkiksi.",
      "Ruuvaa 2 × 4.5×50.",
    ]);
  });

  it("tyhjä ja yhden lauseen teksti", () => {
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("  Yksi lause  ")).toEqual(["Yksi lause"]);
  });

  it("kaikkien mallien vaiheet säilyvät kokonaisina", () => {
    for (const model of MODELS)
      for (const step of model.build(defaultValues(model)).steps) {
        const parts = splitSentences(step.text);
        expect(parts.length).toBeGreaterThan(0);
        expect(parts.join(" ").replace(/\s+/g, " ")).toBe(
          step.text.trim().replace(/\s+/g, " "),
        );
      }
  });
});
