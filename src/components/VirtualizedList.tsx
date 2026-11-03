import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { NormalizedProduct } from '../data/catalogData';
import { ProductPresentationRow } from './ProductPresentationRow';

interface MeasuredItemProps {
  itemKey: string;
  onMeasure: (key: string, height: number) => void;
  children: React.ReactNode;
}

const MeasuredItem: React.FC<MeasuredItemProps> = React.memo(
  ({ itemKey, onMeasure, children }) => {
    const nodeRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      const el = nodeRef.current;
      if (!el) return;

      const reportHeight = () => {
        const h = el.getBoundingClientRect().height;
        if (h > 0) {
          onMeasure(itemKey, h);
        }
      };

      reportHeight();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => {
          reportHeight();
        });
        observer.observe(el);
        return () => observer.disconnect();
      }
    }, [itemKey, onMeasure]);

    return <div ref={nodeRef}>{children}</div>;
  }
);

MeasuredItem.displayName = 'MeasuredItem';

export interface VirtualizedListProps<T> {
  items: T[];
  getItemKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => React.ReactNode;
  estimatedItemHeight?: number;
  overscan?: number;
  className?: string;
}

export function VirtualizedList<T>({
  items,
  getItemKey,
  renderItem,
  estimatedItemHeight = 96,
  overscan = 5,
  className = '',
}: VirtualizedListProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const heightsMapRef = useRef<Map<string, number>>(new Map());
  const [measureVersion, setMeasureVersion] = useState(0);
  const [scrollWindow, setScrollWindow] = useState<{
    visibleTop: number;
    visibleBottom: number;
  }>({
    visibleTop: 0,
    visibleBottom: typeof window !== 'undefined' ? window.innerHeight * 1.5 : 1200,
  });

  const handleMeasure = useCallback((key: string, height: number) => {
    const prev = heightsMapRef.current.get(key);
    if (prev === undefined || Math.abs(prev - height) > 1) {
      heightsMapRef.current.set(key, height);
      setMeasureVersion((v) => v + 1);
    }
  }, []);

  const updateViewportBounds = useCallback(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;

    const nextVisibleTop = Math.max(0, -rect.top);
    const nextVisibleBottom = Math.max(0, vh - rect.top);

    setScrollWindow((prev) => {
      if (
        Math.abs(prev.visibleTop - nextVisibleTop) < 24 &&
        Math.abs(prev.visibleBottom - nextVisibleBottom) < 24
      ) {
        return prev;
      }
      return {
        visibleTop: nextVisibleTop,
        visibleBottom: nextVisibleBottom,
      };
    });
  }, []);

  useEffect(() => {
    updateViewportBounds();

    let rafId: number | null = null;
    const onScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateViewportBounds();
      });
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [updateViewportBounds, items.length]);

  const { startIndex, endIndex, offsetTop, offsetBottom } = useMemo(() => {
    const count = items.length;
    if (count === 0) {
      return { startIndex: 0, endIndex: -1, offsetTop: 0, offsetBottom: 0 };
    }

    // Build prefix sums of item heights
    const prefix = new Float64Array(count + 1);
    for (let i = 0; i < count; i++) {
      const key = getItemKey(items[i], i);
      const h = heightsMapRef.current.get(key) ?? estimatedItemHeight;
      prefix[i + 1] = prefix[i] + h;
    }

    const totalHeight = prefix[count];
    const clampedTop = Math.min(Math.max(0, scrollWindow.visibleTop), totalHeight);
    const clampedBottom = Math.min(
      Math.max(clampedTop, scrollWindow.visibleBottom),
      totalHeight
    );

    // Binary search for first item whose bottom > clampedTop
    let low = 0;
    let high = count - 1;
    let firstVisible = 0;
    while (low <= high) {
      const mid = (low + high) >>> 1;
      if (prefix[mid + 1] >= clampedTop) {
        firstVisible = mid;
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    }

    // Binary search for last item whose top <= clampedBottom
    low = firstVisible;
    high = count - 1;
    let lastVisible = firstVisible;
    while (low <= high) {
      const mid = (low + high) >>> 1;
      if (prefix[mid] <= clampedBottom) {
        lastVisible = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }

    const start = Math.max(0, firstVisible - overscan);
    const end = Math.min(count - 1, lastVisible + overscan);

    const topSpace = prefix[start];
    const bottomSpace = Math.max(0, totalHeight - prefix[end + 1]);

    return {
      startIndex: start,
      endIndex: end,
      offsetTop: topSpace,
      offsetBottom: bottomSpace,
    };
  }, [
    items,
    getItemKey,
    estimatedItemHeight,
    overscan,
    scrollWindow.visibleTop,
    scrollWindow.visibleBottom,
    measureVersion,
  ]);

  const visibleSlice = useMemo(() => {
    if (endIndex < startIndex || items.length === 0) return [];
    return items.slice(startIndex, endIndex + 1);
  }, [items, startIndex, endIndex]);

  return (
    <div ref={containerRef} className={className}>
      {offsetTop > 0 && (
        <div style={{ height: `${offsetTop}px` }} aria-hidden="true" />
      )}
      {visibleSlice.map((item, idx) => {
        const itemIndex = startIndex + idx;
        const key = getItemKey(item, itemIndex);
        return (
          <MeasuredItem key={key} itemKey={key} onMeasure={handleMeasure}>
            {renderItem(item, itemIndex)}
          </MeasuredItem>
        );
      })}
      {offsetBottom > 0 && (
        <div style={{ height: `${offsetBottom}px` }} aria-hidden="true" />
      )}
    </div>
  );
}

interface VirtualizedProductListProps {
  products: NormalizedProduct[];
  showBrandAndCategory?: boolean;
  estimatedItemHeight?: number;
  overscan?: number;
  className?: string;
}

export const VirtualizedProductList: React.FC<VirtualizedProductListProps> =
  React.memo(
    ({
      products,
      showBrandAndCategory = false,
      estimatedItemHeight = 98,
      overscan = 5,
      className = 'divide-y divide-gray-100 dark:divide-slate-800',
    }) => {
      const getProductKey = useCallback(
        (product: NormalizedProduct) => product.id,
        []
      );

      const renderProductRow = useCallback(
        (product: NormalizedProduct) => (
          <ProductPresentationRow
            product={product}
            showBrandAndCategory={showBrandAndCategory}
          />
        ),
        [showBrandAndCategory]
      );

      return (
        <VirtualizedList
          items={products}
          getItemKey={getProductKey}
          renderItem={renderProductRow}
          estimatedItemHeight={estimatedItemHeight}
          overscan={overscan}
          className={className}
        />
      );
    }
  );

VirtualizedProductList.displayName = 'VirtualizedProductList';
