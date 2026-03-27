
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { 
  BusinessInfo, Table, Employee, Role, 
  ShiftDefinition, TaxConfig, SequenceConfig 
} from '../types';

type ConfigTab = 'general' | 'sales' | 'users' | 'shifts' | 'taxes' | 'sequences';

export const Configuration: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ConfigTab>('general');
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [tables, setTables] = useState<Table[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [shifts, setShifts] = useState<ShiftDefinition[]>([]);
  const [taxes, setTaxes] = useState<TaxConfig[]>([]);
  const [sequences, setSequences] = useState<SequenceConfig[]>([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setBusiness(await db.getBusinessInfo());
    setTables(await db.getTables());
    setEmployees(await db.getEmployees());
    setShifts(await db.getShiftDefs());
    setTaxes(await db.getTaxes());
    setSequences(await db.getSequences());
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && business) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBusiness({ ...business, logoUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (business) {
      await db.saveBusinessInfo(business);
      db.notify('✅ Información del negocio actualizada.');
      // Forzar recarga de componentes que dependen del negocio (como sidebar)
      window.dispatchEvent(new Event('businessInfoUpdated'));
    }
  };

  const addTable = () => {
    const newT: Table = {
      id: `t${Date.now()}`,
      name: `Mesa ${tables.length + 1}`,
      location: 'Salón Principal',
      chairs: 4,
      status: 'FREE'
    };
    setTables([...tables, newT]);
  };

  const saveTables = async () => {
    await db.saveTables(tables);
    db.notify('✅ Distribución de mesas guardada.');
  };

  const addEmployee = () => {
    const newE: Employee = {
      id: `e${Date.now()}`,
      name: '',
      position: '',
      role: Role.WAITER,
      active: true
    };
    setEmployees([...employees, newE]);
  };

  const saveEmployees = async () => {
    for (const emp of employees) {
      if (emp.name) await db.saveEmployee(emp);
    }
    db.notify('✅ Listado de empleados actualizado.');
  };

  const addShift = () => {
    const newS: ShiftDefinition = {
      id: `sd${Date.now()}`,
      name: 'Turno Mañana',
      startTime: '08:00',
      endTime: '16:00',
      type: 'LABOR'
    };
    setShifts([...shifts, newS]);
  };

  const saveShifts = async () => {
    for (const s of shifts) await db.saveShiftDef(s);
    db.notify('✅ Horarios operativos guardados.');
  };

  const saveTaxes = async () => {
    await db.saveTaxes(taxes);
    db.notify('✅ Configuración fiscal guardada.');
  };

  const saveSequences = async () => {
    await db.saveSequences(sequences);
    db.notify('✅ Secuencias de numeración actualizadas.');
  };

  const getRoleLabel = (r: Role) => {
    switch(r) {
      case Role.ADMIN: return 'Administrador';
      case Role.CASHIER: return 'Cajero';
      case Role.WAITER: return 'Camarero / Mesero';
      case Role.KITCHEN: return 'Cocinero / Chef';
      case Role.MESSENGER: return 'Delivery / Mensajero';
      default: return r;
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto pb-24">
      <header className="mb-8">
        <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tighter">Panel de Configuración</h2>
        <p className="text-slate-500 font-medium">Gestiona la identidad y las reglas de negocio de tu establecimiento.</p>
      </header>

      <div className="flex bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="w-64 bg-slate-50 border-r py-6">
          {[
            { id: 'general', label: 'Identidad Comercial', icon: '🏢' },
            { id: 'sales', label: 'Área de Venta (Mesas)', icon: '🍽️' },
            { id: 'users', label: 'Personal y Accesos', icon: '👥' },
            { id: 'shifts', label: 'Turnos y Horarios', icon: '🕒' },
            { id: 'taxes', label: 'Impuestos y Cargos', icon: '🧾' },
            { id: 'sequences', label: 'Folios y Secuencias', icon: '🔢' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ConfigTab)}
              className={`w-full text-left px-6 py-4 text-xs font-black uppercase tracking-widest flex items-center space-x-4 transition-all ${
                activeTab === tab.id ? 'bg-primary text-white shadow-inner' : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span className="text-xl">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 p-10 min-h-[600px]">
          {activeTab === 'general' && business && (
            <form onSubmit={handleSaveBusiness} className="space-y-8 max-w-3xl">
              <h3 className="text-xl font-black text-slate-800 border-b-4 border-slate-100 pb-3 mb-6 uppercase tracking-tight">Datos Fiscales y Contacto</h3>
              
              <div className="bg-slate-50 p-6 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center">
                 <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Logo del Establecimiento</label>
                 <div className="relative group">
                    <div className="w-32 h-32 rounded-2xl bg-white border-4 border-white shadow-lg overflow-hidden flex items-center justify-center text-4xl mb-4">
                       {business.logoUrl ? (
                         <img src={business.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                       ) : (
                         '🏢'
                       )}
                    </div>
                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 text-white rounded-2xl opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                       <span className="text-xs font-black uppercase">Cambiar</span>
                       <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                    </label>
                 </div>
                 <p className="text-[10px] font-bold text-slate-400 italic">Recomendado: Imagen cuadrada (PNG/JPG)</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Nombre Comercial del Establecimiento</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.name} onChange={e => setBusiness({...business, name: e.target.value})} />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">RNC / Identificación Fiscal</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.rnc} onChange={e => setBusiness({...business, rnc: e.target.value})} />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Eslogan / Frase del Ticket</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.slogan} onChange={e => setBusiness({...business, slogan: e.target.value})} />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Dirección Física Completa</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.address} onChange={e => setBusiness({...business, address: e.target.value})} />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Teléfono de Oficina</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.phone} onChange={e => setBusiness({...business, phone: e.target.value})} />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Correo de Contacto</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.email} onChange={e => setBusiness({...business, email: e.target.value})} />
                </div>
                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Página Web</label>
                  <input className="w-full border-2 border-slate-100 p-3 rounded-xl mt-2 font-bold focus:border-accent outline-none bg-slate-50" value={business.website || ''} onChange={e => setBusiness({...business, website: e.target.value})} />
                </div>
              </div>
              <button type="submit" className="bg-primary text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Guardar Cambios</button>
            </form>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b-4 border-slate-100 pb-3 mb-6">
                 <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Distribución de Mesas</h3>
                 <button onClick={addTable} className="bg-success text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-green-600 transition-all">+ Nueva Mesa</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[450px] overflow-y-auto pr-2">
                {tables.map((t, idx) => (
                  <div key={t.id} className="p-5 border-2 border-slate-100 rounded-2xl bg-slate-50 flex flex-col space-y-4">
                    <div className="flex justify-between items-center">
                       <input className="font-black bg-transparent outline-none w-1/2 text-slate-800 uppercase tracking-tight" value={t.name} onChange={e => {
                         const newList = [...tables]; newList[idx].name = e.target.value; setTables(newList);
                       }} />
                       <button onClick={() => setTables(tables.filter(tab => tab.id !== t.id))} className="text-red-500 font-black text-[10px] uppercase hover:underline">Eliminar</button>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div>
                         <label className="text-[9px] uppercase font-black text-slate-400 tracking-widest">Ubicación</label>
                         <input className="w-full text-xs font-bold border-2 border-white p-2.5 rounded-xl bg-white focus:border-accent outline-none" placeholder="ej. Terraza" value={t.location} onChange={e => {
                           const newList = [...tables]; newList[idx].location = e.target.value; setTables(newList);
                         }} />
                       </div>
                       <div>
                         <label className="text-[9px] uppercase font-black text-slate-400 tracking-widest">Capacidad (Sillas)</label>
                         <input type="number" className="w-full text-xs font-black border-2 border-white p-2.5 rounded-xl bg-white focus:border-accent outline-none" value={t.chairs} onChange={e => {
                           const newList = [...tables]; newList[idx].chairs = Number(e.target.value); setTables(newList);
                         }} />
                       </div>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={saveTables} className="bg-primary text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Guardar Área de Ventas</button>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="space-y-6">
               <div className="flex justify-between items-center border-b-4 border-slate-100 pb-3 mb-6">
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Registro de Empleados</h3>
                  <button onClick={addEmployee} className="bg-success text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-green-600 transition-all">+ Añadir Personal</button>
               </div>
               <div className="space-y-3 h-[450px] overflow-y-auto pr-2">
                 {employees.map((emp, idx) => (
                   <div key={emp.id} className="flex items-center gap-4 p-4 border-2 border-slate-50 rounded-2xl bg-white shadow-sm hover:border-slate-200 transition-colors">
                      <div className="flex-1 grid grid-cols-3 gap-4">
                         <div>
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Nombre Completo</label>
                            <input className="w-full border-2 border-slate-50 p-2 rounded-xl text-sm font-bold bg-slate-50 focus:border-accent outline-none" placeholder="Nombre..." value={emp.name} onChange={e => {
                              const newList = [...employees]; newList[idx].name = e.target.value; setEmployees(newList);
                            }} />
                         </div>
                         <div>
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Cargo Desempeñado</label>
                            <input className="w-full border-2 border-slate-50 p-2 rounded-xl text-sm font-bold bg-slate-50 focus:border-accent outline-none" placeholder="Ej: Chef Ejecutivo" value={emp.position} onChange={e => {
                              const newList = [...employees]; newList[idx].position = e.target.value; setEmployees(newList);
                            }} />
                         </div>
                         <div>
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Rol del Sistema</label>
                            <select className="w-full border-2 border-slate-50 p-2 rounded-xl text-sm font-black bg-slate-50 focus:border-accent outline-none" value={emp.role} onChange={e => {
                              const newList = [...employees]; newList[idx].role = e.target.value as Role; setEmployees(newList);
                            }}>
                              {Object.values(Role).map(r => <option key={r} value={r}>{getRoleLabel(r)}</option>)}
                            </select>
                         </div>
                      </div>
                      <button onClick={() => setEmployees(employees.filter(e => e.id !== emp.id))} className="text-red-400 hover:text-red-600 transition-colors">✕</button>
                   </div>
                 ))}
               </div>
               <button onClick={saveEmployees} className="bg-primary text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Guardar Listado</button>
            </div>
          )}

          {activeTab === 'shifts' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b-4 border-slate-100 pb-3 mb-6">
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Horarios y Turnos</h3>
                <button onClick={addShift} className="bg-success text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg hover:bg-green-600 transition-all">+ Nuevo Turno</button>
              </div>
              <div className="space-y-4">
                {shifts.map((s, idx) => (
                  <div key={s.id} className="grid grid-cols-4 gap-6 items-end p-5 border-2 border-slate-50 rounded-2xl bg-slate-50 shadow-inner">
                     <div className="col-span-1">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Nombre del Turno</label>
                        <input className="w-full border-2 border-white p-2.5 rounded-xl text-sm font-bold bg-white focus:border-accent outline-none" value={s.name} onChange={e => {
                           const nl = [...shifts]; nl[idx].name = e.target.value; setShifts(nl);
                        }} />
                     </div>
                     <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Hora Entrada</label>
                        <input type="time" className="w-full border-2 border-white p-2.5 rounded-xl text-sm font-black bg-white focus:border-accent outline-none" value={s.startTime} onChange={e => {
                           const nl = [...shifts]; nl[idx].startTime = e.target.value; setShifts(nl);
                        }} />
                     </div>
                     <div>
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Hora Salida</label>
                        <input type="time" className="w-full border-2 border-white p-2.5 rounded-xl text-sm font-black bg-white focus:border-accent outline-none" value={s.endTime} onChange={e => {
                           const nl = [...shifts]; nl[idx].endTime = e.target.value; setShifts(nl);
                        }} />
                     </div>
                     <select className="border-2 border-white p-2.5 rounded-xl text-xs font-black bg-white mb-0.5" value={s.type} onChange={e => {
                         const nl = [...shifts]; nl[idx].type = e.target.value as any; setShifts(nl);
                     }}>
                        <option value="LABOR">OPERATIVO GENERAL</option>
                        <option value="CASHIER">VENTAS / CAJA</option>
                     </select>
                  </div>
                ))}
              </div>
              <button onClick={saveShifts} className="bg-primary text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Guardar Turnos</button>
            </div>
          )}

          {activeTab === 'taxes' && (
            <div className="space-y-8">
               <h3 className="text-xl font-black text-slate-800 border-b-4 border-slate-100 pb-3 mb-6 uppercase tracking-tight">Impuestos y Cargos de Ley</h3>
               <div className="grid grid-cols-1 gap-6">
                 {taxes.map((tax, idx) => (
                   <div key={tax.id} className="flex items-center justify-between p-8 border-2 border-slate-100 rounded-3xl bg-white shadow-lg border-l-8 border-l-accent">
                      <div className="flex-1">
                         <input className="text-2xl font-black bg-transparent outline-none mb-1 text-slate-800 uppercase tracking-tighter" value={tax.name} onChange={e => {
                           const nl = [...taxes]; nl[idx].name = e.target.value; setTaxes(nl);
                         }} />
                         <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Este cargo se calcula sobre el subtotal neto en cada ticket.</p>
                      </div>
                      <div className="flex items-center space-x-10">
                         <div className="text-right">
                            <label className="block text-[9px] uppercase font-black text-slate-400 mb-2 tracking-widest">Tasa (%)</label>
                            <div className="flex items-center border-4 border-slate-50 rounded-2xl p-3 bg-slate-50">
                               <input type="number" className="w-16 bg-transparent font-black text-3xl text-center text-slate-800" value={tax.percentage} onChange={e => {
                                 const nl = [...taxes]; nl[idx].percentage = Number(e.target.value); setTaxes(nl);
                               }} />
                               <span className="text-2xl font-black text-slate-300">%</span>
                            </div>
                         </div>
                         <div className="flex flex-col items-center">
                            <label className="text-[9px] uppercase font-black text-slate-400 mb-2 tracking-widest">Estado</label>
                            <div className="relative inline-block w-12 h-6 align-middle select-none transition duration-200 ease-in">
                               <input type="checkbox" checked={tax.enabled} onChange={e => {
                                 const nl = [...taxes]; nl[idx].enabled = e.target.checked; setTaxes(nl);
                               }} className="w-6 h-6 rounded-lg accent-success cursor-pointer" />
                            </div>
                         </div>
                      </div>
                   </div>
                 ))}
               </div>
               <button onClick={saveTaxes} className="bg-primary text-white px-12 py-5 rounded-2xl font-black shadow-2xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Guardar Configuración Fiscal</button>
            </div>
          )}

          {activeTab === 'sequences' && (
            <div className="space-y-6">
               <h3 className="text-xl font-black text-slate-800 border-b-4 border-slate-100 pb-3 mb-6 uppercase tracking-tight">Secuencias de Documentos</h3>
               <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Configura los prefijos y folios de control interno.</p>
               <div className="grid grid-cols-1 gap-4">
                 {sequences.map((seq, idx) => (
                   <div key={seq.type} className="p-6 border-2 border-slate-50 rounded-2xl flex items-center justify-between bg-white shadow-sm hover:border-slate-200 transition-all">
                      <div className="font-black text-slate-800 uppercase tracking-[0.2em] text-sm">
                        {seq.type === 'ORDER' ? 'Comandas' : seq.type === 'INVOICE' ? 'Facturas' : 'Recibos'}
                      </div>
                      <div className="flex items-center space-x-8">
                         <div>
                           <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Prefijo</label>
                           <input className="w-24 border-2 border-slate-50 p-2.5 rounded-xl font-black text-center uppercase bg-slate-50 focus:border-accent outline-none" value={seq.prefix} onChange={e => {
                             const nl = [...sequences]; nl[idx].prefix = e.target.value; setSequences(nl);
                           }} />
                         </div>
                         <div>
                           <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Siguiente No.</label>
                           <input type="number" className="w-32 border-2 border-slate-50 p-2.5 rounded-xl font-black text-center bg-slate-50 focus:border-accent outline-none" value={seq.currentNumber} onChange={e => {
                             const nl = [...sequences]; nl[idx].currentNumber = Number(e.target.value); setSequences(nl);
                           }} />
                         </div>
                      </div>
                   </div>
                 ))}
               </div>
               <button onClick={saveSequences} className="bg-primary text-white px-10 py-4 rounded-2xl font-black shadow-xl hover:bg-slate-800 transition-all uppercase tracking-widest text-xs">Actualizar Folios</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
