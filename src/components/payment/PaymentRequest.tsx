import React, { useState } from "react";
import { Banner, Button, ConfirmationModal } from "../design";
import { formatPrice } from "../../utils/formatPrice";
import { SepaQr } from "./SepaQr";

interface PaymentRequestProps {
  iban: string;
  beneficiaryName: string;
  amount: number;
  paymentReference: string;
  isMarkingAsPaid: boolean;
  hasMarkingAsPaidFailed: boolean;
  onPaymentConfirmed: () => void;
}

export const PaymentRequest: React.FC<PaymentRequestProps> = ({
  iban,
  beneficiaryName,
  amount,
  paymentReference,
  isMarkingAsPaid,
  hasMarkingAsPaidFailed,
  onPaymentConfirmed,
}) => {
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);

  const handleConfirm = () => {
    setIsConfirmationOpen(false);
    onPaymentConfirmed();
  };

  return (
    <div className="space-y-between">
      <p className="break-words">
        Scannez ce QR Code avec votre application bancaire pour payer{" "}
        <span className="font-bold">{formatPrice(amount)}</span> à <span className="font-bold">{beneficiaryName}</span>{" "}
        sur le compte suivant : <span className="font-bold">{iban}</span>
      </p>
      <div className="flex justify-center">
        <SepaQr
          iban={iban}
          name={beneficiaryName}
          amount={amount}
          remittance={paymentReference}
          className="rounded-sticker border-line border-ink bg-white p-inside"
        />
      </div>
      <div className="space-y-tight">
        <Button onClick={() => setIsConfirmationOpen(true)} busy={isMarkingAsPaid}>
          {isMarkingAsPaid ? "Confirmation en cours..." : "J'ai payé"}
        </Button>
        <p className="text-note">Cliquez uniquement après avoir effectué le paiement</p>
        {hasMarkingAsPaidFailed && (
          <Banner variant="alert" tag="ERREUR">
            Le paiement n'a pas pu être enregistré. Réessayez.
          </Banner>
        )}
      </div>
      {isConfirmationOpen && (
        <ConfirmationModal
          question="Vous avez bien payé ?"
          detail="Après ce clic, votre commande n'est plus modifiable."
          confirmLabel="J'ai payé"
          cancelLabel="Annuler"
          onConfirm={handleConfirm}
          onCancel={() => setIsConfirmationOpen(false)}
        />
      )}
    </div>
  );
};
