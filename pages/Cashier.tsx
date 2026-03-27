
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Order, CashierShift, Client, PaymentMethod, BusinessInfo, Table } from '../types';

export const Cashier: React.FC = () => {
  const [activeShift, setActiveShift] = useState<CashierShift | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  
  const [shiftFloat, setShiftFloat] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [selectedClient, setSelectedClient] = useState('');

  // Fullscreen Invoice Preview
  const [isFullscreenInvoice, setIsFullscreenInvoice] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const shift = await db.getActiveShift();
    if (shift) setActiveShift(shift);
    
    const allOrders = await db.getOrders();
    setOrders(allOrders.filter(o => o.status !== 'CLOSED'));
    setClients(await db.getClients());
    setBusiness(await db.getBusinessInfo());
  };

  const startShift = async () => {
    const newShift: CashierShift = {
      id: `s${Date.now()}`,
      cashierId: 'usuario_actual',
      startTime: Date.now(),
      startCash: shiftFloat,
      salesTotal: 0,
      status: 'OPEN'
    };
    await db.saveShift(newShift);
    setActiveShift(newShift);
    db.notify('💰 Turno de caja iniciado correctamente.');
  };

  const processPayment = async () => {
    if (!selectedOrder || !activeShift) return;
    
    const updatedOrder: Order = { ...selectedOrder, status: 'CLOSED' };
    await db.saveOrder(updatedOrder);

    if (updatedOrder.tableId) {
       const tables = await db.getTables();
       const table = tables.find(t => t.id === updatedOrder.tableId);
       if (table) {
         table.status = 'FREE';
         table.currentOrderId = undefined;
         await db.updateTable(table);
       }
    }

    const updatedShift = { ...activeShift, salesTotal: activeShift.salesTotal + updatedOrder.total };
    await db.saveShift(updatedShift);
    setActiveShift(updatedShift);

    const invoiceId = await db.getNextSequence('INVOICE');
    db.notify(`✅ Venta procesada. Factura ${invoiceId} generada.`);

    setSelectedOrder(null);
    setIsFullscreenInvoice(false);
    loadData();
  };

  const getMethodLabel = (m: PaymentMethod) => {
    switch(m) {
      case PaymentMethod.CASH: return 'Efectivo';
      case PaymentMethod.CREDIT_CARD: return 'Tarjeta de Crédito';
      case PaymentMethod.DEBIT_CARD: return 'Tarjeta de Débito';
      case PaymentMethod.CREDIT_ACCOUNT: return 'Cuenta a Crédito';
      default: return m;
    }
  };

  const InvoicePreview = ({ order, businessInfo }: { order: Order; businessInfo: BusinessInfo }) => (
    <div className="bg-white p-10 w-full max-w-xl shadow-2xl rounded-3xl h-fit border border-slate-200 mx-auto">
       <div className="text-center mb-10">
          {businessInfo.logoUrl && (
            <div className="flex justify-center mb-6">
               <img src={businessInfo.logoUrl} alt="Logo" className="h-20 object-contain" />
            </div>
          )}
          <h1 className="text-3xl font-black uppercase tracking-tighter text-slate-900">{businessInfo.name}</h1>
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">RNC: {businessInfo.rnc}</div>
          <p className="text-sm text-slate-500 mt-2 font-medium">{businessInfo.address}</p>
          <p className="text-xs font-bold text-slate-400 mt-1">TEL: {businessInfo.phone} • {businessInfo.email}</p>
          <div className="border-b-2 border-slate-100 my-8"></div>
          <div className="flex justify-between items-end">
             <div className="text-left">
                <div className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Documento</div>
                <div className="text-lg font-black text-slate-800">PRE-FACTURA DE CONSUMO</div>
             </div>
             <div className="text-right">
                <div className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Ubicación</div>
                <div className="text-lg font-black text-slate-800">{order.tableName || 'MOSTRADOR'}</div>
             </div>
          </div>
       </div>
       
       <div className="space-y-4 mb-10">
          <div className="grid grid-cols-12 text-[10px] font-black text-slate-400 uppercase pb-2 border-b tracking-wider">
             <div className="col-span-8">Descripción del Producto</div>
             <div className="col-span-1 text-center">Cant.</div>
             <div className="col-span-3 text-right">Monto</div>
          </div>
          {order.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 text-sm font-bold border-b border-slate-50 py-2 text-slate-700">
               <div className="col-span-8">{item.name}</div>
               <div className="col-span-1 text-center text-slate-400">{item.quantity}</div>
               <div className="col-span-3 text-right font-mono">${(item.price * item.quantity).toFixed(2)}</div>
            </div>
          ))}
       </div>
       
       <div className="space-y-3">
          <div className="flex justify-between text-slate-500 font-bold uppercase text-[11px]">
            <span>Subtotal Neto</span>
            <span className="font-mono text-sm">${order.subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-500 font-bold uppercase text-[11px]">
            <span>Impuestos (Desglosados)</span>
            <span className="font-mono text-sm">${order.tax.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-500 font-bold uppercase text-[11px]">
            <span>Propina de Ley (10%)</span>
            <span className="font-mono text-sm">${order.serviceCharge.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-4xl font-black text-slate-900 pt-8 border-t-4 border-slate-900 mt-6 tracking-tighter">
             <span>TOTAL</span>
             <span className="font-mono">${order.total.toFixed(2)}</span>
          </div>
       </div>

       <div className="mt-12 text-center text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
          {businessInfo.slogan} • GRACIAS POR SU VISITA
       </div>
    </div>
  );

  if (!activeShift) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-100 p-4">
        <div className="bg-white p-10 rounded-3xl shadow-2xl w-full max-w-md text-center border">
          <h2 className="text-3xl font-black mb-2 text-slate-800">Apertura de Caja</h2>
          <p className="text-slate-400 mb-8 text-sm font-medium">Establece el fondo de caja para iniciar el turno de ventas.</p>
          <div className="mb-8">
            <label className="block text-xs font-black uppercase text-slate-500 mb-2 tracking-widest">Efectivo Inicial (Fondo)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-300">$</span>
              <input 
                type="number" 
                className="w-full border-4 border-slate-100 p-5 pl-10 rounded-2xl text-4xl font-black text-slate-800 focus:border-accent outline-none transition-all"
                value={shiftFloat}
                onChange={e => setShiftFloat(Number(e.target.value))}
              />
            </div>
          </div>
          <button onClick={startShift} className="w-full bg-primary text-white py-6 rounded-2xl font-black text-xl hover:bg-slate-800 shadow-xl transition-all uppercase tracking-widest">Iniciar Turno</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Fullscreen Invoice Preview Modal */}
      {isFullscreenInvoice && selectedOrder && business && (
        <div className="fixed inset-0 z-[100] bg-slate-900/95 backdrop-blur-md overflow-y-auto p-10">
          <div className="max-w-4xl mx-auto relative">
            <button 
              onClick={() => setIsFullscreenInvoice(false)}
              className="absolute -top-12 right-0 text-white font-black uppercase tracking-widest text-xs hover:text-accent transition-colors"
            >
              Cerrar Vista Previa ✕
            </button>
            <InvoicePreview order={selectedOrder} businessInfo={business} />
            <div className="mt-8 flex justify-center">
               <button 
                onClick={processPayment}
                className="bg-success text-white px-12 py-5 rounded-3xl font-black text-xl shadow-2xl hover:bg-green-600 transition-all active:scale-95 uppercase tracking-widest"
               >
                 Confirmar Cobro Directo
               </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-96 bg-slate-50 border-r flex flex-col min-h-screen">
        <div className="p-6 bg-white border-b flex justify-between items-center sticky top-0 z-10">
           <h2 className="font-black text-xl text-slate-800">Cuentas Abiertas</h2>
           <span className="bg-accent/10 text-accent px-2 py-1 rounded text-xs font-bold">{orders.length}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
           {orders.map(order => (
             <div 
               key={order.id} 
               onClick={() => setSelectedOrder(order)}
               className={`p-5 rounded-2xl cursor-pointer border-2 transition-all ${selectedOrder?.id === order.id ? 'bg-white border-accent shadow-xl scale-105 z-10' : 'bg-white border-transparent hover:border-slate-200 shadow-sm'}`}
             >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-black text-slate-800">{order.tableName || 'Para Llevar'}</span>
                  <span className="text-accent font-black">${order.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                   <span>ORDEN: {order.displayId}</span>
                   <span className={order.status === 'PRE_BILL' ? 'text-yellow-600 bg-yellow-100 px-1 rounded' : ''}>
                     {order.status === 'PRE_BILL' ? 'CUENTA SOLICITADA' : 'EN CONSUMO'}
                   </span>
                </div>
             </div>
           ))}
           {orders.length === 0 && (
             <div className="text-center py-20">
               <div className="text-4xl mb-4 opacity-10">💰</div>
               <p className="text-slate-400 text-sm font-bold uppercase">No hay cuentas activas</p>
             </div>
           )}
        </div>
        <div className="p-4 border-t bg-white sticky bottom-0">
           <button onClick={() => {
             if(confirm('¿Seguro que desea cerrar el turno de caja actual?')) setActiveShift(null);
           }} className="w-full border-2 border-red-100 text-red-500 py-3 rounded-xl font-bold hover:bg-red-50 transition-colors uppercase text-sm tracking-wider">Cerrar Turno de Caja</button>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-screen overflow-x-auto">
         {selectedOrder && business ? (
           <>
             <div className="flex-1 p-8 bg-slate-100 flex flex-col items-center overflow-y-auto custom-scrollbar">
                <div className="w-full max-w-xl flex justify-end mb-4">
                  <button 
                    onClick={() => setIsFullscreenInvoice(true)}
                    className="text-[10px] font-black uppercase text-accent bg-accent/10 px-4 py-2 rounded-xl hover:bg-accent hover:text-white transition-all tracking-widest"
                  >
                    📺 Pantalla Completa
                  </button>
                </div>
                <InvoicePreview order={selectedOrder} businessInfo={business} />
             </div>

             <div className="p-8 bg-white border-t-4 border-slate-100 space-y-6">
                <div className="flex flex-col md:flex-row space-y-6 md:space-y-0 md:space-x-6">
                   <div className="flex-1">
                      <label className="block text-xs font-black uppercase text-slate-400 mb-3 tracking-widest">Método de Cobro</label>
                      <div className="grid grid-cols-2 gap-3">
                        {Object.values(PaymentMethod).map(m => (
                          <button 
                            key={m}
                            onClick={() => setPaymentMethod(m)}
                            className={`p-4 rounded-2xl text-[11px] font-black transition-all border-2 uppercase tracking-tight ${paymentMethod === m ? 'bg-primary text-white border-primary shadow-lg scale-105' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                          >
                            {getMethodLabel(m)}
                          </button>
                        ))}
                      </div>
                   </div>
                   
                   <div className="flex-1">
                      <label className="block text-xs font-black uppercase text-slate-400 mb-3 tracking-widest">Cliente / Comprobante</label>
                      <select 
                        className="w-full p-4 border-2 border-slate-100 rounded-2xl font-bold focus:border-accent outline-none text-slate-700 bg-slate-50"
                        value={selectedClient}
                        onChange={e => setSelectedClient(e.target.value)}
                      >
                         <option value="">CONSUMIDOR FINAL (SIN RNC)</option>
                         {clients.map(c => <option key={c.id} value={c.id}>{c.name} • {c.identifier}</option>)}
                      </select>
                      <div className="mt-4 p-4 bg-yellow-50 rounded-2xl text-[11px] font-bold text-yellow-700 italic border border-yellow-100">
                         IMPORTANTE: El comprobante fiscal definitivo se generará basado en el perfil del cliente seleccionado.
                      </div>
                   </div>
                </div>
                
                <button 
                  onClick={processPayment}
                  className="w-full bg-success text-white py-6 rounded-3xl font-black text-2xl shadow-2xl hover:bg-green-600 transition-all active:scale-95 uppercase tracking-tighter"
                >
                  Confirmar Pago y Emitir Factura
                </button>
             </div>
           </>
         ) : (
           <div className="flex-1 flex flex-col items-center justify-center text-slate-200">
              <div className="text-[120px] mb-4 opacity-50">💳</div>
              <h3 className="text-2xl font-black uppercase tracking-widest">Esperando Selección</h3>
              <p className="text-slate-400 font-bold mt-2">Elige una cuenta de la izquierda para procesar el pago.</p>
           </div>
         )}
      </div>
    </div>
  );
};
