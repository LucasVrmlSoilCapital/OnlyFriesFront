import { ALARM, MARCH } from "./arrangements";
import { A3, A4, A5, AS5, C6, CS5, CS6, D3, D5, D6, DS3, DS5, E5, F5, G5, GS3, GS5, REST } from "./notes";
import { Bar, Tune } from "./tune";

/** L'alarme du Roi : le rythme de sa fanfare, dans le grave. */
const SPROUT_KING_ALARM: Bar[] = [
  {
    chord: "Dm",
    arrangement: ALARM,
    melody: [
      D3, REST, REST, D3, D3, REST, D3, REST,
      GS3, REST, REST, REST, REST, REST, REST, REST,
    ],
  },
  {
    chord: "Eb",
    arrangement: ALARM,
    melody: [
      DS3, REST, REST, DS3, DS3, REST, DS3, REST,
      A3, REST, REST, REST, GS3, REST, REST, REST,
    ],
  },
];

export const SPROUT_KING_THEME: Bar[] = [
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
      G5, REST, REST, F5, DS5, REST, D5, REST,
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
      D6, REST, REST, A5, GS5, REST, A5, REST,
      D5, REST, REST, REST, REST, REST, REST, REST,
    ],
  },
];

/** La marche du Roi Chou, en ré mineur, à 111 temps par minute : une alarme, puis des fanfares sur un pas de cortège. */
export const SPROUT_KING_TUNE: Tune = {
  stepSeconds: 0.135,
  arrangement: MARCH,
  startsAtOnce: true,
  bars: [...SPROUT_KING_ALARM, ...SPROUT_KING_THEME],
};
