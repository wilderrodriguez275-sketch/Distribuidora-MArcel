import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { NormalizedProduct, formatCOP } from '../data/catalogData';
import { useCart } from '../context/CartContext';
import { BeverageIcon } from './BeverageIcon';

interface ProductPresentationRowProps {
  product: NormalizedProduct;
  showBrandAndCategory?: boolean;
}

export const ProductPresentationRow: React.FC<ProductPresentationRowProps> = React.memo(({
  product,
  showBrandAndCategory = false,
}) => {
  const { getItemQuantity, addItem, incrementItem, decrementItem, customerMode } = useCart();
  const quantity = getItemQuantity(product.id);
  const inCart = quantity > 0;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-3.5 transition-colors border-b border-gray-100 dark:border-slate-700 last:border-b-0 ${
        !product.disponible
          ? 'bg-gray-50/70 dark:bg-slate-900/60 opacity-75'
          : inCart
          ? 'bg-[#10B981]/[0.05] dark:bg-[#10B981]/[0.12]'
          : 'bg-white dark:bg-slate-800 hover:bg-gray-50/70 dark:hover:bg-slate-700/50'
      }`}
    >
      {/* Left: Product Image / Fallback Icon + Clean Product Name & Presentation */}
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        <BeverageIcon
          tipo={product.tipoEmpaque}
          available={product.disponible}
          inCart={inCart}
          imageUrl={product.imagen}
          productName={product.nombre}
          brandName={product.marca}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] text-[#4B5563] dark:text-slate-400 mb-0.5 truncate">
            {product.codigoId !== undefined && (
              <>
                <span className="font-mono-tabular font-semibold text-gray-400 dark:text-slate-500">
                  #{String(product.codigoId).padStart(3, '0')}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="font-semibold text-[#059669] dark:text-emerald-400 truncate">
              {showBrandAndCategory ? product.marca : product.subcategoria}
            </span>
            {showBrandAndCategory && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{product.subcategoria}</span>
              </>
            )}
          </div>

          <p className="text-sm sm:text-[15px] font-bold text-[#374151] dark:text-slate-100 leading-snug truncate">
            {product.nombre}
          </p>

          {/* Clean unboxed metadata following Zero-Pill Discipline */}
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#4B5563] dark:text-slate-400 mt-0.5">
            <span className="font-semibold text-[#374151] dark:text-slate-200">
              {product.presentacion}
            </span>
            {customerMode === 'B2B' &&
              product.disponible &&
              product.precioUnitarioAprox &&
              product.unidadesPorEmpaque > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-[#059669] dark:text-emerald-400 font-medium">
                    {formatCOP(product.precioUnitarioAprox)} / und
                  </span>
                </>
              )}
          </div>

          {/* Price & Availability Row */}
          <div className="mt-1 flex items-center gap-2">
            {product.disponible ? (
              <>
                <span className="text-[15px] font-bold font-mono-tabular text-[#059669] dark:text-emerald-400">
                  {formatCOP(product.precio)}
                </span>
                <span className="text-[11px] font-medium text-[#059669] dark:text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  {product.estado || 'Disponible'}
                </span>
                {inCart && (
                  <span className="text-xs font-mono-tabular text-[#4B5563] dark:text-slate-300 ml-1">
                    · Subtotal: {formatCOP((product.precio || 0) * quantity)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                {product.estado || 'Agotada'} · Sin existencias
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Touch-friendly Action Controls (min 44x44px hitboxes) */}
      <div className="shrink-0 flex items-center">
        {!product.disponible ? (
          <span className="text-xs font-semibold text-gray-500 dark:text-slate-400 px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-700 select-none">
            {product.estado || 'Agotada'}
          </span>
        ) : !inCart ? (
          <button
            type="button"
            onClick={() => addItem(product, 1)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
            aria-label={`Agregar ${product.nombre} ${product.presentacion} al carrito`}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Agregar</span>
          </button>
        ) : (
          <div className="flex items-center rounded-xl border-2 border-[#10B981] bg-white dark:bg-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => decrementItem(product.id)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#059669] dark:text-emerald-400 hover:bg-[#10B981]/10 active:bg-[#10B981]/20 transition-colors cursor-pointer"
              aria-label={`Disminuir cantidad de ${product.nombre} ${product.presentacion}`}
            >
              <Minus className="w-4 h-4 stroke-[2.5]" />
            </button>
            <span className="min-w-[32px] text-center font-mono-tabular text-sm font-bold text-[#374151] dark:text-slate-100 px-1">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => incrementItem(product.id)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#059669] dark:text-emerald-400 hover:bg-[#10B981]/10 active:bg-[#10B981]/20 transition-colors cursor-pointer"
              aria-label={`Aumentar cantidad de ${product.nombre} ${product.presentacion}`}
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

ProductPresentationRow.displayName = 'ProductPresentationRow';
