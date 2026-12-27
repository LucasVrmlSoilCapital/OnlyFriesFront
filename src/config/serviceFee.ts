// Compense les frais que Fritzy facture par commande au créateur de la session, qui lui ne les paie pas ici
export const SERVICE_FEE_PER_PERSON = 0.1;

interface ServiceFeeExemptions {
  isOwner: boolean;
  isPaidByCompany: boolean;
}

export const getServiceFee = ({ isOwner, isPaidByCompany }: ServiceFeeExemptions): number =>
  isOwner || isPaidByCompany ? 0 : SERVICE_FEE_PER_PERSON;
