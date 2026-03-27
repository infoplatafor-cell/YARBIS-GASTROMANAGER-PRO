
import React, { useState, useEffect } from 'react';
import { db } from '../services/mockDb';
import { Ingredient, Product, RecipeItem, TaxConfig } from '../types';

export const Inventory: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ingredients' | 'products'>('ingredients');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [availableTaxes, setAvailableTaxes] = useState<TaxConfig[]>([]);
  
  const [newIng, setNewIng] = useState<Partial<Ingredient>>({});
  const [newProd, setNewProd] = useState<Partial<Product>>({ 
    recipe: [], 
    marginPercent: 100, 
    productionCost: 0, 
    extraCost: 0,
    appliedTaxIds: [] 
  });
  const [selectedRecipeIng, setSelectedRecipeIng] = useState('');
  const [recipeQty, setRecipeQty] = useState(0);

  // Preview state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIngredients(await db.getIngredients());
    setProducts(await db.getProducts());
    setAvailableTaxes(await db.getTaxes());
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProd({ ...newProd, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleTax = (taxId: string) => {
    const current = newProd.appliedTaxIds || [];
    if (current.includes(taxId)) {
      setNewProd({ ...newProd, appliedTaxIds: current.filter(id => id !== taxId) });
    } else {
      setNewProd({ ...newProd, appliedTaxIds: [...current, taxId] });
    }
  };

  const handleSaveIngredient = async () => {
    if (!newIng.name || !newIng.cost) return;
    const ing: Ingredient = {
      id: newIng.id || `i${Date.now()}`,
      name: newIng.name,
      unit: newIng.unit || 'unidad',
      cost: Number(newIng.cost),
      stock: Number(newIng.stock || 0)
    };
    await db.saveIngredient(ing);
    setNewIng({});
    loadData();
    db.notify('✅ Insumo guardado localmente.');
  };

  const addIngredientToRecipe = () => {
    if (!selectedRecipeIng || recipeQty <= 0) return;
    const currentRecipe = newProd.recipe || [];
    const updatedRecipe = [...currentRecipe, { ingredientId: selectedRecipeIng, quantity: recipeQty }];
    
    const baseCost = updatedRecipe.reduce((sum, item) => {
      const ing = ingredients.find(i => i.id === item.ingredientId);
      return sum + (ing ? ing.cost * item.quantity : 0);
    }, 0);

    setNewProd({ ...newProd, recipe: updatedRecipe, productionCost: baseCost });
    setSelectedRecipeIng('');
    setRecipeQty(0);
  };

  const handleSaveProduct = async () => {
    if (!newProd.name) return;
    
    const baseCost = newProd.productionCost || 0;
    const extra = Number(newProd.extraCost || 0);
    const totalCost = baseCost + extra;
    const margin = Number(newProd.marginPercent || 0);
    const price = totalCost * (1 + margin / 100);

    const prod: Product = {
      id: newProd.id || `p${Date.now()}`,
      name: newProd.name,
      category: newProd.category || 'General',
      description: newProd.description || '',
      recipe: newProd.recipe || [],
      productionCost: baseCost,
      extraCost: extra,
      marginPercent: margin,
      price: Math.ceil(price),
      isAvailable: true,
      imageUrl: newProd.imageUrl,
      appliedTaxIds: newProd.appliedTaxIds || []
    };

    await db.saveProduct(prod);
    setNewProd({ recipe: [], marginPercent: 100, productionCost: 0, extraCost: 0, appliedTaxIds: [] });
    loadData();
    db.notify('✅ Producto añadido al menú.');
  };

  return (
    <div className="p-6 space-y-6 overflow-auto">
      {/* Fullscreen Preview Modal */}
      {previewUrl && (
        <div 
          className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-xl flex items-center justify-center p-6 cursor-zoom-out animate-in fade-in duration-300"
          onClick={() => setPreviewUrl(null)}
        >
          <button className="absolute top-10 right-10 text-white bg-white/10 w-14 h-14 rounded-full flex items-center justify-center font-black text-2xl hover:bg-white/20 transition-all border border-white/20">✕</button>
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="max-w-full max-h-[85vh] rounded-[40px] shadow-[0_0_100px_rgba(0,0,0,0.5)] object-contain animate-in zoom-in-90 duration-300 border-8 border-white/5"
          />
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-white/10 backdrop-blur px-6 py-3 rounded-2xl text-white font-black uppercase text-xs tracking-widest border border-white/10">
            Vista Previa de Producto
          </div>
        </div>
      )}

      <div className="flex space-x-4 mb-6 sticky top-0 bg-gray-50 z-10 py-2">
        <button
          onClick={() => setActiveTab('ingredients')}
          className={`px-6 py-2 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${activeTab === 'ingredients' ? 'bg-primary text-white shadow-lg' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
        >
          Insumos / Almacén
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`px-6 py-2 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${activeTab === 'products' ? 'bg-primary text-white shadow-lg' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
        >
          Productos / Carta
        </button>
      </div>

      {activeTab === 'ingredients' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl shadow-sm lg:col-span-1 border border-slate-200">
            <h3 className="text-lg font-black uppercase tracking-tight mb-6">Nuevo Insumo</h3>
            <div className="space-y-4">
              <input type="text" placeholder="Nombre (ej. Queso Cheddar)" className="w-full border-2 border-slate-50 p-3 rounded-xl focus:border-accent outline-none font-bold bg-slate-50" value={newIng.name || ''} onChange={e => setNewIng({...newIng, name: e.target.value})} />
              <div className="flex space-x-2">
                <input type="text" placeholder="Unidad (kg, lt, un)" className="w-1/2 border-2 border-slate-50 p-3 rounded-xl focus:border-accent outline-none font-bold bg-slate-50" value={newIng.unit || ''} onChange={e => setNewIng({...newIng, unit: e.target.value})} />
                <input type="number" placeholder="Costo Unit." className="w-1/2 border-2 border-slate-50 p-3 rounded-xl focus:border-accent outline-none font-bold bg-slate-50" value={newIng.cost || ''} onChange={e => setNewIng({...newIng, cost: Number(e.target.value)})} />
              </div>
              <input type="number" placeholder="Stock Inicial" className="w-full border-2 border-slate-50 p-3 rounded-xl focus:border-accent outline-none font-bold bg-slate-50" value={newIng.stock || ''} onChange={e => setNewIng({...newIng, stock: Number(e.target.value)})} />
              <button onClick={handleSaveIngredient} className="w-full bg-success text-white py-4 rounded-xl hover:bg-green-600 font-black uppercase tracking-widest text-xs transition-colors shadow-lg shadow-success/20">Registrar en Almacén</button>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl shadow-sm lg:col-span-2 border border-slate-200">
            <h3 className="text-lg font-black uppercase tracking-tight mb-6">Stock Actual Local</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[500px]">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-black tracking-widest border-b">
                  <tr><th className="p-4">Descripción</th><th className="p-4">Unidad</th><th className="p-4">Costo</th><th className="p-4">Disponible</th></tr>
                </thead>
                <tbody>
                  {ingredients.map(ing => (
                    <tr key={ing.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-bold text-slate-800 uppercase">{ing.name}</td>
                      <td className="p-4 text-slate-400 font-bold">{ing.unit}</td>
                      <td className="p-4 font-mono font-bold text-slate-700">${ing.cost.toFixed(2)}</td>
                      <td className="p-4">
                        <span className={`font-black ${ing.stock < 5 ? 'text-danger' : 'text-success'}`}>{ing.stock}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 space-y-6">
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight border-b-4 border-slate-50 pb-4">Configurador de Plato</h3>
            
            <div className="flex items-center space-x-6 bg-slate-50 p-4 rounded-3xl">
               <div className="relative group w-36 h-36 flex-shrink-0">
                  <div className="w-full h-full rounded-2xl bg-white border-4 border-white shadow-xl overflow-hidden flex items-center justify-center text-5xl cursor-zoom-in" onClick={() => newProd.imageUrl && setPreviewUrl(newProd.imageUrl)}>
                    {newProd.imageUrl ? (
                      <img src={newProd.imageUrl} alt="Prod" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                    ) : (
                      '🍲'
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                       <span className="text-white text-3xl">🔍</span>
                    </div>
                  </div>
                  <label className="absolute -bottom-2 -right-2 bg-accent text-white w-10 h-10 rounded-full flex items-center justify-center cursor-pointer shadow-lg border-2 border-white">
                    <span className="text-lg">📸</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleProductImageUpload} />
                  </label>
               </div>
               <div className="flex-1 space-y-4">
                  <input type="text" placeholder="Nombre Comercial del Plato" className="w-full border-2 border-white p-3 rounded-xl focus:border-accent outline-none font-black text-lg bg-white shadow-sm" value={newProd.name || ''} onChange={e => setNewProd({...newProd, name: e.target.value})} />
                  <input type="text" placeholder="Categoría (ej. Entradas, Cocteles)" className="w-full border-2 border-white p-3 rounded-xl focus:border-accent outline-none text-xs font-black uppercase tracking-widest bg-white shadow-sm" value={newProd.category || ''} onChange={e => setNewProd({...newProd, category: e.target.value})} />
               </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
              <h4 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-[0.2em]">Impuestos Aplicables</h4>
              <div className="flex flex-wrap gap-2">
                {availableTaxes.map(tax => (
                  <button 
                    key={tax.id}
                    onClick={() => toggleTax(tax.id)}
                    className={`px-4 py-2 rounded-full text-[10px] font-black uppercase border-2 transition-all ${
                      newProd.appliedTaxIds?.includes(tax.id) 
                      ? 'bg-accent border-accent text-white shadow-lg shadow-accent/20' 
                      : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    {tax.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
              <h4 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-[0.2em]">Receta y Costo</h4>
              <div className="flex space-x-2 mb-4">
                <select className="border-2 border-white p-3 rounded-xl flex-1 text-xs font-bold outline-none focus:border-accent bg-white shadow-sm" value={selectedRecipeIng} onChange={e => setSelectedRecipeIng(e.target.value)}>
                  <option value="">Añadir Ingrediente...</option>
                  {ingredients.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                <input type="number" placeholder="Cant." className="w-20 border-2 border-white p-3 rounded-xl text-xs font-black focus:border-accent outline-none bg-white shadow-sm" value={recipeQty} onChange={e => setRecipeQty(Number(e.target.value))} />
                <button onClick={addIngredientToRecipe} className="bg-primary text-white px-5 rounded-xl font-black hover:bg-slate-800 transition-colors shadow-lg">＋</button>
              </div>
              <ul className="text-[11px] space-y-2 mb-4 max-h-32 overflow-y-auto pr-2">
                {newProd.recipe?.map((item, idx) => {
                  const ing = ingredients.find(i => i.id === item.ingredientId);
                  return <li key={idx} className="flex justify-between border-b border-white pb-2 text-slate-600 font-bold uppercase tracking-tight"><span>• {ing?.name} x {item.quantity}</span><span className="font-mono text-slate-900">${((ing?.cost || 0) * item.quantity).toFixed(2)}</span></li>
                })}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-6 items-center bg-slate-900 text-white p-8 rounded-3xl shadow-2xl">
               <div>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">Margen (%)</label>
                  <input type="number" className="w-full bg-slate-800 border-none p-4 rounded-xl font-black text-3xl outline-none text-accent" value={newProd.marginPercent} onChange={e => setNewProd({...newProd, marginPercent: Number(e.target.value)})} />
               </div>
               <div className="text-right">
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-2">PRECIO VENTA</div>
                  <div className="text-5xl font-black text-success tracking-tighter">
                    ${ (( (newProd.productionCost || 0) + (newProd.extraCost || 0) ) * (1 + (newProd.marginPercent || 0)/100)).toFixed(2) }
                  </div>
               </div>
            </div>
            <button onClick={handleSaveProduct} className="w-full bg-accent text-white py-5 rounded-2xl font-black hover:bg-blue-600 shadow-2xl uppercase tracking-[0.2em] transition-all active:scale-95 text-xs">Añadir a la Carta</button>
          </div>

          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col h-[750px]">
             <h3 className="text-xl font-black text-slate-800 mb-8 uppercase tracking-tight border-b-4 border-slate-50 pb-4">Menú Activo</h3>
             <div className="flex-1 overflow-y-auto pr-4 space-y-4 custom-scrollbar">
                {products.map(p => (
                  <div key={p.id} className="flex items-center space-x-4 p-4 border-2 border-slate-50 rounded-2xl hover:border-accent transition-all group bg-white shadow-sm">
                    <div 
                      className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 flex-shrink-0 shadow-inner cursor-zoom-in relative"
                      onClick={() => p.imageUrl && setPreviewUrl(p.imageUrl)}
                    >
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-3xl opacity-20 grayscale">🍱</div>
                      )}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                        <span className="text-white text-xl">🔍</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="font-black text-slate-800 uppercase text-sm tracking-tight">{p.name}</div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.category}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {p.appliedTaxIds.map(tid => {
                          const tax = availableTaxes.find(t => t.id === tid);
                          return tax ? <span key={tid} className="text-[8px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded uppercase font-black tracking-widest border">{tax.name}</span> : null;
                        })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-accent text-2xl tracking-tighter">${p.price.toFixed(2)}</div>
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </div>
      )}
    </div>
  );
};
