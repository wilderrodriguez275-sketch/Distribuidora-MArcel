import React, { useState } from 'react';
import {
  User,
  Building2,
  Home,
  RotateCcw,
  PlusCircle,
  Code2,
  Check,
  Clock,
  MessageSquare,
  LogOut,
} from 'lucide-react';
import { useCart, OrderRecord } from '../context/CartContext';
import { SEASONAL_THEMES, formatCOP } from '../data/catalogData';

interface ProfileViewProps {
  onOpenExpoCode: () => void;
  onNavigateToCart: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onOpenExpoCode,
  onNavigateToCart,
}) => {
  const {
    currentUser,
    logout,
    categories,
    customerMode,
    setCustomerMode,
    customerProfile,
    updateCustomerProfile,
    orderHistory,
    reorderFromHistory,
    buildWhatsAppMessage,
    seasonalTheme,
    setSeasonalThemeById,
    addNewProductToCatalog,
  } = useCart();

  // State for adding a new product to demonstrate catalog scalability
  const [newProdCat, setNewProdCat] = useState(categories[0] || 'Cervezas');
  const [newProdBrand, setNewProdBrand] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdPres, setNewProdPres] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = parseInt(newProdPrice.replace(/\D/g, ''), 10);
    if (!newProdBrand.trim() || !newProdName.trim() || !newProdPres.trim() || !numericPrice) {
      return;
    }

    addNewProductToCatalog(
      newProdCat,
      newProdBrand,
      newProdName,
      newProdPres,
      numericPrice
    );

    setNewProdBrand('');
    setNewProdName('');
    setNewProdPres('');
    setNewProdPrice('');
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 3000);
  };

  const handleReorder = (order: OrderRecord) => {
    reorderFromHistory(order);
    onNavigateToCart();
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header + Session Account Card + Logout / Expo Code Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#059669]">
            <span>
              Sesión activa:{' '}
              {currentUser?.usernameOrEmail || customerProfile.nombreContacto}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {customerMode === 'B2B'
                ? 'Perfil Empresa (B2B)'
                : 'Perfil Persona (B2C)'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#374151] mt-0.5">
            {customerMode === 'B2B' && customerProfile.nombreNegocio
              ? customerProfile.nombreNegocio
              : customerProfile.nombreContacto}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            Administra tus datos de facturación/entrega, historial de pedidos o cambia de cuenta
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenExpoCode}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            <span>JSON Imágenes Éxito / Código Expo</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-gray-100 hover:bg-red-50 text-[#374151] hover:text-red-600 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Customer Profile + Order History */}
        <div className="lg:col-span-7 space-y-6">
          {/* Order History Section */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#059669]" />
                <h2 className="text-base sm:text-lg font-bold text-[#374151]">
                  Historial de Pedidos ({orderHistory.length})
                </h2>
              </div>
            </div>

            {orderHistory.length === 0 ? (
              <div className="rounded-xl bg-gray-50 p-6 text-center border border-gray-100">
                <p className="text-sm font-semibold text-[#374151]">
                  Aún no tienes pedidos registrados
                </p>
                <p className="text-xs text-[#4B5563] mt-1">
                  Cuando confirmes un pedido desde el carrito, aparecerá aquí para que puedas repetirlo en 1 clic.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {orderHistory.map((order) => {
                  const dateFormatted = new Date(order.fechaIso).toLocaleString(
                    'es-CO',
                    {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }
                  );
                  const waMessage = buildWhatsAppMessage(order);
                  const cleanPhone = (
                    order.cliente.whatsappDistribuidora || '573000000000'
                  ).replace(/\D/g, '');
                  const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                    waMessage
                  )}`;

                  return (
                    <div
                      key={order.id}
                      className="rounded-xl border border-gray-200 p-4 space-y-3 hover:border-[#10B981]/60 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[#4B5563]">
                            <span className="font-bold text-[#374151]">
                              {order.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{dateFormatted}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#059669]">
                              Modo {order.modoCliente}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#374151] mt-0.5">
                            {order.modoCliente === 'B2B'
                              ? order.cliente.nombreNegocio
                              : order.cliente.nombreContacto}
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-base font-extrabold font-mono-tabular text-[#059669]">
                            {formatCOP(order.totalValor)}
                          </span>
                          <p className="text-xs text-[#4B5563] font-mono-tabular">
                            {order.totalUnidades} pacas/unid
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-[#4B5563] space-y-1 bg-gray-50 p-3 rounded-lg">
                        {order.items.map((item, idx) => (
                          <div
                            key={`${order.id}-${idx}`}
                            className="flex justify-between gap-2"
                          >
                            <span className="truncate">
                              <strong className="text-[#374151]">
                                {item.cantidad}x
                              </strong>{' '}
                              {item.nombre} ({item.presentacion})
                            </span>
                            <span className="font-mono-tabular shrink-0">
                              {formatCOP(item.precioUnitario * item.cantidad)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Volver a cargar al carrito</span>
                        </button>

                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-[#374151] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#059669]" />
                          <span>Reenviar por WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Customer Information Form */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#059669]" />
                <h2 className="text-base sm:text-lg font-bold text-[#374151]">
                  Datos del Perfil Activo
                </h2>
              </div>

              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCustomerMode('B2B')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    customerMode === 'B2B'
                      ? 'bg-[#10B981] text-white'
                      : 'text-[#4B5563]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>B2B</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('B2C')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
                    customerMode === 'B2C'
                      ? 'bg-[#10B981] text-white'
                      : 'text-[#4B5563]'
                  }`}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>B2C</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {customerMode === 'B2B' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Razón Social / Nombre del Negocio
                  </label>
                  <input
                    type="text"
                    value={customerProfile.nombreNegocio}
                    onChange={(e) =>
                      updateCustomerProfile({ nombreNegocio: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Nombre de Contacto
                </label>
                <input
                  type="text"
                  value={customerProfile.nombreContacto}
                  onChange={(e) =>
                    updateCustomerProfile({ nombreContacto: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  NIT / Cédula
                </label>
                <input
                  type="text"
                  value={customerProfile.documentoNit}
                  onChange={(e) =>
                    updateCustomerProfile({ documentoNit: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Teléfono Móvil
                </label>
                <input
                  type="tel"
                  value={customerProfile.telefono}
                  onChange={(e) =>
                    updateCustomerProfile({ telefono: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  WhatsApp Receptor de Pedidos (Marcel)
                </label>
                <input
                  type="text"
                  value={customerProfile.whatsappDistribuidora}
                  onChange={(e) =>
                    updateCustomerProfile({
                      whatsappDistribuidora: e.target.value,
                    })
                  }
                  placeholder="Ej. 573001234567"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm font-mono-tabular text-[#374151] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Dirección de Entrega
                </label>
                <input
                  type="text"
                  value={customerProfile.direccion}
                  onChange={(e) =>
                    updateCustomerProfile({ direccion: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Scalability & Seasonal Administration */}
        <div className="lg:col-span-5 space-y-6">
          {/* Quick Product Adder (Scalability Requirement) */}
          <section className="rounded-2xl border border-gray-200 bg-gray-50/70 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-[#059669]" />
              <div>
                <h2 className="text-base font-bold text-[#374151]">
                  Escalabilidad: Agregar Nuevo Producto
                </h2>
                <p className="text-xs text-[#4B5563]">
                  Agrega una nueva presentación al catálogo JSON en tiempo real
                </p>
              </div>
            </div>

            <form onSubmit={handleAddProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Categoría
                </label>
                <select
                  value={newProdCat}
                  onChange={(e) => setNewProdCat(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white border border-gray-200 text-sm text-[#374151] focus:outline-none focus:border-[#10B981]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Marca (Existente o Nueva) *
                </label>
                <input
                  type="text"
                  required
                  value={newProdBrand}
                  onChange={(e) => setNewProdBrand(e.target.value)}
                  placeholder="Ej. Poker, Coca-Cola, Club Colombia..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-[#374151] focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Nombre del Producto *
                </label>
                <input
                  type="text"
                  required
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder="Ej. Cerveza Poker Roja Lata"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-[#374151] focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Volumen Normalizado *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProdPres}
                    onChange={(e) => setNewProdPres(e.target.value)}
                    placeholder="Ej. 330ml x24"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-[#374151] focus:outline-none focus:border-[#10B981]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Precio en COP *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={500}
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="Ej. 72000"
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm font-mono-tabular text-[#374151] focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#374151] hover:bg-[#1F2937] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4 text-[#10B981]" />
                    <span>Producto agregado al catálogo</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-4 h-4" />
                    <span>Agregar Presentación al Catálogo</span>
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Seasonal Theme Selector */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
            <h2 className="text-base font-bold text-[#374151]">
              Campaña y Temática de Temporada
            </h2>
            <p className="text-xs text-[#4B5563]">
              Cambia instantáneamente el banner y las marcas destacadas en la pantalla de Inicio:
            </p>
            <div className="space-y-2">
              {SEASONAL_THEMES.map((theme) => {
                const isSelected = theme.id === seasonalTheme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSeasonalThemeById(theme.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#10B981] bg-[#10B981]/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#374151]">
                        {theme.nombre}
                      </span>
                      {isSelected && (
                        <span className="text-xs font-bold text-[#059669]">
                          Activa
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4B5563] mt-0.5">
                      {theme.subtitulo}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
