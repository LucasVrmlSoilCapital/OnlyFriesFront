import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSepaQrLogic } from '../../hooks';

export interface SepaQrProps {
  iban: string;          // IBAN of the beneficiary
  name: string;          // Beneficiary name, cut at 70 characters
  amount: number;        // Amount in euros, such as 12.34
  bic?: string;
  remittance?: string;   // Free text of the transfer
  className?: string;
}

/**
 * Shows the QR code of a SEPA credit transfer (SCT).
 */
export const SepaQr: React.FC<SepaQrProps> = ({
  iban,
  name,
  amount,
  bic = '',
  remittance = '',
  className = '',
}) => {
  const { t } = useTranslation();
  const { dataUrl } = useSepaQrLogic({ iban, name, amount, bic, remittance });

  if (!dataUrl) {
    return <span>{t("payment.qrCode.generating")}</span>;
  }

  return <img src={dataUrl} alt={t('payment.qrCode.alt')} className={className} />;
}; 