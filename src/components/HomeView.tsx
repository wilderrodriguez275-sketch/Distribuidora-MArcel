import React, { useState, useMemo } from 'react';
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
  Code2,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { SEASONAL_THEMES } from '../data/catalogData';
import { ProductPresentationRow } from './ProductPresentationRow';

interface HomeViewProps {
  onSelectCategory: (categoryName: string, brandName?: string) => void;
  onOpenExpoCode: () => void;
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

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectCategory,
  onOpenExpoCode,
}) => {
  const {
    catalogDb,
    products,
    customerMode,
    setCustomerMode,
    seasonalTheme,
    setSeasonalThemeById,
  } = useCart();

  const [searchQuery, setSearchQuery] = useState('');

  // Global instant search across product name, brand, category, subcategory, and ID
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return [];
    return products.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.marca.toLowerCase().includes(q) ||
        p.presentacion.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        p.subcategoria.toLowerCase().includes(q) ||
        (p.codigoId !== undefined && String(p.codigoId) === q)
    );
  }, [products, searchQuery]);

  // Featured products for quick replenishment (BEES / Juntos+ style)
  const featuredProducts = useMemo(() => {
    return products.filter((p) => p.destacado && p.disponible);
  }, [products]);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Workspace Bar: B2B / B2C Customer Mode Switcher + Seasonal Theme Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 p-3.5 rounded-2xl border border-gray-200/80">
        <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-gray-200">
          <button
            type="button"
            onClick={() => setCustomerMode('B2B')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              customerMode === 'B2B'
                ? 'bg-[#10B981] text-white shadow-xs'
                : 'text-[#4B5563] hover:text-[#374151]'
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
                : 'text-[#4B5563] hover:text-[#374151]'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Modo Hogar (B2C)</span>
          </button>
        </div>

        {/* Seasonal Theme Switcher to demonstrate easy seasonal scaling */}
        <div className="flex items-center justify-between sm:justify-end gap-2">
          <span className="text-xs font-medium text-[#4B5563] whitespace-nowrap">
            Temática de temporada:
          </span>
          <select
            value={seasonalTheme.id}
            onChange={(e) => setSeasonalThemeById(e.target.value)}
            aria-label="Seleccionar temática de temporada"
            className="min-h-[38px] text-xs font-semibold text-[#374151] bg-white border border-gray-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-[#10B981] cursor-pointer"
          >
            {SEASONAL_THEMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Global Search Input */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#4B5563] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por marca, bebida o tamaño (ej. Poker, Coca-Cola, 1.5L, 330ml)..."
          className="w-full min-h-[50px] pl-12 pr-11 py-3 bg-white border-2 border-gray-200 focus:border-[#10B981] rounded-2xl text-sm sm:text-base text-[#374151] placeholder:text-gray-400 focus:outline-none transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="min-w-[44px] min-h-[44px] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#4B5563] hover:text-[#374151] cursor-pointer"
            aria-label="Limpiar búsqueda"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* If User is Searching: Show Instant Filtered Presentations */}
      {searchQuery.trim() !== '' ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#374151]">
              Resultados de búsqueda ({searchResults.length})
            </h2>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-semibold text-[#059669] hover:underline cursor-pointer"
            >
              Volver al inicio
            </button>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 p-8 text-center bg-gray-50/50">
              <p className="text-base font-semibold text-[#374151]">
                No encontramos productos para "{searchQuery}"
              </p>
              <p className="text-xs text-[#4B5563] mt-1">
                Intenta buscando por marca (Águila, Postobón, Brisa) o volumen (330ml, 1.5L).
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden divide-y divide-gray-100">
              {searchResults.map((prod) => (
                <ProductPresentationRow
                  key={prod.id}
                  product={prod}
                  showBrandAndCategory
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Dominant Focal Anchor: Seasonal Campaign Banner */}
          <section
            className={`${seasonalTheme.fondoBanner} rounded-3xl p-5 sm:p-7 text-white transition-colors`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100 tracking-wide">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{seasonalTheme.etiquetaTemporada}</span>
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
                  {seasonalTheme.nombre}
                </h1>

                <p className="text-sm sm:text-base text-emerald-50/95 leading-relaxed">
                  {customerMode === 'B2B'
                    ? seasonalTheme.mensajeB2B
                    : seasonalTheme.mensajeB2C}
                </p>

                {/* Highlighted brands for the active seasonal theme */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-emerald-100">
                    Marcas clave hoy:
                  </span>
                  {seasonalTheme.marcasDestacadas.map((brand) => {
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

              <div className="flex sm:flex-row lg:flex-col gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectCategory('Cervezas')}
                  className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white text-[#059669] hover:bg-emerald-50 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                >
                  <span>Explorar Catálogo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenExpoCode}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-black/20 hover:bg-black/30 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Code2 className="w-4 h-4" />
                  <span>JSON Imágenes Éxito / Código Expo</span>
                </button>
              </div>
            </div>
          </section>

          {/* Section 1: Main Categories Navigation (General -> Specific) */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#374151]">
                  Categorías de Productos
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563]">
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
                    className="group w-full text-left p-4 rounded-2xl border border-gray-200 hover:border-[#10B981] bg-white hover:bg-gray-50/60 transition-all flex items-center justify-between gap-3.5 cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-[#10B981]/10 text-[#059669] group-hover:bg-[#10B981] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-[#374151] group-hover:text-[#059669] transition-colors truncate">
                          {cat.nombre}
                        </h3>
                        <p className="text-xs text-[#4B5563] line-clamp-1 mt-0.5">
                          {meta.subtitle}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#4B5563] mt-1 font-medium">
                          <span>{cat.marcas.length} marcas</span>
                          <span aria-hidden="true">·</span>
                          <span>{totalPresentations} presentaciones</span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-5 h-5 text-[#4B5563] group-hover:text-[#059669] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 2: Quick Order / Top Rotation Products */}
          <section className="space-y-3 pt-2">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#374151]">
                  {customerMode === 'B2B'
                    ? 'Alta Rotación para Negocios (Pedido Rápido)'
                    : 'Favoritos para el Hogar y Reuniones'}
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563]">
                  Agrega directamente las presentaciones más solicitadas al carrito
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden divide-y divide-gray-100">
              {featuredProducts.map((product) => (
                <ProductPresentationRow
                  key={product.id}
                  product={product}
                  showBrandAndCategory
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
