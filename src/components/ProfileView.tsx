import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  Building2,
  Home,
  RotateCcw,
  Check,
  Clock,
  MessageSquare,
  LogOut,
  Package,
  Truck,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  RefreshCw,
  Plus,
  Minus,
  Trash2,
  Edit3,
  Timer,
  Bell,
  BellOff,
  Sun,
  Moon,
  FileText,
  Download,
  Mail,
  Loader2,
  X,
} from 'lucide-react';
import { useCart, OrderRecord, OrderStatus } from '../context/CartContext';
import { formatCOP, parsePresentationMetrics } from '../data/catalogData';
import { BeverageIcon } from './BeverageIcon';
import {
  downloadOrderInvoicePdf,
  dispatchInvoiceToRegisteredEmail,
  resolveRegisteredEmail,
  getSentInvoicesMap,
  getInvoiceNumberFromOrder,
  InvoiceEmailDispatchRecord,
} from '../utils/invoicePdf';

interface ProfileViewProps {
  onNavigateToCart: () => void;
}

const ORDER_EDIT_WINDOW_MS = 2 * 60 * 1000; // 2 minutes (120 seconds)

const ORDER_STATUS_STEPS: OrderStatus[] = [
  'Recibido',
  'En preparación',
  'En camino',
  'Entregado',
];

const STATUS_META: Record<
  OrderStatus,
  {
    badgeBg: string;
    badgeText: string;
    dotColor: string;
    stepIndex: number;
    icon: React.FC<{ className?: string }>;
  }
> = {
  Recibido: {
    badgeBg: 'bg-sky-50 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800',
    badgeText: 'text-sky-700 dark:text-sky-300',
    dotColor: 'bg-sky-500',
    stepIndex: 0,
    icon: ClipboardCheck,
  },
  'En preparación': {
    badgeBg: 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800',
    badgeText: 'text-amber-700 dark:text-amber-300',
    dotColor: 'bg-amber-500',
    stepIndex: 1,
    icon: Package,
  },
  'En camino': {
    badgeBg: 'bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800',
    badgeText: 'text-teal-700 dark:text-teal-300',
    dotColor: 'bg-teal-500',
    stepIndex: 2,
    icon: Truck,
  },
  Entregado: {
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800',
    badgeText: 'text-[#059669] dark:text-emerald-300',
    dotColor: 'bg-[#10B981]',
    stepIndex: 3,
    icon: CheckCircle2,
  },
};

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onNavigateToCart,
}) => {
  const {
    currentUser,
    logout,
    customerMode,
    setCustomerMode,
    customerProfile,
    updateCustomerProfile,
    orderHistory,
    updateOrderStatus,
    updateOrderItemQuantity,
    removeOrderItem,
    editOrderInCart,
    reorderFromHistory,
    totalItems,
    buildWhatsAppMessage,
    notifications,
    notificationsEnabled,
    desktopPermission,
    requestDesktopPermission,
    setNotificationsEnabled,
    clearNotificationsHistory,
    darkMode,
    toggleDarkMode,
  } = useCart();

  // Order history filters & reorder prompt state
  const [statusFilter, setStatusFilter] = useState<'Todos' | OrderStatus>('Todos');
  const [activeReorderPromptId, setActiveReorderPromptId] = useState<string | null>(null);
  const [reorderedFeedbackId, setReorderedFeedbackId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // PDF Invoice download + Registered Email dispatch state
  const [sentInvoicesMap, setSentInvoicesMap] = useState<
    Record<string, InvoiceEmailDispatchRecord>
  >(() => getSentInvoicesMap());
  const [downloadingInvoiceOrderId, setDownloadingInvoiceOrderId] = useState<
    string | null
  >(null);
  const [activeInvoiceBanner, setActiveInvoiceBanner] =
    useState<InvoiceEmailDispatchRecord | null>(null);

  const activeRegisteredEmail = useMemo(
    () =>
      resolveRegisteredEmail(
        undefined,
        currentUser?.usernameOrEmail,
        customerProfile.correoElectronico
      ),
    [currentUser?.usernameOrEmail, customerProfile.correoElectronico]
  );

  const handleDownloadAndEmailInvoice = async (
    order: OrderRecord,
    effectiveStatus: OrderStatus
  ) => {
    if (downloadingInvoiceOrderId === order.id) return;
    setDownloadingInvoiceOrderId(order.id);

    const targetEmail = resolveRegisteredEmail(
      order,
      currentUser?.usernameOrEmail,
      customerProfile.correoElectronico
    );

    try {
      // 1. Generate and download the PDF summary invoice immediately
      downloadOrderInvoicePdf(order, effectiveStatus, targetEmail);

      // 2. Dispatch the invoice summary to the user's registered email address
      const dispatchRecord = await dispatchInvoiceToRegisteredEmail(
        order,
        effectiveStatus,
        targetEmail
      );

      setSentInvoicesMap((prev) => ({
        ...prev,
        [order.id]: dispatchRecord,
      }));
      setActiveInvoiceBanner(dispatchRecord);
    } finally {
      setDownloadingInvoiceOrderId(null);
    }
  };

  // Live 100ms tick to smoothly animate the 2-minute circular progress bar and auto-lock order
  useEffect(() => {
    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      orderHistory.forEach((ord) => {
        const elapsed = current - new Date(ord.fechaIso).getTime();
        if (elapsed >= ORDER_EDIT_WINDOW_MS && (!ord.estado || ord.estado === 'Recibido')) {
          updateOrderStatus(ord.id, 'En preparación');
        }
      });
    }, 100);

    return () => clearInterval(interval);
  }, [orderHistory, updateOrderStatus]);

  const getEffectiveStatus = (ord: OrderRecord): OrderStatus => {
    const elapsed = nowMs - new Date(ord.fechaIso).getTime();
    if (elapsed >= ORDER_EDIT_WINDOW_MS && (!ord.estado || ord.estado === 'Recibido')) {
      return 'En preparación';
    }
    return ord.estado || 'Recibido';
  };

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'Todos') return orderHistory;
    return orderHistory.filter((ord) => getEffectiveStatus(ord) === statusFilter);
  }, [orderHistory, statusFilter, nowMs]);

  const statusCounts = useMemo(() => {
    const counts: Record<'Todos' | OrderStatus, number> = {
      Todos: orderHistory.length,
      Recibido: 0,
      'En preparación': 0,
      'En camino': 0,
      Entregado: 0,
    };
    for (const ord of orderHistory) {
      const st = getEffectiveStatus(ord);
      if (counts[st] !== undefined) {
        counts[st] += 1;
      }
    }
    return counts;
  }, [orderHistory, nowMs]);

  const handleReorderClick = (order: OrderRecord) => {
    if (totalItems > 0) {
      setActiveReorderPromptId((prev) => (prev === order.id ? null : order.id));
    } else {
      executeReorder(order, 'replace');
    }
  };

  const executeReorder = (order: OrderRecord, mode: 'replace' | 'merge') => {
    reorderFromHistory(order, mode);
    setActiveReorderPromptId(null);
    setReorderedFeedbackId(order.id);
    setTimeout(() => {
      setReorderedFeedbackId(null);
      onNavigateToCart();
    }, 350);
  };

  const handleEditOrderInCart = (order: OrderRecord) => {
    editOrderInCart(order);
    onNavigateToCart();
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header + Session Account Card + Logout */}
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
            Administra tus datos de entrega y revisa el historial de tus pedidos
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-[#374151] dark:text-slate-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Modo Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#059669]" />
                <span>Modo Oscuro</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={logout}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/50 text-[#374151] dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Customer Profile Form */}
        <div className="lg:col-span-5 space-y-6">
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

            <div className="grid grid-cols-1 gap-3.5">
              {customerMode === 'B2B' && (
                <div>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
              </div>

              <div>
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

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Barrio / Ciudad
                </label>
                <input
                  type="text"
                  value={customerProfile.barrioCiudad}
                  onChange={(e) =>
                    updateCustomerProfile({ barrioCiudad: e.target.value })
                  }
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Correo Registrado (Envío de Facturas PDF)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#059669] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={
                      customerProfile.correoElectronico !== undefined
                        ? customerProfile.correoElectronico
                        : activeRegisteredEmail
                    }
                    onChange={(e) =>
                      updateCustomerProfile({ correoElectronico: e.target.value })
                    }
                    placeholder={activeRegisteredEmail}
                    className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-[#4B5563] mt-1">
                  Las facturas PDF descargadas desde el historial se enviarán automáticamente a{' '}
                  <strong className="text-[#059669]">{activeRegisteredEmail}</strong>.
                </p>
              </div>
            </div>
          </section>

          {/* Push & Desktop Notification Center */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    notificationsEnabled
                      ? 'bg-[#10B981]/10 text-[#059669]'
                      : 'bg-gray-100 text-[#4B5563]'
                  }`}
                >
                  {notificationsEnabled ? (
                    <Bell className="w-5 h-5" />
                  ) : (
                    <BellOff className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#374151]">
                    Notificaciones Push y de Escritorio
                  </h2>
                  <p className="text-xs text-[#4B5563]">
                    Alertas automáticas cuando tu pedido pase de{' '}
                    <strong>En preparación</strong> a <strong>En camino</strong> o{' '}
                    <strong>Entregado</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                  notificationsEnabled
                    ? 'bg-[#10B981] text-white'
                    : 'bg-gray-100 text-[#4B5563] hover:bg-gray-200'
                }`}
              >
                {notificationsEnabled ? 'Activas' : 'Pausadas'}
              </button>
            </div>

            {/* Browser / Desktop Notification Permission Controls */}
            <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#374151]">
                  Estado de alertas del navegador / escritorio:
                </p>
                <p className="text-[11px] text-[#4B5563]">
                  {desktopPermission === 'granted'
                    ? 'Permiso concedido · Recibirás alertas nativas de escritorio y avisos en pantalla.'
                    : desktopPermission === 'denied'
                    ? 'Bloqueado en navegador · Las alertas Push se mostrarán en pantalla con aviso sonoro.'
                    : desktopPermission === 'unsupported'
                    ? 'Modo embebido · Las alertas Push se mostrarán en pantalla en tiempo real.'
                    : 'Activa el permiso para recibir avisos nativos en tu escritorio además de la app.'}
                </p>
              </div>

              {desktopPermission === 'default' && (
                <button
                  type="button"
                  onClick={() => {
                    void requestDesktopPermission();
                  }}
                  className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white hover:bg-emerald-50 text-[#059669] border border-[#10B981] text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  Permitir en escritorio
                </button>
              )}
            </div>

            {/* Recent Notification Feed */}
            {notifications.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#374151]">
                    Alertas recientes ({notifications.length})
                  </span>
                  <button
                    type="button"
                    onClick={clearNotificationsHistory}
                    className="text-[11px] font-semibold text-[#4B5563] hover:text-red-600 cursor-pointer"
                  >
                    Limpiar historial
                  </button>
                </div>

                <div className="max-h-52 overflow-y-auto space-y-2 pr-0.5">
                  {notifications.slice(0, 8).map((item) => {
                    const timeStr = new Date(item.timestampIso).toLocaleTimeString(
                      'es-CO',
                      {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      }
                    );
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-gray-200/80 bg-gray-50/70 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#059669]">
                            {item.previousStatus} → {item.newStatus}
                          </span>
                          <span className="text-[10px] font-mono-tabular text-[#4B5563]">
                            {timeStr}
                          </span>
                        </div>
                        <p className="font-bold text-[#374151]">{item.title}</p>
                        <p className="text-[11px] text-[#4B5563] leading-snug">
                          {item.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#4B5563] bg-gray-50 rounded-xl p-3 border border-gray-100">
                Aún no se han emitido alertas. Cuando un pedido pase de{' '}
                <strong>En preparación</strong> a <strong>En camino</strong> o{' '}
                <strong>Entregado</strong>, verás la notificación aquí y en pantalla.
              </p>
            )}
          </section>
        </div>

        {/* Right Column (7 cols): Order History */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#059669]" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#374151]">
                    Historial de Pedidos ({orderHistory.length})
                  </h2>
                  <p className="text-xs text-[#4B5563]">
                    Disponerás de 2 minutos tras cada compra por si deseas agregar o quitar algún producto · Descarga tu factura PDF con envío al correo
                  </p>
                </div>
              </div>
            </div>

            {/* Confirmation Banner when an Invoice PDF is Downloaded & Sent to Registered Email */}
            <AnimatePresence initial={false}>
              {activeInvoiceBanner && (
                <motion.div
                  key={activeInvoiceBanner.orderId + activeInvoiceBanner.sentAtIso}
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, y: -6, height: 0 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  className="rounded-xl border border-[#10B981] bg-emerald-50/80 dark:bg-emerald-950/40 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#10B981] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <p className="font-bold text-[#374151] dark:text-slate-100">
                        Factura {activeInvoiceBanner.invoiceNumber} descargada (
                        {activeInvoiceBanner.fileName}) y enviada por correo
                      </p>
                      <p className="text-[#4B5563] dark:text-slate-300">
                        Se envió copia del resumen y factura del pedido{' '}
                        <strong>{activeInvoiceBanner.orderId}</strong> al correo registrado:{' '}
                        <strong className="text-[#059669] dark:text-emerald-400">
                          {activeInvoiceBanner.recipientEmail}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <a
                      href={activeInvoiceBanner.mailtoFallbackUrl}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-emerald-100/60 text-[#059669] dark:text-emerald-300 border border-[#10B981]/50 text-[11px] font-bold flex items-center gap-1 transition-colors"
                      title="Abrir copia de respaldo en tu aplicación de correo"
                    >
                      <Mail className="w-3 h-3" />
                      <span>Abrir en Correo</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveInvoiceBanner(null)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[#4B5563] hover:text-[#374151] hover:bg-emerald-100/50 cursor-pointer"
                      aria-label="Cerrar confirmación de factura"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Status Filter Bar */}
            {orderHistory.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {(['Todos', ...ORDER_STATUS_STEPS] as const).map((st) => {
                  const isSelected = statusFilter === st;
                  const count = statusCounts[st] || 0;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-[#10B981] text-white shadow-xs'
                          : 'bg-gray-100 hover:bg-gray-200/80 text-[#374151]'
                      }`}
                    >
                      <span>{st}</span>
                      <span
                        className={`font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-md ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-[#4B5563]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {orderHistory.length === 0 ? (
              <div className="rounded-xl bg-gray-50 p-6 text-center border border-gray-100 space-y-2">
                <div className="w-11 h-11 rounded-2xl bg-[#10B981]/10 text-[#059669] flex items-center justify-center mx-auto">
                  <Package className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-[#374151]">
                  Aún no tienes pedidos registrados en tu historial
                </p>
                <p className="text-xs text-[#4B5563] max-w-md mx-auto">
                  Cuando confirmes tu compra desde el carrito, aparecerá aquí con su estado y tendrás 2 minutos para agregar o quitar productos si lo necesitas.
                </p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-xl bg-gray-50 p-6 text-center border border-gray-100 space-y-2">
                <p className="text-sm font-semibold text-[#374151]">
                  No hay pedidos en estado "{statusFilter}"
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('Todos')}
                  className="text-xs font-bold text-[#059669] hover:underline cursor-pointer"
                >
                  Ver todos los pedidos ({orderHistory.length})
                </button>
              </div>
            ) : (
              <motion.div layout className="space-y-4">
                <AnimatePresence initial={false}>
                  {filteredOrders.map((order, orderIdx) => {
                    const currentStatus = getEffectiveStatus(order);
                    const elapsedMs = nowMs - new Date(order.fechaIso).getTime();
                    const remainingEditMs = Math.max(0, ORDER_EDIT_WINDOW_MS - elapsedMs);
                    const canModifyOrder =
                      remainingEditMs > 0 && currentStatus === 'Recibido';
                    const remainingPct = Math.min(
                      100,
                      Math.max(0, (remainingEditMs / ORDER_EDIT_WINDOW_MS) * 100)
                    );
                    const isCriticalTime = remainingEditMs <= 15 * 1000;
                    const isWarningTime =
                      !isCriticalTime && remainingEditMs <= 45 * 1000;

                    const ringStrokeColor = isCriticalTime
                      ? '#EF4444'
                      : isWarningTime
                      ? '#F59E0B'
                      : '#10B981';

                    const statusMeta = STATUS_META[currentStatus] || STATUS_META.Recibido;
                    const StatusIcon = statusMeta.icon;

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

                    const isPromptOpen = activeReorderPromptId === order.id;
                    const isReordered = reorderedFeedbackId === order.id;

                    // SVG circle metrics for the 68x68px Circular Progress Bar
                    const size = 68;
                    const strokeWidth = 5.5;
                    const center = size / 2;
                    const radius = center - strokeWidth;
                    const circumference = 2 * Math.PI * radius;
                    const strokeDashoffset =
                      circumference - (remainingPct / 100) * circumference;

                    return (
                      <motion.div
                        key={order.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97 }}
                        transition={{
                          duration: 0.32,
                          delay: orderIdx * 0.05,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors bg-white ${
                          canModifyOrder
                            ? 'border-[#10B981] shadow-xs'
                            : 'border-gray-200 hover:border-[#10B981]/60'
                        }`}
                      >
                        {/* Top row: Order ID, Date, Status Badge & Total */}
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                              <span className="font-mono-tabular font-bold text-[#374151]">
                                {order.id}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{dateFormatted}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#059669]">
                                Canal {order.modoCliente}
                              </span>
                            </div>
                            <p className="text-sm sm:text-base font-bold text-[#374151]">
                              {order.modoCliente === 'B2B' && order.cliente.nombreNegocio
                                ? order.cliente.nombreNegocio
                                : order.cliente.nombreContacto}
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="text-base sm:text-lg font-extrabold font-mono-tabular text-[#059669]">
                              {formatCOP(order.totalValor)}
                            </span>
                            <p className="text-xs text-[#4B5563] font-mono-tabular">
                              {order.totalUnidades} pacas / unid
                            </p>
                          </div>
                        </div>

                        {/* Read-Only Order Status Progress */}
                        <div className="rounded-xl bg-gray-50/90 border border-gray-200/80 p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${statusMeta.badgeBg} ${statusMeta.badgeText}`}
                            >
                              <StatusIcon className="w-3.5 h-3.5" />
                              <span>Estado: {currentStatus}</span>
                            </span>

                            <span className="text-[11px] font-medium text-[#4B5563]">
                              {canModifyOrder
                                ? 'Abierto temporalmente para ajustes del cliente'
                                : 'Bloqueado para ediciones · Pedido confirmado'}
                            </span>
                          </div>

                          {/* 4-Step Informative Progress Bar */}
                          <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                            {ORDER_STATUS_STEPS.map((step, idx) => {
                              const isCompleted = idx <= statusMeta.stepIndex;
                              const isCurrent = idx === statusMeta.stepIndex;
                              return (
                                <div key={step} className="text-left">
                                  <div
                                    className={`h-1.5 rounded-full transition-colors ${
                                      isCompleted ? 'bg-[#10B981]' : 'bg-gray-200'
                                    }`}
                                  />
                                  <span
                                    className={`block text-[10px] sm:text-[11px] mt-1 truncate ${
                                      isCurrent
                                        ? 'font-bold text-[#059669]'
                                        : isCompleted
                                        ? 'font-semibold text-[#374151]'
                                        : 'text-gray-400'
                                    }`}
                                  >
                                    {step}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Logistics Transition Actions for En preparación -> En camino / Entregado */}
                          {(currentStatus === 'En preparación' ||
                            currentStatus === 'En camino') && (
                            <div className="pt-2 border-t border-gray-200/70 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] text-[#4B5563]">
                                {currentStatus === 'En preparación'
                                  ? 'Alistando pedido en bodega · Pasará automáticamente a "En camino" o puedes avanzar el estado ahora:'
                                  : 'Repartidor en ruta · Pasará automáticamente a "Entregado" o confirma la entrega ahora:'}
                              </span>

                              <div className="flex flex-wrap items-center gap-1.5">
                                {currentStatus === 'En preparación' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderStatus(order.id, 'En camino')
                                    }
                                    className="min-h-[32px] px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                  >
                                    <Truck className="w-3.5 h-3.5" />
                                    <span>Pasar a En camino</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    updateOrderStatus(order.id, 'Entregado')
                                  }
                                  className="min-h-[32px] px-3 py-1 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Marcar Entregado</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Animated Circular Progress Bar (ONLY for active orders within the 2-minute window) */}
                        <AnimatePresence initial={false}>
                          {canModifyOrder && (
                            <motion.div
                              key={`timer-${order.id}`}
                              initial={{ opacity: 0, scale: 0.95, y: -8 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -6 }}
                              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                              className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                                isCriticalTime
                                  ? 'border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30'
                                  : isWarningTime
                                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                                  : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                {/* Left: 68x68px Circular Progress Bar with ONLY Centered MM:SS */}
                                <div className="flex items-center gap-3.5">
                                  <motion.div
                                    initial={{ scale: 0.75, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{
                                      type: 'spring',
                                      stiffness: 260,
                                      damping: 20,
                                    }}
                                    className="relative w-[68px] h-[68px] flex items-center justify-center shrink-0 bg-white dark:bg-slate-800 rounded-full shadow-xs"
                                    role="progressbar"
                                    aria-valuenow={Math.round(remainingPct)}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-label="Tiempo restante para editar el pedido"
                                  >
                                    <svg
                                      className="w-[68px] h-[68px] -rotate-90"
                                      viewBox={`0 0 ${size} ${size}`}
                                    >
                                      {/* Background Track Circle */}
                                      <circle
                                        cx={center}
                                        cy={center}
                                        r={radius}
                                        fill="none"
                                        stroke={darkMode ? '#334155' : '#E5E7EB'}
                                        strokeWidth={strokeWidth}
                                      />
                                      {/* Smoothly Depleting Progress Arc */}
                                      <motion.circle
                                        cx={center}
                                        cy={center}
                                        r={radius}
                                        fill="none"
                                        stroke={ringStrokeColor}
                                        strokeWidth={strokeWidth}
                                        strokeLinecap="round"
                                        strokeDasharray={circumference}
                                        animate={{
                                          strokeDashoffset,
                                          stroke: ringStrokeColor,
                                        }}
                                        transition={{
                                          duration: 0.12,
                                          ease: 'linear',
                                        }}
                                      />
                                    </svg>
                                    {/* Centered Time Readout ONLY (no percentage) */}
                                    <div className="absolute inset-0 flex items-center justify-center text-center">
                                      <span
                                        className={`text-sm font-extrabold font-mono-tabular leading-none ${
                                          isCriticalTime
                                            ? 'text-red-600'
                                            : isWarningTime
                                            ? 'text-amber-700'
                                            : 'text-[#059669]'
                                        }`}
                                      >
                                        {formatCountdown(remainingEditMs)}
                                      </span>
                                    </div>
                                  </motion.div>

                                  <div className="space-y-1">
                                    <div className="flex items-center gap-1.5">
                                      <Timer
                                        className={`w-4 h-4 shrink-0 ${
                                          isCriticalTime
                                            ? 'text-red-600'
                                            : isWarningTime
                                            ? 'text-amber-600'
                                            : 'text-[#059669]'
                                        }`}
                                      />
                                      <span className="text-xs sm:text-sm font-bold text-[#374151]">
                                        Tiempo límite para editar pedido (2 min)
                                      </span>
                                    </div>
                                    <p className="text-xs text-[#4B5563] leading-relaxed">
                                      Ajusta cantidades con <strong>+ / -</strong> abajo o abre el pedido en el carrito para agregar o quitar productos antes de que se bloquee.
                                    </p>
                                  </div>
                                </div>

                                {/* Right: Edit in Cart & Lock Immediately Buttons */}
                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleEditOrderInCart(order)}
                                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Agregar o quitar en Carrito</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderStatus(order.id, 'En preparación')
                                    }
                                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-gray-100 text-[#374151] border border-gray-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                                    title="Bloquear y confirmar el pedido ahora sin esperar los 2 minutos"
                                  >
                                    <Check className="w-3.5 h-3.5 text-[#059669]" />
                                    <span>Confirmar ya</span>
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Purchased Products List with Staggered Framer Motion Animations */}
                        <div className="rounded-xl border border-gray-100 bg-gray-50/50 divide-y divide-gray-100 overflow-hidden">
                          <AnimatePresence initial={false}>
                            {order.items.map((item, idx) => {
                              const { tipoEmpaque } = parsePresentationMetrics(
                                item.nombre,
                                item.presentacion
                              );
                              return (
                                <motion.div
                                  key={`${order.id}-${item.productId || item.nombre}-${idx}`}
                                  layout
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={{ opacity: 0, x: 12 }}
                                  transition={{
                                    duration: 0.22,
                                    delay: idx * 0.04,
                                    ease: 'easeOut',
                                  }}
                                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-xs"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="scale-75 -my-2 -mx-1.5 shrink-0">
                                      <BeverageIcon
                                        tipo={tipoEmpaque}
                                        available
                                        imageUrl={item.imagen}
                                        productName={item.nombre}
                                        brandName={item.marca}
                                      />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-bold text-[#374151] truncate">
                                        <span className="font-mono-tabular text-[#059669]">
                                          {item.cantidad}x
                                        </span>{' '}
                                        {item.nombre}
                                      </p>
                                      <p className="text-[11px] text-[#4B5563] truncate">
                                        {item.presentacion} ·{' '}
                                        <span className="font-mono-tabular">
                                          {formatCOP(item.precioUnitario)} c/u
                                        </span>
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2.5 shrink-0">
                                    {canModifyOrder && (
                                      <div className="flex items-center gap-1">
                                        <div className="flex items-center rounded-lg border border-gray-200 bg-white overflow-hidden">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateOrderItemQuantity(order.id, idx, -1)
                                            }
                                            className="w-7 h-7 flex items-center justify-center text-[#059669] hover:bg-gray-100 transition-colors cursor-pointer"
                                            title="Disminuir cantidad"
                                          >
                                            <Minus className="w-3.5 h-3.5" />
                                          </button>
                                          <span className="min-w-[22px] text-center font-mono-tabular font-bold text-[#374151]">
                                            {item.cantidad}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateOrderItemQuantity(order.id, idx, 1)
                                            }
                                            className="w-7 h-7 flex items-center justify-center text-[#059669] hover:bg-gray-100 transition-colors cursor-pointer"
                                            title="Aumentar cantidad"
                                          >
                                            <Plus className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => removeOrderItem(order.id, idx)}
                                          className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
                                          title="Quitar este producto del pedido"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}

                                    <span className="font-mono-tabular font-bold text-[#374151] min-w-[72px] text-right">
                                      {formatCOP(item.precioUnitario * item.cantidad)}
                                    </span>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>

                        {order.notas && order.notas.trim() !== '' && (
                          <p className="text-xs text-[#4B5563] italic bg-gray-50 px-3 py-2 rounded-lg">
                            Nota del pedido: "{order.notas}"
                          </p>
                        )}

                        {/* Reorder Prompt when Cart is Non-Empty */}
                        <AnimatePresence initial={false}>
                          {isPromptOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.22, ease: 'easeOut' }}
                              className="rounded-xl border-2 border-[#10B981] bg-[#10B981]/[0.05] p-3.5 space-y-2.5 overflow-hidden"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-[#374151]">
                                  Ya tienes {totalItems} producto(s) en tu carrito actual. ¿Cómo deseas volver a ordenar?
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setActiveReorderPromptId(null)}
                                  className="text-xs font-semibold text-[#4B5563] hover:text-[#374151] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => executeReorder(order, 'merge')}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Layers className="w-3.5 h-3.5" />
                                  <span>Sumar al carrito actual</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => executeReorder(order, 'replace')}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-gray-100 text-[#374151] border border-gray-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="w-3.5 h-3.5 text-[#059669]" />
                                  <span>Reemplazar carrito actual</span>
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Action Buttons: Reorder, Descargar Factura (PDF + Email), & Resend via WhatsApp */}
                        <div className="space-y-2.5 pt-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleReorderClick(order)}
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                            >
                              {isReordered ? (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span>Cargado al carrito</span>
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Volver a ordenar</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                void handleDownloadAndEmailInvoice(
                                  order,
                                  currentStatus
                                );
                              }}
                              disabled={downloadingInvoiceOrderId === order.id}
                              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/60 text-[#059669] dark:text-emerald-300 border border-[#10B981]/50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                              title={`Descargar Factura PDF (${getInvoiceNumberFromOrder(
                                order.id
                              )}) y enviar copia a ${resolveRegisteredEmail(
                                order,
                                currentUser?.usernameOrEmail,
                                customerProfile.correoElectronico
                              )}`}
                            >
                              {downloadingInvoiceOrderId === order.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#059669]" />
                                  <span>Generando PDF y enviando...</span>
                                </>
                              ) : (
                                <>
                                  <FileText className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                                  <span>Descargar Factura</span>
                                  <Download className="w-3 h-3 opacity-80" />
                                </>
                              )}
                            </button>

                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#374151] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-[#059669]" />
                              <span>Reenviar por WhatsApp</span>
                            </a>
                          </div>

                          {/* Per-Order Registered Email Delivery Status Pill */}
                          {sentInvoicesMap[order.id] ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70 px-3 py-2 text-[11px]">
                              <div className="flex items-center gap-1.5 text-[#374151] dark:text-slate-200">
                                <Mail className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400 shrink-0" />
                                <span>
                                  Factura{' '}
                                  <strong className="font-mono-tabular">
                                    {sentInvoicesMap[order.id].invoiceNumber}
                                  </strong>{' '}
                                  enviada al correo registrado:{' '}
                                  <strong className="text-[#059669] dark:text-emerald-400">
                                    {sentInvoicesMap[order.id].recipientEmail}
                                  </strong>{' '}
                                  (
                                  {new Date(
                                    sentInvoicesMap[order.id].sentAtIso
                                  ).toLocaleTimeString('es-CO', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                  )
                                </span>
                              </div>

                              <a
                                href={sentInvoicesMap[order.id].mailtoFallbackUrl}
                                className="font-bold text-[#059669] dark:text-emerald-400 hover:underline flex items-center gap-1 shrink-0"
                              >
                                <span>Ver copia de correo</span>
                              </a>
                            </div>
                          ) : (
                            <p className="text-[11px] text-[#4B5563] flex items-center gap-1.5 pl-0.5">
                              <Mail className="w-3 h-3 text-[#059669] shrink-0" />
                              <span>
                                Al descargar la factura PDF se enviará automáticamente a tu correo registrado:{' '}
                                <strong className="text-[#374151]">
                                  {resolveRegisteredEmail(
                                    order,
                                    currentUser?.usernameOrEmail,
                                    customerProfile.correoElectronico
                                  )}
                                </strong>
                              </span>
                            </p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
