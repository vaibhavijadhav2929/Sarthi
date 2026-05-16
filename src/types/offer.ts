export interface Offer {
  id: string;
  title: string;
  code: string;
  discount: number;
  type: 'PERCENT' | 'FLAT';
  validTill: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface CustomerOffer {
  id: string;
  offerId: string;
  offerTitle: string;
  offerCode: string;
  discount: number;
  type: 'PERCENT' | 'FLAT';
  validTill: string;
  status: 'ACTIVE' | 'INACTIVE';
  assignedAt: string;
}
