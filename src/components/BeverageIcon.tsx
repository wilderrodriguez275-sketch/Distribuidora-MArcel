import React, { useState } from 'react';
import { PackagingType } from '../data/catalogData';

interface BeverageIconProps {
  tipo: PackagingType;
  available?: boolean;
  inCart?: boolean;
  imageUrl?: string;
  productName?: string;
  brandName?: string;
}

interface BrandPalette {
  bgClass: string;
  canBody: string;
  canLabel: string;
  textColor: string;
  capColor: string;
  shortBrand: string;
}

function resolveBrandPalette(brandName = '', productName = ''): BrandPalette {
  const text = `${brandName} ${productName}`.toLowerCase();

  if (text.includes('coca-cola sin azúcar') || text.includes('sin azucar')) {
    return {
      bgClass: 'bg-red-50/70',
      canBody: '#DC2626',
      canLabel: '#111827',
      textColor: '#FFFFFF',
      capColor: '#111827',
      shortBrand: 'ZERO',
    };
  }
  if (text.includes('coca-cola')) {
    return {
      bgClass: 'bg-red-50/70',
      canBody: '#DC2626',
      canLabel: '#991B1B',
      textColor: '#FFFFFF',
      capColor: '#DC2626',
      shortBrand: 'COCA',
    };
  }
  if (text.includes('poker')) {
    return {
      bgClass: 'bg-rose-50/70',
      canBody: '#E11D48',
      canLabel: '#F59E0B',
      textColor: '#FFFFFF',
      capColor: '#D97706',
      shortBrand: 'POKER',
    };
  }
  if (text.includes('águila light') || text.includes('aguila light')) {
    return {
      bgClass: 'bg-sky-50/70',
      canBody: '#E2E8F0',
      canLabel: '#0284C7',
      textColor: '#FFFFFF',
      capColor: '#0284C7',
      shortBrand: 'LIGHT',
    };
  }
  if (text.includes('águila') || text.includes('aguila')) {
    return {
      bgClass: 'bg-amber-50/80',
      canBody: '#FBBF24',
      canLabel: '#1D4ED8',
      textColor: '#FFFFFF',
      capColor: '#1D4ED8',
      shortBrand: 'ÁGUILA',
    };
  }
  if (text.includes('club colombia')) {
    return {
      bgClass: 'bg-amber-50/70',
      canBody: '#1F2937',
      canLabel: '#D97706',
      textColor: '#FEF3C7',
      capColor: '#D97706',
      shortBrand: 'CLUB',
    };
  }
  if (text.includes('corona') || text.includes('coronita')) {
    return {
      bgClass: 'bg-amber-50/60',
      canBody: '#FDE68A',
      canLabel: '#1E3A8A',
      textColor: '#FFFFFF',
      capColor: '#1E3A8A',
      shortBrand: 'CORONA',
    };
  }
  if (text.includes('heineken') || text.includes('stella')) {
    return {
      bgClass: 'bg-emerald-50/80',
      canBody: '#059669',
      canLabel: '#DC2626',
      textColor: '#FFFFFF',
      capColor: '#047857',
      shortBrand: 'HEIN',
    };
  }
  if (text.includes('costeña') || text.includes('costeñita')) {
    return {
      bgClass: 'bg-amber-50/70',
      canBody: '#F59E0B',
      canLabel: '#B91C1C',
      textColor: '#FFFFFF',
      capColor: '#B91C1C',
      shortBrand: 'COST',
    };
  }
  if (text.includes('sprite') || text.includes('like') || text.includes('lulo')) {
    return {
      bgClass: 'bg-emerald-50/80',
      canBody: '#10B981',
      canLabel: '#047857',
      textColor: '#FFFFFF',
      capColor: '#FBBF24',
      shortBrand: 'SPRITE',
    };
  }
  if (text.includes('quatro')) {
    return {
      bgClass: 'bg-yellow-50/80',
      canBody: '#FACC15',
      canLabel: '#15803D',
      textColor: '#FFFFFF',
      capColor: '#15803D',
      shortBrand: 'QUATRO',
    };
  }
  if (text.includes('kola')) {
    return {
      bgClass: 'bg-red-50/70',
      canBody: '#EF4444',
      canLabel: '#B91C1C',
      textColor: '#FFFFFF',
      capColor: '#B91C1C',
      shortBrand: 'KOLA',
    };
  }
  if (text.includes('pepsi')) {
    return {
      bgClass: 'bg-blue-50/80',
      canBody: '#1D4ED8',
      canLabel: '#DC2626',
      textColor: '#FFFFFF',
      capColor: '#1D4ED8',
      shortBrand: 'PEPSI',
    };
  }
  if (text.includes('postobón') || text.includes('postobon')) {
    return {
      bgClass: 'bg-pink-50/70',
      canBody: '#EC4899',
      canLabel: '#BE185D',
      textColor: '#FFFFFF',
      capColor: '#BE185D',
      shortBrand: 'POST',
    };
  }
  if (text.includes('big cola')) {
    return {
      bgClass: 'bg-red-50/70',
      canBody: '#1F2937',
      canLabel: '#DC2626',
      textColor: '#FFFFFF',
      capColor: '#DC2626',
      shortBrand: 'BIG',
    };
  }
  if (text.includes('malta')) {
    return {
      bgClass: 'bg-amber-50/80',
      canBody: '#78350F',
      canLabel: '#DC2626',
      textColor: '#FEF3C7',
      capColor: '#DC2626',
      shortBrand: 'MALTA',
    };
  }
  if (
    text.includes('valle') ||
    text.includes('hit') ||
    text.includes('cifrut') ||
    text.includes('pulp') ||
    text.includes('nutiva')
  ) {
    return {
      bgClass: 'bg-orange-50/80',
      canBody: '#F97316',
      canLabel: '#15803D',
      textColor: '#FFFFFF',
      capColor: '#15803D',
      shortBrand: 'JUGO',
    };
  }
  if (
    text.includes('gatorade') ||
    text.includes('powerade') ||
    text.includes('electrolit') ||
    text.includes('sporade') ||
    text.includes('hidrálay')
  ) {
    return {
      bgClass: 'bg-sky-50/80',
      canBody: '#0284C7',
      canLabel: '#F97316',
      textColor: '#FFFFFF',
      capColor: '#F97316',
      shortBrand: 'HIDRA',
    };
  }
  if (text.includes('monster') || text.includes('speed max')) {
    return {
      bgClass: 'bg-zinc-100',
      canBody: '#18181B',
      canLabel: '#22C55E',
      textColor: '#22C55E',
      capColor: '#22C55E',
      shortBrand: 'ENERGY',
    };
  }
  if (
    text.includes('agua') ||
    text.includes('brisa') ||
    text.includes('cristal') ||
    text.includes('manantial') ||
    text.includes('cielo') ||
    text.includes('bretaña') ||
    text.includes('soda')
  ) {
    return {
      bgClass: 'bg-cyan-50/70',
      canBody: '#38BDF8',
      canLabel: '#0369A1',
      textColor: '#FFFFFF',
      capColor: '#0284C7',
      shortBrand: 'AGUA',
    };
  }
  if (text.includes('chenet') || text.includes('hatsu')) {
    return {
      bgClass: 'bg-rose-50/70',
      canBody: '#FB7185',
      canLabel: '#9F1239',
      textColor: '#FFFFFF',
      capColor: '#9F1239',
      shortBrand: 'ROSÉ',
    };
  }

  return {
    bgClass: 'bg-emerald-50/60',
    canBody: '#10B981',
    canLabel: '#047857',
    textColor: '#FFFFFF',
    capColor: '#059669',
    shortBrand: 'MARCEL',
  };
}

export const BeverageIcon: React.FC<BeverageIconProps> = ({
  tipo,
  available = true,
  inCart = false,
  imageUrl,
  productName = '',
  brandName = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const palette = resolveBrandPalette(brandName, productName);

  const containerClass = !available
    ? 'bg-gray-100 border border-gray-200 grayscale opacity-70'
    : inCart
    ? 'bg-white border-2 border-[#10B981] shadow-xs'
    : `border border-gray-200/90 ${palette.bgClass}`;

  return (
    <div
      className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden relative transition-all ${containerClass}`}
    >
      {imageUrl && !imgFailed ? (
        <img
          src={imageUrl}
          alt={productName || 'Producto'}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-1 bg-white"
        />
      ) : (
        /* High-Definition Product Miniature Illustration (Studio Beverage Render) */
        <svg
          width="46"
          height="46"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          {tipo === 'Lata' && (
            <g>
              {/* Can Top Rim */}
              <rect x="14" y="6" width="20" height="3" rx="1.5" fill="#CBD5E1" />
              {/* Can Body */}
              <rect
                x="13"
                y="8.5"
                width="22"
                height="32"
                rx="4"
                fill={palette.canBody}
              />
              {/* Metallic Highlight */}
              <rect
                x="15"
                y="9"
                width="3"
                height="31"
                fill="white"
                fillOpacity="0.28"
              />
              {/* Brand Center Band */}
              <rect
                x="13"
                y="17"
                width="22"
                height="13"
                fill={palette.canLabel}
              />
              <text
                x="24"
                y="25.5"
                textAnchor="middle"
                fill={palette.textColor}
                fontSize="6.2"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                {palette.shortBrand}
              </text>
              {/* Can Bottom Rim */}
              <rect x="14.5" y="40" width="19" height="2.5" rx="1" fill="#94A3B8" />
            </g>
          )}

          {tipo === 'PET' && (
            <g>
              {/* Bottle Cap */}
              <rect
                x="20"
                y="3.5"
                width="8"
                height="4"
                rx="1.2"
                fill={palette.capColor}
              />
              {/* Bottle Neck & Body */}
              <path
                d="M20.5 7.5H27.5L32.5 15V40C32.5 42.2 30.7 44 28.5 44H19.5C17.3 44 15.5 42.2 15.5 40V15L20.5 7.5Z"
                fill={palette.canBody}
              />
              {/* Highlight Reflection */}
              <path
                d="M18 16V40"
                stroke="white"
                strokeWidth="2"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />
              {/* Bottle Label */}
              <rect
                x="15.5"
                y="20"
                width="17"
                height="12"
                fill={palette.canLabel}
              />
              <text
                x="24"
                y="28"
                textAnchor="middle"
                fill={palette.textColor}
                fontSize="5.8"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                {palette.shortBrand}
              </text>
            </g>
          )}

          {tipo === 'Vidrio / Botella' && (
            <g>
              {/* Crown Cap */}
              <rect
                x="20.5"
                y="3.5"
                width="7"
                height="3"
                rx="1"
                fill={palette.capColor}
              />
              {/* Glass Bottle Body */}
              <path
                d="M21 6.5H27V14L31.5 20.5V40.5C31.5 42.4 29.9 44 28 44H20C18.1 44 16.5 42.4 16.5 40.5V20.5L21 14V6.5Z"
                fill={palette.canBody}
              />
              {/* Neck Foil */}
              <rect
                x="20.8"
                y="9"
                width="6.4"
                height="4.5"
                fill={palette.canLabel}
              />
              {/* Glass Highlight */}
              <path
                d="M19 22V40"
                stroke="white"
                strokeWidth="1.8"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />
              {/* Front Label */}
              <rect
                x="17.5"
                y="24"
                width="13"
                height="12"
                rx="1.5"
                fill={palette.canLabel}
              />
              <text
                x="24"
                y="31.8"
                textAnchor="middle"
                fill={palette.textColor}
                fontSize="5.2"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                {palette.shortBrand}
              </text>
            </g>
          )}

          {(tipo === 'Cajita / Mini' || tipo === 'Unidad / Otro') && (
            <g>
              {/* Straw */}
              <path
                d="M28 9V4.5L33 3"
                stroke={palette.capColor}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Carton Body */}
              <rect
                x="13.5"
                y="9"
                width="21"
                height="33"
                rx="3"
                fill={palette.canBody}
              />
              <rect
                x="13.5"
                y="19"
                width="21"
                height="13"
                fill={palette.canLabel}
              />
              <text
                x="24"
                y="27.5"
                textAnchor="middle"
                fill={palette.textColor}
                fontSize="6"
                fontWeight="800"
                fontFamily="sans-serif"
              >
                {palette.shortBrand}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  );
};
