export interface EmployeeSummary {
  id: string;
  employeeId: string;
  employeeName: string;
  periodKey: string;
  periodType: 'MONTHLY' | 'DAILY';
  serviceCounts: Record<string, number>;
  totalIncentive: number;
  totalJobs: number;
  totalRevenue: number;
  updatedAt: string;
}
