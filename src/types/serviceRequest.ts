export interface ServiceRequest {
  id: string;
  customerName?: string;
  customerMobile?: string;
  serviceType?: string;
  vehicleNumber?: string;
  vehicleBrand?: string;
  vehicleModel?: string;
  vehicleFuelType?: string;
  estimatedAmount?: number;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  isFieldJob?: boolean;
  status?: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  completedAt?: string;
  completionNote?: string;
  confirmedAt?: string;
  createdAt?: string;
  // legacy
  userId?: string;
  userName?: string;
  address?: string;
  amount?: number;
  [key: string]: unknown;
}
