
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Table, Order, Product, OrderItem, OrderStatus, TaxConfig, Client } from '../types';
import { TableCard } from '../components/TableCard';

export const Waiter: React.FC = () => {
  const [tables, setTables] = useState<Table[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [taxes, setTaxes] = useState<TaxConfig[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  
  // UI State
  const [showMenu, setShowMenu] = useState(false);
  const [showClientSelector, setShowClientSelector] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [orderType, setOrderType] = useState<'DINE_IN' | 'DELIVERY' | 'PICKUP'>('DINE_IN');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  
  // Product customization state
  const [showProductModal, setShowProductModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productNotes, setProductNotes] = useState('');

  // Preview state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, []);

  const refresh = async () => {
    const fetchedTables = await db.getTables();
    const fetchedProducts = await db.getProducts();
    const fetchedTaxes = await db.getTaxes();
    const fetchedClients = await db.getClients();
    setTables(fetchedTables);
    setProducts(fetchedProducts);
    setTaxes(fetchedTaxes);
    setClients(fetchedClients);

    if (activeOrder) {
      const updated = await db.getOrder(activeOrder.id);
      if (updated && updated.status !== 'CLOSED') {
        setActiveOrder(updated);
      } else if (updated && updated.status === 'CLOSED') {
        setActiveOrder(null);
        setShowMenu(false);
      }
    }
  };

  const handleTableClick = async (table: Table) => {
    setOrderType('DINE_IN');
    setSelectedClient(null);
    setSelectedTableId(table.id);
    if (table.status === 'OCCUPIED' && table.currentOrderId) {
      const order = await db.getOrder(table.currentOrderId);
      if (order) setActiveOrder(order);
    } else {
      setActiveOrder(null);
    }
    setShowMenu(true);
  };

  const initDelivery = () => {
    setOrderType('DELIVERY');
    setSelectedTableId(null);
    setActiveOrder(null);
    setShowClientSelector(true);
  };

  const initPickup = () => {
    setOrderType('PICKUP');
    setSelectedTableId(null);
    setSelectedClient(null);
    setActiveOrder(null);
    setShowMenu(true);
  };

  const handleClientSelect = (client: Client) => {
    setSelectedClient(client);
    setShowClientSelector(false);
    setShowMenu(true);
  };

  const createNewOrder = async (): Promise<Order | null> => {
    const displayId = await db.getNextSequence('ORDER');
    
    let tableName = '';
    if (orderType === 'DINE_IN' && selectedTableId) {
      tableName = tables.find(t => t.id === selectedTableId)?.name || '';
    } else if (orderType === 'DELIVERY' && selectedClient) {
      tableName = `🛵 ${selectedClient.name}`;
    } else {
      tableName = '🛍️ Para Llevar';
    }

    const newOrder: Order = {
      id: `o${Date.now()}`,
      displayId: displayId,
      tableId: selectedTableId || undefined,
      tableName: tableName,
      clientId: selectedClient?.id,
      clientName: selectedClient?.name,
      waiterId: 'w1',
      items: [],
      subtotal: 0,
      tax: 0,
      serviceCharge: 0,
      total: 0,
      status: 'OPEN',
      createdAt: Date.now(),
      type: orderType
    };

    await db.saveOrder(newOrder);
    
    if (orderType === 'DINE_IN' && selectedTableId) {
      const table = tables.find(t => t.id === selectedTableId);
      if (table) {
        const updatedTable: Table = { ...table, status: 'OCCUPIED', currentOrderId: newOrder.id };
        await db.updateTable(updatedTable);
        setTables(prev => prev.map(t => t.id === updatedTable.id ? updatedTable : t));
      }
    }

    setActiveOrder(newOrder);
    return newOrder;
  };

  const calculateTotals = (items: OrderItem[]): Pick<Order, 'subtotal' | 'tax' | 'serviceCharge' | 'total'> => {
    let subtotal = 0;
    let totalTax = 0;
    let totalServiceCharge = 0;

    items.forEach(item => {
      const itemSubtotal = item.price * item.quantity;
      subtotal += itemSubtotal;

      const originalProd = products.find(p => p.id === item.productId);
      if (originalProd) {
        originalProd.appliedTaxIds.forEach(tid => {
          const tax = taxes.find(t => t.id === tid && t.enabled);
          if (tax) {
            const taxAmount = itemSubtotal * (tax.percentage / 100);
            if (tax.name.toUpperCase().includes('ITBIS')) {
              totalTax += taxAmount;
            } else if (tax.name.toUpperCase().includes('PROPINA') || tax.name.toUpperCase().includes('SERVICIO')) {
              totalServiceCharge += taxAmount;
            } else {
              totalTax += taxAmount;
            }
          }
        });
      }
    });

    return {
      subtotal,
      tax: totalTax,
      serviceCharge: totalServiceCharge,
      total: subtotal + totalTax + totalServiceCharge
    };
  };

  const addItemToOrder = (product: Product) => {
    setSelectedProduct(product);
    setProductNotes('');
    setShowProductModal(true);
  };

  const confirmAddItem = async () => {
    if (!selectedProduct || isProcessing) return;
    setIsProcessing(true);

    try {
      let currentOrder = activeOrder;
      if (!currentOrder) currentOrder = await createNewOrder();
      if (!currentOrder) return;

      const newItem: OrderItem = {
        id: `oi${Date.now()}`,
        productId: selectedProduct.id,
        name: selectedProduct.name,
        price: selectedProduct.price,
        quantity: 1,
        status: OrderStatus.PENDING,
        notes: productNotes.trim() || undefined
      };

      const updatedOrder = { ...currentOrder };
      updatedOrder.items = [...updatedOrder.items, newItem];
      
      const { subtotal, tax, serviceCharge, total } = calculateTotals(updatedOrder.items);
      updatedOrder.subtotal = subtotal;
      updatedOrder.tax = tax;
      updatedOrder.serviceCharge = serviceCharge;
      updatedOrder.total = total;

      await db.saveOrder(updatedOrder);
      setActiveOrder(updatedOrder);
      setShowProductModal(false);
      setSelectedProduct(null);
      setProductNotes('');
    } catch (error) {
      db.notify('Error al registrar artículo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const removeItem = async (itemId: string) => {
    if (!activeOrder) return;
    const updated = { ...activeOrder };
    updated.items = updated.items.filter(i => i.id !== itemId);
    const { subtotal, tax, serviceCharge, total } = calculateTotals(updated.items);
    updated.subtotal = subtotal; 
    updated.tax = tax; 
    updated.serviceCharge = serviceCharge; 
    updated.total = total;
    await db.saveOrder(updated); 
    setActiveOrder(updated);
    db.notify('🗑️ Artículo eliminado de la comanda.');
  };

  const saveTableChanges = async () => {
    if (!editingTable) return;
    await db.updateTable(editingTable);
    setTables(prev => prev.map(t => t.id === editingTable.id ? editingTable : t));
    setEditingTable(null);
    db.notify('✅ Mesa actualizada correctamente');
  };

  const cancelOrder = async () => {
    if (!activeOrder) return;
    if (!confirm('¿Seguro que desea cancelar este pedido por completo?')) return;

    if (activeOrder.tableId) {
      const table = tables.find(t => t.id === activeOrder.tableId);
      if (table) {
        const updatedTable: Table = { ...table, status: 'FREE', currentOrderId: undefined };
        await db.updateTable(updatedTable);
        setTables(prev => prev.map(t => t.id === updatedTable.id ? updatedTable : t));
      }
    }

    const updatedOrder = { ...activeOrder, status: 'CLOSED' as const, items: [] };
    // En un sistema real borraríamos o marcaríamos como CANCELLED
    await db.saveOrder(updatedOrder);
    setActiveOrder(null);
    setShowMenu(false);
    db.notify('🚫 Pedido cancelado.');
  };

  const sendToKitchen = async () => {
    if (!activeOrder) return;
    const updatedItems = activeOrder.items.map(item => 
      item.status === OrderStatus.PENDING ? { ...item, status: OrderStatus.COOKING } : item
    );
    const updatedOrder = { ...activeOrder, items: updatedItems };
    await db.saveOrder(updatedOrder);
    setActiveOrder(updatedOrder);
    db.notify('🚀 Pedido enviado a cocina monitor.');
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.identifier.includes(searchTerm)
  );

  const hasOnlyPendingItems = activeOrder?.items.every(i => i.status === OrderStatus.PENDING) ?? true;
  const anyPending = activeOrder?.items.some(i => i.status === OrderStatus.PENDING) ?? false;

  return (
    <div className="p-6 h-screen flex flex-col overflow-auto">
      {/* Fullscreen Image Preview */}
      {previewUrl && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-300"
          onClick={() => setPreviewUrl(null)}
        >
          <button className="absolute top-8 right-8 text-white bg-white/10 w-12 h-12 rounded-full flex items-center justify-center font-bold text-2xl hover:bg-white/20 transition-all">✕</button>
          <img 
            src={previewUrl} 
            alt="Product Preview" 
            className="max-w-full max-h-[90vh] rounded-3xl shadow-2xl object-contain animate-in zoom-in-95 duration-300"
          />
        </div>
      )}

      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 sticky top-0 bg-gray-50 z-20 py-2">
         <div>
            <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Gestión de Servicio</h2>
            <p className="text-slate-500 font-medium text-xs uppercase tracking-widest mt-1">Órdenes locales y externas</p>
         </div>
         <div className="flex space-x-3">
            <button 
              onClick={initDelivery}
              className="bg-accent text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-accent/20 hover:scale-105 active:scale-95 transition-all flex items-center"
            >
              <span className="mr-3 text-2xl">🛵</span> Nuevo Delivery
            </button>
            <button 
              onClick={initPickup}
              className="bg-slate-800 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-slate-900/20 hover:scale-105 active:scale-95 transition-all flex items-center"
            >
              <span className="mr-3 text-2xl">🛍️</span> Para Llevar
            </button>
         </div>
      </header>
      
      <div className="flex-1 overflow-y-auto pb-24">
        <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] mb-6">Mapa de Mesas (Salón)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {tables.map(table => (
            <TableCard 
              key={table.id} 
              table={table} 
              onClick={handleTableClick} 
              onEdit={setEditingTable} 
            />
          ))}
        </div>
      </div>

      {showClientSelector && (
        <div className="fixed inset-0 bg-slate-900/70 z-[60] flex items-center justify-center backdrop-blur-md p-4">
          <div className="bg-white w-full max-w-xl rounded-[40px] shadow-2xl overflow-hidden animate-slideIn">
            <div className="p-8 border-b flex justify-between items-center bg-slate-50">
              <h3 className="font-black text-2xl uppercase tracking-tighter">Vincular Cliente Delivery</h3>
              <button onClick={() => setShowClientSelector(false)} className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 font-bold hover:bg-slate-800 hover:text-white transition-all">✕</button>
            </div>
            <div className="p-8 space-y-6">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Buscar cliente por nombre o RNC..." 
                  className="w-full border-4 border-slate-50 p-5 pl-14 rounded-2xl font-bold focus:border-accent outline-none bg-slate-50 shadow-inner"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
                <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl grayscale">🔍</span>
              </div>
              <div className="max-h-80 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {filteredClients.map(client => (
                  <div 
                    key={client.id}
                    onClick={() => handleClientSelect(client)}
                    className="p-5 border-2 border-slate-50 rounded-3xl hover:border-accent hover:bg-slate-50 cursor-pointer transition-all flex justify-between items-center group shadow-sm bg-white"
                  >
                    <div>
                      <div className="font-black text-slate-800 uppercase text-sm tracking-tight">{client.name}</div>
                      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{client.phone} • RNC: {client.identifier}</div>
                    </div>
                    <span className="bg-accent/10 text-accent px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Seleccionar</span>
                  </div>
                ))}
                {filteredClients.length === 0 && (
                  <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                    <p className="text-slate-400 text-xs font-black uppercase tracking-widest">No hay coincidencias</p>
                  </div>
                )}
              </div>
            </div>
            <div className="p-6 bg-slate-50 border-t text-center">
               <button onClick={() => { setShowClientSelector(false); initPickup(); }} className="text-[10px] font-black text-accent uppercase tracking-[0.2em] hover:underline">O continuar sin registrar datos (Venta Rápida)</button>
            </div>
          </div>
        </div>
      )}

      {showProductModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/60 z-[80] flex items-center justify-center backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white p-8 rounded-[40px] shadow-2xl w-full max-w-md animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-800">Agregar Nota</h3>
              <button 
                onClick={() => setShowProductModal(false)}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-500 transition-colors"
              >✕</button>
            </div>
            
            <div className="space-y-6">
              <div className="flex items-center space-x-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <div className="w-16 h-16 bg-white rounded-xl shadow-sm overflow-hidden flex-shrink-0">
                  {selectedProduct.imageUrl ? (
                    <img src={selectedProduct.imageUrl} alt={selectedProduct.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">🍱</div>
                  )}
                </div>
                <div>
                  <h4 className="font-black text-slate-800 uppercase text-sm">{selectedProduct.name}</h4>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">${selectedProduct.price.toFixed(2)}</p>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Notas de Preparación (Opcional)</label>
                <textarea 
                  value={productNotes} 
                  onChange={e => setProductNotes(e.target.value)}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold text-slate-700 focus:border-accent focus:bg-white outline-none transition-all h-32 resize-none"
                  placeholder="Ej: Sin cebolla, término medio, salsa aparte..."
                  autoFocus
                />
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  onClick={() => setShowProductModal(false)} 
                  className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmAddItem} 
                  disabled={isProcessing}
                  className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-accent text-white shadow-xl shadow-accent/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                >
                  {isProcessing ? 'Agregando...' : 'Agregar a Orden'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingTable && (
        <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-white p-8 rounded-[40px] shadow-2xl w-full max-w-md animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-800">Editar Mesa</h3>
              <button onClick={() => setEditingTable(null)} className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-slate-500 transition-colors">✕</button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Nombre de la Mesa</label>
                <input 
                  value={editingTable.name} 
                  onChange={e => setEditingTable({...editingTable, name: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold text-slate-700 focus:border-accent focus:bg-white outline-none transition-all"
                  placeholder="Ej: Mesa 1"
                />
              </div>
              
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Capacidad (Sillas)</label>
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={() => setEditingTable({...editingTable, chairs: Math.max(1, editingTable.chairs - 1)})}
                    className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-black text-xl text-slate-600 transition-colors"
                  >-</button>
                  <div className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-center font-black text-xl text-slate-700">
                    {editingTable.chairs}
                  </div>
                  <button 
                    onClick={() => setEditingTable({...editingTable, chairs: editingTable.chairs + 1})}
                    className="w-12 h-12 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-black text-xl text-slate-600 transition-colors"
                  >+</button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Ubicación / Zona</label>
                <input 
                  value={editingTable.location} 
                  onChange={e => setEditingTable({...editingTable, location: e.target.value})}
                  className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-bold text-slate-700 focus:border-accent focus:bg-white outline-none transition-all"
                  placeholder="Ej: Salón Principal"
                />
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  onClick={() => setEditingTable(null)} 
                  className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={saveTableChanges} 
                  className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-accent text-white shadow-xl shadow-accent/20 hover:scale-105 active:scale-95 transition-all"
                >
                  Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showMenu && (
        <div className="fixed inset-0 bg-slate-900/90 z-50 flex justify-end backdrop-blur-sm">
          <div className="w-full md:w-5/6 lg:w-4/5 xl:w-3/4 bg-white h-full flex flex-col shadow-2xl animate-slideIn">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
               <div className="flex items-center space-x-6">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-lg ${
                    orderType === 'DELIVERY' ? 'bg-blue-600 text-white' :
                    orderType === 'PICKUP' ? 'bg-slate-800 text-white' : 'bg-success text-white'
                  }`}>
                    {orderType === 'DELIVERY' ? '🛵' : orderType === 'PICKUP' ? '🛍️' : '🍽️'}
                  </div>
                  <div>
                    <h3 className="font-black text-2xl text-slate-800 uppercase tracking-tighter">
                      {activeOrder ? `Orden ${activeOrder.displayId}` : 'Nueva Comanda'}
                    </h3>
                    <div className="flex items-center space-x-3 text-[10px] font-black uppercase text-slate-400 tracking-widest mt-1">
                      <span className="text-accent">📍 {
                        orderType === 'DINE_IN' ? (tables.find(t => t.id === selectedTableId)?.name) :
                        orderType === 'DELIVERY' ? (selectedClient?.name || 'Cliente Externo') : 'Recogida Local'
                      }</span>
                      {orderType === 'DINE_IN' && <span>• Mesa de {tables.find(t => t.id === selectedTableId)?.chairs}</span>}
                    </div>
                  </div>
               </div>
               <button onClick={() => setShowMenu(false)} className="w-14 h-14 flex items-center justify-center rounded-2xl bg-slate-200 text-slate-600 font-bold hover:bg-slate-800 hover:text-white transition-all">✕</button>
            </div>

            <div className="flex-1 flex overflow-hidden">
               <div className="flex-1 p-8 overflow-y-auto bg-slate-50 custom-scrollbar">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 pb-20">
                    {products.map(prod => (
                      <div 
                        key={prod.id} 
                        className="bg-white p-0 rounded-3xl shadow-sm text-left hover:ring-8 hover:ring-accent/10 transition-all border-2 border-transparent hover:border-accent overflow-hidden group shadow-lg"
                      >
                        <div className="h-40 w-full bg-slate-200 overflow-hidden relative">
                           {prod.imageUrl ? (
                             <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                           ) : (
                             <div className="w-full h-full flex items-center justify-center text-5xl opacity-20 grayscale">🍱</div>
                           )}
                           <div className="absolute top-3 right-3 flex flex-col gap-2">
                             <div className="bg-white/95 backdrop-blur px-3 py-1.5 rounded-xl shadow-xl border border-slate-100 flex items-center justify-center">
                                <span className="font-black text-slate-900 text-sm tracking-tighter">${prod.price}</span>
                             </div>
                             {prod.imageUrl && (
                               <button 
                                 onClick={(e) => { e.stopPropagation(); setPreviewUrl(prod.imageUrl!); }}
                                 className="bg-black/40 text-white w-8 h-8 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/60"
                               >
                                 🔍
                               </button>
                             )}
                           </div>
                           <button 
                            onClick={() => addItemToOrder(prod)}
                            disabled={isProcessing}
                            className="absolute inset-0 z-10 w-full h-full"
                           />
                        </div>
                        <div className="p-4 bg-white relative z-20">
                          <div className="font-black text-xs text-slate-800 uppercase truncate mb-1">{prod.name}</div>
                          <div className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{prod.category}</div>
                        </div>
                      </div>
                    ))}
                  </div>
               </div>

               <div className="w-[420px] bg-white border-l-4 border-slate-50 flex flex-col shadow-2xl">
                  <div className="flex-1 p-8 overflow-y-auto space-y-6 custom-scrollbar">
                     <div className="flex justify-between items-center pb-4 border-b-2 border-slate-50">
                        <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em]">Resumen de Comanda</h4>
                        <div className="flex items-center space-x-2">
                           <span className="text-[10px] bg-slate-100 px-3 py-1 rounded-full font-black uppercase text-slate-600 border tracking-widest">{orderType}</span>
                        </div>
                     </div>
                     
                     {orderType === 'DELIVERY' && selectedClient && (
                       <div className="bg-blue-50 p-6 rounded-3xl border-2 border-blue-100/50 shadow-inner">
                          <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest mb-2">Datos de Entrega</div>
                          <div className="text-xs font-black text-blue-900 leading-snug uppercase">{selectedClient.address}</div>
                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-blue-200/50">
                            <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Teléfono</div>
                            <div className="text-xs font-black text-blue-900">{selectedClient.phone}</div>
                          </div>
                       </div>
                     )}

                     {!activeOrder || activeOrder.items.length === 0 ? (
                       <div className="text-center py-40 flex flex-col items-center opacity-10">
                          <span className="text-8xl mb-6">🍴</span>
                          <p className="font-black uppercase text-sm tracking-[0.4em]">Sin artículos</p>
                       </div>
                     ) : (
                       activeOrder.items.map((item, idx) => (
                         <div key={item.id} className="flex flex-col space-y-3 border-b-2 border-slate-50 pb-6 last:border-0 group">
                            <div className="flex justify-between font-black text-slate-800 uppercase text-sm tracking-tight">
                              <span className="flex-1 pr-4">{item.quantity}x {item.name}</span>
                              <span className="font-mono text-slate-500">${(item.price * item.quantity).toFixed(2)}</span>
                            </div>
                            {item.notes && (
                              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pl-2 border-l-2 border-accent/30 italic">
                                "{item.notes}"
                              </div>
                            )}
                            <div className="flex items-center justify-between">
                               <span className={`text-[9px] px-3 py-1 rounded-full font-black uppercase tracking-[0.2em] border ${
                                 item.status === OrderStatus.READY ? 'bg-green-100 text-green-700 border-green-200' : 
                                 item.status === OrderStatus.COOKING ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-slate-50 text-slate-400 border-slate-200'
                               }`}>{
                                 item.status === OrderStatus.PENDING ? 'Por Enviar' :
                                 item.status === OrderStatus.COOKING ? 'Preparando' :
                                 item.status === OrderStatus.READY ? 'Listo' : 'Entregado'
                               }</span>
                               <div className="flex space-x-2">
                                  {item.status === OrderStatus.PENDING && (
                                    <button 
                                      onClick={() => removeItem(item.id)}
                                      className="flex items-center text-[10px] font-black text-red-500 bg-red-50 px-3 py-1.5 rounded-xl border border-red-100 hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest"
                                    >
                                      <span className="mr-1">🗑️</span> Borrar
                                    </button>
                                  )}
                               </div>
                            </div>
                         </div>
                       ))
                     )}
                  </div>
                  
                  {activeOrder && activeOrder.items.length > 0 && (
                    <div className="p-8 border-t-4 border-slate-50 space-y-6 bg-slate-900 shadow-inner">
                       <div className="space-y-2 text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                         <div className="flex justify-between"><span>Base Imponible</span><span className="text-white font-mono">${activeOrder.subtotal.toFixed(2)}</span></div>
                         <div className="flex justify-between"><span>Impuestos (ITBIS)</span><span className="text-white font-mono">${activeOrder.tax.toFixed(2)}</span></div>
                         <div className="flex justify-between"><span>Cargos de Ley (10%)</span><span className="text-white font-mono">${activeOrder.serviceCharge.toFixed(2)}</span></div>
                         <div className="flex justify-between font-black text-4xl text-success pt-6 border-t border-slate-800 mt-4 tracking-tighter">
                            <span>TOTAL</span>
                            <span className="font-mono">${activeOrder.total.toFixed(2)}</span>
                         </div>
                       </div>
                       
                       <div className="grid grid-cols-1 gap-4 pt-4">
                         {anyPending && (
                           <button onClick={sendToKitchen} className="w-full bg-success text-white py-5 rounded-3xl font-black shadow-2xl uppercase tracking-[0.2em] text-xs active:scale-95 transition-all shadow-success/20">Confirmar y Enviar a Cocina</button>
                         )}
                         <button onClick={() => { db.notify('Pre-factura solicitada.'); setShowMenu(false); }} className="w-full border-2 border-slate-700 text-slate-400 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 hover:text-white transition-all">Ver Pre-Factura / Cobrar</button>
                         
                         {hasOnlyPendingItems && (
                           <button onClick={cancelOrder} className="w-full bg-red-50 text-red-500 border-2 border-red-100 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-500 hover:text-white transition-all">
                             Cancelar Orden Completa
                           </button>
                         )}
                       </div>
                    </div>
                  )}
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
