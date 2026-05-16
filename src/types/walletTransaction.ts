export interface WalletTransaction {
  id: string;
  userId: string;
  amount: number;
  type: string;
  description?: string;
  createdAt?: string;
  status?: string;
  bonusBalance?: number;
  [key: string]: unknown;
}
