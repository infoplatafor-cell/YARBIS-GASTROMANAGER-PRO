
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Order, DeliveryRoute } from '../types';

export const Delivery: React.FC = () => {
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [routes, setRoutes] = useState<DeliveryRoute[]>([]);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);

  useEffect(() => {
    refresh();
  }, []);

  const refresh = async () => {
    const orders = await db.getOrders();
    setPendingOrders(orders.filter(o => o.type === 'DELIVERY' && o.status !== 'CLOSED' && !o.routeId));
    setRoutes(await db.getRoutes());
  };

  const createRoute = async () => {
    if (selectedOrders.length === 0) return;
    
    const newRoute: DeliveryRoute = {
      id: `r${Date.now()}`,
      messengerId: 'mensajero_1',
      orderIds: selectedOrders,
      status: 'ASSIGNED',
      startedAt: Date.now()
    };
    
    await db.saveRoute(newRoute);
    
    for (const oid of selectedOrders) {
      const o = pendingOrders.find(po => po.id === oid);
      if (o) {
        o.routeId = newRoute.id;
        await db.saveOrder(o);
      }
    }
    
    setSelectedOrders([]);
    refresh();
    db.notify('✅ Ruta de despacho creada y asignada.');
  };

  const reconcileRoute = async (routeId: string) => {
    const route = routes.find(r => r.id === routeId);
    if (!route) return;
    
    route.status = 'COMPLETED';
    route.endedAt = Date.now();
    await db.saveRoute(route);
    
    for (const oid of route.orderIds) {
      const order = await db.getOrder(oid);
      if (order) {
        order.status = 'CLOSED';
        await db.saveOrder(order);
      }
    }
    
    refresh();
    db.notify('✅ Ruta liquidada y fondos recibidos en caja.');
  };

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
         <h2 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tight">Despachos Pendientes</h2>
         <div className="space-y-3 flex-1 overflow-y-auto max-h-[500px] pr-2">
           {pendingOrders.length === 0 && (
             <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
               <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">No hay pedidos por enviar</p>
             </div>
           )}
           {pendingOrders.map(order => (
             <div key={order.id} className="flex items-center space-x-4 p-4 border-2 border-slate-50 rounded-2xl hover:border-accent transition-colors bg-white shadow-sm">
               <input 
                 type="checkbox" 
                 className="w-5 h-5 rounded-lg accent-accent"
                 checked={selectedOrders.includes(order.id)}
                 onChange={e => {
                   if(e.target.checked) setSelectedOrders([...selectedOrders, order.id]);
                   else setSelectedOrders(selectedOrders.filter(id => id !== order.id));
                 }}
               />
               <div className="flex-1">
                 <div className="font-black text-slate-800 uppercase text-sm tracking-tight">{order.tableName || 'CLIENTE EXTERNO'}</div>
                 <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">REF: {order.displayId} • TOTAL: ${order.total.toFixed(2)}</div>
               </div>
             </div>
           ))}
         </div>
         <button 
           onClick={createRoute}
           disabled={selectedOrders.length === 0}
           className="mt-6 w-full bg-accent text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs shadow-lg shadow-accent/20 disabled:opacity-50 transition-all active:scale-95"
         >
           Crear Ruta y Despachar ({selectedOrders.length})
         </button>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
         <h2 className="text-xl font-black text-slate-800 mb-6 uppercase tracking-tight">Rutas en Camino</h2>
         <div className="space-y-4">
           {routes.filter(r => r.status === 'ASSIGNED').map(route => (
             <div key={route.id} className="p-5 border-2 border-slate-50 rounded-2xl bg-slate-50 shadow-inner">
               <div className="flex justify-between items-center mb-3">
                 <span className="font-black text-slate-800 uppercase tracking-tighter">RUTA #{route.id.slice(-4)}</span>
                 <span className="text-[9px] bg-blue-500 text-white px-3 py-1 rounded-full font-black uppercase tracking-widest animate-pulse">En Tránsito</span>
               </div>
               <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Repartidor: JUAN M. (ID: {route.messengerId})</div>
               <div className="text-xs font-bold text-slate-600 mb-4">Total Pedidos: {route.orderIds.length}</div>
               <button 
                 onClick={() => reconcileRoute(route.id)}
                 className="w-full bg-success text-white py-3 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-md hover:bg-green-600 transition-all"
               >
                 Confirmar Entrega y Cuadrar Caja
               </button>
             </div>
           ))}
           {routes.filter(r => r.status === 'ASSIGNED').length === 0 && (
             <div className="text-center py-24 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
               <div className="text-4xl mb-4 opacity-10">🛵</div>
               <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">No hay rutas activas en la calle</p>
             </div>
           )}
         </div>
      </div>
    </div>
  );
};
