import React from "react";
import { formatPrice } from "../../utils/formatPrice";
import { BLOCK_CLASSES } from "./blockClasses";
import { Button } from "./Button";

interface TileProps {
  name: string;
  price: number;
  options?: string;
  imageUrl?: string;
  onAdd: () => void;
}

// Une rangée sur téléphone, une tuile à partir de 640px : les mêmes éléments, placés sur une autre grille.
const TILE_LAYOUT_CLASSES =
  "grid grid-cols-[auto_1fr_auto_auto] items-center gap-tight overflow-hidden pr-tight sm:grid-cols-[1fr_auto] sm:grid-rows-[auto_1fr_auto] sm:pr-0 sm:pb-inside";

export const Tile: React.FC<TileProps> = ({ name, price, options, imageUrl, onAdd }) => (
  <article aria-label={name} className={`${TILE_LAYOUT_CLASSES} ${BLOCK_CLASSES} font-body text-body text-ink`}>
    <PictureFrame imageUrl={imageUrl} />
    <div className="sm:col-span-2 sm:self-start sm:px-inside">
      <p className="font-medium">{name}</p>
      {options && <p className="text-note">{options}</p>}
    </div>
    <span className="-rotate-3 justify-self-start rounded-sticker border-line border-ink bg-page px-tight font-display sm:ml-inside">
      {formatPrice(price)}
    </span>
    <div className="sm:pr-inside">
      <Button shape="round" aria-label={`Ajouter ${name}`} onClick={onAdd}>
        +
      </Button>
    </div>
  </article>
);

// Le cadre garde la même forme pour toutes les images : chaque image est recadrée pour le remplir, quel que soit le fond de l'image.
// Sans image, la mascotte en clair remplit le cadre.
const PictureFrame: React.FC<{ imageUrl?: string }> = ({ imageUrl }) => (
  <div
    data-testid="tile-frame"
    className="h-16 w-16 overflow-hidden border-r-line border-ink bg-paper sm:col-span-2 sm:aspect-[4/3] sm:h-auto sm:w-auto sm:border-r-0 sm:border-b-line"
  >
    {imageUrl ? (
      <img src={imageUrl} alt="" data-testid="tile-picture" className="h-full w-full object-cover" />
    ) : (
      <img
        src="/mascot/rest.svg"
        alt=""
        data-testid="tile-no-picture"
        className="h-full w-full object-contain p-tight opacity-40"
      />
    )}
  </div>
);
