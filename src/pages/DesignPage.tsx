import React from "react";
import colors from "../config/colors.json";

// Les classes sont écrites en entier : Tailwind ne génère pas une classe composée à l'exécution.
const COLOR_TOKENS: { name: keyof typeof colors; role: string; swatchClass: string }[] = [
  { name: "page", role: "Le fond de page, jaune frite", swatchClass: "bg-page" },
  { name: "ink", role: "Le texte, les contours et les ombres", swatchClass: "bg-ink" },
  { name: "block", role: "Le fond d'un bloc : tuile, plaque, champ, fenêtre", swatchClass: "bg-block" },
  { name: "paper", role: "Le ticket, le bandeau, le fond d'une image", swatchClass: "bg-paper" },
  { name: "action", role: "La seule action principale d'un écran", swatchClass: "bg-action" },
  { name: "alert", role: "Pas payé, fermé, erreur", swatchClass: "bg-alert" },
  { name: "ok", role: "Payé, ouvert, réussi", swatchClass: "bg-ok" },
  { name: "disabled", role: "Le fond d'un contrôle désactivé", swatchClass: "bg-disabled" },
  { name: "disabled-ink", role: "Le texte d'un contrôle désactivé", swatchClass: "bg-disabled-ink" },
];

const FONT_TOKENS = [
  {
    name: "display",
    familyAndWeights: "Lilita One 400",
    role: "Les titres, les prix, les boutons",
    samples: [{ text: "Une grande mitraillette 22,40 €", sampleClass: "font-display text-3xl" }],
  },
  {
    name: "body",
    familyAndWeights: "Rubik 400, 500, 700",
    role: "Tout le reste",
    samples: [
      { text: "Votre commande part à la friterie quand elle est payée.", sampleClass: "font-body" },
      { text: "Andalouse, sans sel, deuxième viande", sampleClass: "font-body font-medium" },
      { text: "La friterie est fermée", sampleClass: "font-body font-bold" },
    ],
  },
  {
    name: "till",
    familyAndWeights: "IBM Plex Mono 400, 500",
    role: "Le ticket seulement",
    samples: [
      { text: "2× Brochette .... 9,00 €", sampleClass: "font-till" },
      { text: "TOTAL 22,40 €", sampleClass: "font-till font-medium" },
    ],
  },
];

const SHAPE_TOKENS = [
  { name: "border-line", role: "Le contour de chaque bloc", sampleClass: "" },
  { name: "shadow-hard", role: "L'ombre d'un bloc", sampleClass: "shadow-hard" },
  { name: "shadow-hard-sm", role: "L'ombre d'un petit contrôle", sampleClass: "shadow-hard-sm" },
  { name: "rounded-block", role: "L'arrondi d'un bloc", sampleClass: "rounded-block" },
  { name: "rounded-sticker", role: "L'arrondi d'une étiquette de prix", sampleClass: "rounded-sticker" },
];

const WHITE_TEXT_SAMPLES = [
  { name: "action", sampleClass: "bg-action" },
  { name: "alert", sampleClass: "bg-alert" },
  { name: "ok", sampleClass: "bg-ok" },
];

export const DesignPage: React.FC = () => {
  return (
    <main className="min-h-screen bg-page px-4 pt-24 pb-12 text-left font-body text-ink">
      <div className="mx-auto max-w-4xl space-y-10">
        <h1 className="font-display text-4xl uppercase">Les styles d'OnlyFries</h1>
        <ColorSection />
        <ColorRuleSection />
        <FontSection />
        <ShapeSection />
      </div>
    </main>
  );
};

const ColorSection: React.FC = () => (
  <DesignSection title="Couleurs">
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {COLOR_TOKENS.map(({ name, role, swatchClass }) => (
        <li
          key={name}
          aria-label={name}
          className="overflow-hidden rounded-block border-line border-ink bg-block shadow-hard"
        >
          <div className={`h-16 border-b-line border-ink ${swatchClass}`}></div>
          <div className="p-3">
            <p className="font-bold">{name}</p>
            <p className="text-sm">{role}</p>
            <p className="text-sm font-medium">{colors[name]}</p>
          </div>
        </li>
      ))}
    </ul>
  </DesignSection>
);

const DesignSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h2 className="mb-4 font-display text-2xl uppercase">{title}</h2>
    {children}
  </section>
);

const ColorRuleSection: React.FC = () => (
  <DesignSection title="Règles de couleur">
    <p>Texte blanc sur action, alert et ok.</p>
    <p>Jamais action ni alert comme couleur de texte sur page.</p>
    <div className="mt-4 flex flex-wrap gap-4">
      {WHITE_TEXT_SAMPLES.map(({ name, sampleClass }) => (
        <span
          key={name}
          className={`rounded-block border-line border-ink px-4 py-2 font-display text-white shadow-hard-sm ${sampleClass}`}
        >
          {name}
        </span>
      ))}
    </div>
  </DesignSection>
);

const FontSection: React.FC = () => (
  <DesignSection title="Polices">
    <ul className="space-y-4">
      {FONT_TOKENS.map(({ name, familyAndWeights, role, samples }) => (
        <li key={name} aria-label={name} className="rounded-block border-line border-ink bg-block p-4 shadow-hard">
          <p className="text-sm">
            <span className="font-bold">{name}</span> : {familyAndWeights}. {role}.
          </p>
          <FontSamples samples={samples} />
        </li>
      ))}
    </ul>
  </DesignSection>
);

const FontSamples: React.FC<{ samples: { text: string; sampleClass: string }[] }> = ({ samples }) => (
  <>
    {samples.map(({ text, sampleClass }) => (
      <p key={text} className={`mt-2 ${sampleClass}`}>
        {text}
      </p>
    ))}
  </>
);

const ShapeSection: React.FC = () => (
  <DesignSection title="Contour, ombres et arrondis">
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {SHAPE_TOKENS.map(({ name, role, sampleClass }) => (
        <li key={name} aria-label={name}>
          <div className={`h-16 border-line border-ink bg-block ${sampleClass}`}></div>
          <p className="mt-2 font-bold">{name}</p>
          <p className="text-sm">{role}</p>
        </li>
      ))}
    </ul>
  </DesignSection>
);
