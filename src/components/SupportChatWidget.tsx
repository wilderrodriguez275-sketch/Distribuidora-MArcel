import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Headset,
  X,
  Send,
  Package,
  Truck,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  ExternalLink,
  Clock,
  Sparkles,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { useCart, OrderRecord, OrderStatus } from '../context/CartContext';
import { formatCOP } from '../data/catalogData';
import {
  downloadOrderInvoicePdf,
  dispatchInvoiceToRegisteredEmail,
  resolveRegisteredEmail,
  getInvoiceNumberFromOrder,
} from '../utils/invoicePdf';

interface SupportChatWidgetProps {
  onNavigateToProfile: () => void;
  onNavigateToCart: () => void;
  hasFloatingCartBar?: boolean;
}

interface SupportChatMessage {
  id: string;
  sender: 'user' | 'support';
  text: string;
  timestampIso: string;
  orderId?: string;
  orderStatus?: OrderStatus;
  actionType?:
    | 'view_orders'
    | 'edit_in_cart'
    | 'download_invoice'
    | 'open_whatsapp';
}

const SUPPORT_CHAT_STORAGE_KEY = 'marcel_support_chat_messages_v1';
const ORDER_EDIT_WINDOW_MS = 2 * 60 * 1000;

const QUICK_INQUIRIES = [
  {
    id: 'status',
    label: '¿Estado y tiempo de entrega?',
    prompt: '¿Cuál es el estado actual y tiempo estimado de entrega de mi pedido?',
  },
  {
    id: 'modify',
    label: 'Modificar productos del pedido',
    prompt: 'Necesito agregar o corregir productos en mi pedido activo.',
  },
  {
    id: 'invoice',
    label: 'Descargar y enviar factura PDF',
    prompt: 'Deseo descargar la factura PDF de este pedido y recibirla en mi correo.',
  },
  {
    id: 'address',
    label: 'Actualizar datos de entrega',
    prompt: 'Quiero confirmar o actualizar la dirección y teléfono de entrega.',
  },
  {
    id: 'payment',
    label: 'Método de pago y facturación',
    prompt: 'Tengo una consulta sobre el método de pago y soporte de facturación.',
  },
] as const;

export const SupportChatWidget: React.FC<SupportChatWidgetProps> = ({
  onNavigateToProfile,
  onNavigateToCart,
  hasFloatingCartBar = false,
}) => {
  const {
    currentUser,
    customerProfile,
    orderHistory,
    editOrderInCart,
  } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Update clock every 5 seconds to compute accurate order status and 2-min edit window
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const getEffectiveStatus = (ord: OrderRecord): OrderStatus => {
    const elapsed = nowMs - new Date(ord.fechaIso).getTime();
    if (
      elapsed >= ORDER_EDIT_WINDOW_MS &&
      (!ord.estado || ord.estado === 'Recibido')
    ) {
      return 'En preparación';
    }
    return ord.estado || 'Recibido';
  };

  // Active orders are Recibido, En preparación, or En camino
  const activeOrders = useMemo(() => {
    return orderHistory.filter((ord) => {
      const st = getEffectiveStatus(ord);
      return (
        st === 'Recibido' || st === 'En preparación' || st === 'En camino'
      );
    });
  }, [orderHistory, nowMs]);

  // Selectable orders: prioritize active orders, or show up to 5 most recent orders
  const selectableOrders = useMemo(() => {
    if (activeOrders.length > 0) return activeOrders;
    return orderHistory.slice(0, 5);
  }, [activeOrders, orderHistory]);

  // Keep selectedOrderId synced with the latest active or recent order
  useEffect(() => {
    if (selectableOrders.length === 0) {
      setSelectedOrderId('');
      return;
    }
    const exists = selectableOrders.some((o) => o.id === selectedOrderId);
    if (!exists) {
      setSelectedOrderId(selectableOrders[0].id);
    }
  }, [selectableOrders, selectedOrderId]);

  const selectedOrder = useMemo(
    () => orderHistory.find((o) => o.id === selectedOrderId) || selectableOrders[0],
    [orderHistory, selectableOrders, selectedOrderId]
  );

  const [messages, setMessages] = useState<SupportChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(SUPPORT_CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'welcome-support-msg',
        sender: 'support',
        text: '¡Hola! Bienvenido al Centro de Soporte Técnico y Logístico de Distribuidora Marcel. Selecciona tu pedido activo o toca una consulta rápida para ayudarte al instante.',
        timestampIso: new Date().toISOString(),
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        SUPPORT_CHAT_STORAGE_KEY,
        JSON.stringify(messages.slice(-40))
      );
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setUnreadSupportCount(0);
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  }, [isOpen, messages.length, isTyping]);

  const buildSupportReply = (
    userText: string,
    targetOrder?: OrderRecord
  ): Omit<SupportChatMessage, 'id' | 'timestampIso'> => {
    const q = userText.toLowerCase();
    const registeredEmail = resolveRegisteredEmail(
      targetOrder,
      currentUser?.usernameOrEmail,
      customerProfile.correoElectronico
    );

    if (!targetOrder) {
      return {
        sender: 'support',
        text: `Actualmente no tienes pedidos registrados en curso. Puedes armar tu pedido desde el catálogo o revisar tus datos de entrega (${customerProfile.direccion}, ${customerProfile.barrioCiudad}) en la pestaña Perfil. Si necesitas asistencia directa, contáctanos por WhatsApp.`,
        actionType: 'open_whatsapp',
      };
    }

    const status = getEffectiveStatus(targetOrder);
    const elapsedMs = Date.now() - new Date(targetOrder.fechaIso).getTime();
    const remainingEditSec = Math.max(
      0,
      Math.ceil((ORDER_EDIT_WINDOW_MS - elapsedMs) / 1000)
    );
    const canModify = remainingEditSec > 0 && status === 'Recibido';
    const invoiceNum = getInvoiceNumberFromOrder(targetOrder.id);

    if (
      q.includes('factura') ||
      q.includes('pdf') ||
      q.includes('correo') ||
      q.includes('recibo')
    ) {
      return {
        sender: 'support',
        orderId: targetOrder.id,
        orderStatus: status,
        text: `La factura ${invoiceNum} del pedido ${targetOrder.id} por ${formatCOP(
          targetOrder.totalValor
        )} está lista. Puedes descargar el PDF y enviarlo automáticamente a tu correo registrado (${registeredEmail}) usando el botón de abajo.`,
        actionType: 'download_invoice',
      };
    }

    if (
      q.includes('modificar') ||
      q.includes('agregar') ||
      q.includes('quitar') ||
      q.includes('cambiar prod') ||
      q.includes('corregir')
    ) {
      if (canModify) {
        return {
          sender: 'support',
          orderId: targetOrder.id,
          orderStatus: status,
          text: `¡Estás a tiempo! Tu pedido ${targetOrder.id} aún está en estado "Recibido" y dispones de ${remainingEditSec} segundos para editar cantidades o cargarlo de nuevo al carrito sin recargo.`,
          actionType: 'edit_in_cart',
        };
      }
      return {
        sender: 'support',
        orderId: targetOrder.id,
        orderStatus: status,
        text: `El pedido ${targetOrder.id} ya superó los 2 minutos de edición inicial y se encuentra en estado "${status}". Si necesitas adicionar referencias urgentes, escríbenos directamente a despacho por WhatsApp indicando el código ${targetOrder.id}.`,
        actionType: 'open_whatsapp',
      };
    }

    if (
      q.includes('dirección') ||
      q.includes('direccion') ||
      q.includes('teléfono') ||
      q.includes('telefono') ||
      q.includes('entrega') && q.includes('datos')
    ) {
      return {
        sender: 'support',
        orderId: targetOrder.id,
        orderStatus: status,
        text: `El pedido ${targetOrder.id} está programado para entregarse en: ${targetOrder.cliente.direccion} (${targetOrder.cliente.barrioCiudad}), teléfono de contacto ${targetOrder.cliente.telefono}. Puedes actualizar tu ficha en Perfil o notificar al transportador.`,
        actionType: 'view_orders',
      };
    }

    if (q.includes('pago') || q.includes('nequi') || q.includes('efectivo') || q.includes('crédito')) {
      return {
        sender: 'support',
        orderId: targetOrder.id,
        orderStatus: status,
        text: `El método de pago registrado para el pedido ${targetOrder.id} (${formatCOP(
          targetOrder.totalValor
        )}) es "${targetOrder.cliente.metodoPagoPreferido}". También puedes descargar tu factura ${invoiceNum} en PDF para soporte contable.`,
        actionType: 'download_invoice',
      };
    }

    // Default: Status & delivery ETA inquiry
    const etaMessage =
      status === 'Recibido'
        ? `Tu pedido ${targetOrder.id} (${targetOrder.totalUnidades} unid. · ${formatCOP(
            targetOrder.totalValor
          )}) acaba de ser recibido. En menos de 2 minutos pasará a alistamiento en bodega.`
        : status === 'En preparación'
        ? `Tu pedido ${targetOrder.id} (${targetOrder.totalUnidades} unid. · ${formatCOP(
            targetOrder.totalValor
          )}) está en alistamiento y empaque en bodega ("En preparación"). Pronto saldrá a ruta hacia ${targetOrder.cliente.direccion}.`
        : status === 'En camino'
        ? `¡Tu pedido ${targetOrder.id} va "En camino"! El repartidor se dirige a ${targetOrder.cliente.direccion} (${targetOrder.cliente.barrioCiudad}). Ten listo el pago (${targetOrder.cliente.metodoPagoPreferido}).`
        : `El pedido ${targetOrder.id} figura como "Entregado" en ${targetOrder.cliente.direccion}. Puedes descargar su factura ${invoiceNum} o volver a ordenarlo desde tu Perfil.`;

    return {
      sender: 'support',
      orderId: targetOrder.id,
      orderStatus: status,
      text: etaMessage,
      actionType: 'view_orders',
    };
  };

  const handleSendMessage = (customPrompt?: string) => {
    const textToSend = (customPrompt ?? inputValue).trim();
    if (!textToSend) return;

    const userMsg: SupportChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestampIso: new Date().toISOString(),
      orderId: selectedOrder?.id,
      orderStatus: selectedOrder ? getEffectiveStatus(selectedOrder) : undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) {
      setInputValue('');
    }
    setIsTyping(true);

    const targetOrderSnapshot = selectedOrder;
    setTimeout(() => {
      const replyData = buildSupportReply(textToSend, targetOrderSnapshot);
      const supportMsg: SupportChatMessage = {
        id: `sup-${Date.now()}`,
        timestampIso: new Date().toISOString(),
        ...replyData,
      };
      setMessages((prev) => [...prev, supportMsg]);
      setIsTyping(false);
      if (!isOpen) {
        setUnreadSupportCount((c) => c + 1);
      }
    }, 380);
  };

  const handleActionClick = async (msg: SupportChatMessage) => {
    const relatedOrder =
      orderHistory.find((o) => o.id === msg.orderId) || selectedOrder;

    if (msg.actionType === 'view_orders') {
      setIsOpen(false);
      onNavigateToProfile();
      return;
    }

    if (msg.actionType === 'edit_in_cart' && relatedOrder) {
      editOrderInCart(relatedOrder);
      setIsOpen(false);
      onNavigateToCart();
      return;
    }

    if (msg.actionType === 'download_invoice' && relatedOrder) {
      const st = getEffectiveStatus(relatedOrder);
      const targetEmail = resolveRegisteredEmail(
        relatedOrder,
        currentUser?.usernameOrEmail,
        customerProfile.correoElectronico
      );
      const { invoiceNumber, fileName } = downloadOrderInvoicePdf(
        relatedOrder,
        st,
        targetEmail
      );
      await dispatchInvoiceToRegisteredEmail(relatedOrder, st, targetEmail);

      setMessages((prev) => [
        ...prev,
        {
          id: `sup-inv-${Date.now()}`,
          sender: 'support',
          orderId: relatedOrder.id,
          orderStatus: st,
          text: `Listo: se descargó ${fileName} (Factura ${invoiceNumber}) y se envió copia al correo registrado ${targetEmail}.`,
          timestampIso: new Date().toISOString(),
        },
      ]);
      return;
    }

    if (msg.actionType === 'open_whatsapp') {
      const cleanPhone = (
        customerProfile.whatsappDistribuidora || '573000000000'
      ).replace(/\D/g, '');
      const text = relatedOrder
        ? `Hola Soporte Distribuidora Marcel, necesito asistencia con mi pedido ${relatedOrder.id} (Estado: ${getEffectiveStatus(
            relatedOrder
          )}).`
        : 'Hola Soporte Distribuidora Marcel, necesito asistencia técnica con mi cuenta.';
      const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
        text
      )}`;
      const a = document.createElement('a');
      a.href = waUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'support',
        text: 'Historial de chat reiniciado. Selecciona tu pedido activo o escribe tu consulta para ayudarte.',
        timestampIso: new Date().toISOString(),
      },
    ]);
  };

  const bottomOffsetClass = hasFloatingCartBar
    ? 'bottom-32 sm:bottom-24'
    : 'bottom-20 sm:bottom-6';

  return (
    <div
      className={`fixed right-4 sm:right-6 ${bottomOffsetClass} z-50 flex flex-col items-end pointer-events-none transition-all duration-200`}
    >
      {/* Floating Support Chat Window */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.section
            key="support-chat-modal"
            role="dialog"
            aria-label="Chat de soporte técnico y consultas de pedidos"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto mb-3 w-[calc(100vw-2rem)] sm:w-[395px] max-h-[76vh] flex flex-col rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#059669] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 relative">
                  <Headset className="w-5 h-5 text-white" />
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-emerald-300 border-2 border-[#059669] absolute -bottom-0.5 -right-0.5"
                    title="En línea"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold leading-tight truncate">
                    Soporte Técnico · Pedidos
                  </h2>
                  <p className="text-[11px] text-emerald-100 truncate">
                    {activeOrders.length > 0
                      ? `${activeOrders.length} pedido(s) activo(s) en seguimiento`
                      : 'Atención inmediata Distribuidora Marcel'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center text-emerald-100 hover:text-white transition-colors cursor-pointer"
                  title="Limpiar conversación"
                  aria-label="Limpiar conversación"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                  title="Cerrar chat de soporte"
                  aria-label="Cerrar chat de soporte"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Order Selector Strip */}
            <div className="bg-emerald-50/70 dark:bg-slate-800/90 border-b border-gray-200 dark:border-slate-700 px-3.5 py-2.5 space-y-2 shrink-0">
              {selectableOrders.length > 0 ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#374151] dark:text-slate-200 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
                      <span>
                        {activeOrders.length > 0
                          ? 'Selecciona tu pedido activo:'
                          : 'Pedidos recientes:'}
                      </span>
                    </span>
                    {selectedOrder && (
                      <span className="text-[11px] font-mono-tabular font-bold text-[#059669] dark:text-emerald-400">
                        {formatCOP(selectedOrder.totalValor)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {selectableOrders.map((ord) => {
                      const st = getEffectiveStatus(ord);
                      const isSelected = selectedOrder?.id === ord.id;
                      const StatusBadgeIcon =
                        st === 'Recibido'
                          ? ClipboardCheck
                          : st === 'En preparación'
                          ? Package
                          : st === 'En camino'
                          ? Truck
                          : CheckCircle2;

                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setSelectedOrderId(ord.id)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 border ${
                            isSelected
                              ? 'bg-[#10B981] text-white border-[#059669] shadow-xs'
                              : 'bg-white dark:bg-slate-900 text-[#374151] dark:text-slate-200 border-gray-200 dark:border-slate-700 hover:border-[#10B981]'
                          }`}
                        >
                          <StatusBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono-tabular">{ord.id}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-gray-100 dark:bg-slate-800 text-[#4B5563] dark:text-slate-300'
                            }`}
                          >
                            {st}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563] dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Sin pedidos activos en este momento</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onNavigateToProfile();
                    }}
                    className="text-[11px] font-bold text-[#059669] dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Ver perfil
                  </button>
                </div>
              )}
            </div>

            {/* Chat Messages Feed */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 bg-gray-50/60 dark:bg-slate-900/70 min-h-[210px] max-h-[310px]">
              {messages.map((msg) => {
                const isUser = msg.sender === 'user';
                const timeFormatted = new Date(
                  msg.timestampIso
                ).toLocaleTimeString('es-CO', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed space-y-2 ${
                        isUser
                          ? 'bg-[#10B981] text-white rounded-br-xs shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-[#374151] dark:text-slate-100 border border-gray-200/90 dark:border-slate-700 rounded-bl-xs shadow-xs'
                      }`}
                    >
                      {msg.orderId && (
                        <div
                          className={`inline-flex items-center gap-1 text-[10px] font-mono-tabular font-bold px-2 py-0.5 rounded-md ${
                            isUser
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300'
                          }`}
                        >
                          <span>Pedido {msg.orderId}</span>
                          {msg.orderStatus && <span>· {msg.orderStatus}</span>}
                        </div>
                      )}

                      <p className="whitespace-pre-line">{msg.text}</p>

                      {!isUser && msg.actionType && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              void handleActionClick(msg);
                            }}
                            className="min-h-[32px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/70 text-[#059669] dark:text-emerald-300 border border-[#10B981]/50 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            {msg.actionType === 'download_invoice' && (
                              <>
                                <FileText className="w-3.5 h-3.5" />
                                <span>Descargar Factura PDF y enviar al correo</span>
                              </>
                            )}
                            {msg.actionType === 'edit_in_cart' && (
                              <>
                                <Package className="w-3.5 h-3.5" />
                                <span>Editar pedido ahora en el Carrito</span>
                              </>
                            )}
                            {msg.actionType === 'view_orders' && (
                              <>
                                <ChevronRight className="w-3.5 h-3.5" />
                                <span>Ver seguimiento en Historial de Pedidos</span>
                              </>
                            )}
                            {msg.actionType === 'open_whatsapp' && (
                              <>
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Hablar con soporte por WhatsApp</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    <span className="text-[10px] text-gray-400 dark:text-slate-500 mt-1 px-1 font-mono-tabular">
                      {isUser ? 'Tú' : 'Soporte Marcel'} · {timeFormatted}
                    </span>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-center gap-2 text-xs text-[#4B5563] dark:text-slate-400 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl px-3 py-2 w-fit">
                  <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                  <span>Verificando estado del pedido...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Inquiry Chips */}
            <div className="px-3.5 py-2 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 shrink-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#4B5563] dark:text-slate-400 mb-1.5 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#10B981]" />
                <span>Consultas rápidas sobre tu pedido:</span>
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {QUICK_INQUIRIES.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleSendMessage(chip.prompt)}
                    className="min-h-[30px] px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-[#374151] dark:text-slate-200 hover:text-[#059669] dark:hover:text-emerald-300 border border-gray-200/80 dark:border-slate-700 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="p-3 bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  selectedOrder
                    ? `Escribe tu consulta sobre ${selectedOrder.id}...`
                    : 'Escribe tu consulta para soporte...'
                }
                className="flex-1 min-h-[40px] px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-xs sm:text-sm text-[#374151] dark:text-slate-100 focus:outline-none focus:border-[#10B981]"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                className="min-w-[40px] min-h-[40px] px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                aria-label="Enviar consulta"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Quick-Access Button in Bottom-Right Corner */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen((prev) => !prev)}
        className="pointer-events-auto min-h-[50px] px-4 py-2.5 rounded-2xl bg-[#059669] hover:bg-[#047857] text-white shadow-xl border-2 border-white/90 dark:border-slate-800 flex items-center gap-2.5 cursor-pointer transition-colors"
        aria-expanded={isOpen}
        aria-label="Abrir chat de soporte técnico sobre pedidos activos"
      >
        <div className="relative flex items-center justify-center">
          {isOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Headset className="w-5 h-5" />
          )}
          {!isOpen && (activeOrders.length > 0 || unreadSupportCount > 0) && (
            <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold font-mono-tabular flex items-center justify-center shadow-xs">
              {unreadSupportCount > 0 ? unreadSupportCount : activeOrders.length}
            </span>
          )}
        </div>

        <div className="text-left">
          <span className="block text-xs sm:text-sm font-extrabold leading-none">
            {isOpen ? 'Cerrar Soporte' : 'Soporte Pedidos'}
          </span>
          <span className="hidden sm:block text-[10px] text-emerald-100 font-medium mt-0.5">
            {activeOrders.length > 0
              ? `${activeOrders.length} activo(s) · Consulta rápida`
              : 'Chat de ayuda rápida'}
          </span>
        </div>
      </motion.button>
    </div>
  );
};
