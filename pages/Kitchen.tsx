
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Order, OrderStatus, OrderItem } from '../types';

export const Kitchen: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const all = await db.getOrders();
      // Mostramos órdenes que tengan algo cocinándose o listo para despacho
      const kitchenOrders = all.filter(o => 
        o.status !== 'CLOSED' && 
        o.items.some(i => i.status === OrderStatus.COOKING || i.status === OrderStatus.READY)
      );
      setOrders(kitchenOrders);
    };
    fetch();
    const interval = setInterval(fetch, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  const updateItemStatus = async (order: Order, item: OrderItem, newStatus: OrderStatus) => {
    const updatedOrder = { ...order };
    const itemIdx = updatedOrder.items.findIndex(i => i.id === item.id);
    
    if (itemIdx === -1) return;

    updatedOrder.items[itemIdx].status = newStatus;
    
    if (newStatus === OrderStatus.READY) {
      db.notify(`✅ ${item.name} listo para ${order.tableName}.`);
    } else if (newStatus === OrderStatus.SERVED) {
      db.notify(`🚀 ${item.name} entregado al camarero.`);
    }
    
    await db.saveOrder(updatedOrder);
    
    // Si ya no quedan items en cocina para esta orden, la removemos de la vista local
    const stillActiveInKitchen = updatedOrder.items.some(i => 
      i.status === OrderStatus.COOKING || i.status === OrderStatus.READY
    );

    if (stillActiveInKitchen) {
      setOrders(prev => prev.map(o => o.id === order.id ? updatedOrder : o));
    } else {
      setOrders(prev => prev.filter(o => o.id !== order.id));
    }
  };

  return (
    <div className={`p-6 min-h-screen transition-colors duration-500 ${isFullscreen ? 'bg-slate-950 fixed inset-0 z-[100] overflow-y-auto' : 'bg-slate-900'}`}>
      <header className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black flex items-center text-white uppercase tracking-tighter">
            <span className="mr-3">👨‍🍳</span> Monitor de Producción
          </h2>
          <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mt-1">Gestión de cocina y despacho</p>
        </div>
        <div className="flex items-center space-x-4">
          <button 
            onClick={toggleFullscreen}
            className="bg-slate-800 text-slate-300 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-700 hover:text-white transition-all border border-slate-700"
          >
            {isFullscreen ? '📺 Salir Pantalla Completa' : '📺 Modo Pantalla Completa'}
          </button>
          <div className="text-right hidden sm:block">
            <div className="text-[10px] text-slate-500 uppercase font-black tracking-widest">Estado</div>
            <div className="text-success flex items-center justify-end text-sm font-black">
              <span className="w-2 h-2 bg-success rounded-full mr-2 animate-pulse"></span>
              LIVE
            </div>
          </div>
        </div>
      </header>
      
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`}>
        {orders.map(order => (
          <div key={order.id} className="bg-slate-800 rounded-3xl overflow-hidden shadow-2xl border border-slate-700 flex flex-col animate-in fade-in zoom-in-95 duration-300">
            <div className={`p-5 flex justify-between items-center border-b border-slate-700 ${
              order.type === 'DELIVERY' ? 'bg-blue-900/40' : 'bg-slate-950'
            }`}>
              <div>
                 <h3 className="font-black text-xl text-yellow-400 uppercase tracking-tighter">
                    {order.tableName}
                 </h3>
                 <div className="text-[10px] text-slate-500 font-black uppercase tracking-widest mt-1">
                   {order.displayId} • {order.type}
                 </div>
              </div>
              <div className="bg-slate-800 px-3 py-1 rounded-xl border border-slate-700">
                 <div className="text-xs font-black text-white font-mono">
                   {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </div>
              </div>
            </div>

            <div className="p-5 flex-1 space-y-4">
               {order.items.filter(i => i.status === OrderStatus.COOKING || i.status === OrderStatus.READY).map((item) => (
                 <div key={item.id} className={`flex flex-col p-4 rounded-2xl border-2 transition-all duration-300 ${
                   item.status === OrderStatus.READY 
                    ? 'bg-green-900/10 border-green-500/40' 
                    : 'bg-slate-700/30 border-slate-600'
                 }`}>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center">
                          <span className="font-black text-3xl mr-4 text-white">{item.quantity}x</span>
                          <span className={`text-lg font-black leading-tight uppercase tracking-tight ${item.status === OrderStatus.READY ? 'text-green-400 line-through opacity-50' : 'text-white'}`}>
                            {item.name}
                          </span>
                        </div>
                        {item.notes && (
                          <div className="mt-2 text-sm font-bold text-yellow-300 uppercase tracking-wider pl-3 border-l-4 border-yellow-500/50 italic bg-yellow-500/10 p-2 rounded-r-lg">
                            "{item.notes}"
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      {item.status === OrderStatus.COOKING && (
                        <button 
                          onClick={() => updateItemStatus(order, item, OrderStatus.READY)}
                          className="flex-1 bg-green-600 hover:bg-green-500 text-white py-4 rounded-xl font-black shadow-xl transition-all active:scale-95 text-center uppercase tracking-widest text-[10px]"
                        >
                          Marcar Listo
                        </button>
                      )}
                      
                      {item.status === OrderStatus.READY && (
                        <button 
                          onClick={() => updateItemStatus(order, item, OrderStatus.SERVED)}
                          className="flex-1 bg-accent hover:bg-blue-400 text-white py-4 rounded-xl font-black shadow-xl transition-all active:scale-95 text-center uppercase tracking-widest text-[10px] flex items-center justify-center"
                        >
                          <span>Despachar</span>
                          <span className="ml-2 text-lg">➔</span>
                        </button>
                      )}
                    </div>
                 </div>
               ))}
            </div>
            
            <div className="bg-slate-900/50 p-4 text-[10px] text-slate-500 flex justify-between items-center border-t border-slate-700/50">
              <span className="font-black uppercase tracking-widest">Pendientes: {order.items.filter(i => i.status === OrderStatus.COOKING || i.status === OrderStatus.READY).length}</span>
              <span className={`px-3 py-1 rounded-lg border font-black uppercase tracking-widest ${
                order.type === 'DELIVERY' ? 'bg-blue-500/10 border-blue-500/50 text-blue-400' : 'bg-slate-800 border-slate-700'
              }`}>{order.type}</span>
            </div>
          </div>
        ))}

        {orders.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-48 bg-slate-800/10 rounded-[40px] border-4 border-dashed border-slate-800">
            <div className="text-9xl mb-8 opacity-5">🍳</div>
            <h3 className="text-2xl font-black text-slate-600 uppercase tracking-widest">Sin Pendientes</h3>
            <p className="text-slate-700 mt-2 font-bold">¡Cocina despejada!</p>
          </div>
        )}
      </div>
    </div>
  );
};
