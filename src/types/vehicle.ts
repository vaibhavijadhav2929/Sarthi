export interface Vehicle {
  id: string;
  vehicleNumber?: string;
  brand: string;
  model: string;
  fuelType: string;
  insuranceExpiryDate: string;
  currentOdometerKm: number;
  odometerSource: string;
  odometerUpdatedAt: string;
  ownerName: string;
  notes: string;
  createdAt: string;
  // legacy
  ownerId?: string;
  type?: string;
  year?: number;
  status?: string;
}
