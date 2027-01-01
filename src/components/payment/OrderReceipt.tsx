import React from "react";
import { PaidSticker, Receipt } from "../design";
import { Item, ItemExtra } from "../../types/session";
import { formatPrice } from "../../utils/formatPrice";
import { getMenuName } from "../../utils/menuName";

interface OrderReceiptProps {
  title: string;
  personName: string;
  items: Item[];
  serviceFee: number;
  total: number;
  hasPaid: boolean;
  hasJustPaid: boolean;
}

export const OrderReceipt: React.FC<OrderReceiptProps> = ({
  title,
  personName,
  items,
  serviceFee,
  total,
  hasPaid,
  hasJustPaid,
}) => (
  <div className="relative">
    <Receipt
      title={title}
      personName={personName}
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
  const choice = `${getMenuName(choice_name)} (${getMenuName(group_name)})`;

  return price_total > 0 ? `${choice} +${formatPrice(price_total)}` : choice;
};
