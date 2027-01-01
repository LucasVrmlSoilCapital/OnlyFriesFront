import { GALLOP } from "./accompaniments";
import { BARON_TUNE } from "./baron";
import { A4, A5, AS4, AS5, CS5, CS6, D5, D6, E5, F5, G5, REST } from "./notes";
import { SPROUT_KING_TUNE } from "./sproutKing";
import { Tune } from "./tune";

/** Le galop des deux boss, en ré mineur, à 136 temps par minute, avec la fanfare du Roi et la première phrase du menuet du Baron. */
export const BOTH_BOSSES_TUNE: Tune = {
  stepSeconds: 0.11,
  accompaniment: GALLOP,
  startsAtOnce: true,
  bars: [
    {
      chord: "Dm",
      melody: [
        D5, D5, A4, D5, F5, D5, A4, D5,
        E5, D5, A4, D5, F5, E5, D5, CS5,
      ],
    },
    {
      chord: "Bb",
      melody: [
        D5, D5, AS4, D5, F5, D5, AS4, D5,
        AS5, REST, A5, REST, F5, REST, D5, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        G5, G5, D5, G5, AS5, G5, D5, G5,
        A5, G5, D5, G5, AS5, A5, G5, A5,
      ],
    },
    {
      chord: "A",
      melody: [
        A5, E5, CS5, E5, A5, E5, CS5, E5,
        CS6, REST, A5, REST, E5, REST, CS5, REST,
      ],
    },
    ...SPROUT_KING_TUNE.bars.slice(0, 2),
    {
      chord: "Dm",
      melody: [
        F5, F5, D5, F5, A5, F5, D5, F5,
        D6, REST, A5, REST, F5, REST, D5, REST,
      ],
    },
    {
      chord: "A",
      melody: [
        E5, A5, E5, CS5, A4, CS5, E5, A5,
        CS6, REST, REST, REST, A5, REST, REST, REST,
      ],
    },
    ...BARON_TUNE.bars.slice(0, 4),
    {
      chord: "Bb",
      melody: [
        D6, REST, AS5, REST, F5, REST, AS5, REST,
        D6, REST, D6, REST, D6, REST, REST, REST,
      ],
    },
    {
      chord: "Gm",
      melody: [
        AS5, REST, G5, REST, D5, REST, G5, REST,
        AS5, REST, AS5, REST, AS5, REST, REST, REST,
      ],
    },
    {
      chord: "A",
      melody: [
        CS6, REST, A5, REST, E5, REST, A5, REST,
        CS6, REST, CS6, REST, CS6, REST, CS6, REST,
      ],
    },
    {
      chord: "Dm",
      melody: [
        D6, A5, F5, D5, A4, D5, F5, A5,
        D6, REST, REST, REST, CS5, REST, E5, REST,
      ],
    },
  ],
};
