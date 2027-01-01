import React, { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);

  const handleConfirm = () => {
    setIsConfirmationOpen(false);
    onPaymentConfirmed();
  };

  return (
    <div className="space-y-between">
      <p className="break-words">
        <Trans
          t={t}
          i18nKey="payment.request.instructions"
          values={{ amount: formatPrice(amount), beneficiaryName, iban }}
          components={{ bold: <span className="font-bold" /> }}
        />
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
          {isMarkingAsPaid ? t("payment.request.confirming") : t("payment.request.markAsPaid")}
        </Button>
        <p className="text-note">{t("payment.request.onlyAfterPaying")}</p>
        {hasMarkingAsPaidFailed && (
          <Banner variant="alert" tag={t("common.errorTag")}>
            {t("payment.request.failed")}
          </Banner>
        )}
      </div>
      {isConfirmationOpen && (
        <ConfirmationModal
          question={t("payment.markAsPaidDialog.question")}
          detail={t("payment.markAsPaidDialog.detail")}
          confirmLabel={t("payment.request.markAsPaid")}
          cancelLabel={t("common.cancel")}
          onConfirm={handleConfirm}
          onCancel={() => setIsConfirmationOpen(false)}
        />
      )}
    </div>
  );
};
