import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  RotateCcw,
  Plus,
  Minus,
  Check,
  Repeat,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { NormalizedProduct, formatCOP } from '../data/catalogData';
import { BeverageIcon } from './BeverageIcon';

interface RecommendedEntry {
  product: NormalizedProduct;
  orderCount: number;
  totalUnits: number;
  usualQuantity: number;
  lastPurchasedMs: number;
  frequencyScore: number;
}

export const RecommendedProducts: React.FC = () => {
  const {
    orderHistory,
    products,
    getItemQuantity,
    addItem,
    incrementItem,
    decrementItem,
    customerMode,
  } = useCart();

  const [addedAllFeedback, setAddedAllFeedback] = useState(false);

  // Hybrid Purchase Frequency Algorithm:
  // Combines distinct orders where the item appears (orderCount * 10) + total units bought (totalUnits)
  const recommendations = useMemo<RecommendedEntry[]>(() => {
    if (!orderHistory || orderHistory.length === 0) return [];

    const statsByProductId = new Map<
      string,
      {
        product: NormalizedProduct;
        orderIds: Set<string>;
        totalUnits: number;
        lastPurchasedMs: number;
      }
    >();

    for (const order of orderHistory) {
      const orderTimeMs = new Date(order.fechaIso).getTime() || 0;

      for (const item of order.items) {
        if (!item || item.cantidad <= 0) continue;

        const catalogMatch = products.find(
          (p) =>
            p.id === item.productId ||
            (p.nombre.toLowerCase() === item.nombre.toLowerCase() &&
              p.presentacion.toLowerCase() === item.presentacion.toLowerCase())
        );

        if (!catalogMatch) continue;

        const existing = statsByProductId.get(catalogMatch.id);
        if (existing) {
          existing.orderIds.add(order.id);
          existing.totalUnits += item.cantidad;
          if (orderTimeMs > existing.lastPurchasedMs) {
            existing.lastPurchasedMs = orderTimeMs;
          }
        } else {
          statsByProductId.set(catalogMatch.id, {
            product: catalogMatch,
            orderIds: new Set([order.id]),
            totalUnits: item.cantidad,
            lastPurchasedMs: orderTimeMs,
          });
        }
      }
    }

    const entries: RecommendedEntry[] = Array.from(
      statsByProductId.values()
    ).map((entry) => {
      const orderCount = entry.orderIds.size;
      const totalUnits = entry.totalUnits;
      const usualQuantity = Math.max(1, Math.round(totalUnits / orderCount));
      const frequencyScore = orderCount * 10 + totalUnits;

      return {
        product: entry.product,
        orderCount,
        totalUnits,
        usualQuantity,
        lastPurchasedMs: entry.lastPurchasedMs,
        frequencyScore,
      };
    });

    return entries
      .sort((a, b) => {
        // Available products first
        if (a.product.disponible !== b.product.disponible) {
          return a.product.disponible ? -1 : 1;
        }
        // Higher hybrid frequency score first
        if (b.frequencyScore !== a.frequencyScore) {
          return b.frequencyScore - a.frequencyScore;
        }
        // Tie-breaker: most recently purchased
        return b.lastPurchasedMs - a.lastPurchasedMs;
      })
      .slice(0, 6);
  }, [orderHistory, products]);

  // Hide until the user has placed at least one order
  if (orderHistory.length === 0 || recommendations.length === 0) {
    return null;
  }

  const handleReplenishAll = () => {
    recommendations.forEach((rec) => {
      if (rec.product.disponible) {
        addItem(rec.product, rec.usualQuantity);
      }
    });
    setAddedAllFeedback(true);
    setTimeout(() => setAddedAllFeedback(false), 1800);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border-2 border-[#10B981]/30 bg-gradient-to-b from-[#10B981]/[0.04] to-white dark:from-[#10B981]/[0.08] dark:to-slate-800 p-4 sm:p-5 space-y-4 transition-colors"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#10B981] text-white flex items-center justify-center shrink-0 shadow-xs">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#374151] dark:text-slate-100">
                Productos Recomendados para Ti
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-[#10B981]/15 text-[#059669] dark:text-emerald-300 text-[11px] font-bold">
                Basado en {orderHistory.length}{' '}
                {orderHistory.length === 1 ? 'compra previa' : 'compras previas'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-300">
              Ordenados por tu frecuencia de compra (pedidos en los que aparece y total de unidades adquiridas)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReplenishAll}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-[#059669] dark:text-emerald-300 border border-[#10B981] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
        >
          {addedAllFeedback ? (
            <>
              <Check className="w-4 h-4" />
              <span>¡Recomendados agregados al carrito!</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reponer mis frecuentes</span>
            </>
          )}
        </button>
      </div>

      {/* Recommended Items List */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden divide-y divide-gray-100">
        <AnimatePresence initial={false}>
          {recommendations.map((rec, index) => {
            const { product, orderCount, totalUnits, usualQuantity } = rec;
            const quantity = getItemQuantity(product.id);
            const inCart = quantity > 0;

            return (
              <motion.div
                key={product.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.24,
                  delay: index * 0.04,
                  ease: 'easeOut',
                }}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 transition-colors ${
                  !product.disponible
                    ? 'bg-gray-50/70 opacity-75'
                    : inCart
                    ? 'bg-[#10B981]/[0.05]'
                    : 'bg-white hover:bg-gray-50/70'
                }`}
              >
                {/* Left: Beverage Image + Metadata + Purchase Frequency Badge */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <BeverageIcon
                    tipo={product.tipoEmpaque}
                    available={product.disponible}
                    inCart={inCart}
                    imageUrl={product.imagen}
                    productName={product.nombre}
                    brandName={product.marca}
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Frequency Badge */}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[#059669] dark:text-emerald-300 text-[11px] font-bold font-mono-tabular">
                        <Repeat className="w-3 h-3 shrink-0" />
                        <span>
                          En {orderCount}{' '}
                          {orderCount === 1 ? 'pedido' : 'pedidos'} · {totalUnits}{' '}
                          unid. compradas
                        </span>
                      </span>

                      <span className="text-[11px] font-semibold text-[#4B5563] truncate">
                        {product.marca} · {product.categoria}
                      </span>
                    </div>

                    <p className="text-sm sm:text-[15px] font-bold text-[#374151] leading-snug truncate">
                      {product.nombre}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B5563]">
                      <span className="font-semibold text-[#374151]">
                        {product.presentacion}
                      </span>
                      {customerMode === 'B2B' &&
                        product.disponible &&
                        product.precioUnitarioAprox &&
                        product.unidadesPorEmpaque > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular text-[#059669] font-medium">
                              {formatCOP(product.precioUnitarioAprox)} / und
                            </span>
                          </>
                        )}
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[15px] font-bold font-mono-tabular text-[#059669]">
                        {formatCOP(product.precio)}
                      </span>
                      {inCart && (
                        <span className="text-xs font-mono-tabular text-[#4B5563]">
                          · En carrito: {quantity}x (
                          {formatCOP((product.precio || 0) * quantity)})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Quick Add & Quantity Controls */}
                <div className="shrink-0 flex items-center justify-end gap-2">
                  {!product.disponible ? (
                    <span className="text-xs font-semibold text-gray-500 px-2.5 py-1.5 rounded-lg bg-gray-100 select-none">
                      Agotada
                    </span>
                  ) : (
                    <>
                      {usualQuantity > 1 && !inCart && (
                        <button
                          type="button"
                          onClick={() => addItem(product, usualQuantity)}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-[#059669] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          title={`Agregar tu cantidad promedio por pedido (${usualQuantity} unidades)`}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Pedir {usualQuantity}x</span>
                        </button>
                      )}

                      {!inCart ? (
                        <button
                          type="button"
                          onClick={() => addItem(product, 1)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs whitespace-nowrap"
                          aria-label={`Agregar ${product.nombre} ${product.presentacion} al carrito`}
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          <span>Agregar</span>
                        </button>
                      ) : (
                        <div className="flex items-center rounded-xl border-2 border-[#10B981] bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick={() => decrementItem(product.id)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#059669] hover:bg-[#10B981]/10 active:bg-[#10B981]/20 transition-colors cursor-pointer"
                            aria-label={`Disminuir cantidad de ${product.nombre}`}
                          >
                            <Minus className="w-4 h-4 stroke-[2.5]" />
                          </button>
                          <span className="min-w-[32px] text-center font-mono-tabular text-sm font-bold text-[#374151] px-1">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => incrementItem(product.id)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#059669] hover:bg-[#10B981]/10 active:bg-[#10B981]/20 transition-colors cursor-pointer"
                            aria-label={`Aumentar cantidad de ${product.nombre}`}
                          >
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.section>
  );
};
