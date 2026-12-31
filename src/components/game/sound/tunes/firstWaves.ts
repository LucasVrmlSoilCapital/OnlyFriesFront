import { STRUM } from "./accompaniments";
import { A4, A5, B4, B5, C5, D4, D5, E4, E5, FS4, FS5, G4, G5, REST } from "./notes";
import { Tune } from "./tune";

/** Un air de country original, la mélodie pincée comme un banjo, à 107 temps par minute. */
export const FIRST_WAVES_TUNE: Tune = {
  stepSeconds: 0.14,
  accompaniment: STRUM,
  bars: [
    {
      chord: "G",
      melody: [
        G4, REST, B4, REST, D5, G4, B4, D5,
        E5, REST, D5, REST, B4, REST, REST, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        D5, REST, B4, REST, G5, REST, D5, REST,
        B4, A4, G4, A4, B4, REST, D4, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        E4, REST, G4, REST, C5, E4, G4, C5,
        E5, REST, C5, REST, G4, REST, REST, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        B4, REST, D5, REST, G5, E5, D5, B4,
        D5, REST, REST, REST, REST, REST, D5, E5,
      ],
    },
    {
      chord: "Em",
      melody: [
        E5, REST, B4, REST, G4, B4, E5, B4,
        G5, REST, E5, REST, B4, REST, REST, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        C5, REST, E5, REST, G5, E5, C5, E5,
        A5, REST, G5, REST, E5, REST, REST, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        FS5, REST, D5, REST, A4, D5, FS5, D5,
        A5, REST, FS5, REST, D5, REST, E5, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        FS5, E5, D5, C5, A4, REST, D5, REST,
        A4, REST, REST, REST, D4, E4, FS4, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        G4, B4, D5, G5, D5, REST, B4, REST,
        E5, D5, B4, REST, G4, REST, REST, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        G5, REST, D5, REST, B4, D5, G5, D5,
        B5, REST, A5, REST, G5, REST, REST, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        E5, G5, E5, C5, G4, REST, C5, REST,
        E5, REST, D5, REST, C5, REST, E5, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        D5, REST, G4, REST, B4, D5, B4, G4,
        A4, REST, B4, REST, D5, REST, REST, REST,
      ],
    },
    {
      chord: "Em",
      melody: [
        G5, E5, B4, E5, G5, REST, B5, REST,
        G5, REST, REST, REST, E5, REST, D5, REST,
      ],
    },
    {
      chord: "C",
      melody: [
        C5, REST, G4, REST, E5, C5, G5, E5,
        C5, REST, D5, REST, E5, REST, G5, REST,
      ],
    },
    {
      chord: "D",
      melody: [
        FS5, A5, FS5, D5, E5, FS5, E5, D5,
        C5, REST, B4, REST, A4, REST, FS4, REST,
      ],
    },
    {
      chord: "G",
      melody: [
        G4, REST, B4, REST, D5, REST, G5, REST,
        REST, REST, D4, REST, E4, REST, FS4, REST,
      ],
    },
  ],
};
