import React from 'react';
import { Table } from '../types';

interface TableCardProps {
  table: Table;
  onClick: (table: Table) => void;
  onEdit: (table: Table) => void;
}

export const TableCard: React.FC<TableCardProps> = ({ table, onClick, onEdit }) => {
  return (
    <div 
      onClick={() => onClick(table)}
      className={`
        group relative h-40 rounded-3xl flex flex-col items-center justify-center cursor-pointer shadow-xl border-4 transition-all hover:-translate-y-2 active:scale-95
        ${table.status === 'FREE' ? 'bg-white border-slate-50' : 'bg-red-50 border-red-200'}
      `}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button 
          onClick={(e) => { e.stopPropagation(); onEdit(table); }}
          className="w-8 h-8 bg-white/90 rounded-full hover:bg-accent hover:text-white transition-colors flex items-center justify-center shadow-sm text-sm"
        >
          ✏️
        </button>
      </div>
      <div className={`text-4xl mb-2 ${table.status === 'OCCUPIED' ? 'animate-pulse' : ''}`}>
        {table.status === 'OCCUPIED' ? '🍽️' : '🪑'}
      </div>
      <span className="font-black text-slate-800 uppercase text-xs tracking-tighter">{table.name}</span>
      <span className="text-[9px] uppercase font-black text-slate-400 mt-1 tracking-widest">{table.location}</span>
      {table.status === 'OCCUPIED' && (
        <div className="mt-3 bg-red-500 text-white text-[9px] px-3 py-1 rounded-full font-black uppercase tracking-widest">Ocupada</div>
      )}
    </div>
  );
};
