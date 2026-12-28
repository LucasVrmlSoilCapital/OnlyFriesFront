import React from "react";
import { OrderReceipt } from "../payment/OrderReceipt";
import { BLOCK_CLASSES } from "../design/blockClasses";
import { getServiceFee } from "../../config/serviceFee";
import type { UserWithItems } from "../../hooks/useSessionDetails";

interface SessionOrdersProps {
  orders: UserWithItems[];
  ownerId: string;
  isPaidByCompany: boolean;
}

// Une colonne de plus dès que 20rem tiennent. Un ticket seul ne s'étire pas sur les colonnes vides.
// Sur grand écran, les marges de 2px sont l'épaisseur à l'écran du contour dessiné autour du ticket : il s'aligne sur les blocs.
// La pastille « Payé » dépasse au-dessus de son ticket : la marge du haut sur téléphone et les 28px entre les rangées,
// à partir d'une tablette, lui laissent la place.
const RECEIPT_GRID_CLASSES =
  "grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] items-start gap-between pt-tight sm:gap-y-[28px] lg:pl-[2px] lg:pt-[2px]";

export const SessionOrders: React.FC<SessionOrdersProps> = ({ orders, ownerId, isPaidByCompany }) => {
  if (orders.length === 0) {
    return <p className={`p-between text-center ${BLOCK_CLASSES}`}>Aucune commande pour le moment</p>;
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
  const serviceFee = getServiceFee({ isOwner: isOwnerOrder, isPaidByCompany });
  const itemsTotal = items.reduce((total, item) => total + item.price_total, 0);

  return (
    <div data-testid="session-order">
      <OrderReceipt
        title={isOwnerOrder ? "Votre commande" : "Commande"}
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
