export interface Transaction {
  id: string;
  userId: string;
  userName: string;
  type: 'RECHARGE' | 'SERVICE';
  amount: number;
  paymentMode: 'CASH' | 'WALLET' | 'UPI';
  date: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  description: string;
}
