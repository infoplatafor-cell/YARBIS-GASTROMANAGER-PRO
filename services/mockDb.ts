
import { 
  Product, Ingredient, Table, Order, 
  Client, CashierShift, DeliveryRoute, 
  OrderStatus, Role, BusinessInfo, TaxConfig,
  Employee, ShiftDefinition, SequenceConfig
} from '../types';

const INITIAL_BUSINESS: BusinessInfo = {
  name: 'GastroManager Pro',
  rnc: '131-12345-1',
  address: 'Calle Principal #100, Santo Domingo',
  phone: '809-555-0000',
  email: 'contacto@gastromanager.com',
  website: 'www.gastromanager.com',
  slogan: 'Calidad y Servicio Local'
};

const INITIAL_TAXES: TaxConfig[] = [
  { id: 'tax1', name: 'ITBIS (IVA)', percentage: 18, enabled: true },
  { id: 'tax2', name: 'Propina de Ley (Servicio)', percentage: 10, enabled: true }
];

const INITIAL_SEQUENCES: SequenceConfig[] = [
  { type: 'ORDER', prefix: 'ORD-', currentNumber: 100 },
  { type: 'INVOICE', prefix: 'FAC-', currentNumber: 1000 },
  { type: 'RECEIPT', prefix: 'REC-', currentNumber: 500 }
];

const KEYS = {
  INGREDIENTS: 'db_ingredients',
  PRODUCTS: 'db_products',
  TABLES: 'db_tables',
  ORDERS: 'db_orders',
  CLIENTS: 'db_clients',
  SHIFTS: 'db_shifts',
  ROUTES: 'db_routes',
  BUSINESS: 'db_config_business',
  TAXES: 'db_config_taxes',
  EMPLOYEES: 'db_config_employees',
  SEQUENCES: 'db_config_sequences',
  // Added missing key for shift definitions
  SHIFT_DEFS: 'db_config_shift_defs'
};

type NotificationHandler = (message: string) => void;

class DBService {
  private notificationHandlers: NotificationHandler[] = [];

  constructor() {
    this.init();
  }

  private init() {
    if (!this.getRaw(KEYS.BUSINESS)) this.saveRaw(KEYS.BUSINESS, INITIAL_BUSINESS);
    if (!this.getRaw(KEYS.TAXES)) this.saveRaw(KEYS.TAXES, INITIAL_TAXES);
    if (!this.getRaw(KEYS.SEQUENCES)) this.saveRaw(KEYS.SEQUENCES, INITIAL_SEQUENCES);
  }

  private getRaw(key: string) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  private saveRaw(key: string, data: any) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  onNotification(handler: NotificationHandler) {
    this.notificationHandlers.push(handler);
    return () => {
      this.notificationHandlers = this.notificationHandlers.filter(h => h !== handler);
    };
  }

  notify(message: string) {
    this.notificationHandlers.forEach(handler => {
      try { handler(message); } catch (e) {}
    });
  }

  async getBusinessInfo(): Promise<BusinessInfo> { return this.getRaw(KEYS.BUSINESS) || INITIAL_BUSINESS; }
  async saveBusinessInfo(info: BusinessInfo) { this.saveRaw(KEYS.BUSINESS, info); }

  async getTaxes(): Promise<TaxConfig[]> { return this.getRaw(KEYS.TAXES) || INITIAL_TAXES; }
  async saveTaxes(taxes: TaxConfig[]) { this.saveRaw(KEYS.TAXES, taxes); }

  async getTables(): Promise<Table[]> {
    const stored = this.getRaw(KEYS.TABLES);
    if (!stored) {
      const initialTables: Table[] = Array.from({ length: 12 }, (_, i) => ({
        id: `t${i + 1}`, name: `Mesa ${i + 1}`, location: i < 6 ? 'Salón Principal' : 'Terraza Exterior', chairs: 4, status: 'FREE' as const
      }));
      this.saveRaw(KEYS.TABLES, initialTables);
      return initialTables;
    }
    return stored;
  }
  async saveTables(tables: Table[]) { this.saveRaw(KEYS.TABLES, tables); }
  async updateTable(table: Table) {
    const list = await this.getTables();
    const idx = list.findIndex(t => t.id === table.id);
    if (idx >= 0) { list[idx] = table; this.saveRaw(KEYS.TABLES, list); }
  }

  async getNextSequence(type: SequenceConfig['type']): Promise<string> {
    const list: SequenceConfig[] = this.getRaw(KEYS.SEQUENCES) || INITIAL_SEQUENCES;
    const seq = list.find(s => s.type === type);
    if (!seq) return 'ERR-000';
    const formatted = `${seq.prefix}${String(seq.currentNumber).padStart(4, '0')}`;
    seq.currentNumber++;
    this.saveRaw(KEYS.SEQUENCES, list);
    return formatted;
  }

  async getOrders(): Promise<Order[]> { return this.getRaw(KEYS.ORDERS) || []; }
  async getOrder(id: string): Promise<Order | undefined> {
    const list = await this.getOrders();
    return list.find(o => o.id === id);
  }
  async saveOrder(order: Order): Promise<void> {
    const list = await this.getOrders();
    const idx = list.findIndex(o => o.id === order.id);
    if (idx >= 0) list[idx] = order; else list.push(order);
    this.saveRaw(KEYS.ORDERS, list);
  }

  async getProducts(): Promise<Product[]> { return this.getRaw(KEYS.PRODUCTS) || []; }
  async saveProduct(p: Product) {
    const list = await this.getProducts();
    const idx = list.findIndex(i => i.id === p.id);
    if (idx >= 0) list[idx] = p; else list.push(p);
    this.saveRaw(KEYS.PRODUCTS, list);
  }

  async getIngredients(): Promise<Ingredient[]> { return this.getRaw(KEYS.INGREDIENTS) || []; }
  async saveIngredient(i: Ingredient) {
    const list = await this.getIngredients();
    const idx = list.findIndex(ing => ing.id === i.id);
    if (idx >= 0) list[idx] = i; else list.push(i);
    this.saveRaw(KEYS.INGREDIENTS, list);
  }

  async getClients(): Promise<Client[]> { return this.getRaw(KEYS.CLIENTS) || []; }
  async saveClient(c: Client) {
    const list = await this.getClients();
    const idx = list.findIndex(i => i.id === c.id);
    if (idx >= 0) list[idx] = c; else list.push(c);
    this.saveRaw(KEYS.CLIENTS, list);
  }

  async getShifts(): Promise<CashierShift[]> { return this.getRaw(KEYS.SHIFTS) || []; }
  async saveShift(s: CashierShift) {
    const list = await this.getShifts();
    const idx = list.findIndex(i => i.id === s.id);
    if (idx >= 0) list[idx] = s; else list.push(s);
    this.saveRaw(KEYS.SHIFTS, list);
  }
  async getActiveShift(): Promise<CashierShift | undefined> {
    const list = await this.getShifts();
    return list.find(s => s.status === 'OPEN');
  }

  async getSequences(): Promise<SequenceConfig[]> { return this.getRaw(KEYS.SEQUENCES) || INITIAL_SEQUENCES; }
  async saveSequences(seqs: SequenceConfig[]) { this.saveRaw(KEYS.SEQUENCES, seqs); }

  async getRoutes(): Promise<DeliveryRoute[]> { return this.getRaw(KEYS.ROUTES) || []; }
  async saveRoute(r: DeliveryRoute) {
    const list = await this.getRoutes();
    const idx = list.findIndex(i => i.id === r.id);
    if (idx >= 0) list[idx] = r; else list.push(r);
    this.saveRaw(KEYS.ROUTES, list);
  }

  // Added missing method to retrieve all employees
  async getEmployees(): Promise<Employee[]> { return this.getRaw(KEYS.EMPLOYEES) || []; }
  
  // Added missing method to save or update an employee
  async saveEmployee(e: Employee) {
    const list = await this.getEmployees();
    const idx = list.findIndex(i => i.id === e.id);
    if (idx >= 0) list[idx] = e; else list.push(e);
    this.saveRaw(KEYS.EMPLOYEES, list);
  }

  // Added missing method to retrieve shift definitions
  async getShiftDefs(): Promise<ShiftDefinition[]> { return this.getRaw(KEYS.SHIFT_DEFS) || []; }
  
  // Added missing method to save or update a shift definition
  async saveShiftDef(s: ShiftDefinition) {
    const list = await this.getShiftDefs();
    const idx = list.findIndex(i => i.id === s.id);
    if (idx >= 0) list[idx] = s; else list.push(s);
    this.saveRaw(KEYS.SHIFT_DEFS, list);
  }
}

export const db = new DBService();