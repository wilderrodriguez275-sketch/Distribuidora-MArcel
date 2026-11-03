import React, { useState } from 'react';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Building2,
  Home,
  MessageSquare,
} from 'lucide-react';
import { useCart, OrderRecord } from '../context/CartContext';
import { formatCOP } from '../data/catalogData';
import { BeverageIcon } from './BeverageIcon';

interface CartViewProps {
  onExploreCatalog: () => void;
  onGoToProfileOrders: () => void;
}

export const CartView: React.FC<CartViewProps> = ({
  onExploreCatalog,
  onGoToProfileOrders,
}) => {
  const {
    cartList,
    totalItems,
    totalPrice,
    customerMode,
    setCustomerMode,
    customerProfile,
    updateCustomerProfile,
    incrementItem,
    decrementItem,
    removeItem,
    clearCart,
    createOrder,
    buildWhatsAppMessage,
  } = useCart();

  const [notasPedido, setNotasPedido] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartList.length === 0) return;

    const order = createOrder(notasPedido);
    if (order) {
      setConfirmedOrder(order);
      clearCart();
      setNotasPedido('');
    }
  };

  const handleCopySummary = (order?: OrderRecord) => {
    const text = buildWhatsAppMessage(order, notasPedido);
    navigator.clipboard.writeText(text).then(() => {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2500);
    });
  };

  // Post-Order Confirmation State
  if (confirmedOrder) {
    const whatsappMessage = buildWhatsAppMessage(confirmedOrder);
    const cleanPhone = (confirmedOrder.cliente.whatsappDistribuidora || '573000000000').replace(
      /\D/g,
      ''
    );
    const whatsappHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
      whatsappMessage
    )}`;

    return (
      <div className="max-w-2xl mx-auto space-y-6 pb-8">
        <div className="rounded-3xl border-2 border-[#10B981] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#10B981]/15 text-[#059669] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#059669]">
                ORDEN REGISTRADA EN EL HISTORIAL
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#374151] mt-0.5">
                Pedido {confirmedOrder.id} Confirmado
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                El pedido quedó guardado en tu perfil y está listo para enviar al WhatsApp de Distribuidora Marcel.
              </p>
            </div>
          </div>

          {/* Formatted WhatsApp Preview Box */}
          <div className="bg-gray-50 rounded-2xl p-4 border border-gray-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#374151]">
                Resumen generado para WhatsApp:
              </span>
              <button
                type="button"
                onClick={() => handleCopySummary(confirmedOrder)}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-gray-200 hover:border-[#10B981] text-xs font-semibold text-[#374151] flex items-center gap-1.5 cursor-pointer"
              >
                {copiedMessage ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" />
                    <span className="text-[#059669]">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#4B5563]" />
                    <span>Copiar texto</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs font-mono-tabular text-[#374151] whitespace-pre-wrap leading-relaxed bg-white p-3.5 rounded-xl border border-gray-200/80 max-h-64 overflow-y-auto">
              {whatsappMessage}
            </pre>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors text-center"
            >
              <MessageSquare className="w-5 h-5" />
              <span>Abrir en WhatsApp Ahora</span>
            </a>

            <button
              type="button"
              onClick={onGoToProfileOrders}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#374151] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Ver Historial en Perfil</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onExploreCatalog();
            }}
            className="w-full text-center text-xs font-semibold text-[#4B5563] hover:text-[#059669] pt-2 cursor-pointer"
          >
            ← Volver al catálogo para armar otro pedido
          </button>
        </div>
      </div>
    );
  }

  // Empty Cart State
  if (cartList.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-gray-100 text-[#4B5563] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#374151]">
            Tu carrito de compras está vacío
          </h1>
          <p className="text-sm text-[#4B5563] max-w-md mx-auto">
            Navega por las categorías de Cervezas, Gaseosas, Jugos o Aguas para agregar cajas y presentaciones a tu pedido.
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onExploreCatalog}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-bold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>Explorar Categorías</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-8 items-start">
      {/* Left Column (7 cols): Itemized Products in Cart */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#374151]">
              Mi Carrito de Pedido
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5563]">
              {cartList.length}{' '}
              {cartList.length === 1 ? 'referencia seleccionada' : 'referencias seleccionadas'} ·{' '}
              <span className="font-mono-tabular font-semibold text-[#374151]">
                {totalItems}
              </span>{' '}
              pacas/unidades en total
            </p>
          </div>

          <button
            type="button"
            onClick={clearCart}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Vaciar carrito</span>
          </button>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100 overflow-hidden">
          {cartList.map(({ product, quantity }) => {
            const itemSubtotal = (product.precio || 0) * quantity;

            return (
              <div
                key={product.id}
                className="p-4 flex items-center justify-between gap-3 hover:bg-gray-50/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <BeverageIcon
                    tipo={product.tipoEmpaque}
                    available={true}
                    inCart={true}
                    imageUrl={product.imagen}
                    productName={product.nombre}
                    brandName={product.marca}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-[#4B5563]">
                      <span className="font-semibold text-[#059669]">
                        {product.marca}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{product.presentacion}</span>
                    </div>
                    <p className="text-sm sm:text-base font-bold text-[#374151] truncate">
                      {product.nombre}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-[#4B5563] font-mono-tabular">
                        {formatCOP(product.precio)} c/u
                      </span>
                      <span aria-hidden="true" className="text-xs text-gray-300">
                        ·
                      </span>
                      <span className="text-sm font-extrabold font-mono-tabular text-[#059669]">
                        {formatCOP(itemSubtotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Stepper + Remove */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center rounded-xl border-2 border-[#10B981] bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => decrementItem(product.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#059669] hover:bg-[#10B981]/10 cursor-pointer"
                      aria-label="Restar unidad"
                    >
                      <Minus className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <span className="min-w-[30px] text-center font-mono-tabular text-sm font-bold text-[#374151]">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => incrementItem(product.id)}
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#059669] hover:bg-[#10B981]/10 cursor-pointer"
                      aria-label="Sumar unidad"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(product.id)}
                    className="min-w-[40px] min-h-[40px] rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Eliminar producto del carrito"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column (5 cols): Contiguous Checkout & Delivery Module */}
      <form
        onSubmit={handleConfirmOrder}
        className="lg:col-span-5 rounded-2xl border border-gray-200 bg-gray-50/70 p-5 space-y-4 lg:sticky lg:top-20"
      >
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <h2 className="text-base sm:text-lg font-bold text-[#374151]">
            Datos de Entrega y Facturación
          </h2>
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200">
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

        <div className="space-y-3">
          {customerMode === 'B2B' && (
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                Nombre del Negocio / Establecimiento *
              </label>
              <input
                type="text"
                required
                value={customerProfile.nombreNegocio}
                onChange={(e) =>
                  updateCustomerProfile({ nombreNegocio: e.target.value })
                }
                placeholder="Ej. Tienda y Estanco El Progreso"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {customerMode === 'B2B'
                  ? 'Persona de Contacto *'
                  : 'Nombre Completo *'}
              </label>
              <input
                type="text"
                required
                value={customerProfile.nombreContacto}
                onChange={(e) =>
                  updateCustomerProfile({ nombreContacto: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                {customerMode === 'B2B' ? 'NIT o Cédula *' : 'Cédula *'}
              </label>
              <input
                type="text"
                required
                value={customerProfile.documentoNit}
                onChange={(e) =>
                  updateCustomerProfile({ documentoNit: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                Teléfono / Celular *
              </label>
              <input
                type="tel"
                required
                value={customerProfile.telefono}
                onChange={(e) =>
                  updateCustomerProfile({ telefono: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1">
                Barrio / Sector *
              </label>
              <input
                type="text"
                required
                value={customerProfile.barrioCiudad}
                onChange={(e) =>
                  updateCustomerProfile({ barrioCiudad: e.target.value })
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Dirección Exacta de Entrega *
            </label>
            <input
              type="text"
              required
              value={customerProfile.direccion}
              onChange={(e) =>
                updateCustomerProfile({ direccion: e.target.value })
              }
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Método de Pago Preferido
            </label>
            <select
              value={customerProfile.metodoPagoPreferido}
              onChange={(e) =>
                updateCustomerProfile({
                  metodoPagoPreferido: e.target
                    .value as typeof customerProfile.metodoPagoPreferido,
                })
              }
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none cursor-pointer"
            >
              <option value="Efectivo contra entrega">
                Efectivo contra entrega
              </option>
              <option value="Transferencia Nequi / Bancolombia">
                Transferencia Nequi / Bancolombia
              </option>
              {customerMode === 'B2B' && (
                <option value="Crédito Comercial B2B">
                  Crédito Comercial B2B (Clientes Autorizados)
                </option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Notas de Entrega (Opcional)
            </label>
            <textarea
              rows={2}
              value={notasPedido}
              onChange={(e) => setNotasPedido(e.target.value)}
              placeholder="Ej. Entregar antes de las 4:00 PM, traer envase retornable..."
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Order Totals Box */}
        <div className="bg-white rounded-xl p-4 border border-gray-200 space-y-2">
          <div className="flex justify-between text-xs text-[#4B5563]">
            <span>Total de pacas / unidades</span>
            <span className="font-mono-tabular font-semibold text-[#374151]">
              {totalItems}
            </span>
          </div>
          <div className="flex justify-between text-xs text-[#4B5563]">
            <span>Modalidad de despacho</span>
            <span className="font-semibold text-[#059669]">
              {customerMode === 'B2B' ? 'Ruta Mayorista B2B' : 'Domicilio B2C'}
            </span>
          </div>
          <div className="border-t border-gray-100 pt-2 flex items-baseline justify-between">
            <span className="text-sm font-bold text-[#374151]">
              Total a Pagar
            </span>
            <span className="text-xl font-extrabold font-mono-tabular text-[#059669]">
              {formatCOP(totalPrice)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] active:scale-[0.99] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
        >
          <MessageSquare className="w-5 h-5" />
          <span>Confirmar y Generar Pedido WhatsApp</span>
        </button>
      </form>
    </div>
  );
};
