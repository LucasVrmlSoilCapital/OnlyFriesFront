import { STRUM } from "./accompaniments";
import { A4, A5, B4, B5, C5, C6, D5, E5, F5, G4, G5, REST } from "./notes";
import { Tune } from "./tune";

/** Un air joyeux original en do majeur, à 120 temps par minute. */
export const LATER_WAVES_TUNE: Tune = {
  stepSeconds: 0.125,
  accompaniment: STRUM,
  bars: [
    {
      chord: "C",
      melody: [
        C5, REST, E5, REST, G5, REST, E5, C5,
        D5, REST, E5, REST, C5, REST, REST, REST,
      ],
    },
    {
      chord: "F",
      melody: [
        A4, REST, C5, REST, F5, REST, C5, A4,
        C5, REST, D5, REST, C5, REST, REST, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        G4, C5, E5, G5, REST, REST, E5, REST,
        C6, REST, G5, REST, E5, REST, REST, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        D5, REST, B4, REST, G4, B4, D5, REST,
        F5, E5, D5, REST, G4, REST, A4, B4,
      ],
    },
    {
      chord: "C",
      melody: [
        C5, REST, E5, REST, G5, REST, E5, C5,
        A5, REST, G5, REST, E5, REST, REST, REST,
      ],
    },
    {
      chord: "F",
      melody: [
        F5, REST, A5, REST, C6, A5, F5, REST,
        E5, F5, D5, REST, C5, REST, REST, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        B4, REST, D5, REST, G5, REST, B5, REST,
        A5, G5, F5, E5, D5, REST, B4, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        C5, REST, G4, REST, E5, REST, C5, REST,
        REST, REST, G4, REST, A4, REST, B4, REST,
      ],
    },
    {
      chord: "Am",
      melody: [
        C5, REST, E5, A5, REST, REST, E5, REST,
        C5, REST, A4, REST, E5, REST, REST, REST,
      ],
    },
    {
      chord: "F",
      melody: [
        A4, REST, C5, F5, REST, REST, C5, REST,
        A4, REST, C5, REST, F5, REST, A5, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        G5, REST, E5, REST, C5, E5, G5, REST,
        C6, REST, B5, REST, A5, REST, G5, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        D5, REST, G5, REST, B5, REST, G5, REST,
        D5, REST, REST, REST, E5, REST, F5, REST,
      ],
    },
    {
      chord: "Am",
      melody: [
        E5, A5, E5, C5, A4, REST, C5, REST,
        E5, REST, D5, REST, C5, REST, REST, REST,
      ],
    },
    {
      chord: "F",
      melody: [
        F5, REST, C5, REST, A4, C5, F5, A5,
        G5, REST, F5, REST, E5, REST, D5, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        D5, E5, F5, D5, B4, REST, G4, REST,
        A4, REST, B4, REST, D5, REST, F5, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        E5, REST, G5, REST, C6, REST, REST, REST,
        C5, REST, REST, REST, G4, REST, B4, REST,
      ],
    },
  ],
};
