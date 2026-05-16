import {
  collection,
  collectionGroup,
  getDocs,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  DocumentData,
  QueryDocumentSnapshot,
  Timestamp,
  deleteField,
} from "firebase/firestore";
import { db } from "./config";
import { Employee } from "../types/employee";
import { EmployeeSummary } from "../types/employeeSummary";
import { User } from "../types/user";
import { Vehicle } from "../types/vehicle";
import { WalletTransaction } from "../types/walletTransaction";
import { ServiceRequest } from "../types/serviceRequest";

// ─── Insurance ────────────────────────────────────────────────────────────────
export interface VehicleInsurance {
  id: string;
  vehicleNumber: string;
  ownerName: string;
  vehicleType: string;
  brandModel: string;
  variant: string;
  fuelType: string;
  registrationDate: string;
  manufacturingDate: string;
  companyName: string;
  policyNumber: string;
  policyType: 'Third Party' | 'Comprehensive' | 'Zero Dep';
  startDate: string;
  expiryDate: string;
  premiumAmount: number;
  idvValue: number;
  ncb: string;
  agentName: string;
  agentContact: string;
  status: 'Active' | 'Expired' | 'Pending';
  reminderDate: string;
  autoRenewal: boolean;
  notes?: string;
  createdAt: string;
}

// ─── PUC ──────────────────────────────────────────────────────────────────────
export interface VehiclePUC {
  id: string;
  vehicleNumber: string;
  ownerName: string;
  vehicleType: string;
  fuelType: 'Petrol' | 'Diesel' | 'CNG' | 'Electric';
  certificateNumber: string;
  centerName: string;
  testedDate: string;
  expiryDate: string;
  validityPeriod: string;
  smokeLevel: string;
  amountPaid: number;
  pucCertificateUrl?: string;
  status: 'Valid' | 'Expired';
  reminderDate: string;
  notes?: string;
  createdAt: string;
}

// ─── Base paths ───────────────────────────────────────────────────────────────
export // Global state for multi-franchise scoping
let currentFranchiseId = localStorage.getItem("activeFranchiseId") || "main";

export const setGlobalFranchiseId = (id: string) => {
  currentFranchiseId = id;
  localStorage.setItem("activeFranchiseId", id);
};

/**
 * Gets the root document for the current franchise.
 * Path: superAdmin/main/franchises/{franchiseId}
 */
export const franchiseDoc = () => {
  const superAdminCol = collection(db, "superAdmin");
  const mainDoc = doc(superAdminCol, "main");
  const franchisesCol = collection(mainDoc, "franchises");
  return doc(franchisesCol, currentFranchiseId);
};

/**
 * Gets a collection within the current franchise.
 */
export const sub = (name: string) => {
  // Mapping old collection names to new ones based on the migration guide
  const mapping: { [key: string]: string } = {
    "users": "customers",
    "serviceBills": "invoices",
    "servicePricing": "settings",
    "serviceIntervals": "settings",
    "rechargePlanConfig": "settings",
    "homeAdvertisements": "settings",
    "employeeLoginConfig": "settings",
  };
  const collectionName = mapping[name] || name;
  const fDoc = franchiseDoc();
  return collection(fDoc, collectionName);
};

/**
 * Gets a customer document by ID.
 */
export const userDoc = (userId: string) => doc(sub("users"), userId);

/**
 * Gets a subcollection under a customer document.
 */
export const userSub = (userId: string, name: string) => collection(userDoc(userId), name);

// ─── Generic helper ──────────────────────────────────────────────────────────
function fromDoc<T>(d: QueryDocumentSnapshot<DocumentData>): T {
  const data = d.data();
  const converted: DocumentData = {};
  for (const key of Object.keys(data)) {
    const val = data[key];
    converted[key] = val instanceof Timestamp ? val.toDate().toLocaleString("en-IN") : val;
  }
  return { id: d.id, ...converted } as T;
}

/**
 * Helper to add standard metadata (franchiseId, timestamps) to documents
 */
const withMetadata = (data: any) => {
  const now = new Date().toLocaleString("en-IN");
  return {
    ...data,
    franchiseId: currentFranchiseId,
    createdAt: data.createdAt || now,
    updatedAt: now,
    status: data.status || "active",
  };
};

// ─── Users ───────────────────────────────────────────────────────────────────
export const getUsers = async (): Promise<User[]> => {
  const snap = await getDocs(sub("users"));
  return snap.docs.map((d) => fromDoc<User>(d));
};

export const getUserById = async (id: string): Promise<User | null> => {
  const snap = await getDoc(userDoc(id));
  return snap.exists() ? fromDoc<User>(snap) : null;
};

export const addUser = async (data: Omit<User, "id">): Promise<void> => {
  const mobile = (data as User).mobileNumber || (data as User).mobile;
  const targetDoc = doc(sub("users"), mobile);
  console.log("Adding customer to path:", targetDoc.path);
  await setDoc(targetDoc, withMetadata(data) as DocumentData);
};

export const updateUser = async (id: string, data: Partial<User>): Promise<void> => {
  const updateData = {
    ...data,
    updatedAt: new Date().toLocaleString("en-IN"),
  };
  await updateDoc(userDoc(id), updateData as DocumentData);
};

export const deleteUser = async (id: string): Promise<void> => {
  await deleteDoc(userDoc(id));
};

// ─── Vehicles (subcollection under each user) ─────────────────────────────────
export const getVehicles = async (): Promise<(Vehicle & { userId: string })[]> => {
  try {
    const q = query(
      collectionGroup(db, "vehicles"),
      where("franchiseId", "==", currentFranchiseId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = fromDoc<Vehicle>(d);
      const userId = d.ref.parent.parent?.id ?? "";
      return { ...data, userId };
    });
  } catch (err: any) {
    // If index is missing, fallback to manual fetch for better UX while index is being created
    if (err?.message?.includes("index") || err?.message?.includes("FAILED_PRECONDITION")) {
      console.warn("Firestore Index missing for getVehicles. Falling back to manual fetch. Click the link in the error message to create the index.");
      const users = await getUsers();
      const allVehicles: (Vehicle & { userId: string })[] = [];
      for (const user of users) {
        const vehicles = await getVehiclesByUser(user.id);
        allVehicles.push(...vehicles.map(v => ({ ...v, userId: user.id })));
      }
      return allVehicles;
    }
    throw err;
  }
};

export const getVehiclesByUser = async (userId: string): Promise<Vehicle[]> => {
  const snap = await getDocs(userSub(userId, "vehicles"));
  return snap.docs.map((d) => fromDoc<Vehicle>(d));
};

export const addVehicleToUser = async (userId: string, data: Omit<Vehicle, "id">): Promise<string> => {
  const ref = await addDoc(userSub(userId, "vehicles"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const updateVehicle = async (userId: string, vehicleId: string, data: Partial<Vehicle>): Promise<void> => {
  await updateDoc(doc(userSub(userId, "vehicles"), vehicleId), data as DocumentData);
};

export const deleteVehicle = async (userId: string, vehicleId: string): Promise<void> => {
  await deleteDoc(doc(userSub(userId, "vehicles"), vehicleId));
};

// keep legacy alias
export const addVehicle = addVehicleToUser;

// ─── Wallet Transactions ──────────────────────────────────────────────────────
export const getWalletTransactions = async (): Promise<(WalletTransaction & { userId: string })[]> => {
  try {
    const q = query(
      collectionGroup(db, "walletTransactions"),
      where("franchiseId", "==", currentFranchiseId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = fromDoc<WalletTransaction>(d);
      const userId = d.ref.parent.parent?.id ?? "";
      return { ...data, userId };
    });
  } catch (err: any) {
    if (err?.message?.includes("index") || err?.message?.includes("FAILED_PRECONDITION")) {
      console.warn("Firestore Index missing for getWalletTransactions. Falling back to manual fetch.");
      const users = await getUsers();
      const allTransactions: (WalletTransaction & { userId: string })[] = [];
      for (const user of users) {
        const txns = await getWalletTransactionsByUser(user.id);
        allTransactions.push(...txns.map(t => ({ ...t, userId: user.id })));
      }
      return allTransactions;
    }
    throw err;
  }
};

export const getWalletTransactionsByUser = async (userId: string): Promise<WalletTransaction[]> => {
  const snap = await getDocs(userSub(userId, "walletTransactions"));
  return snap.docs.map((d) => fromDoc<WalletTransaction>(d));
};

// ─── Employees ────────────────────────────────────────────────────────────────
export const getEmployees = async (): Promise<Employee[]> => {
  const snap = await getDocs(sub("employees"));
  return snap.docs.map((d) => fromDoc<Employee>(d));
};

export const getEmployeeById = async (id: string): Promise<Employee | null> => {
  const snap = await getDoc(doc(sub("employees"), id));
  return snap.exists() ? fromDoc<Employee>(snap) : null;
};

export const addEmployee = async (emp: Omit<Employee, "id">): Promise<string> => {
  const ref = await addDoc(sub("employees"), withMetadata(emp) as DocumentData);
  return ref.id;
};

export const updateEmployee = async (id: string, data: Partial<Employee>): Promise<void> => {
  await updateDoc(doc(sub("employees"), id), data as DocumentData);
};

export const deleteEmployee = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("employees"), id));
};

// ─── Employee Summaries ───────────────────────────────────────────────────────
export const getEmployeeSummaries = async (): Promise<EmployeeSummary[]> => {
  const snap = await getDocs(sub("employeeSummaries"));
  return snap.docs.map((d) => fromDoc<EmployeeSummary>(d));
};

export const getEmployeeSummariesByEmployee = async (employeeId: string): Promise<EmployeeSummary[]> => {
  const q = query(sub("employeeSummaries"), where("employeeId", "==", employeeId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => fromDoc<EmployeeSummary>(d));
};

// ─── Performance Logs (subcollection under each employee) ────────────────────

export interface PerformanceLog {
  id: string;
  amount: number;
  billId: string;
  createdAt: string;
  isFieldJob: boolean;
  jobCount: number;
  logId: string;
  paymentMode: string;
  pointsGeneratedForCustomer: number;
  serviceType: string;
  vehicleNumber: string;
}

export const getPerformanceLogs = async (employeeId: string): Promise<PerformanceLog[]> => {
  const logsCol = collection(doc(sub("employees"), employeeId), "performanceLogs");
  const snap = await getDocs(logsCol);
  return snap.docs.map((d) => fromDoc<PerformanceLog>(d));
};
// ─── Assigned Jobs (subcollection under each employee) ───────────────────────

export interface AssignedJob {
  id: string;
  serviceRequestId: string;
  requestId: string;
  customerName: string;
  customerMobile: string;
  serviceType: string;
  vehicleNumber: string;
  vehicleBrand?: string;
  vehicleModel?: string;
  vehicleFuelType?: string;
  estimatedAmount: number;
  scheduledDate: string;
  scheduledTimeSlot: string;
  isFieldJob: boolean;
  status: string;
  createdAt: string;
  assignedAt: string;
  updatedAt: string;
}

export const addAssignedJob = async (
  employeeId: string,
  data: Omit<AssignedJob, "id">
): Promise<string> => {
  const jobsCol = collection(doc(sub("employees"), employeeId), "assignedJobs");
  const ref = await addDoc(jobsCol, withMetadata(data) as DocumentData);
  return ref.id;
};

export const getAssignedJobs = async (employeeId: string): Promise<AssignedJob[]> => {
  const jobsCol = collection(doc(sub("employees"), employeeId), "assignedJobs");
  const snap = await getDocs(jobsCol);
  return snap.docs.map((d) => fromDoc<AssignedJob>(d));
};

export const getServiceRequests = async (): Promise<ServiceRequest[]> => {
  try {
    const snap = await getDocs(sub("serviceRequests"));
    const data = snap.docs.map((d) => fromDoc<ServiceRequest>(d));
    return data.sort((a, b) => ((a.createdAt ?? "") < (b.createdAt ?? "") ? 1 : -1));
  } catch { return []; }
};

export const addServiceRequest = async (data: Omit<ServiceRequest, "id">): Promise<string> => {
  const ref = await addDoc(sub("serviceRequests"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const updateServiceRequest = async (id: string, data: Partial<ServiceRequest>): Promise<void> => {
  await updateDoc(doc(sub("serviceRequests"), id), data as DocumentData);
};

export const deleteServiceRequest = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("serviceRequests"), id));
};

// ─── Service Bills ────────────────────────────────────────────────────────────
export interface ServiceBill {
  id: string;
  billId?: string;
  billSource?: string;
  amount: number;
  customerMobile: string;
  customerName: string;
  employeeId?: string;
  employeeName: string;
  notes?: string;
  paymentMode: string;
  pointsEarned?: number;
  requestId?: string;
  serviceType: string;
  createdAt?: string;
}

export const getServiceBills = async (): Promise<ServiceBill[]> => {
  try {
    const snap = await getDocs(sub("serviceBills"));
    return snap.docs.map((d) => fromDoc<ServiceBill>(d));
  } catch { return []; }
};

export const addServiceBill = async (data: Omit<ServiceBill, "id">): Promise<string> => {
  const ref = await addDoc(sub("serviceBills"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const updateServiceBill = async (id: string, data: Partial<ServiceBill>): Promise<void> => {
  await updateDoc(doc(sub("serviceBills"), id), data as DocumentData);
};

export const deleteServiceBill = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("serviceBills"), id));
};

// ─── Service Pricing ──────────────────────────────────────────────────────────
export interface ServicePricing {
  businessEndHour?: number;
  businessStartHour?: number;
  consultationCharge?: number;
  inspectionCharge?: number;
  maxAppointmentsPerSlot?: number;
  nitrogenFillCharge?: number;
  otherServiceCharge?: number;
  punctureRepairCharge?: number;
  slotIntervalMinutes?: number;
  tyreCheckupCharge?: number;
  tyreRotationCharge?: number;
  wheelAlignmentBaseCharge?: number;
  updatedAt?: string;
}

export const getServicePricing = async (): Promise<ServicePricing> => {
  const snap = await getDoc(doc(sub("settings"), "servicePricing"));
  return snap.exists() ? (snap.data() as ServicePricing) : {};
};

export const updateServicePricing = async (data: Partial<ServicePricing>): Promise<void> => {
  await setDoc(doc(sub("settings"), "servicePricing"), data as DocumentData, { merge: true });
};

// ─── Service Intervals ────────────────────────────────────────────────────────
export interface ServiceIntervals {
  oilChangeKm?: number;
  tyreChangeKm?: number;
  tyreRotationKm?: number;
  wheelAlignmentKm?: number;
  updatedAt?: string;
}

export const getServiceIntervals = async (): Promise<ServiceIntervals> => {
  const snap = await getDoc(doc(sub("settings"), "serviceIntervals"));
  return snap.exists() ? (snap.data() as ServiceIntervals) : {};
};

export const updateServiceIntervals = async (data: Partial<ServiceIntervals>): Promise<void> => {
  await setDoc(doc(sub("settings"), "serviceIntervals"), data as DocumentData, { merge: true });
};

// ─── Notifications ────────────────────────────────────────────────────────────
export interface FirestoreNotification {
  id: string;
  notificationId?: string;
  title: string;
  message: string;
  type?: string;
  userId?: string;
  isRead: boolean;
  relatedRequestId?: string;
  createdAt?: string;
}

export const getNotifications = async (): Promise<FirestoreNotification[]> => {
  try {
    const snap = await getDocs(sub("notifications"));
    return snap.docs.map((d) => fromDoc<FirestoreNotification>(d));
  } catch { return []; }
};

export const addNotification = async (data: Omit<FirestoreNotification, "id">): Promise<string> => {
  const ref = await addDoc(sub("notifications"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const updateNotification = async (id: string, data: Partial<FirestoreNotification>): Promise<void> => {
  await updateDoc(doc(sub("notifications"), id), data as DocumentData);
};

export const deleteNotification = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("notifications"), id));
};

// ===== OFFERS =====
export interface FirestoreOffer {
  id: string;
  title: string;
  code: string;
  discount: number;
  type: 'PERCENT' | 'FLAT';
  validTill: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export const getOffers = async (): Promise<FirestoreOffer[]> => {
  const snap = await getDocs(sub("offers"));
  return snap.docs.map(d => fromDoc<FirestoreOffer>(d));
};

export const addOffer = async (data: Omit<FirestoreOffer, "id">): Promise<string> => {
  const ref = await addDoc(sub("offers"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const updateOffer = async (id: string, data: Partial<FirestoreOffer>): Promise<void> => {
  await updateDoc(doc(sub("offers"), id), data as DocumentData);
};

export const deleteOffer = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("offers"), id));
};

// ===== CUSTOMER OFFERS =====
export interface CustomerOfferData {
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

export const getCustomerOffers = async (customerId: string): Promise<CustomerOfferData[]> => {
  const snap = await getDocs(collection(userDoc(customerId), "offers"));
  return snap.docs.map(d => fromDoc<CustomerOfferData>(d));
};

export const assignOfferToCustomer = async (customerId: string, offer: FirestoreOffer): Promise<string> => {
  const ref = await addDoc(collection(userDoc(customerId), "offers"), {
    offerId: offer.id,
    offerTitle: offer.title,
    offerCode: offer.code,
    discount: offer.discount,
    type: offer.type,
    validTill: offer.validTill,
    status: offer.status,
    assignedAt: new Date().toLocaleString('en-IN'),
  } as DocumentData);
  return ref.id;
};

export const removeOfferFromCustomer = async (customerId: string, offerAssignmentId: string): Promise<void> => {
  await deleteDoc(doc(collection(userDoc(customerId), "offers"), offerAssignmentId));
};


// ===== SEARCH VEHICLE BY NUMBER =====
export const getVehicleByNumber = async (vehicleNumber: string): Promise<(Vehicle & { userId: string }) | null> => {
  try {
    const q = query(
      collectionGroup(db, "vehicles"),
      where("vehicleNumber", "==", vehicleNumber),
      where("franchiseId", "==", currentFranchiseId)
    );
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      const d = snap.docs[0];
      const vehicle = fromDoc<Vehicle>(d);
      const userId = d.ref.parent.parent?.id ?? "";
      return { ...vehicle, userId };
    }
  } catch (err: any) {
    if (err?.message?.includes("index") || err?.message?.includes("FAILED_PRECONDITION")) {
      console.warn("Firestore Index missing for getVehicleByNumber. Falling back to manual search.");
      // Very expensive fallback but works as a last resort
      const users = await getUsers();
      for (const user of users) {
        const vehicles = await getVehiclesByUser(user.id);
        const found = vehicles.find(v => v.vehicleNumber === vehicleNumber);
        if (found) return { ...found, userId: user.id };
      }
    }
  }
  return null;
};


// ===== GET VEHICLES BY CUSTOMER MOBILE =====
export const getVehiclesByCustomerMobile = async (mobileNumber: string): Promise<(Vehicle & { userId: string })[]> => {
  // Since user documents are keyed by mobile number (in addUser), we can fetch the user directly
  const userSnap = await getDoc(userDoc(mobileNumber));
  
  if (userSnap.exists()) {
    const vehiclesSnap = await getDocs(collection(userSnap.ref, "vehicles"));
    return vehiclesSnap.docs.map(vehicleDoc => {
      const vehicle = fromDoc<Vehicle>(vehicleDoc);
      return { ...vehicle, userId: userSnap.id };
    });
  }
  
  // Fallback: If document ID is not mobile, search by field (though not common in this setup)
  const q = query(sub("users"), where("mobileNumber", "==", mobileNumber));
  const snap = await getDocs(q);
  
  if (!snap.empty) {
    const userD = snap.docs[0];
    const vehiclesSnap = await getDocs(collection(userD.ref, "vehicles"));
    return vehiclesSnap.docs.map(vehicleDoc => {
      const vehicle = fromDoc<Vehicle>(vehicleDoc);
      return { ...vehicle, userId: userD.id };
    });
  }
  
  return [];
};


// ===== WALLET TRANSACTIONS (Global) =====
export const addWalletTransaction = async (data: Omit<WalletTransaction, "id">): Promise<string> => {
  const enrichedData = withMetadata(data);
  // Add to global walletTransactions collection
  const ref = await addDoc(sub("walletTransactions"), enrichedData as DocumentData);
  
  // Also add to user's walletTransactions subcollection
  if (data.userId && typeof data.userId === 'string') {
    const userWalletCol = collection(userDoc(data.userId as string), "walletTransactions");
    await addDoc(userWalletCol, enrichedData as DocumentData);
  }
  
  return ref.id;
};

export const deleteWalletTransaction = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("walletTransactions"), id));
};


// ===== WALLET RECHARGE CONFIG =====
export interface WalletRechargeConfig {
  id: string;
  amount: number;
  bonus: number;
  title: string;
  subtitle: string;
  badge: string;
  badgeTextColor: string;
  backgroundColor: string;
  primaryTextColor: string;
  active: boolean;
}

// ===== WALLET RECHARGE CONFIG =====
export interface RechargePlan {
  amount: number;
  bonus: number;
  title: string;
  subtitle: string;
  badge: string;
  badgeTextColor: string;
  backgroundColor: string;
  primaryTextColor: string;
  active: boolean;
}

export interface WalletRechargeConfig {
  id: string;
  plans: RechargePlan[];
}

function convertTimestamps(data: DocumentData): DocumentData {
  const converted: DocumentData = {};
  for (const key of Object.keys(data)) {
    const val = data[key];
    converted[key] = val instanceof Timestamp ? val.toDate().toLocaleString("en-IN") : val;
  }
  return converted;
}

export const getWalletRechargeConfig = async (): Promise<WalletRechargeConfig | null> => {
  const snap = await getDoc(doc(sub("settings"), "rechargePlans"));
  if (snap.exists()) {
    const data = convertTimestamps(snap.data());
    return { id: snap.id, ...data } as WalletRechargeConfig;
  }
  return null;
};


export const getWalletRechargeConfigForEdit = async (): Promise<WalletRechargeConfig | null> => {
  const snap = await getDoc(doc(sub("settings"), "rechargePlans"));
  if (snap.exists()) {
    const data = convertTimestamps(snap.data());
    return { id: snap.id, ...data } as WalletRechargeConfig;
  }
  return null;
};

export const updateWalletRechargeConfig = async (data: WalletRechargeConfig): Promise<void> => {
  await setDoc(doc(sub("settings"), "rechargePlans"), { plans: data.plans } as DocumentData);
};


// ===== SERVICE PRICING (Services List) =====
export interface ServicePricingData {
  [key: string]: any; // serviceName: price or service object
}

// Helpers for the new sub-collection structure
const servicePricingDoc = () => doc(sub("settings"), "servicePricing");
export const servicesCol = () => collection(servicePricingDoc(), "services");
export const posServicesCol = () => collection(servicePricingDoc(), "posServices");

export const getServicePricingData = async (): Promise<ServicePricingData> => {
  const services: ServicePricingData = {};

  // 1. Fetch from new 'services' sub-collection
  const servicesSnap = await getDocs(servicesCol());
  servicesSnap.forEach(d => {
    const data = fromDoc<any>(d);
    services[data.serviceName || data.itemName || d.id] = { ...data, id: d.id };
  });

  // 2. Fetch from new 'posServices' sub-collection
  const posSnap = await getDocs(posServicesCol());
  posSnap.forEach(d => {
    const data = fromDoc<any>(d);
    services[data.serviceName || data.itemName || d.id] = { ...data, id: d.id };
  });

  // 3. Fallback: Fetch from legacy 'servicePricing' document fields
  const legacySnap = await getDoc(servicePricingDoc());
  if (legacySnap.exists()) {
    const data = convertTimestamps(legacySnap.data());
    const configFields = ['businessEndHour', 'businessStartHour', 'slotIntervalMinutes', 'maxAppointmentsPerSlot', 'updatedAt', 'active'];
    for (const [key, value] of Object.entries(data)) {
      if (!configFields.includes(key) && (typeof value === 'number' || typeof value === 'object')) {
        // Only add if not already present in new collections
        if (!services[key]) {
          services[key] = value;
        }
      }
    }
  }

  return services;
};

export const updateServicePrice = async (serviceName: string, data: any): Promise<void> => {
  const type = data.type || 'service';
  const targetCol = type === 'pos' ? posServicesCol() : servicesCol();
  
  // Use serviceName as document ID to maintain uniqueness/prevent duplicates if name is unique
  // Or use data.id if it exists
  const docId = data.id || serviceName.replace(/\//g, '-'); // sanitize id
  await setDoc(doc(targetCol, docId), {
    ...data,
    updatedAt: new Date().toLocaleString('en-IN')
  }, { merge: true });
};

export const deleteService = async (serviceName: string, type: 'service' | 'pos' = 'service'): Promise<void> => {
  const targetCol = type === 'pos' ? posServicesCol() : servicesCol();
  const docId = serviceName.replace(/\//g, '-');
  
  // Delete from new collection
  await deleteDoc(doc(targetCol, docId));
  
  // Also delete from legacy document fields if it exists there
  await updateDoc(servicePricingDoc(), {
    [serviceName]: deleteField()
  }).catch(() => {}); // ignore error if legacy field doesn't exist
};

// ===== INSURANCE =====
export const getInsurances = async (): Promise<VehicleInsurance[]> => {
  try {
    const snap = await getDocs(sub("insurances"));
    return snap.docs.map(d => fromDoc<VehicleInsurance>(d));
  } catch { return []; }
};

export const getInsurancesByCustomer = async (customerId: string): Promise<VehicleInsurance[]> => {
  try {
    const snap = await getDocs(collection(userDoc(customerId), "insurances"));
    return snap.docs.map(d => fromDoc<VehicleInsurance>(d));
  } catch { return []; }
};

export const getInsurancesForVehicle = async (customerId: string, vehicleId: string): Promise<VehicleInsurance[]> => {
  try {
    const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
    const snap = await getDocs(collection(vehicleRef, "insurance"));
    return snap.docs.map(d => fromDoc<VehicleInsurance>(d));
  } catch { return []; }
};

export const getLatestInsuranceForVehicle = async (customerId: string, vehicleId: string): Promise<VehicleInsurance | null> => {
  try {
    const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
    const q = query(collection(vehicleRef, "insurance"), orderBy("createdAt", "desc"), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return fromDoc<VehicleInsurance>(snap.docs[0]);
  } catch { return null; }
};

export const addInsurance = async (data: Omit<VehicleInsurance, "id">): Promise<string> => {
  const ref = await addDoc(sub("insurances"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const addInsuranceToCustomer = async (customerId: string, data: Omit<VehicleInsurance, "id">): Promise<string> => {
  const enrichedData = withMetadata({ ...data, customerId });
  const ref = await addDoc(collection(userDoc(customerId), "insurances"), enrichedData as DocumentData);
  return ref.id;
};

export const addInsuranceToVehicle = async (customerId: string, vehicleId: string, data: Omit<VehicleInsurance, "id">): Promise<string> => {
  const enrichedData = withMetadata({ ...data, customerId, vehicleId });
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  const ref = await addDoc(collection(vehicleRef, "insurance"), enrichedData as DocumentData);
  return ref.id;
};

export const updateInsurance = async (id: string, data: Partial<VehicleInsurance>): Promise<void> => {
  await updateDoc(doc(sub("insurances"), id), { ...data, updatedAt: new Date().toLocaleString("en-IN") } as DocumentData);
};

export const updateInsuranceInCustomer = async (customerId: string, insuranceId: string, data: Partial<VehicleInsurance>): Promise<void> => {
  const ref = doc(collection(userDoc(customerId), "insurances"), insuranceId);
  await updateDoc(ref, { ...data, updatedAt: new Date().toLocaleString("en-IN") } as DocumentData);
};

export const updateInsuranceInVehicle = async (customerId: string, vehicleId: string, insuranceId: string, data: Partial<VehicleInsurance>): Promise<void> => {
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  const ref = doc(collection(vehicleRef, "insurance"), insuranceId);
  await updateDoc(ref, { ...data, updatedAt: new Date().toLocaleString("en-IN") } as DocumentData);
};

export const deleteInsurance = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("insurances"), id));
};

export const deleteInsuranceFromCustomer = async (customerId: string, insuranceId: string): Promise<void> => {
  await deleteDoc(doc(collection(userDoc(customerId), "insurances"), insuranceId));
};

export const deleteInsuranceFromVehicle = async (customerId: string, vehicleId: string, insuranceId: string): Promise<void> => {
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  await deleteDoc(doc(collection(vehicleRef, "insurance"), insuranceId));
};

// ===== PUC =====
export const getPUCs = async (): Promise<VehiclePUC[]> => {
  try {
    const snap = await getDocs(sub("pucs"));
    return snap.docs.map(d => fromDoc<VehiclePUC>(d));
  } catch { return []; }
};

export const getPUCsForVehicle = async (customerId: string, vehicleId: string): Promise<VehiclePUC[]> => {
  try {
    const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
    const snap = await getDocs(collection(vehicleRef, "puc"));
    return snap.docs.map(d => fromDoc<VehiclePUC>(d));
  } catch { return []; }
};

export const addPUC = async (data: Omit<VehiclePUC, "id">): Promise<string> => {
  const ref = await addDoc(sub("pucs"), withMetadata(data) as DocumentData);
  return ref.id;
};

export const addPUCToVehicle = async (customerId: string, vehicleId: string, data: Omit<VehiclePUC, "id">): Promise<string> => {
  const enrichedData = withMetadata({ ...data, customerId, vehicleId });
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  const ref = await addDoc(collection(vehicleRef, "puc"), enrichedData as DocumentData);
  return ref.id;
};

export const updatePUC = async (id: string, data: Partial<VehiclePUC>): Promise<void> => {
  await updateDoc(doc(sub("pucs"), id), { ...data, updatedAt: new Date().toLocaleString("en-IN") } as DocumentData);
};

export const updatePUCInVehicle = async (customerId: string, vehicleId: string, pucId: string, data: Partial<VehiclePUC>): Promise<void> => {
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  const ref = doc(collection(vehicleRef, "puc"), pucId);
  await updateDoc(ref, { ...data, updatedAt: new Date().toLocaleString("en-IN") } as DocumentData);
};

export const deletePUC = async (id: string): Promise<void> => {
  await deleteDoc(doc(sub("pucs"), id));
};

export const deletePUCFromVehicle = async (customerId: string, vehicleId: string, pucId: string): Promise<void> => {
  const vehicleRef = doc(userSub(customerId, "vehicles"), vehicleId);
  await deleteDoc(doc(collection(vehicleRef, "puc"), pucId));
};
