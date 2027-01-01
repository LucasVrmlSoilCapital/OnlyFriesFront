import { ALARM_WITH_DRUM_ON_EVERY_BEAT, GALLOP } from "./arrangements";
import { BARON_THEME } from "./baron";
import { A3, A4, A5, AS4, AS5, CS4, CS5, CS6, D3, D5, D6, DS3, DS5, E5, F5, G5, GS3, GS4, REST } from "./notes";
import { SPROUT_KING_THEME } from "./sproutKing";
import { Bar, Tune } from "./tune";

const BOTH_BOSSES_ALARM: Bar[] = [
  {
    chord: "Dm",
    arrangement: ALARM_WITH_DRUM_ON_EVERY_BEAT,
    melody: [
      D3, REST, REST, REST, GS3, REST, REST, REST,
      D3, REST, REST, REST, GS3, REST, REST, REST,
    ],
  },
  {
    chord: "Eb",
    arrangement: ALARM_WITH_DRUM_ON_EVERY_BEAT,
    melody: [
      DS3, REST, REST, REST, A3, REST, REST, REST,
      DS3, REST, REST, REST, A3, REST, REST, REST,
    ],
  },
  {
    chord: "Dm",
    arrangement: ALARM_WITH_DRUM_ON_EVERY_BEAT,
    melody: [
      D3, REST, D3, REST, DS3, REST, DS3, REST,
      D3, REST, D3, REST, DS3, REST, DS3, REST,
    ],
  },
  {
    chord: "A",
    arrangement: ALARM_WITH_DRUM_ON_EVERY_BEAT,
    melody: [
      GS3, REST, A3, REST, GS3, REST, A3, REST,
      CS4, REST, REST, REST, GS3, REST, REST, REST,
    ],
  },
];

/** L'air des deux boss, en ré mineur, à 150 temps par minute : une longue alarme, puis un galop qui reprend la fanfare du Roi et la première phrase du menuet du Baron. */
export const BOTH_BOSSES_TUNE: Tune = {
  stepSeconds: 0.1,
  arrangement: GALLOP,
  startsAtOnce: true,
  bars: [
    ...BOTH_BOSSES_ALARM,
    {
      chord: "Dm",
      melody: [
        D5, D5, A4, D5, F5, D5, A4, D5,
        DS5, D5, A4, D5, F5, DS5, D5, CS5,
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
    ...SPROUT_KING_THEME.slice(0, 2),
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
    ...BARON_THEME.slice(0, 4),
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
        D6, REST, REST, REST, GS4, REST, DS5, REST,
      ],
    },
  ],
};
