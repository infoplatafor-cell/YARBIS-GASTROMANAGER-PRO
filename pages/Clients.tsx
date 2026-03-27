
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Client, ClientType, ClientCondition, Order } from '../types';

export const Clients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<Partial<Client>>({ type: ClientType.INDIVIDUAL, condition: ClientCondition.CASH });
  const [errors, setErrors] = useState<{ name?: boolean; identifier?: boolean }>({});
  
  // History state
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<Client | null>(null);
  const [clientOrders, setClientOrders] = useState<Order[]>([]);

  useEffect(() => {
    db.getClients().then(setClients);
  }, []);

  const validate = (): boolean => {
    const newErrors: { name?: boolean; identifier?: boolean } = {};
    let isValid = true;

    if (!form.name || !form.name.trim()) {
      newErrors.name = true;
      isValid = false;
    }
    if (!form.identifier || !form.identifier.trim()) {
      newErrors.identifier = true;
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const save = async () => {
    if (!validate()) {
      db.notify('⚠️ Complete los campos requeridos: Nombre y RNC/Cédula.');
      return;
    }

    const client: Client = {
      id: form.id || `c${Date.now()}`,
      name: form.name!,
      type: form.type!,
      identifier: form.identifier!,
      phone: form.phone || '',
      email: form.email || '',
      address: form.address || '',
      altAddress: form.altAddress || '',
      condition: form.condition!,
      creditDays: form.condition === ClientCondition.CREDIT ? (form.creditDays || 30) : undefined,
      history: []
    };

    await db.saveClient(client);
    setForm({ type: ClientType.INDIVIDUAL, condition: ClientCondition.CASH });
    setErrors({});
    setClients(await db.getClients());
    db.notify('✅ Cliente registrado con éxito.');
  };

  const viewHistory = async (client: Client) => {
    const allOrders = await db.getOrders();
    const filtered = allOrders.filter(o => o.clientId === client.id);
    setClientOrders(filtered.sort((a, b) => b.createdAt - a.createdAt));
    setSelectedClientForHistory(client);
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-black text-slate-800 mb-6 uppercase tracking-tight">Directorio de Clientes</h2>
      
      {/* History Modal */}
      {selectedClientForHistory && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-[40px] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-300">
            <div className="p-8 border-b bg-slate-50 flex justify-between items-center">
               <div>
                  <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Historial de Consumo</h3>
                  <p className="text-xs font-black text-accent uppercase tracking-widest mt-1">{selectedClientForHistory.name} • {selectedClientForHistory.identifier}</p>
               </div>
               <button 
                 onClick={() => setSelectedClientForHistory(null)}
                 className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg text-slate-400 hover:text-slate-900 transition-colors"
               >
                 ✕
               </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 bg-slate-100">
               {clientOrders.length === 0 ? (
                 <div className="text-center py-20 opacity-20 flex flex-col items-center">
                    <span className="text-7xl mb-4">🛒</span>
                    <p className="font-black uppercase tracking-widest text-xs">Este cliente no tiene pedidos registrados</p>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 gap-4">
                    {clientOrders.map(order => (
                      <div key={order.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-accent transition-all group">
                         <div className="flex items-center space-x-6">
                            <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                               {order.type === 'DELIVERY' ? '🛵' : order.type === 'PICKUP' ? '🛍️' : '🍽️'}
                            </div>
                            <div>
                               <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString()} • {new Date(order.createdAt).toLocaleTimeString()}</div>
                               <div className="font-black text-slate-900 uppercase text-sm tracking-tight">Orden {order.displayId}</div>
                               <div className="text-[9px] font-black text-slate-400 uppercase mt-1">Status: <span className={order.status === 'CLOSED' ? 'text-success' : 'text-accent'}>{order.status}</span></div>
                            </div>
                         </div>
                         <div className="flex flex-col items-end">
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Pagado</div>
                            <div className="text-2xl font-black text-slate-900 font-mono tracking-tighter">${order.total.toFixed(2)}</div>
                         </div>
                      </div>
                    ))}
                 </div>
               )}
            </div>
            
            <div className="p-8 border-t bg-white flex justify-between items-center">
               <div className="flex space-x-8">
                  <div>
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Compras</div>
                    <div className="text-xl font-black text-slate-900">{clientOrders.length}</div>
                  </div>
                  <div>
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Gasto Acumulado</div>
                    <div className="text-xl font-black text-success font-mono">${clientOrders.reduce((acc, curr) => acc + curr.total, 0).toFixed(2)}</div>
                  </div>
               </div>
               <button 
                 onClick={() => setSelectedClientForHistory(null)}
                 className="bg-primary text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-slate-800 shadow-lg shadow-slate-900/20"
               >
                 Cerrar Historial
               </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-8 rounded-2xl shadow-sm border mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Tipo de Contribuyente</label>
             <select className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.type} onChange={e => setForm({...form, type: e.target.value as ClientType})}>
               <option value="INDIVIDUAL">Persona Física</option>
               <option value="COMPANY">Empresa / Jurídica</option>
             </select>
           </div>
           
           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Nombre Completo / Razón Social *</label>
             <input 
               placeholder="Nombre legal del cliente" 
               className={`border-2 p-2.5 rounded-xl font-bold focus:border-accent outline-none transition-all ${errors.name ? 'border-danger bg-red-50' : 'border-slate-100 bg-slate-50'}`} 
               value={form.name || ''} 
               onChange={e => {
                 setForm({...form, name: e.target.value});
                 if (errors.name) setErrors({...errors, name: false});
               }} 
             />
           </div>

           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">RNC / Cédula Identidad *</label>
             <input 
               placeholder="Número sin guiones" 
               className={`border-2 p-2.5 rounded-xl font-bold focus:border-accent outline-none transition-all ${errors.identifier ? 'border-danger bg-red-50' : 'border-slate-100 bg-slate-50'}`} 
               value={form.identifier || ''} 
               onChange={e => {
                 setForm({...form, identifier: e.target.value});
                 if (errors.identifier) setErrors({...errors, identifier: false});
               }} 
             />
           </div>

           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Teléfono de Contacto</label>
             <input placeholder="809-000-0000" className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} />
           </div>

           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Correo Electrónico (Facturación)</label>
             <input placeholder="cliente@correo.com" type="email" className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} />
           </div>

           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Dirección Principal</label>
             <input placeholder="Calle, No., Sector, Ciudad" className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} />
           </div>

           <div className="flex flex-col space-y-1">
             <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Condición de Crédito</label>
             <select className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.condition} onChange={e => setForm({...form, condition: e.target.value as ClientCondition})}>
               <option value="CASH">Al Contado</option>
               <option value="COD">Contra Entrega (Delivery)</option>
               <option value="CREDIT">Crédito Abierto</option>
             </select>
           </div>

           {form.condition === 'CREDIT' && (
             <div className="flex flex-col space-y-1">
               <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Plazo Máximo (Días)</label>
               <input type="number" placeholder="Ej: 30" className="border-2 border-slate-100 p-2.5 rounded-xl font-bold bg-slate-50 focus:border-accent outline-none" value={form.creditDays || ''} onChange={e => setForm({...form, creditDays: Number(e.target.value)})} />
             </div>
           )}
        </div>
        <button 
          onClick={save} 
          className="mt-8 bg-primary text-white px-10 py-4 rounded-2xl font-black hover:bg-slate-800 transition-all shadow-xl active:scale-95 uppercase tracking-widest text-sm"
        >
          Registrar Cliente
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead className="bg-slate-50 text-slate-500 border-b uppercase text-[10px] tracking-[0.2em] font-black">
              <tr>
                <th className="p-5">Razón Social / Identidad</th>
                <th className="p-5">Documento RNC</th>
                <th className="p-5">Contacto</th>
                <th className="p-5">Ubicación</th>
                <th className="p-5">Condición</th>
                <th className="p-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="p-5">
                    <div className="font-black text-slate-800 uppercase text-sm tracking-tight">{c.name}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{c.type === 'INDIVIDUAL' ? 'Persona Física' : 'Jurídica'}</div>
                  </td>
                  <td className="p-5 font-mono text-xs font-black text-slate-500 tracking-tighter">{c.identifier}</td>
                  <td className="p-5 text-xs font-bold">
                    <div className="text-slate-700">{c.phone}</div>
                    {c.email && <div className="text-slate-400 font-medium lowercase">{c.email}</div>}
                  </td>
                  <td className="p-5 text-xs">
                    <div className="text-slate-600 truncate max-w-xs font-medium">{c.address || 'Sin dirección registrada'}</div>
                  </td>
                  <td className="p-5">
                    <span className={`text-[9px] font-black uppercase px-3 py-1 rounded-full border ${
                      c.condition === 'CREDIT' ? 'bg-purple-100 text-purple-700 border-purple-200' : 
                      c.condition === 'COD' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                      'bg-green-100 text-green-700 border-green-200'
                    }`}>
                      {c.condition === 'CASH' ? 'Contado' : c.condition === 'COD' ? 'Delivery' : 'Crédito'}
                    </span>
                  </td>
                  <td className="p-5 text-center">
                    <button 
                      onClick={() => viewHistory(c)}
                      className="bg-white border-2 border-slate-100 text-slate-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-accent hover:text-accent transition-all shadow-sm"
                    >
                      🛒 Ver Historial
                    </button>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-16 text-center text-slate-400 italic font-medium">No se han registrado clientes en la base de datos.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
