import React, { useMemo } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { NormalizedProduct, formatCOP } from '../data/catalogData';
import { useCart } from '../context/CartContext';
import { ProductPresentationRow } from './ProductPresentationRow';

interface BrandAccordionProps {
  brandName: string;
  products: NormalizedProduct[];
  isExpanded: boolean;
  onToggle: () => void;
  sortBy: 'volumen-desc' | 'volumen-asc' | 'precio-asc';
}

export const BrandAccordion: React.FC<BrandAccordionProps> = ({
  brandName,
  products,
  isExpanded,
  onToggle,
  sortBy,
}) => {
  const { cart } = useCart();

  // Sort presentations cleanly by volume or price
  const sortedProducts = useMemo(() => {
    const copy = [...products];
    copy.sort((a, b) => {
      // Always place available products before out-of-stock products
      if (a.disponible !== b.disponible) {
        return a.disponible ? -1 : 1;
      }
      if (sortBy === 'volumen-desc') {
        return b.volumenMl - a.volumenMl;
      }
      if (sortBy === 'volumen-asc') {
        return a.volumenMl - b.volumenMl;
      }
      if (sortBy === 'precio-asc') {
        return (a.precio || 999999) - (b.precio || 999999);
      }
      return 0;
    });
    return copy;
  }, [products, sortBy]);

  // Calculate how many units of this brand are currently in the cart
  const brandCartCount = useMemo(() => {
    return products.reduce((sum, p) => sum + (cart[p.id]?.quantity || 0), 0);
  }, [products, cart]);

  // Price range summary for quick scanning
  const priceRangeText = useMemo(() => {
    const prices = products
      .filter((p) => p.disponible && p.precio !== null)
      .map((p) => p.precio as number);
    if (prices.length === 0) return 'Sin stock disponible';
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    if (min === max) return formatCOP(min);
    return `Desde ${formatCOP(min)} hasta ${formatCOP(max)}`;
  }, [products]);

  const availableCount = products.filter((p) => p.disponible).length;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden transition-colors">
      {/* Accordion Header (min 64px height for effortless mobile thumb tap) */}
      <button
        type="button"
        onClick={onToggle}
        className={`w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-4 text-left transition-colors cursor-pointer ${
          isExpanded
            ? 'bg-gray-50/90 border-b border-gray-200'
            : 'bg-white hover:bg-gray-50/60'
        }`}
        aria-expanded={isExpanded}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base sm:text-lg font-bold text-[#374151] truncate">
              {brandName}
            </h3>
            {brandCartCount > 0 && (
              <span className="text-xs font-bold font-mono-tabular text-[#059669]">
                · {brandCartCount} en carrito
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B5563] mt-0.5">
            <span>
              {availableCount}{' '}
              {availableCount === 1 ? 'presentación' : 'presentaciones'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{priceRangeText}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-[#059669] hidden sm:inline">
            {isExpanded ? 'Ocultar tamaños' : 'Ver presentaciones'}
          </span>
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
              isExpanded
                ? 'bg-[#10B981] text-white'
                : 'bg-gray-100 text-[#374151]'
            }`}
          >
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </div>
        </div>
      </button>

      {/* Accordion Body: Ordered Presentations */}
      {isExpanded && (
        <div className="divide-y divide-gray-100 bg-white">
          {sortedProducts.map((product) => (
            <ProductPresentationRow key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
