// Makes up for the fee Fritzy charges per order to the session's creator, who does not pay it here
export const SERVICE_FEE_PER_PERSON = 0.1;

interface ServiceFeeExemptions {
  isOwner: boolean;
  isPaidByCompany: boolean;
}

export const getServiceFee = ({ isOwner, isPaidByCompany }: ServiceFeeExemptions): number =>
  isOwner || isPaidByCompany ? 0 : SERVICE_FEE_PER_PERSON;
