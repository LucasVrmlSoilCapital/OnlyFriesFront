import React from "react";
import { formatPrice } from "../../utils/formatPrice";
import { BOUNCE_CLASSES } from "./bounceClasses";
import { FOCUS_CLASSES } from "./focusClasses";

interface ReceiptLine {
  id: string;
  quantity: number;
  name: string;
  options?: React.ReactNode;
  linePrice: number;
  isBouncing?: boolean;
}

interface ReceiptProps {
  title: string;
  personName?: string;
  lines: ReceiptLine[];
  serviceFee: number;
  total: number;
  onRemoveLine?: (lineId: string) => void;
  /** Montré sous le texte d'un ticket sans ligne */
  emptyContent?: React.ReactNode;
}

export const Receipt: React.FC<ReceiptProps> = ({ title, personName, lines, serviceFee, total, onRemoveLine, emptyContent }) => (
  <section aria-label={title} className="text-ink drop-shadow-receipt">
    <div data-testid="receipt-paper" className="torn-bottom bg-paper px-inside pt-between pb-section text-left font-till text-note">
      <h2 className="mb-inside text-center font-display text-heading uppercase">{title}</h2>
      {personName && <p className="mb-inside break-words text-center">{personName}</p>}
      <div className="border-t-line border-dashed border-ink">
        {lines.length === 0 ? (
          <EmptyReceipt>{emptyContent}</EmptyReceipt>
        ) : (
          <FilledReceipt lines={lines} serviceFee={serviceFee} total={total} onRemoveLine={onRemoveLine} />
        )}
      </div>
    </div>
  </section>
);

const EmptyReceipt: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="space-y-tight pt-between text-center">
    <img src="/mascot/hungry.svg" alt="" data-testid="receipt-mascot" className="mx-auto h-40" />
    <p>Votre panier est vide.</p>
    {children}
  </div>
);

const FilledReceipt: React.FC<Omit<ReceiptProps, "title" | "personName" | "emptyContent">> = ({ lines, serviceFee, total, onRemoveLine }) => (
  <>
    <ul className="py-tight">
      {lines.map(({ id, quantity, name, options, linePrice, isBouncing }) => (
        // Les éléments se rangent en colonnes : sans le bouton, le prix touche le bord, comme le total.
        <li
          key={id}
          className={`grid grid-flow-col grid-cols-[auto_1fr_auto] items-baseline gap-tight py-tight ${isBouncing ? BOUNCE_CLASSES : ""}`}
        >
          <span className="font-medium">{quantity}×</span>
          <span>
            {name}
            {options && <span className="block">{options}</span>}
          </span>
          <span className="font-medium">{formatPrice(linePrice)}</span>
          {onRemoveLine && (
            // Le bouton est plus haut que la ligne de texte : la marge négative le centre sur la première ligne.
            <button
              type="button"
              aria-label={`Retirer ${name}`}
              onClick={() => onRemoveLine(id)}
              className={`-my-[3px] flex h-6 w-6 items-center justify-center self-start rounded-full border-line border-ink bg-block font-body text-body font-bold leading-none ${FOCUS_CLASSES}`}
            >
              ×
            </button>
          )}
        </li>
      ))}
    </ul>
    <div className="border-t-line border-dashed border-ink pt-tight">
      {serviceFee > 0 && (
        <p data-testid="receipt-fee" className="flex justify-between gap-tight">
          <span>Frais de service Fritzy</span>
          <span>{formatPrice(serviceFee)}</span>
        </p>
      )}
      <p data-testid="receipt-total" className="flex justify-between gap-tight font-display text-heading uppercase">
        <span>Total</span>
        <span>{formatPrice(total)}</span>
      </p>
    </div>
  </>
);
