import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  X,
  Building2,
  Home,
  ChevronRight,
  Beer,
  CupSoda,
  Droplets,
  Wine,
  Zap,
  Sparkles,
  LayoutGrid,
  ArrowUpDown,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { RecommendedProducts } from './RecommendedProducts';
import { VirtualizedProductList } from './VirtualizedList';

export type SearchSortOption = 'recientes' | 'precio-asc' | 'precio-desc';

const SEARCH_SORT_LABELS: Record<SearchSortOption, string> = {
  'precio-asc': 'Precio más bajo',
  'precio-desc': 'Precio más alto',
  recientes: 'Más recientes',
};

const SEARCH_SORT_ORDER: SearchSortOption[] = [
  'recientes',
  'precio-asc',
  'precio-desc',
];

const HIGH_ROTATION_LIMIT = 5;
const ROTATION_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes

interface HomeViewProps {
  onSelectCategory: (categoryName: string, brandName?: string) => void;
}

const CATEGORY_META: Record<
  string,
  {
    icon: React.FC<{ className?: string }>;
    subtitle: string;
  }
> = {
  Cervezas: {
    icon: Beer,
    subtitle: 'Poker, Águila, Club Colombia, Corona, Heineken, Stella y Refajos',
  },
  Gaseosas: {
    icon: CupSoda,
    subtitle: 'Coca-Cola, Postobón, Pepsi, Sprite, Quatro, Kola Román y Big Cola',
  },
  'Aguas y Sodas': {
    icon: Droplets,
    subtitle: 'Brisa, Cristal, Cielo, Manantial, Aguas Saborizadas, Bretaña y Hatsu',
  },
  Maltas: {
    icon: Beer,
    subtitle: 'Malta Mini Tapa Roja, Mini GO, PET, Litro, Familiar, Lata y Vidrio',
  },
  'Jugos y Refrescos': {
    icon: CupSoda,
    subtitle: 'Jugo del Valle, Jugo Hit, Néctar Pulp, Cifrut, Nutiva y Saviloe',
  },
  'Hidratantes y Energizantes': {
    icon: Zap,
    subtitle: 'Gatorade, Powerade, Sporade, Suero Electrolit, Hidrálay y Monster',
  },
  'Licores y Cócteles': {
    icon: Wine,
    subtitle: 'Smirnoff Ice, Smirnoff Lulo, Like Verde, Cuates y JP Chenet Rosa',
  },
};

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function matchesProductQuery(
  p: {
    nombre: string;
    presentacion: string;
    marca: string;
    categoria: string;
    subcategoria: string;
    codigoId?: number;
  },
  rawQuery: string
): boolean {
  const raw = rawQuery.trim().replace(/^#/, '');
  if (!raw) return true;

  if (p.codigoId !== undefined && String(p.codigoId) === raw) {
    return true;
  }

  const normalizedQuery = normalizeSearchText(raw);
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const normalizedName = normalizeSearchText(p.nombre);
  const normalizedFull = normalizeSearchText(
    `${p.nombre} ${p.presentacion} ${p.marca} ${p.categoria} ${p.subcategoria}`
  );

  return (
    normalizedName.includes(normalizedQuery) ||
    tokens.every((token) => normalizedFull.includes(token))
  );
}

export const HomeView: React.FC<HomeViewProps> = ({ onSelectCategory }) => {
  const {
    catalogDb,
    products,
    customerMode,
    setCustomerMode,
    dailyRotationSession,
  } = useCart();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('Todas');
  const [searchSortBy, setSearchSortBy] = useState<SearchSortOption>('recientes');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsedRotationMs = Math.max(
    0,
    nowMs - dailyRotationSession.sessionStartedAtMs
  );
  const tenMinuteSlot = Math.floor(elapsedRotationMs / ROTATION_INTERVAL_MS);
  const remainingRotationMs =
    ROTATION_INTERVAL_MS - (elapsedRotationMs % ROTATION_INTERVAL_MS);
  const remainingRotationMin = Math.floor(remainingRotationMs / 60000);
  const remainingRotationSec = Math.floor((remainingRotationMs % 60000) / 1000);

  const isFiltering =
    searchQuery.trim() !== '' || selectedCategoryFilter !== 'Todas';

  const handleCycleSort = () => {
    setSearchSortBy((prev) => {
      const currentIndex = SEARCH_SORT_ORDER.indexOf(prev);
      const nextIndex = (currentIndex + 1) % SEARCH_SORT_ORDER.length;
      return SEARCH_SORT_ORDER[nextIndex];
    });
  };

  // Count how many products match the current search query per category
  const categoryMatchCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: 0 };
    for (const cat of catalogDb.categorias) {
      counts[cat.nombre] = 0;
    }

    for (const p of products) {
      if (matchesProductQuery(p, searchQuery)) {
        counts.Todas = (counts.Todas || 0) + 1;
        counts[p.categoria] = (counts[p.categoria] || 0) + 1;
      }
    }

    return counts;
  }, [products, catalogDb.categorias, searchQuery]);

  // Instant product name + category chip filtering + sorting
  const searchResults = useMemo(() => {
    if (!isFiltering) return [];

    const indexMap = new Map<string, number>();
    products.forEach((p, idx) => {
      indexMap.set(p.id, idx);
    });

    const matched = products.filter((p) => {
      if (
        selectedCategoryFilter !== 'Todas' &&
        p.categoria !== selectedCategoryFilter
      ) {
        return false;
      }
      return matchesProductQuery(p, searchQuery);
    });

    return [...matched].sort((a, b) => {
      if (searchSortBy === 'precio-asc') {
        const priceA =
          a.precio !== null && a.precio !== undefined
            ? a.precio
            : Number.MAX_SAFE_INTEGER;
        const priceB =
          b.precio !== null && b.precio !== undefined
            ? b.precio
            : Number.MAX_SAFE_INTEGER;
        if (priceA !== priceB) return priceA - priceB;
      } else if (searchSortBy === 'precio-desc') {
        const priceA =
          a.precio !== null && a.precio !== undefined ? a.precio : -1;
        const priceB =
          b.precio !== null && b.precio !== undefined ? b.precio : -1;
        if (priceA !== priceB) return priceB - priceA;
      } else {
        // 'recientes': sort by most recently added items in catalog (descending index / codigoId)
        const idxA = indexMap.get(a.id) ?? a.codigoId ?? 0;
        const idxB = indexMap.get(b.id) ?? b.codigoId ?? 0;
        if (idxA !== idxB) return idxB - idxA;
      }

      return a.nombre.localeCompare(b.nombre, 'es');
    });
  }, [products, searchQuery, selectedCategoryFilter, isFiltering, searchSortBy]);

  // Featured products for quick replenishment: strictly limited to 5 products,
  // rotating every 10 minutes and on each new login session in the day
  const featuredProducts = useMemo(() => {
    const featuredPool = products.filter((p) => p.destacado && p.disponible);
    const basePool =
      featuredPool.length >= HIGH_ROTATION_LIMIT
        ? featuredPool
        : products.filter((p) => p.disponible);

    if (basePool.length === 0) return [];

    const daySeed = dailyRotationSession.dateKey
      .split('')
      .reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 1), 0);

    const totalBatches = Math.max(
      1,
      Math.ceil(basePool.length / HIGH_ROTATION_LIMIT)
    );
    const activeBatchIndex =
      (daySeed +
        Math.max(0, dailyRotationSession.sessionCount - 1) +
        tenMinuteSlot) %
      totalBatches;

    const startOffset =
      (activeBatchIndex * HIGH_ROTATION_LIMIT) % basePool.length;
    const selectedFive: typeof basePool = [];

    for (let i = 0; i < Math.min(HIGH_ROTATION_LIMIT, basePool.length); i++) {
      selectedFive.push(basePool[(startOffset + i) % basePool.length]);
    }

    return selectedFive;
  }, [
    products,
    dailyRotationSession.dateKey,
    dailyRotationSession.sessionCount,
    tenMinuteSlot,
  ]);

  const highlightedBrands = ['Poker', 'Coca-Cola', 'Águila', 'Club Colombia'];

  const handleClearSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  };

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategoryFilter('Todas');
    setSearchSortBy('recientes');
  };

  const renderSortIcon = (option: SearchSortOption) => {
    if (option === 'precio-asc') {
      return <ArrowUpNarrowWide className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />;
    }
    if (option === 'precio-desc') {
      return <ArrowDownWideNarrow className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />;
    }
    return <Clock className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Customer Channel Switcher (B2B / B2C) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 dark:bg-slate-900 p-3.5 rounded-2xl border border-gray-200/80 dark:border-slate-800 transition-colors">
        <div className="flex items-center gap-1 p-1 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setCustomerMode('B2B')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              customerMode === 'B2B'
                ? 'bg-[#10B981] text-white shadow-xs'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Modo Negocio (B2B)</span>
          </button>
          <button
            type="button"
            onClick={() => setCustomerMode('B2C')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              customerMode === 'B2C'
                ? 'bg-[#10B981] text-white shadow-xs'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Modo Hogar (B2C)</span>
          </button>
        </div>

        <p className="text-xs font-medium text-[#4B5563] dark:text-slate-400 px-1">
          {customerMode === 'B2B'
            ? 'Precios de distribuidor por paca y canasta para tu negocio'
            : 'Pide tus bebidas favoritas directo a la puerta de tu hogar'}
        </p>
      </div>

      {/* Instant Product Search Bar + Sort Button + Category Filter Chips */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className={`w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                searchQuery.trim()
                  ? 'text-[#059669] dark:text-[#10B981]'
                  : 'text-[#4B5563] dark:text-slate-400'
              }`}
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  handleClearSearch();
                }
              }}
              aria-label="Buscar productos por nombre"
              placeholder={
                selectedCategoryFilter === 'Todas'
                  ? 'Buscar producto por nombre al instante (ej. Poker, Águila, Coca-Cola, Malta, Brisa)...'
                  : `Buscar por nombre dentro de ${selectedCategoryFilter}...`
              }
              className="w-full min-h-[52px] pl-12 pr-36 py-3 bg-white dark:bg-slate-900 border-2 border-gray-200 dark:border-slate-800 focus:border-[#10B981] dark:focus:border-[#10B981] rounded-2xl text-sm sm:text-base text-[#374151] dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none transition-colors shadow-2xs"
            />

            {(searchQuery.trim() !== '' || selectedCategoryFilter !== 'Todas') && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-lg bg-[#10B981]/10 dark:bg-[#10B981]/20 text-[#059669] dark:text-emerald-300 text-xs font-bold font-mono-tabular">
                  {searchResults.length} prod.
                </span>
                {searchQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="min-w-[38px] min-h-[38px] rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 flex items-center justify-center text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200 transition-colors cursor-pointer"
                    aria-label="Limpiar búsqueda"
                    title="Limpiar texto de búsqueda (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sort Toggle Button next to Search Bar */}
          <button
            type="button"
            onClick={handleCycleSort}
            title="Alternar ordenamiento entre Precio más bajo, Precio más alto y Más recientes"
            aria-label={`Ordenar resultados por: ${SEARCH_SORT_LABELS[searchSortBy]}. Toca para cambiar`}
            className="min-h-[52px] px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800/90 border-2 border-gray-200 dark:border-slate-800 hover:border-[#10B981]/60 dark:hover:border-[#10B981]/60 text-[#374151] dark:text-slate-100 flex items-center justify-between sm:justify-center gap-2.5 transition-all cursor-pointer shrink-0 shadow-2xs"
          >
            <div className="flex items-center gap-2">
              {renderSortIcon(searchSortBy)}
              <div className="text-left">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#4B5563] dark:text-slate-400 leading-none">
                  Ordenar por
                </span>
                <span className="block text-xs sm:text-sm font-bold text-[#374151] dark:text-slate-100 mt-0.5 whitespace-nowrap">
                  {SEARCH_SORT_LABELS[searchSortBy]}
                </span>
              </div>
            </div>
            <ArrowUpDown className="w-4 h-4 text-gray-400 dark:text-slate-500 shrink-0" />
          </button>
        </div>

        {/* Category Filter Chips Selector */}
        <div
          role="tablist"
          aria-label="Filtrar productos por categoría"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategoryFilter === 'Todas'}
            onClick={() => setSelectedCategoryFilter('Todas')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
              selectedCategoryFilter === 'Todas'
                ? 'bg-[#10B981] text-white border-[#10B981] shadow-xs'
                : 'bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 text-[#374151] dark:text-slate-200 border-gray-200 dark:border-slate-800'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>Todas</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold font-mono-tabular ${
                selectedCategoryFilter === 'Todas'
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-[#4B5563] dark:text-slate-400'
              }`}
            >
              {categoryMatchCounts.Todas ?? products.length}
            </span>
          </button>

          {catalogDb.categorias.map((cat) => {
            const meta = CATEGORY_META[cat.nombre] || {
              icon: CupSoda,
              subtitle: '',
            };
            const IconComponent = meta.icon;
            const isSelected = selectedCategoryFilter === cat.nombre;
            const count = categoryMatchCounts[cat.nombre] ?? 0;

            return (
              <button
                key={cat.nombre}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() =>
                  setSelectedCategoryFilter((prev) =>
                    prev === cat.nombre ? 'Todas' : cat.nombre
                  )
                }
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-[#10B981] text-white border-[#10B981] shadow-xs'
                    : count === 0 && searchQuery.trim() !== ''
                    ? 'bg-gray-50 dark:bg-slate-900/40 text-gray-400 dark:text-slate-600 border-gray-200/70 dark:border-slate-800/50'
                    : 'bg-white dark:bg-slate-900 hover:bg-gray-50 dark:hover:bg-slate-800 text-[#374151] dark:text-slate-200 border-gray-200 dark:border-slate-800'
                }`}
              >
                <IconComponent className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.nombre}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold font-mono-tabular ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-[#4B5563] dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* If User is Searching or Filtering by Category Chip: Show Instant Filtered Products */}
      <AnimatePresence mode="wait">
        {isFiltering ? (
          <motion.section
            key={`filtered-results-${selectedCategoryFilter}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 dark:bg-slate-900 px-4 py-3 rounded-2xl border border-gray-200/80 dark:border-slate-800">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#374151] dark:text-slate-100">
                  {searchQuery.trim() !== '' && selectedCategoryFilter !== 'Todas'
                    ? `Resultados para "${searchQuery.trim()}" en ${selectedCategoryFilter} (${searchResults.length})`
                    : searchQuery.trim() !== ''
                    ? `Productos encontrados para "${searchQuery.trim()}" (${searchResults.length})`
                    : `Categoría: ${selectedCategoryFilter} (${searchResults.length} productos)`}
                </h2>
                <p className="text-xs text-[#4B5563] dark:text-slate-400">
                  Ordenados por{' '}
                  <span className="font-semibold text-[#059669] dark:text-[#10B981]">
                    {SEARCH_SORT_LABELS[searchSortBy]}
                  </span>{' '}
                  ·{' '}
                  {selectedCategoryFilter !== 'Todas'
                    ? `Mostrando referencias de ${selectedCategoryFilter}`
                    : 'Filtrado instantáneo sobre las 134 referencias del catálogo'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCycleSort}
                  className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-[#374151] dark:text-slate-200 border border-gray-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Haz clic para alternar entre Precio más bajo, Precio más alto y Más recientes"
                >
                  {renderSortIcon(searchSortBy)}
                  <span>Orden: {SEARCH_SORT_LABELS[searchSortBy]}</span>
                  <ArrowUpDown className="w-3.5 h-3.5 text-gray-400 dark:text-slate-400" />
                </button>

                {selectedCategoryFilter !== 'Todas' && (
                  <button
                    type="button"
                    onClick={() => onSelectCategory(selectedCategoryFilter)}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-[#374151] dark:text-slate-200 border border-gray-200 dark:border-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Ver por marcas
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetAllFilters}
                  className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#10B981]/10 dark:bg-[#10B981]/20 hover:bg-[#10B981]/20 dark:hover:bg-[#10B981]/30 text-[#059669] dark:text-emerald-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Restablecer filtros
                </button>
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 dark:border-slate-800 p-8 text-center bg-gray-50/50 dark:bg-slate-900/50 space-y-2.5">
                <p className="text-base font-bold text-[#374151] dark:text-slate-100">
                  {selectedCategoryFilter !== 'Todas' && searchQuery.trim() !== ''
                    ? `No encontramos "${searchQuery.trim()}" dentro de ${selectedCategoryFilter}`
                    : `No encontramos productos que coincidan con "${searchQuery.trim()}"`}
                </p>
                <p className="text-xs text-[#4B5563] dark:text-slate-400">
                  {selectedCategoryFilter !== 'Todas' &&
                  (categoryMatchCounts.Todas ?? 0) > 0
                    ? `Hay ${categoryMatchCounts.Todas} coincidencia(s) en otras categorías del catálogo.`
                    : 'Prueba escribiendo otro nombre (ej. Poker, Águila, Coca-Cola, Jugo Hit, Bretaña o Monster).'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {selectedCategoryFilter !== 'Todas' &&
                    (categoryMatchCounts.Todas ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryFilter('Todas')}
                        className="min-h-[38px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        Buscar "{searchQuery.trim()}" en Todas ({categoryMatchCounts.Todas})
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={handleResetAllFilters}
                    className="min-h-[38px] px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 text-[#374151] dark:text-slate-200 border border-gray-200 dark:border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Ver todo el catálogo
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <VirtualizedProductList
                  products={searchResults}
                  showBrandAndCategory
                  estimatedItemHeight={98}
                  overscan={5}
                  className="divide-y divide-gray-100 dark:divide-slate-800"
                />
              </div>
            )}
          </motion.section>
        ) : (
          <motion.div
            key="home-default"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Dominant Focal Anchor: Institutional Banner */}
            <section className="bg-gradient-to-r from-[#059669] to-[#10B981] rounded-3xl p-5 sm:p-7 text-white transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100 tracking-wide">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Catálogo Oficial · 134 Referencias</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {customerMode === 'B2B'
                        ? 'Canal Mayorista y Tiendas'
                        : 'Canal Hogar y Eventos'}
                    </span>
                  </div>

                  <h1
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight"
                    style={{ textWrap: 'balance' }}
                  >
                    Abastecimiento Inteligente y Precios de Distribuidor
                  </h1>

                  <p className="text-sm sm:text-base text-emerald-50/95 leading-relaxed">
                    {customerMode === 'B2B'
                      ? 'Precios por paca, bandeja y canasta para tiendas, minimercados, bares y restaurantes.'
                      : 'Lleva tus bebidas favoritas para reuniones y el hogar a precio de distribuidora.'}
                  </p>

                  {/* Highlighted brands */}
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-emerald-100">
                      Marcas destacadas:
                    </span>
                    {highlightedBrands.map((brand) => {
                      const parentCat =
                        catalogDb.categorias.find((c) =>
                          c.marcas.some((m) => m.nombre === brand)
                        )?.nombre || 'Cervezas';
                      return (
                        <button
                          key={brand}
                          type="button"
                          onClick={() => onSelectCategory(parentCat, brand)}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {brand} →
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectCategory('Cervezas')}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-[#059669] hover:bg-emerald-50 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>Explorar Catálogo</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </section>

            {/* Personalized Recommended Products based on Purchase Frequency */}
            <RecommendedProducts />

            {/* Section 1: Main Categories Navigation (General -> Specific) */}
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#374151] dark:text-slate-100">
                    Categorías de Productos
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-400">
                    Toca una categoría para desplegar sus marcas y tamaños disponibles
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {catalogDb.categorias.map((cat) => {
                  const meta = CATEGORY_META[cat.nombre] || {
                    icon: CupSoda,
                    subtitle: 'Variedad de presentaciones',
                  };
                  const IconComponent = meta.icon;
                  const totalPresentations = cat.marcas.reduce(
                    (acc, m) => acc + m.productos.length,
                    0
                  );

                  return (
                    <button
                      key={cat.nombre}
                      type="button"
                      onClick={() => onSelectCategory(cat.nombre)}
                      className="group w-full text-left p-4 rounded-2xl border border-gray-200 dark:border-slate-800 hover:border-[#10B981] dark:hover:border-[#10B981] bg-white dark:bg-slate-900 hover:bg-gray-50/60 dark:hover:bg-slate-800/70 transition-all flex items-center justify-between gap-3.5 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 dark:bg-[#10B981]/20 text-[#059669] dark:text-[#10B981] group-hover:bg-[#10B981] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                          <IconComponent className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#374151] dark:text-slate-100 group-hover:text-[#059669] dark:group-hover:text-[#10B981] transition-colors truncate">
                            {cat.nombre}
                          </h3>
                          <p className="text-xs text-[#4B5563] dark:text-slate-400 line-clamp-1 mt-0.5">
                            {meta.subtitle}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-slate-400 mt-1 font-medium">
                            <span>{cat.marcas.length} marcas</span>
                            <span aria-hidden="true">·</span>
                            <span>{totalPresentations} presentaciones</span>
                          </div>
                        </div>
                      </div>

                      <ChevronRight className="w-5 h-5 text-[#4B5563] dark:text-slate-400 group-hover:text-[#059669] dark:group-hover:text-[#10B981] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Quick Order / Top Rotation Products (Limited to 5 rotating products) */}
            <section className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#374151] dark:text-slate-100">
                    {customerMode === 'B2B'
                      ? 'Alta Rotación para Negocios (Pedido Rápido)'
                      : 'Favoritos para el Hogar y Reuniones'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-400">
                    5 productos seleccionados · Rotan automáticamente cada 10 min y en cada nuevo inicio de sesión del día
                  </p>
                </div>

                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-semibold text-[#374151] dark:text-slate-200">
                  <RefreshCw className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981] shrink-0" />
                  <span className="font-mono-tabular">
                    Rotación en {String(remainingRotationMin).padStart(2, '0')}:
                    {String(remainingRotationSec).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-gray-300 dark:text-slate-600">
                    ·
                  </span>
                  <span className="text-[#059669] dark:text-[#10B981]">
                    Sesión #{dailyRotationSession.sessionCount} hoy
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <VirtualizedProductList
                  products={featuredProducts}
                  showBrandAndCategory
                  estimatedItemHeight={98}
                  overscan={5}
                  className="divide-y divide-gray-100 dark:divide-slate-800"
                />
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
