
// Enums
export enum OrderStatus {
  PENDING = 'PENDING',
  COOKING = 'COOKING',
  READY = 'READY',
  SERVED = 'SERVED',
  PAID = 'PAID',
  DELIVERED = 'DELIVERED'
}

export enum PaymentMethod {
  CASH = 'CASH',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  CREDIT_ACCOUNT = 'CREDIT_ACCOUNT'
}

export enum ClientType {
  INDIVIDUAL = 'INDIVIDUAL',
  COMPANY = 'COMPANY'
}

export enum ClientCondition {
  CASH = 'CASH',
  CREDIT = 'CREDIT',
  COD = 'COD'
}

export enum Role {
  ADMIN = 'ADMIN',
  CASHIER = 'CASHIER',
  WAITER = 'WAITER',
  KITCHEN = 'KITCHEN',
  MESSENGER = 'MESSENGER'
}

// Configuration Entities
export interface BusinessInfo {
  name: string;
  rnc: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  slogan: string;
  logoUrl?: string;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  role: Role;
  active: boolean;
}

export interface TaxConfig {
  id: string;
  name: string;
  percentage: number;
  enabled: boolean;
}

export interface SequenceConfig {
  type: 'ORDER' | 'INVOICE' | 'RECEIPT';
  prefix: string;
  currentNumber: number;
}

// Added missing ShiftDefinition interface used in Configuration.tsx
export interface ShiftDefinition {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  type: 'LABOR' | 'CASHIER';
}

// Standard Entities
export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  cost: number;
  stock: number;
}

export interface RecipeItem {
  ingredientId: string;
  quantity: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  recipe: RecipeItem[];
  productionCost: number;
  extraCost: number;
  marginPercent: number;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  appliedTaxIds: string[]; 
}

export interface Table {
  id: string;
  name: string;
  location: string;
  chairs: number;
  status: 'FREE' | 'OCCUPIED' | 'DIRTY';
  currentOrderId?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
  status: OrderStatus;
}

export interface Order {
  id: string;
  displayId: string;
  tableId?: string;
  tableName?: string;
  waiterId?: string;
  clientId?: string;
  clientName?: string;
  routeId?: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  serviceCharge: number;
  total: number;
  status: 'OPEN' | 'PRE_BILL' | 'CLOSED';
  createdAt: number;
  type: 'DINE_IN' | 'DELIVERY' | 'PICKUP';
}

export interface CashierShift {
  id: string;
  cashierId: string;
  startTime: number;
  endTime?: number;
  startCash: number;
  salesTotal: number;
  status: 'OPEN' | 'CLOSED';
}

export interface Client {
  id: string;
  type: ClientType;
  name: string;
  address: string;
  altAddress?: string;
  phone: string;
  email?: string;
  identifier: string;
  condition: ClientCondition;
  creditDays?: number;
  history: string[];
}

export interface DeliveryRoute {
  id: string;
  messengerId: string;
  orderIds: string[];
  status: 'ASSIGNED' | 'COMPLETED' | 'RECONCILED';
  startedAt: number;
  endedAt?: number;
}