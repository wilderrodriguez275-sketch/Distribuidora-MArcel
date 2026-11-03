import React, { useState, useEffect, useMemo } from 'react';
import { Search, ChevronsUpDown, SlidersHorizontal, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { PackagingType } from '../data/catalogData';
import { BrandAccordion } from './BrandAccordion';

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

  const toggleSingleBrand = (brandName: string) => {
    setExpandedBrands((prev) => ({
      ...prev,
      [brandName]: !prev[brandName],
    }));
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Step 1: Category Selector Bar (General Level) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#374151]">
              Explorar por Categorías
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5563]">
              1. Elige la categoría · 2. Toca la marca · 3. Selecciona el tamaño
            </p>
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
                    : 'bg-gray-100 text-[#374151] hover:bg-gray-200/80'
                }`}
              >
                {cat.nombre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Filter & Ordering Toolbar (Packaging Type + Volume Sort) */}
      <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200/80 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search within category */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={localFilterText}
              onChange={(e) => setLocalFilterText(e.target.value)}
              placeholder={`Filtrar en ${selectedCategory} (ej. 330ml, Retornable, Sin Azúcar)...`}
              className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-white border border-gray-200 focus:border-[#10B981] rounded-xl text-xs sm:text-sm text-[#374151] placeholder:text-gray-400 focus:outline-none"
            />
            {localFilterText && (
              <button
                type="button"
                onClick={() => setLocalFilterText('')}
                className="min-w-[36px] min-h-[36px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#4B5563]"
                aria-label="Limpiar filtro"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort by Volume / Price + Expand All button */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-[#4B5563] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'volumen-desc' | 'volumen-asc' | 'precio-asc'
                  )
                }
                aria-label="Ordenar presentaciones por"
                className="min-h-[40px] bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#374151] focus:outline-none focus:border-[#10B981] cursor-pointer"
              >
                <option value="volumen-desc">Tamaño: Mayor a menor (L → ml)</option>
                <option value="volumen-asc">Tamaño: Menor a mayor (ml → L)</option>
                <option value="precio-asc">Precio: Menor a mayor</option>
              </select>
            </div>

            <button
              type="button"
              onClick={toggleAllBrands}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-gray-200 hover:border-[#10B981] text-xs font-semibold text-[#374151] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ChevronsUpDown className="w-3.5 h-3.5 text-[#059669]" />
              <span>{allExpanded ? 'Contraer marcas' : 'Desplegar todas'}</span>
            </button>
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
                    ? 'bg-[#374151] text-white'
                    : 'bg-white text-[#4B5563] border border-gray-200 hover:text-[#374151]'
                }`}
              >
                {pack === 'Todos' ? 'Todos los envases' : pack}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: Brand Accordions -> Presentations */}
      {activeBrands.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-8 text-center bg-gray-50/40">
          <p className="text-base font-semibold text-[#374151]">
            No hay presentaciones que coincidan con este filtro
          </p>
          <p className="text-xs text-[#4B5563] mt-1">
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
      ) : (
        <div className="space-y-3.5">
          {activeBrands.map((marca) => (
            <BrandAccordion
              key={`${selectedCategory}-${marca.nombre}`}
              brandName={marca.nombre}
              products={marca.productos}
              isExpanded={
                !!expandedBrands[marca.nombre] || localFilterText.trim() !== ''
              }
              onToggle={() => toggleSingleBrand(marca.nombre)}
              sortBy={sortBy}
            />
          ))}
        </div>
      )}
    </div>
  );
};
