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

export const SessionOrders: React.FC<SessionOrdersProps> = ({ orders, ownerId, isPaidByCompany }) => {
  if (orders.length === 0) {
    return <p className={`p-between text-center ${BLOCK_CLASSES}`}>Aucune commande pour le moment</p>;
  }

  // La marge du haut laisse la place à la pastille « Payé » du premier ticket.
  return (
    <div className="space-y-between pt-tight">
      {orders.map((order) => (
        <SessionOrder
          key={order.user.id}
          order={order}
          serviceFee={getServiceFee({ isOwner: order.user.id === ownerId, isPaidByCompany })}
        />
      ))}
    </div>
  );
};

const SessionOrder: React.FC<{ order: UserWithItems; serviceFee: number }> = ({
  order: { user, items, hasPaid },
  serviceFee,
}) => {
  const itemsTotal = items.reduce((total, item) => total + item.price_total, 0);

  return (
    <div data-testid="session-order">
      <OrderReceipt
        title="Commande"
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
