import { useEffect, useState } from 'react';
import { toDataURL } from 'qrcode';

interface SepaQrLogicProps {
  iban: string;
  amount: number;
  name: string;
  bic?: string;
  remittance?: string;
}

export const SEPA_BENEFICIARY_NAME_MAX_LENGTH = 70;

export const useSepaQrLogic = ({ iban, amount, name, bic = '', remittance = '' }: SepaQrLogicProps) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const generateQR = async () => {
      try {
        // Build the EPC payload (11 lines)
        const payload = [
          'BCD',
          '002',
          '1',
          'SCT',
          bic,
          name.toUpperCase().slice(0, SEPA_BENEFICIARY_NAME_MAX_LENGTH),
          iban.replace(/\s+/g, ''),
          `EUR${amount.toFixed(2)}`,
          '',        // Purpose
          '',        // Structured reference
          remittance // Free text
        ].join('\n');

        const url = await toDataURL(payload, {
          errorCorrectionLevel: 'M',
          type: 'image/png',
          margin: 0,
          scale: 6,          // ≈ 174 px
        });
        
        setDataUrl(url);
      } catch (error) {
        console.error('Error while generating the QR code:', error);
      }
    };

    if (iban && amount && name) {
      generateQR();
    }
  }, [iban, amount, name, bic, remittance]);

  return {
    dataUrl,
  };
}; 