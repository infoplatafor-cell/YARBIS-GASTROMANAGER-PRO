
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Waiter } from './pages/Waiter';
import { Kitchen } from './pages/Kitchen';
import { Inventory } from './pages/Inventory';
import { Cashier } from './pages/Cashier';
import { Clients } from './pages/Clients';
import { Delivery } from './pages/Delivery';
import { Configuration } from './pages/Configuration';
import { db } from './services/mockDb';

const Toaster: React.FC = () => {
  const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);

  useEffect(() => {
    const unsubscribe = db.onNotification((text) => {
      const id = Date.now();
      setMessages((prev) => [...prev, { id, text }]);
      setTimeout(() => {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      }, 5000);
    });
    return unsubscribe;
  }, []);

  if (messages.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col space-y-2 pointer-events-none">
      {messages.map((m) => (
        <div
          key={m.id}
          className="bg-primary text-white px-6 py-3 rounded-2xl shadow-2xl border-2 border-accent animate-bounce-short pointer-events-auto font-black uppercase text-[10px] tracking-widest"
        >
          {m.text}
        </div>
      ))}
    </div>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 overflow-auto relative">
        <Toaster />
        <div className="min-w-full">
          {children}
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/waiter" replace />} />
          <Route path="/waiter" element={<Waiter />} />
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/cashier" element={<Cashier />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/delivery" element={<Delivery />} />
          <Route path="/config" element={<Configuration />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
