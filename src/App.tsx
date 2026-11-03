import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  LayoutGrid,
  ShoppingCart,
  User,
  ArrowRight,
  Truck,
  CheckCircle2,
  X,
  Bell,
  Sun,
  Moon,
} from 'lucide-react';
import { CartProvider, useCart } from './context/CartContext';
import { formatCOP } from './data/catalogData';
import { AuthView } from './components/AuthView';
import { HomeView } from './components/HomeView';
import { CategoriesView } from './components/CategoriesView';
import { CartView } from './components/CartView';
import { ProfileView } from './components/ProfileView';
import { SupportChatWidget } from './components/SupportChatWidget';

type TabKey = 'inicio' | 'categorias' | 'carrito' | 'perfil';

function MainLayout() {
  const {
    currentUser,
    totalItems,
    totalPrice,
    activeToastNotifications,
    unreadNotificationsCount,
    dismissToastNotification,
    markAllNotificationsAsRead,
    darkMode,
    toggleDarkMode,
  } = useCart();

  const [activeTab, setActiveTab] = useState<TabKey>('inicio');
  const [targetCategory, setTargetCategory] = useState<string | undefined>(
    undefined
  );
  const [targetBrand, setTargetBrand] = useState<string | undefined>(undefined);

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
    if (tab === 'perfil' && unreadNotificationsCount > 0) {
      markAllNotificationsAsRead();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-900 text-[#374151] dark:text-slate-100 transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 h-14">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleTabChange('inicio')}
            className="text-lg sm:text-xl font-extrabold tracking-tight text-[#059669] dark:text-[#10B981] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Distribuidora Marcel
          </button>

          {/* Zone 2: 4 clean single-line text navigation links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#4B5563] dark:text-slate-300">
            <button
              type="button"
              onClick={() => handleTabChange('inicio')}
              className={`hover:text-[#059669] dark:hover:text-[#10B981] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'inicio'
                  ? 'text-[#059669] dark:text-[#10B981] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('categorias')}
              className={`hover:text-[#059669] dark:hover:text-[#10B981] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categorias'
                  ? 'text-[#059669] dark:text-[#10B981] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Categorías
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('carrito')}
              className={`hover:text-[#059669] dark:hover:text-[#10B981] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'carrito'
                  ? 'text-[#059669] dark:text-[#10B981] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              Carrito {totalItems > 0 ? `(${totalItems})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('perfil')}
              className={`hover:text-[#059669] dark:hover:text-[#10B981] transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'perfil'
                  ? 'text-[#059669] dark:text-[#10B981] underline underline-offset-8 decoration-2'
                  : ''
              }`}
            >
              <span>Perfil</span>
              {unreadNotificationsCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#10B981] text-white text-[10px] font-extrabold font-mono-tabular flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
          </nav>

          {/* Zone 3: Theme Toggle + Primary Cart Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-[#374151] dark:text-slate-200 border border-gray-200 dark:border-slate-700 flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
              aria-label={
                darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              title={
                darkMode ? 'Modo Claro' : 'Modo Oscuro'
              }
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline">Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#059669]" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              )}
            </button>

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

      {/* Global Push Notification Toast Stack (Alerts for En preparación -> En camino / Entregado) */}
      <div
        aria-live="polite"
        className="fixed top-16 right-4 left-4 sm:left-auto sm:w-[400px] z-50 pointer-events-none flex flex-col gap-2.5"
      >
        <AnimatePresence initial={false}>
          {activeToastNotifications.map((notif) => {
            const isDelivered = notif.newStatus === 'Entregado';
            return (
              <motion.div
                key={notif.id}
                layout
                initial={{ opacity: 0, y: -16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.95 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto rounded-2xl border-2 border-[#10B981] bg-white dark:bg-slate-800 p-4 shadow-xl space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isDelivered
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-[#059669] dark:text-emerald-400'
                          : 'bg-teal-100 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400'
                      }`}
                    >
                      {isDelivered ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Truck className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#059669] dark:text-emerald-400">
                        <Bell className="w-3 h-3" />
                        <span>Notificación de Pedido</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {notif.previousStatus} → {notif.newStatus}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#374151] dark:text-slate-100 mt-0.5">
                        {notif.title}
                      </h3>
                      <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed mt-0.5">
                        {notif.message}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => dismissToastNotification(notif.id)}
                    className="w-7 h-7 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-700 flex items-center justify-center text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-100 transition-colors cursor-pointer shrink-0"
                    aria-label="Cerrar notificación"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      dismissToastNotification(notif.id);
                      handleTabChange('perfil');
                    }}
                    className="min-h-[32px] px-3 py-1 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Ver estado del pedido
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-28">
        {activeTab === 'inicio' && (
          <HomeView onSelectCategory={handleSelectCategory} />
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

      {/* Floating Quick-Access Technical Support Chat in Bottom-Right Corner */}
      <SupportChatWidget
        onNavigateToProfile={() => handleTabChange('perfil')}
        onNavigateToCart={() => handleTabChange('carrito')}
        hasFloatingCartBar={totalItems > 0 && activeTab !== 'carrito'}
      />

      {/* Mobile & Universal Bottom Tab Navigator (Inicio, Categorías, Carrito, Perfil) */}
      <nav
        aria-label="Navegación principal inferior"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-gray-200 dark:border-slate-800 h-16 transition-colors"
      >
        <div className="max-w-xl mx-auto grid grid-cols-4 items-center h-full px-2">
          <button
            type="button"
            onClick={() => handleTabChange('inicio')}
            className={`min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'inicio'
                ? 'text-[#059669] dark:text-[#10B981]'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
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
                ? 'text-[#059669] dark:text-[#10B981]'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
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
                ? 'text-[#059669] dark:text-[#10B981]'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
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
            className={`relative min-h-[48px] flex flex-col items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'perfil'
                ? 'text-[#059669] dark:text-[#10B981]'
                : 'text-[#4B5563] dark:text-slate-400 hover:text-[#374151] dark:hover:text-slate-200'
            }`}
          >
            <div className="relative">
              <User
                className={`w-5 h-5 ${
                  activeTab === 'perfil' ? 'stroke-[2.5]' : 'stroke-[1.8]'
                }`}
              />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#10B981] text-white text-[10px] font-extrabold font-mono-tabular flex items-center justify-center">
                  {unreadNotificationsCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold tracking-tight mt-1 whitespace-nowrap">
              Perfil
            </span>
          </button>
        </div>
      </nav>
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
