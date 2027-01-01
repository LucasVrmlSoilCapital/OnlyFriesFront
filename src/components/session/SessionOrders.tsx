import React from "react";
import { useTranslation } from "react-i18next";
import { OrderReceipt } from "../payment/OrderReceipt";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { getServiceFee } from "../../config/serviceFee";
import type { UserWithItems } from "../../hooks/useSessionDetails";

interface SessionOrdersProps {
  orders: UserWithItems[];
  ownerId: string;
  isPaidByCompany: boolean;
}

// One more column as soon as 20rem fit. A lone receipt does not stretch over the empty columns.
// On a wide screen, the 2px margins are the on-screen width of the outline drawn around a receipt: it lines up with the blocks.
// The paid sticker sticks out above its receipt: the top margin on a phone and the 28px between the rows,
// from a tablet up, leave it room.
const RECEIPT_GRID_CLASSES =
  "grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] items-start gap-between pt-tight sm:gap-y-[28px] lg:pl-[2px] lg:pt-[2px]";

export const SessionOrders: React.FC<SessionOrdersProps> = ({ orders, ownerId, isPaidByCompany }) => {
  const { t } = useTranslation();

  if (orders.length === 0) {
    return <p className={`p-between text-center ${BLOCK_CLASSES}`}>{t("session.orders.empty")}</p>;
  }

  return (
    <div data-testid="session-receipts" className={RECEIPT_GRID_CLASSES}>
      {orders.map((order) => (
        <SessionOrder
          key={order.user.id}
          order={order}
          isOwnerOrder={order.user.id === ownerId}
          isPaidByCompany={isPaidByCompany}
        />
      ))}
    </div>
  );
};

interface SessionOrderProps {
  order: UserWithItems;
  isOwnerOrder: boolean;
  isPaidByCompany: boolean;
}

const SessionOrder: React.FC<SessionOrderProps> = ({ order: { user, items, hasPaid }, isOwnerOrder, isPaidByCompany }) => {
  const { t } = useTranslation();
  const serviceFee = getServiceFee({ isOwner: isOwnerOrder, isPaidByCompany });
  const itemsTotal = items.reduce((total, item) => total + item.price_total, 0);

  return (
    <div data-testid="session-order">
      <OrderReceipt
        title={isOwnerOrder ? t("session.orders.ownerReceiptTitle") : t("session.orders.participantReceiptTitle")}
        personName={user.name || user.email}
        items={items}
        serviceFee={serviceFee}
        total={itemsTotal + serviceFee}
        hasPaid={hasPaid}
        hasJustPaid={false}
      />
    </div>
  );
};
