export interface User {
  id: string;
  fullName: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  name?: string | null;
  mobile: string;
  mobileNumber: string;
  email: string;
  address: string;
  aadhaarNumber: string;
  drivingLicenseNumber: string;
  panNumber: string;
  bonusBalance: number;
  createdAt: string;
  profileCompleted: boolean;
  alternatemobile?: string;
  walletBalance?: number;
  status?: string;
  totalVehicles?: number;
  joinedDate?: string;
  referralCode?: string;
  referralSource?: string;
}
