import React from "react";
import { Button } from "../design";
import { BLOCK_CLASSES } from "../design/blockClasses";

interface LastOrderProps {
  canOffer: boolean;
  notAdded: string[];
  onTake: () => void;
}

/** Le bouton qui reprend la dernière commande, et la liste de ce qu'il n'a pas pu mettre au panier. */
export const LastOrder: React.FC<LastOrderProps> = ({ canOffer, notAdded, onTake }) => (
  <div className="grid justify-items-center gap-inside font-body text-body text-ink">
    {canOffer && (
      <Button variant="secondary" onClick={onTake}>
        Comme la dernière fois
      </Button>
    )}
    {notAdded.length > 0 && (
      <div role="status" data-testid="not-added" className={`justify-self-stretch p-inside text-left ${BLOCK_CLASSES}`}>
        <p className="font-medium">Pas ajouté à votre panier, le menu a changé :</p>
        <ul className="list-inside list-disc">
          {notAdded.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    )}
  </div>
);
