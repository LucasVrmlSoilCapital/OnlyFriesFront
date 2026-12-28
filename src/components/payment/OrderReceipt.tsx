import React from "react";
import { PaidSticker, Receipt } from "../design";
import { Item, ItemExtra } from "../../types/session";
import { formatPrice } from "../../utils/formatPrice";

interface OrderReceiptProps {
  personName: string;
  items: Item[];
  serviceFee: number;
  total: number;
  hasPaid: boolean;
  hasJustPaid: boolean;
}

export const OrderReceipt: React.FC<OrderReceiptProps> = ({
  personName,
  items,
  serviceFee,
  total,
  hasPaid,
  hasJustPaid,
}) => (
  <div className="relative">
    <Receipt
      title="Récapitulatif de votre commande"
      holderName={personName}
      lines={items.map(toReceiptLine)}
      serviceFee={serviceFee}
      total={total}
    />
    {hasPaid && <PaidSticker animation={hasJustPaid ? "played" : "none"} />}
  </div>
);

const toReceiptLine = (item: Item) => ({
  id: String(item.id),
  quantity: item.number,
  name: item.name,
  options: <ItemDetails item={item} />,
  linePrice: item.price_total,
});

// Le prix d'une pièce n'est montré que s'il diffère du prix de la ligne.
const ItemDetails: React.FC<{ item: Item }> = ({ item: { price, price_total, extras, comment } }) => (
  <>
    {price !== price_total && <span className="block">{formatPrice(price)} pièce</span>}
    {extras.map((extra, index) => (
      <span key={index} className="block">
        {describeExtra(extra)}
      </span>
    ))}
    {comment && <span className="block italic">Note : {comment}</span>}
  </>
);

const describeExtra = ({ choice_name, group_name, price_total }: ItemExtra): string => {
  const choice = `${choice_name.fr} (${group_name.fr})`;

  return price_total > 0 ? `${choice} +${formatPrice(price_total)}` : choice;
};
