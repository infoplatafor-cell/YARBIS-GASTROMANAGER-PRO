
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { db } from '../services/mockDb';
import { BusinessInfo, Role } from '../types';

const MENU_ITEMS = [
  { label: 'Camarero / Mesas', path: '/waiter', icon: '🍽️', roles: [Role.ADMIN, Role.WAITER] },
  { label: 'Cocina Monitor', path: '/kitchen', icon: '👨‍🍳', roles: [Role.ADMIN, Role.KITCHEN] },
  { label: 'Caja / Cobros', path: '/cashier', icon: '💰', roles: [Role.ADMIN, Role.CASHIER] },
  { label: 'Inventario / Menú', path: '/inventory', icon: '📋', roles: [Role.ADMIN, Role.KITCHEN, Role.CASHIER] },
  { label: 'Delivery / Rutas', path: '/delivery', icon: '🛵', roles: [Role.ADMIN, Role.CASHIER, Role.MESSENGER] },
  { label: 'Clientes', path: '/clients', icon: '👥', roles: [Role.ADMIN, Role.WAITER, Role.CASHIER] },
  { label: 'Configuración', path: '/config', icon: '⚙️', roles: [Role.ADMIN] },
];

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [currentRole, setCurrentRole] = useState<Role>(Role.ADMIN);
  const [isRoleSelectorOpen, setIsRoleSelectorOpen] = useState(false);

  useEffect(() => {
    const loadBusiness = async () => {
      setBusiness(await db.getBusinessInfo());
    };
    loadBusiness();

    // Escuchar actualizaciones de configuración
    const handleUpdate = () => loadBusiness();
    window.addEventListener('businessInfoUpdated', handleUpdate);
    return () => window.removeEventListener('businessInfoUpdated', handleUpdate);
  }, []);

  const filteredItems = MENU_ITEMS.filter(item => item.roles.includes(currentRole));

  return (
    <div className="w-64 bg-primary text-white flex flex-col h-screen fixed left-0 top-0 overflow-y-auto z-50">
      <div className="p-6">
        <div className="flex flex-col items-center mb-6">
           <div className="w-20 h-20 bg-white/10 rounded-2xl mb-4 overflow-hidden border border-white/20 flex items-center justify-center">
             {business?.logoUrl ? (
               <img src={business.logoUrl} alt="Logo" className="w-full h-full object-contain" />
             ) : (
               <span className="text-3xl">🏢</span>
             )}
           </div>
           <h1 className="text-xl font-black text-accent text-center tracking-tighter uppercase leading-tight">
             {business?.name || 'GastroManager'}
           </h1>
           <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Restaurante & Bar</p>
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        {filteredItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname.startsWith(item.path)
                ? 'bg-accent text-white shadow-lg shadow-accent/20'
                : 'text-slate-300 hover:bg-secondary'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-bold text-sm">{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="p-6 border-t border-slate-800 relative">
        <button 
          onClick={() => setIsRoleSelectorOpen(!isRoleSelectorOpen)}
          className="w-full text-left group focus:outline-none"
        >
          <div className="text-[10px] text-slate-500 uppercase font-black tracking-widest group-hover:text-slate-400 transition-colors">
            Rol Usuario:
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-accent font-bold text-sm">{currentRole}</span>
            <span className={`text-slate-500 transition-transform duration-200 ${isRoleSelectorOpen ? 'rotate-180' : ''}`}>▼</span>
          </div>
        </button>

        {isRoleSelectorOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsRoleSelectorOpen(false)}
            />
            <div className="absolute bottom-full left-0 w-full mb-2 bg-slate-800 border border-slate-700 rounded-lg shadow-xl overflow-hidden z-50 animate-fadeInUp">
              {Object.values(Role).map((role) => (
                <button
                  key={role}
                  className={`w-full text-left px-6 py-3 text-xs font-bold uppercase tracking-wider hover:bg-slate-700 transition-colors ${
                    currentRole === role ? 'text-accent bg-slate-700/50' : 'text-slate-400'
                  }`}
                  onClick={() => {
                    setCurrentRole(role);
                    setIsRoleSelectorOpen(false);
                  }}
                >
                  {role}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
