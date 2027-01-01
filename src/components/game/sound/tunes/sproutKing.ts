import { MARCH } from "./accompaniments";
import { A4, A5, AS5, C6, CS5, CS6, D5, D6, E5, F5, G5, REST } from "./notes";
import { Tune } from "./tune";

/** La marche du Roi Chou, en ré mineur, à 100 temps par minute : des fanfares sur un pas de cortège. */
export const SPROUT_KING_TUNE: Tune = {
  stepSeconds: 0.15,
  accompaniment: MARCH,
  startsAtOnce: true,
  bars: [
    {
      chord: "Dm",
      melody: [
        D5, REST, REST, D5, D5, REST, D5, REST,
        A5, REST, REST, REST, REST, REST, REST, REST,
      ],
    },
    {
      chord: "Dm",
      melody: [
        F5, REST, REST, F5, F5, REST, E5, REST,
        D5, REST, REST, REST, A4, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G5, REST, REST, G5, G5, REST, A5, REST,
        AS5, REST, REST, REST, G5, REST, REST, REST,
      ],
    },
    {
      chord: "A",
      melody: [
        A5, REST, REST, E5, CS5, REST, E5, REST,
        A5, REST, REST, REST, REST, REST, REST, REST,
      ],
    },
    {
      chord: "Dm",
      melody: [
        D5, REST, REST, REST, E5, REST, F5, REST,
        A5, REST, REST, REST, F5, REST, REST, D5,
      ],
    },
    {
      chord: "Bb",
      melody: [
        D5, REST, REST, REST, F5, REST, AS5, REST,
        D6, REST, REST, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G5, REST, REST, A5, AS5, REST, A5, REST,
        G5, REST, REST, F5, E5, REST, D5, REST,
      ],
    },
    {
      chord: "A",
      melody: [
        CS5, REST, REST, REST, E5, REST, REST, REST,
        A4, REST, REST, A4, A4, REST, A4, REST,
      ],
    },
    {
      chord: "Bb",
      melody: [
        F5, REST, REST, F5, D5, REST, F5, REST,
        AS5, REST, REST, REST, F5, REST, REST, REST,
      ],
    },
    {
      chord: "F",
      melody: [
        A5, REST, REST, A5, F5, REST, A5, REST,
        C6, REST, REST, REST, A5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        AS5, REST, REST, A5, G5, REST, D5, REST,
        G5, REST, REST, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "Dm",
      melody: [
        A5, REST, REST, REST, F5, REST, REST, REST,
        D5, REST, REST, D5, F5, REST, A5, REST,
      ],
    },
    {
      chord: "Bb",
      melody: [
        D6, REST, REST, REST, AS5, REST, F5, REST,
        D5, REST, REST, REST, F5, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G5, REST, REST, D5, G5, REST, AS5, REST,
        D6, REST, REST, REST, AS5, REST, G5, REST,
      ],
    },
    {
      chord: "A",
      melody: [
        E5, REST, REST, E5, A5, REST, REST, REST,
        CS6, REST, REST, REST, A5, REST, REST, REST,
      ],
    },
    {
      chord: "Dm",
      melody: [
        D6, REST, REST, A5, F5, REST, A5, REST,
        D5, REST, REST, REST, REST, REST, REST, REST,
      ],
    },
  ],
};
