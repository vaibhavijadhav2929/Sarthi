export interface Booking {
  id: string;
  customerName: string;
  customerId: string;
  vehicleNumber: string;
  serviceType: string;
  employeeName: string;
  employeeId: string;
  status: 'PENDING' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  date: string;
  amount: number;
  address: string;
}
