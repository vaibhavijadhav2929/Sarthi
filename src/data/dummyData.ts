import { User } from '../types/user';
import { Vehicle } from '../types/vehicle';
import { Transaction } from '../types/transaction';
import { Employee } from '../types/employee';
import { Service } from '../types/service';
import { Booking } from '../types/booking';

export const users: User[] = [
  { id: 'u1', fullName: 'Rahul Sharma', name: 'Rahul Sharma', mobile: '9876543210', mobileNumber: '9876543210', email: 'rahul@example.com', address: 'Pune, Maharashtra', aadhaarNumber: '123456789012', drivingLicenseNumber: 'DL12345', panNumber: 'ABCDE1234F', bonusBalance: 0, walletBalance: 1500, joinedDate: '2024-01-15', createdAt: '2024-01-15', status: 'ACTIVE', totalVehicles: 2, profileCompleted: true },
  { id: 'u2', fullName: 'Priya Patel', name: 'Priya Patel', mobile: '9123456789', mobileNumber: '9123456789', email: 'priya@example.com', address: 'Ahmedabad, Gujarat', aadhaarNumber: '234567890123', drivingLicenseNumber: 'DL23456', panNumber: 'BCDEF2345G', bonusBalance: 0, walletBalance: 800, joinedDate: '2024-02-20', createdAt: '2024-02-20', status: 'ACTIVE', totalVehicles: 1, profileCompleted: true },
  { id: 'u3', fullName: 'Amit Kumar', name: 'Amit Kumar', mobile: '9988776655', mobileNumber: '9988776655', email: 'amit@example.com', address: 'Delhi, India', aadhaarNumber: '345678901234', drivingLicenseNumber: 'DL34567', panNumber: 'CDEFG3456H', bonusBalance: 0, walletBalance: 200, joinedDate: '2024-03-10', createdAt: '2024-03-10', status: 'INACTIVE', totalVehicles: 1, profileCompleted: true },
  { id: 'u4', fullName: 'Sneha Verma', name: 'Sneha Verma', mobile: '9765432109', mobileNumber: '9765432109', email: 'sneha@example.com', address: 'Bangalore, Karnataka', aadhaarNumber: '456789012345', drivingLicenseNumber: 'DL45678', panNumber: 'DEFGH4567I', bonusBalance: 0, walletBalance: 3200, joinedDate: '2024-04-05', createdAt: '2024-04-05', status: 'ACTIVE', totalVehicles: 3, profileCompleted: true },
  { id: 'u5', fullName: 'Vikram Singh', name: 'Vikram Singh', mobile: '9654321098', mobileNumber: '9654321098', email: 'vikram@example.com', address: 'Chennai, Tamil Nadu', aadhaarNumber: '567890123456', drivingLicenseNumber: 'DL56789', panNumber: 'EFGHI5678J', bonusBalance: 0, walletBalance: 0, joinedDate: '2024-05-12', createdAt: '2024-05-12', status: 'ACTIVE', totalVehicles: 1, profileCompleted: true },
  { id: 'u6', fullName: 'Neha Gupta', name: 'Neha Gupta', mobile: '9543210987', mobileNumber: '9543210987', email: 'neha@example.com', address: 'Mumbai, Maharashtra', aadhaarNumber: '678901234567', drivingLicenseNumber: 'DL67890', panNumber: 'FGHIJ6789K', bonusBalance: 0, walletBalance: 650, joinedDate: '2024-06-18', createdAt: '2024-06-18', status: 'ACTIVE', totalVehicles: 2, profileCompleted: true },
];

export const vehicles: Vehicle[] = [
  { id: 'v1', vehicleNumber: 'MH12AB1234', ownerName: 'Rahul Sharma', ownerId: 'u1', type: 'CAR', model: 'Swift', brand: 'Maruti', year: 2020, insuranceExpiryDate: '2025-12-31', status: 'ACTIVE', fuelType: 'PETROL', currentOdometerKm: 45000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
  { id: 'v2', vehicleNumber: 'MH14CD5678', ownerName: 'Rahul Sharma', ownerId: 'u1', type: 'BIKE', model: 'Activa', brand: 'Honda', year: 2021, insuranceExpiryDate: '2025-08-15', status: 'ACTIVE', fuelType: 'PETROL', currentOdometerKm: 12000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
  { id: 'v3', vehicleNumber: 'GJ01EF9012', ownerName: 'Priya Patel', ownerId: 'u2', type: 'CAR', model: 'i20', brand: 'Hyundai', year: 2019, insuranceExpiryDate: '2024-11-30', status: 'ACTIVE', fuelType: 'PETROL', currentOdometerKm: 35000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
  { id: 'v4', vehicleNumber: 'DL05GH3456', ownerName: 'Amit Kumar', ownerId: 'u3', type: 'BIKE', model: 'Pulsar', brand: 'Bajaj', year: 2022, insuranceExpiryDate: '2026-03-20', status: 'INACTIVE', fuelType: 'PETROL', currentOdometerKm: 8000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
  { id: 'v5', vehicleNumber: 'KA03IJ7890', ownerName: 'Sneha Verma', ownerId: 'u4', type: 'CAR', model: 'Creta', brand: 'Hyundai', year: 2023, insuranceExpiryDate: '2026-07-10', status: 'ACTIVE', fuelType: 'DIESEL', currentOdometerKm: 15000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
  { id: 'v6', vehicleNumber: 'TN09KL2345', ownerName: 'Vikram Singh', ownerId: 'u5', type: 'TRUCK', model: 'Bolero', brand: 'Mahindra', year: 2018, insuranceExpiryDate: '2025-05-25', status: 'ACTIVE', fuelType: 'DIESEL', currentOdometerKm: 85000, odometerSource: 'MANUAL', odometerUpdatedAt: '2024-07-01', createdAt: '2024-01-15', notes: '' },
];

export const transactions: Transaction[] = [
  { id: 't1', userId: 'u1', userName: 'Rahul Sharma', type: 'RECHARGE', amount: 500, paymentMode: 'UPI', date: '2024-07-01', status: 'SUCCESS', description: 'Wallet recharge' },
  { id: 't2', userId: 'u2', userName: 'Priya Patel', type: 'SERVICE', amount: 1200, paymentMode: 'CASH', date: '2024-07-02', status: 'SUCCESS', description: 'Car service - Full' },
  { id: 't3', userId: 'u4', userName: 'Sneha Verma', type: 'RECHARGE', amount: 2000, paymentMode: 'UPI', date: '2024-07-03', status: 'SUCCESS', description: 'Wallet recharge' },
  { id: 't4', userId: 'u1', userName: 'Rahul Sharma', type: 'SERVICE', amount: 800, paymentMode: 'WALLET', date: '2024-07-04', status: 'SUCCESS', description: 'Oil change' },
  { id: 't5', userId: 'u5', userName: 'Vikram Singh', type: 'SERVICE', amount: 350, paymentMode: 'CASH', date: '2024-07-05', status: 'PENDING', description: 'Tyre puncture' },
  { id: 't6', userId: 'u3', userName: 'Amit Kumar', type: 'RECHARGE', amount: 300, paymentMode: 'UPI', date: '2024-07-06', status: 'FAILED', description: 'Wallet recharge' },
  { id: 't7', userId: 'u6', userName: 'Neha Gupta', type: 'SERVICE', amount: 1500, paymentMode: 'UPI', date: '2024-07-07', status: 'SUCCESS', description: 'AC service' },
  { id: 't8', userId: 'u2', userName: 'Priya Patel', type: 'RECHARGE', amount: 1000, paymentMode: 'WALLET', date: '2024-07-08', status: 'SUCCESS', description: 'Wallet recharge' },
];

export const employees: Employee[] = [
  { id: 'e1', employeeCode: 'EMP001', employeeId: 'E001', fullName: 'Ravi Mechanic', mobileNumber: '9111222333', name: 'Ravi Mechanic', mobile: '9111222333', email: 'ravi@sarthi.com', role: 'Mechanic', status: 'ACTIVE', joiningDate: '2023-01-10', totalServices: 145, rating: 4.8, salary: 25000, incentiveEligible: true, pin: '1234', profilePhotoUrl: '', updatedAt: '2024-07-01' },
  { id: 'e2', employeeCode: 'EMP002', employeeId: 'E002', fullName: 'Suresh Technician', mobileNumber: '9222333444', name: 'Suresh Technician', mobile: '9222333444', email: 'suresh@sarthi.com', role: 'Technician', status: 'ACTIVE', joiningDate: '2023-03-15', totalServices: 98, rating: 4.5, salary: 22000, incentiveEligible: true, pin: '1234', profilePhotoUrl: '', updatedAt: '2024-07-01' },
  { id: 'e3', employeeCode: 'EMP003', employeeId: 'E003', fullName: 'Mohan Driver', mobileNumber: '9333444555', name: 'Mohan Driver', mobile: '9333444555', email: 'mohan@sarthi.com', role: 'Driver', status: 'INACTIVE', joiningDate: '2023-06-20', totalServices: 60, rating: 4.2, salary: 18000, incentiveEligible: false, pin: '1234', profilePhotoUrl: '', updatedAt: '2024-07-01' },
  { id: 'e4', employeeCode: 'EMP004', employeeId: 'E004', fullName: 'Deepak Supervisor', mobileNumber: '9444555666', name: 'Deepak Supervisor', mobile: '9444555666', email: 'deepak@sarthi.com', role: 'Supervisor', status: 'ACTIVE', joiningDate: '2022-11-05', totalServices: 200, rating: 4.9, salary: 35000, incentiveEligible: true, pin: '1234', profilePhotoUrl: '', updatedAt: '2024-07-01' },
  { id: 'e5', employeeCode: 'EMP005', employeeId: 'E005', fullName: 'Ankit Helper', mobileNumber: '9555666777', name: 'Ankit Helper', mobile: '9555666777', email: 'ankit@sarthi.com', role: 'Helper', status: 'ACTIVE', joiningDate: '2024-01-01', totalServices: 30, rating: 4.0, salary: 15000, incentiveEligible: false, pin: '1234', profilePhotoUrl: '', updatedAt: '2024-07-01' },
];

export const services: Service[] = [
  { id: 's1', name: 'Full Car Service', category: 'Maintenance', price: 1200, duration: '3 hours', description: 'Complete car service including oil change, filter replacement', status: 'ACTIVE' },
  { id: 's2', name: 'Oil Change', category: 'Maintenance', price: 400, duration: '30 mins', description: 'Engine oil replacement with filter', status: 'ACTIVE' },
  { id: 's3', name: 'Tyre Puncture', category: 'Repair', price: 150, duration: '20 mins', description: 'Tyre puncture repair', status: 'ACTIVE' },
  { id: 's4', name: 'AC Service', category: 'AC', price: 1500, duration: '2 hours', description: 'AC gas refill and cleaning', status: 'ACTIVE' },
  { id: 's5', name: 'Battery Replacement', category: 'Electrical', price: 3500, duration: '1 hour', description: 'Car battery replacement', status: 'ACTIVE' },
  { id: 's6', name: 'Denting & Painting', category: 'Body Work', price: 5000, duration: '1 day', description: 'Minor dent repair and painting', status: 'INACTIVE' },
];

export const bookings: Booking[] = [
  { id: 'b1', customerName: 'Rahul Sharma', customerId: 'u1', vehicleNumber: 'MH12AB1234', serviceType: 'Full Car Service', employeeName: 'Ravi Mechanic', employeeId: 'e1', status: 'COMPLETED', date: '2024-07-04', amount: 1200, address: 'Pune, MH' },
  { id: 'b2', customerName: 'Priya Patel', customerId: 'u2', vehicleNumber: 'GJ01EF9012', serviceType: 'Oil Change', employeeName: 'Suresh Technician', employeeId: 'e2', status: 'IN_PROGRESS', date: '2024-07-08', amount: 400, address: 'Ahmedabad, GJ' },
  { id: 'b3', customerName: 'Sneha Verma', customerId: 'u4', vehicleNumber: 'KA03IJ7890', serviceType: 'AC Service', employeeName: 'Deepak Supervisor', employeeId: 'e4', status: 'CONFIRMED', date: '2024-07-09', amount: 1500, address: 'Bangalore, KA' },
  { id: 'b4', customerName: 'Vikram Singh', customerId: 'u5', vehicleNumber: 'TN09KL2345', serviceType: 'Tyre Puncture', employeeName: 'Ankit Helper', employeeId: 'e5', status: 'PENDING', date: '2024-07-09', amount: 150, address: 'Chennai, TN' },
  { id: 'b5', customerName: 'Neha Gupta', customerId: 'u6', vehicleNumber: 'MH14CD5678', serviceType: 'Battery Replacement', employeeName: 'Ravi Mechanic', employeeId: 'e1', status: 'CANCELLED', date: '2024-07-07', amount: 3500, address: 'Mumbai, MH' },
  { id: 'b6', customerName: 'Amit Kumar', customerId: 'u3', vehicleNumber: 'DL05GH3456', serviceType: 'Oil Change', employeeName: 'Suresh Technician', employeeId: 'e2', status: 'PENDING', date: '2024-07-10', amount: 400, address: 'Delhi, DL' },
];

export const monthlyRevenue = [
  { month: 'Jan', revenue: 45000, bookings: 38 },
  { month: 'Feb', revenue: 52000, bookings: 45 },
  { month: 'Mar', revenue: 48000, bookings: 41 },
  { month: 'Apr', revenue: 61000, bookings: 55 },
  { month: 'May', revenue: 55000, bookings: 48 },
  { month: 'Jun', revenue: 67000, bookings: 62 },
  { month: 'Jul', revenue: 72000, bookings: 68 },
];

export const serviceStats = [
  { name: 'Full Car Service', value: 35 },
  { name: 'Oil Change', value: 25 },
  { name: 'AC Service', value: 20 },
  { name: 'Tyre Repair', value: 12 },
  { name: 'Others', value: 8 },
];
