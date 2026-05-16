export interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: string;
  description: string;
  status: 'ACTIVE' | 'INACTIVE';
}
