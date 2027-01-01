import React from "react";
import { useTranslation } from "react-i18next";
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

// The price of one piece shows only when it differs from the price of the line.
const ItemDetails: React.FC<{ item: Item }> = ({ item: { price, price_total, extras, comment } }) => {
  const { t } = useTranslation();

  return (
    <>
      {price !== price_total && (
        <span className="block">{t("payment.receipt.unitPrice", { price: formatPrice(price) })}</span>
      )}
      {extras.map((extra, index) => (
        <span key={index} className="block">
          {describeExtra(extra)}
        </span>
      ))}
      {comment && <span className="block italic">{t("payment.receipt.comment", { comment })}</span>}
    </>
  );
};

const describeExtra = ({ choice_name, group_name, price_total }: ItemExtra): string => {
  const choice = `${getMenuName(choice_name)} (${getMenuName(group_name)})`;

  return price_total > 0 ? `${choice} +${formatPrice(price_total)}` : choice;
};
