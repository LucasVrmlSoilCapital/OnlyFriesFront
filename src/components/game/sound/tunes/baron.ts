import { MINUET } from "./accompaniments";
import { A4, A5, AS4, AS5, C5, C6, D5, D6, DS5, F5, FS4, FS5, G4, G5, REST } from "./notes";
import { Tune } from "./tune";

/** Le menuet du Baron Chicon, en sol mineur et à trois temps, à 115 temps par minute : une danse de cour sombre. */
export const BARON_TUNE: Tune = {
  stepSeconds: 0.13,
  accompaniment: MINUET,
  startsAtOnce: true,
  bars: [
    {
      chord: "Gm",
      melody: [
        D5, REST, REST, REST, G5, REST,
        A5, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        A5, G5, FS5, G5, D5, REST,
        REST, REST, AS4, REST, REST, REST,
      ],
    },
    {
      chord: "Cm",
      melody: [
        DS5, REST, REST, REST, G5, REST,
        F5, REST, DS5, REST, REST, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        D5, DS5, D5, C5, A4, REST,
        REST, REST, FS4, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        D5, REST, REST, REST, G5, REST,
        A5, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "Eb",
      melody: [
        C6, AS5, A5, AS5, G5, REST,
        REST, REST, DS5, REST, REST, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        C5, REST, DS5, REST, D5, REST,
        C5, REST, A4, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G4, REST, REST, REST, AS4, REST,
        D5, REST, G5, REST, REST, REST,
      ],
    },
    {
      chord: "Eb",
      melody: [
        G5, REST, AS5, REST, G5, REST,
        DS5, REST, G5, REST, REST, REST,
      ],
    },
    {
      chord: "Cm",
      melody: [
        C6, REST, G5, REST, DS5, REST,
        C5, REST, DS5, REST, REST, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        FS5, G5, A5, REST, D5, REST,
        REST, REST, FS5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        AS5, A5, G5, REST, D5, REST,
        REST, REST, AS4, REST, REST, REST,
      ],
    },
    {
      chord: "Cm",
      melody: [
        DS5, REST, D5, REST, C5, REST,
        DS5, REST, G5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        D5, REST, G5, REST, AS5, REST,
        D6, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        A5, REST, G5, REST, FS5, REST,
        DS5, REST, D5, C5, A4, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G5, REST, REST, REST, G4, REST,
        REST, REST, A4, REST, AS4, REST,
      ],
    },
  ],
};
