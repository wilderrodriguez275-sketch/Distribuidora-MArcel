import React, { useState } from 'react';
import {
  Home,
  LayoutGrid,
  ShoppingCart,
  User,
  ArrowRight,
} from 'lucide-react';
import { CartProvider, useCart } from './context/CartContext';
import { formatCOP } from './data/catalogData';
import { AuthView } from './components/AuthView';
import { HomeView } from './components/HomeView';
import { CategoriesView } from './components/CategoriesView';
import { CartView } from './components/CartView';
import { ProfileView } from './components/ProfileView';
import { ExpoCodeModal } from './components/ExpoCodeModal';

type TabKey = 'inicio' | 'categorias' | 'carrito' | 'perfil';

function MainLayout() {
  const { currentUser, totalItems, totalPrice } = useCart();

  const [activeTab, setActiveTab] = useState<TabKey>('inicio');
  const [targetCategory, setTargetCategory] = useState<string | undefined>(
    undefined
  );
  const [targetBrand, setTargetBrand] = useState<string | undefined>(undefined);
  const [isExpoModalOpen, setIsExpoModalOpen] = useState(false);

  // Standalone Auth Gate: When not signed in, render ONLY the Login / Registration portal
  if (!currentUser) {
    return <AuthView />;
  }

  const handleSelectCategory = (categoryName: string, brandName?: string) => {
    setTargetCategory(categoryName);
    setTargetBrand(brandName);
    setActiveTab('categorias');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#374151]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 h-14">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('inicio')}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-[#059669] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Distribuidora Marcel
          </button>

          {/* Zone 2: 4 clean single-line text navigation links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#4B5563]">
            <button
              type="button"
              onClick={() => handleTabChange('inicio')}
              className={`hover:text-[#059669] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'inicio'
                  ? 'text-[#059669] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('categorias')}
              className={`hover:text-[#059669] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categorias'
                  ? 'text-[#059669] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Categorías
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('carrito')}
              className={`hover:text-[#059669] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'carrito'
                  ? 'text-[#059669] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Carrito {totalItems > 0 ? `(${totalItems})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('perfil')}
              className={`hover:text-[#059669] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'perfil'
                  ? 'text-[#059669] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Perfil
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleTabChange('carrito')}
              className="min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-bold text-white bg-[#10B981] hover:bg-[#059669] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono-tabular"
            >
              {totalItems > 0
                ? `${totalItems} unid · ${formatCOP(totalPrice)}`
                : 'Ver Carrito'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28">
        {activeTab === 'inicio' && (
          <HomeView
            onSelectCategory={handleSelectCategory}
            onOpenExpoCode={() => setIsExpoModalOpen(true)}
          />
        )}

        {activeTab === 'categorias' && (
          <CategoriesView
            initialCategory={targetCategory}
            initialBrand={targetBrand}
          />
        )}

        {activeTab === 'carrito' && (
          <CartView
            onExploreCatalog={() => handleTabChange('categorias')}
            onGoToProfileOrders={() => handleTabChange('perfil')}
          />
        )}

        {activeTab === 'perfil' && (
          <ProfileView
            onOpenExpoCode={() => setIsExpoModalOpen(true)}
            onNavigateToCart={() => handleTabChange('carrito')}
          />
        )}
      </main>

      {/* Floating Cart Summary Pill above Bottom Tab Bar (BEES / Juntos+ UX) */}
      {totalItems > 0 && activeTab !== 'carrito' && (
        <div className="fixed bottom-16 left-0 right-0 z-30 pointer-events-none px-4 pb-2">
          <div className="max-w-lg mx-auto pointer-events-auto">
            <button
              type="button"
              onClick={() => handleTabChange('carrito')}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white shadow-lg flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="px-2 py-0.5 rounded-lg bg-white/20 font-mono-tabular text-xs font-extrabold">
                  {totalItems}
                </span>
                <span className="text-xs sm:text-sm font-bold">
                  Ver pedido en el carrito
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-mono-tabular text-sm font-extrabold">
                <span>{formatCOP(totalPrice)}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Mobile & Universal Bottom Tab Navigator (Inicio, Categorías, Carrito, Perfil) */}
      <nav
        aria-label="Navegación principal inferior"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 h-16"
      >
        <div className="max-w-xl mx-auto grid grid-cols-4 items-center h-full px-2">
          <button
            type="button"
            onClick={() => handleTabChange('inicio')}
            className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'inicio'
                ? 'text-[#059669]'
                : 'text-[#4B5563] hover:text-[#374151]'
            }`}
          >
            <Home
              className={`w-5 h-5 ${
                activeTab === 'inicio' ? 'stroke-[2.5]' : 'stroke-[1.8]'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
              Inicio
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('categorias')}
            className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'categorias'
                ? 'text-[#059669]'
                : 'text-[#4B5563] hover:text-[#374151]'
            }`}
          >
            <LayoutGrid
              className={`w-5 h-5 ${
                activeTab === 'categorias' ? 'stroke-[2.5]' : 'stroke-[1.8]'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
              Categorías
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('carrito')}
            className={`relative min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'carrito'
                ? 'text-[#059669]'
                : 'text-[#4B5563] hover:text-[#374151]'
            }`}
          >
            <div className="relative">
              <ShoppingCart
                className={`w-5 h-5 ${
                  activeTab === 'carrito' ? 'stroke-[2.5]' : 'stroke-[1.8]'
                }`}
              />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#10B981] text-white text-[10px] font-extrabold font-mono-tabular flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
              Carrito
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange('perfil')}
            className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'perfil'
                ? 'text-[#059669]'
                : 'text-[#4B5563] hover:text-[#374151]'
            }`}
          >
            <User
              className={`w-5 h-5 ${
                activeTab === 'perfil' ? 'stroke-[2.5]' : 'stroke-[1.8]'
              }`}
            />
            <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
              Perfil
            </span>
          </button>
        </div>
      </nav>

      {/* React Native (Expo) Source Code Viewer & Exporter Modal */}
      <ExpoCodeModal
        isOpen={isExpoModalOpen}
        onClose={() => setIsExpoModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <CartProvider>
      <MainLayout />
    </CartProvider>
  );
}
