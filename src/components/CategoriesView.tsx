import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  ChevronsUpDown,
  SlidersHorizontal,
  X,
  List,
  Layers,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { PackagingType } from '../data/catalogData';
import { BrandAccordion } from './BrandAccordion';
import { VirtualizedList, VirtualizedProductList } from './VirtualizedList';

interface CategoriesViewProps {
  initialCategory?: string;
  initialBrand?: string;
}

const PACKAGING_FILTERS: ('Todos' | PackagingType)[] = [
  'Todos',
  'Lata',
  'PET',
  'Vidrio / Botella',
  'Cajita / Mini',
];

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  initialCategory,
  initialBrand,
}) => {
  const { catalogDb, products } = useCart();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialCategory || catalogDb.categorias[0]?.nombre || 'Cervezas'
  );
  const [packagingFilter, setPackagingFilter] = useState<'Todos' | PackagingType>('Todos');
  const [sortBy, setSortBy] = useState<'volumen-desc' | 'volumen-asc' | 'precio-asc'>('volumen-desc');
  const [localFilterText, setLocalFilterText] = useState('');
  const [expandedBrands, setExpandedBrands] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<'marcas' | 'lista'>('marcas');

  // Sync when navigating from HomeView with a specific category or brand
  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
    if (initialBrand) {
      setExpandedBrands((prev) => ({
        ...prev,
        [initialBrand]: true,
      }));
    } else {
      // Expand the first brand of the selected category by default for immediate utility
      const catObj = catalogDb.categorias.find(
        (c) => c.nombre === (initialCategory || selectedCategory)
      );
      if (catObj && catObj.marcas.length > 0) {
        setExpandedBrands({ [catObj.marcas[0].nombre]: true });
      }
    }
  }, [initialCategory, initialBrand, catalogDb]);

  const handleCategoryChange = (catName: string) => {
    setSelectedCategory(catName);
    setPackagingFilter('Todos');
    setLocalFilterText('');
    const catObj = catalogDb.categorias.find((c) => c.nombre === catName);
    if (catObj && catObj.marcas.length > 0) {
      setExpandedBrands({ [catObj.marcas[0].nombre]: true });
    }
  };

  // Group normalized products by brand for the active category
  const activeBrands = useMemo(() => {
    const catObj = catalogDb.categorias.find((c) => c.nombre === selectedCategory);
    if (!catObj) return [];

    const query = localFilterText.trim().toLowerCase();

    return catObj.marcas
      .map((marca) => {
        const brandProducts = products.filter(
          (p) =>
            p.categoria === selectedCategory &&
            p.marca === marca.nombre &&
            (packagingFilter === 'Todos' || p.tipoEmpaque === packagingFilter) &&
            (query === '' ||
              p.nombre.toLowerCase().includes(query) ||
              p.presentacion.toLowerCase().includes(query) ||
              p.marca.toLowerCase().includes(query))
        );
        return {
          nombre: marca.nombre,
          productos: brandProducts,
        };
      })
      .filter((m) => m.productos.length > 0);
  }, [catalogDb, products, selectedCategory, packagingFilter, localFilterText]);

  // Flat sorted products for continuous virtualized list mode
  const flatCategoryProducts = useMemo(() => {
    const all = activeBrands.flatMap((b) => b.productos);
    return [...all].sort((a, b) => {
      if (a.disponible !== b.disponible) {
        return a.disponible ? -1 : 1;
      }
      if (sortBy === 'volumen-desc') {
        return b.volumenMl - a.volumenMl;
      }
      if (sortBy === 'volumen-asc') {
        return a.volumenMl - b.volumenMl;
      }
      if (sortBy === 'precio-asc') {
        return (a.precio || 999999) - (b.precio || 999999);
      }
      return 0;
    });
  }, [activeBrands, sortBy]);

  const allExpanded =
    activeBrands.length > 0 &&
    activeBrands.every((b) => expandedBrands[b.nombre]);

  const toggleAllBrands = () => {
    if (allExpanded) {
      setExpandedBrands({});
    } else {
      const next: Record<string, boolean> = {};
      activeBrands.forEach((b) => {
        next[b.nombre] = true;
      });
      setExpandedBrands(next);
    }
  };

  const toggleSingleBrand = useCallback((brandName: string) => {
    setExpandedBrands((prev) => ({
      ...prev,
      [brandName]: !prev[brandName],
    }));
  }, []);

  const getBrandItemKey = useCallback(
    (marca: { nombre: string }) => `${selectedCategory}-${marca.nombre}`,
    [selectedCategory]
  );

  const renderBrandItem = useCallback(
    (marca: { nombre: string; productos: typeof products }) => (
      <div className="pb-3.5">
        <BrandAccordion
          brandName={marca.nombre}
          products={marca.productos}
          isExpanded={
            !!expandedBrands[marca.nombre] || localFilterText.trim() !== ''
          }
          onToggle={() => toggleSingleBrand(marca.nombre)}
          sortBy={sortBy}
        />
      </div>
    ),
    [expandedBrands, localFilterText, sortBy, toggleSingleBrand]
  );

  return (
    <div className="space-y-5 pb-8">
      {/* Step 1: Category Selector Bar (General Level) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#374151] dark:text-slate-100">
              Explorar por Categorías
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-400">
              1. Elige la categoría · 2. Toca la marca · 3. Selecciona el tamaño ({flatCategoryProducts.length} presentaciones)
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('marcas')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'marcas'
                  ? 'bg-white dark:bg-slate-900 text-[#059669] dark:text-[#10B981] shadow-2xs'
                  : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Por marcas</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('lista')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === 'lista'
                  ? 'bg-white dark:bg-slate-900 text-[#059669] dark:text-[#10B981] shadow-2xs'
                  : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Lista continua</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {catalogDb.categorias.map((cat) => {
            const isSelected = cat.nombre === selectedCategory;
            return (
              <button
                key={cat.nombre}
                type="button"
                onClick={() => handleCategoryChange(cat.nombre)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#10B981] text-white shadow-xs'
                    : 'bg-gray-100 dark:bg-slate-800 text-[#374151] dark:text-slate-200 hover:bg-gray-200/80 dark:hover:bg-slate-700'
                }`}
              >
                {cat.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Filter & Ordering Toolbar (Packaging Type + Volume Sort) */}
      <div className="bg-gray-50 dark:bg-slate-900 p-3.5 rounded-2xl border border-gray-200/80 dark:border-slate-800 space-y-3 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search within category */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4B5563] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localFilterText}
              onChange={(e) => setLocalFilterText(e.target.value)}
              placeholder={`Filtrar en ${selectedCategory} (ej. 330ml, Retornable, Sin Azúcar)...`}
              className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 focus:border-[#10B981] rounded-xl text-xs sm:text-sm text-[#374151] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none"
            />
            {localFilterText && (
              <button
                type="button"
                onClick={() => setLocalFilterText('')}
                className="min-w-[36px] min-h-[36px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#4B5563] dark:text-slate-400"
                aria-label="Limpiar filtro"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort by Volume / Price + Expand All button */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-[#4B5563] dark:text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'volumen-desc' | 'volumen-asc' | 'precio-asc'
                  )
                }
                aria-label="Ordenar presentaciones por"
                className="min-h-[40px] bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#374151] dark:text-slate-100 focus:outline-none focus:border-[#10B981] cursor-pointer"
              >
                <option value="volumen-desc">Tamaño: Mayor a menor (L → ml)</option>
                <option value="volumen-asc">Tamaño: Menor a mayor (ml → L)</option>
                <option value="precio-asc">Precio: Menor a mayor</option>
              </select>
            </div>

            {viewMode === 'marcas' && (
              <button
                type="button"
                onClick={toggleAllBrands}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 hover:border-[#10B981] text-xs font-semibold text-[#374151] dark:text-slate-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                <span>{allExpanded ? 'Contraer marcas' : 'Desplegar todas'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Packaging Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {PACKAGING_FILTERS.map((pack) => {
            const active = packagingFilter === pack;
            return (
              <button
                key={pack}
                type="button"
                onClick={() => setPackagingFilter(pack)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#374151] dark:bg-[#10B981] text-white'
                    : 'bg-white dark:bg-slate-800 text-[#4B5563] dark:text-slate-300 border border-gray-200 dark:border-slate-700 hover:text-[#374151] dark:hover:text-white'
                }`}
              >
                {pack === 'Todos' ? 'Todos los envases' : pack}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: Virtualized (Windowed) Brand Accordions or Continuous Product List */}
      {activeBrands.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 p-8 text-center bg-gray-50/40 dark:bg-slate-900/50">
          <p className="text-base font-semibold text-[#374151] dark:text-slate-100">
            No hay presentaciones que coincidan con este filtro
          </p>
          <p className="text-xs text-[#4B5563] dark:text-slate-400 mt-1">
            Prueba seleccionando "Todos los envases" o borrando el texto de búsqueda.
          </p>
          <button
            type="button"
            onClick={() => {
              setPackagingFilter('Todos');
              setLocalFilterText('');
            }}
            className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[#10B981] text-white text-xs font-bold cursor-pointer"
          >
            Restablecer filtros
          </button>
        </div>
      ) : viewMode === 'marcas' ? (
        <VirtualizedList
          items={activeBrands}
          getItemKey={getBrandItemKey}
          renderItem={renderBrandItem}
          estimatedItemHeight={140}
          overscan={4}
        />
      ) : (
        <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <VirtualizedProductList
            products={flatCategoryProducts}
            showBrandAndCategory
            estimatedItemHeight={98}
            overscan={5}
            className="divide-y divide-gray-100 dark:divide-slate-800"
          />
        </div>
      )}
    </div>
  );
};
