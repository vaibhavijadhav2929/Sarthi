export interface Employee {
  id: string;
  employeeCode: string;
  employeeId: string;
  fullName: string;
  mobileNumber: string;
  role: string;
  incentiveEligible: boolean;
  joiningDate: string;
  pin: string;
  profilePhotoUrl: string;
  updatedAt: string;
  active?: boolean;
  baseSalary?: number;
  createdAt?: string;
  // legacy fields (kept for compatibility)
  name?: string;
  mobile?: string;
  email?: string;
  status?: string;
  salary?: number;
  rating?: number;
  totalServices?: number;
}
