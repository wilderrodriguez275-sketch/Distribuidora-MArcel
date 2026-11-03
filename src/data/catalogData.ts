import exitoProductImages from './exitoProductImages.json';

export interface ExitoCatalogItem {
  id: number;
  nombre: string;
  presentacion: string;
  precio: number;
  categoria: string;
  estado: 'Disponible' | 'Agotada' | string;
  imagen_url: string;
}

export const EXITO_PRODUCT_IMAGES: ExitoCatalogItem[] = exitoProductImages as ExitoCatalogItem[];

export interface RawProduct {
  codigoId?: number;
  nombre: string;
  presentacion: string;
  precio: number | null;
  stock?: boolean;
  estado?: string;
  subcategoria?: string;
  imagen?: string;
  imagen_url?: string;
}

export interface RawBrand {
  nombre: string;
  productos: RawProduct[];
}

export interface RawCategory {
  nombre: string;
  marcas: RawBrand[];
}

export interface RawCatalogDatabase {
  categorias: RawCategory[];
}

export type PackagingType = 'Lata' | 'PET' | 'Vidrio / Botella' | 'Cajita / Mini' | 'Unidad / Otro';

export interface NormalizedProduct {
  id: string;
  codigoId?: number;
  categoria: string;
  subcategoria: string;
  marca: string;
  nombre: string;
  presentacion: string;
  precio: number | null;
  disponible: boolean;
  estado: string;
  imagen: string;
  volumenMl: number;
  unidadesPorEmpaque: number;
  precioUnitarioAprox: number | null;
  tipoEmpaque: PackagingType;
  destacado?: boolean;
}

export interface SeasonalThemeConfig {
  id: string;
  nombre: string;
  subtitulo: string;
  mensajeB2B: string;
  mensajeB2C: string;
  etiquetaTemporada: string;
  fondoBanner: string;
  marcasDestacadas: string[];
}

export const SEASONAL_THEMES: SeasonalThemeConfig[] = [
  {
    id: 'estandar',
    nombre: 'Abastecimiento Inteligente y Precios de Distribuidor',
    subtitulo: 'Catálogo mayorista y detal con despacho ágil por WhatsApp',
    mensajeB2B: 'Precios por paca, bandeja y canasta para tiendas, minimercados, bares y restaurantes.',
    mensajeB2C: 'Lleva tus bebidas favoritas para reuniones y el hogar a precio de distribuidora.',
    etiquetaTemporada: 'Catálogo Oficial · 134 Referencias',
    fondoBanner: 'bg-gradient-to-r from-[#059669] to-[#10B981]',
    marcasDestacadas: ['Poker', 'Coca-Cola', 'Águila', 'Club Colombia'],
  },
  {
    id: 'verano',
    nombre: 'Temporada de Calor y Alta Rotación en Fríos',
    subtitulo: 'Cervezas, hidratantes y aguas listas para enfriar',
    mensajeB2B: 'Asegura tu inventario de fin de semana en latas x24, aguas y bebidas hidratantes.',
    mensajeB2C: 'Refresca tus planes de sol y piscina con pacas de cerveza, sodas y Gatorade.',
    etiquetaTemporada: 'Especial Verano y Sol',
    fondoBanner: 'bg-gradient-to-r from-[#047857] via-[#059669] to-[#0D9488]',
    marcasDestacadas: ['Corona y Coronita', 'Águila', 'Gatorade, Powerade y Sporade', 'Agua Brisa'],
  },
  {
    id: 'futbol',
    nombre: 'Modo Fútbol y Partidos en Vivo',
    subtitulo: 'Las cervezas y gaseosas más pedidas para cada partido',
    mensajeB2B: 'Prepara tu estanco o licorera para la jornada futbolera con retornables y latas.',
    mensajeB2C: 'Arma el combo perfecto para ver el partido en casa con amigos y familia.',
    etiquetaTemporada: 'Jornada Futbolera',
    fondoBanner: 'bg-gradient-to-r from-[#065F46] to-[#10B981]',
    marcasDestacadas: ['Poker', 'Águila', 'Club Colombia', 'Postobón y Pepsi'],
  },
  {
    id: 'festividades',
    nombre: 'Especial Festividades, Eventos y Fin de Año',
    subtitulo: 'Vinos espumosos, cócteles, cervezas premium y megas familiares',
    mensajeB2B: 'Surte tu negocio con referencias premium, vinos espumosos y gaseosas familiares 3L.',
    mensajeB2C: 'Todo para tus celebraciones familiares: JP Chenet, Smirnoff, Stella Artois y Coca-Cola.',
    etiquetaTemporada: 'Temporada de Celebración',
    fondoBanner: 'bg-gradient-to-r from-[#1F2937] via-[#065F46] to-[#059669]',
    marcasDestacadas: ['Vino Espumoso JP Chenet', 'Smirnoff, Like y Cuates', 'Stella Artois', 'Coca-Cola'],
  },
];

function resolveMainCategoryAndBrand(item: ExitoCatalogItem): {
  mainCategory: string;
  brand: string;
} {
  const n = item.nombre.toLowerCase();
  const c = item.categoria.toLowerCase();

  // 1. Cervezas y Refajos
  if (c.includes('cerveza')) {
    if (n.includes('poker')) return { mainCategory: 'Cervezas', brand: 'Poker' };
    if (n.includes('águila') || n.includes('aguila')) return { mainCategory: 'Cervezas', brand: 'Águila' };
    if (n.includes('club colombia')) return { mainCategory: 'Cervezas', brand: 'Club Colombia' };
    if (n.includes('costeña') || n.includes('costeñita') || n.includes('nativa')) {
      return { mainCategory: 'Cervezas', brand: 'Costeña y Costeñita' };
    }
    if (n.includes('corona') || n.includes('coronita')) {
      return { mainCategory: 'Cervezas', brand: 'Corona y Coronita' };
    }
    if (n.includes('heineken')) return { mainCategory: 'Cervezas', brand: 'Heineken' };
    if (n.includes('stella artois')) return { mainCategory: 'Cervezas', brand: 'Stella Artois' };
    if (n.includes('michelob')) return { mainCategory: 'Cervezas', brand: 'Michelob Ultra' };
    if (n.includes('modelo') || n.includes('tecate') || n.includes('miller') || n.includes('central')) {
      return { mainCategory: 'Cervezas', brand: 'Modelo, Tecate, Miller y Central' };
    }
    return { mainCategory: 'Cervezas', brand: 'Cola y Pola, Redds y Budweiser' };
  }

  // 2. Gaseosas
  if (c.includes('gaseosa')) {
    if (n.includes('coca-cola')) return { mainCategory: 'Gaseosas', brand: 'Coca-Cola' };
    if (n.includes('postobón') || n.includes('postobon') || n.includes('pepsi')) {
      return { mainCategory: 'Gaseosas', brand: 'Postobón y Pepsi' };
    }
    if (n.includes('big cola')) return { mainCategory: 'Gaseosas', brand: 'Big Cola' };
    if (n.includes('ginger') || n.includes('soda personal')) {
      return { mainCategory: 'Gaseosas', brand: 'Ginger Ale y Soda Personal' };
    }
    return { mainCategory: 'Gaseosas', brand: 'Sprite, Quatro y Kola Román' };
  }

  // 3. Aguas y Sodas
  if (c.includes('agua') || c.includes('soda')) {
    if (n.includes('sabor manzana') || n.includes('sabor maracuyá') || n.includes('sabor maracuya')) {
      return { mainCategory: 'Aguas y Sodas', brand: 'Aguas Saborizadas' };
    }
    if (n.includes('brisa')) return { mainCategory: 'Aguas y Sodas', brand: 'Agua Brisa' };
    if (n.includes('cristal')) return { mainCategory: 'Aguas y Sodas', brand: 'Agua Cristal' };
    if (n.includes('cielo') || n.includes('agua pool')) {
      return { mainCategory: 'Aguas y Sodas', brand: 'Agua Cielo y Agua Pool' };
    }
    if (n.includes('manantial')) return { mainCategory: 'Aguas y Sodas', brand: 'Agua Manantial' };
    return { mainCategory: 'Aguas y Sodas', brand: 'Soda Bretaña, Hatsu y Pool' };
  }

  // 4. Maltas
  if (c.includes('malta') || n.includes('malta')) {
    return { mainCategory: 'Maltas', brand: 'Pony Malta y Leona' };
  }

  // 5. Hidratantes, Sueros y Energizantes
  if (c.includes('hidratante') || c.includes('suero') || c.includes('energizante')) {
    if (n.includes('electrolit') || n.includes('hidrálay') || n.includes('hidralay')) {
      return { mainCategory: 'Hidratantes y Energizantes', brand: 'Sueros Electrolit e Hidrálay' };
    }
    if (n.includes('monster') || n.includes('speed max')) {
      return { mainCategory: 'Hidratantes y Energizantes', brand: 'Monster Energy y Speed Max' };
    }
    return { mainCategory: 'Hidratantes y Energizantes', brand: 'Gatorade, Powerade y Sporade' };
  }

  // 6. Licores, Cócteles y Vinos
  if (c.includes('licor') || c.includes('cóctel') || c.includes('coctel') || c.includes('vino') || n.includes('like verde')) {
    if (n.includes('chenet') || n.includes('vino')) {
      return { mainCategory: 'Licores y Cócteles', brand: 'Vino Espumoso JP Chenet' };
    }
    return { mainCategory: 'Licores y Cócteles', brand: 'Smirnoff, Like y Cuates' };
  }

  // 7. Jugos, Néctares y Refrescos
  if (n.includes('valle')) return { mainCategory: 'Jugos y Refrescos', brand: 'Jugo del Valle' };
  if (n.includes('hit')) return { mainCategory: 'Jugos y Refrescos', brand: 'Jugo Hit' };
  if (n.includes('pulp')) return { mainCategory: 'Jugos y Refrescos', brand: 'Néctar Pulp' };
  if (n.includes('cifrut')) return { mainCategory: 'Jugos y Refrescos', brand: 'Refresco Cifrut' };
  if (n.includes('nutiva')) return { mainCategory: 'Jugos y Refrescos', brand: 'Nutiva' };
  return { mainCategory: 'Jugos y Refrescos', brand: 'Agua de Coco y Saviloe' };
}

const CATEGORY_ORDER = [
  'Cervezas',
  'Gaseosas',
  'Aguas y Sodas',
  'Maltas',
  'Jugos y Refrescos',
  'Hidratantes y Energizantes',
  'Licores y Cócteles',
];

function buildInitialDatabaseFromExitoJson(items: ExitoCatalogItem[]): RawCatalogDatabase {
  const categoryMap = new Map<string, Map<string, RawProduct[]>>();

  for (const catName of CATEGORY_ORDER) {
    categoryMap.set(catName, new Map());
  }

  for (const item of items) {
    const { mainCategory, brand } = resolveMainCategoryAndBrand(item);
    if (!categoryMap.has(mainCategory)) {
      categoryMap.set(mainCategory, new Map());
    }
    const brandMap = categoryMap.get(mainCategory)!;
    if (!brandMap.has(brand)) {
      brandMap.set(brand, []);
    }
    const isDisponible = item.estado.toLowerCase() === 'disponible' && item.precio > 0;
    brandMap.get(brand)!.push({
      codigoId: item.id,
      nombre: item.nombre,
      presentacion: item.presentacion,
      precio: isDisponible ? item.precio : null,
      stock: isDisponible,
      estado: item.estado,
      subcategoria: item.categoria,
      imagen: item.imagen_url,
      imagen_url: item.imagen_url,
    });
  }

  const categorias: RawCategory[] = [];
  for (const [catName, brandMap] of categoryMap.entries()) {
    const marcas: RawBrand[] = [];
    for (const [brandName, productos] of brandMap.entries()) {
      if (productos.length > 0) {
        marcas.push({
          nombre: brandName,
          productos,
        });
      }
    }
    if (marcas.length > 0) {
      categorias.push({
        nombre: catName,
        marcas,
      });
    }
  }

  return { categorias };
}

export const INITIAL_DATABASE: RawCatalogDatabase = buildInitialDatabaseFromExitoJson(
  EXITO_PRODUCT_IMAGES
);

export function parsePresentationMetrics(
  nombre: string,
  presentacion: string
): {
  volumenMl: number;
  unidadesPorEmpaque: number;
  tipoEmpaque: PackagingType;
} {
  const combined = `${nombre} ${presentacion}`.toLowerCase();

  let volumenMl = 330;
  const literMatch = presentacion.match(/(\d+(?:\.\d+)?)\s*l\b/i);
  const mlMatch = presentacion.match(/(\d+)\s*ml\b/i);

  if (literMatch) {
    volumenMl = Math.round(parseFloat(literMatch[1]) * 1000);
  } else if (mlMatch) {
    volumenMl = parseInt(mlMatch[1], 10);
  } else if (combined.includes('2 litros')) {
    volumenMl = 2000;
  } else if (combined.includes('litro')) {
    volumenMl = 1000;
  } else if (combined.includes('mega')) {
    volumenMl = 3000;
  }

  let unidadesPorEmpaque = 1;
  const packMatch = presentacion.match(/x\s*(\d+)/i);
  if (packMatch) {
    unidadesPorEmpaque = parseInt(packMatch[1], 10);
  }

  let tipoEmpaque: PackagingType = 'Unidad / Otro';
  if (combined.includes('lata')) {
    tipoEmpaque = 'Lata';
  } else if (
    combined.includes('botella') ||
    combined.includes('retornable') ||
    combined.includes('vidrio') ||
    (combined.includes('litro') && !combined.includes('big cola') && !combined.includes('agua') && !combined.includes('pulp') && !combined.includes('econolitro'))
  ) {
    tipoEmpaque = 'Vidrio / Botella';
  } else if (combined.includes('cajita') || combined.includes('mini') || volumenMl <= 200) {
    tipoEmpaque = 'Cajita / Mini';
  } else if (volumenMl >= 250) {
    tipoEmpaque = 'PET';
  }

  return { volumenMl, unidadesPorEmpaque, tipoEmpaque };
}

const FEATURED_IDS = new Set([
  1, 2, 3, 5, 9, 10, 14, 18, 22, 28, 33, 39, 45, 47, 52, 58, 64, 70, 77, 81, 83,
  86, 92, 98, 104, 110, 116, 122, 125, 130,
]);

export function normalizeCatalog(rawDb: RawCatalogDatabase): NormalizedProduct[] {
  const result: NormalizedProduct[] = [];

  for (const cat of rawDb.categorias) {
    for (const marca of cat.marcas) {
      for (const prod of marca.productos) {
        const disponible =
          prod.stock !== false &&
          prod.precio !== null &&
          prod.precio > 0 &&
          (prod.estado ? prod.estado.toLowerCase() !== 'agotada' : true);

        const { volumenMl, unidadesPorEmpaque, tipoEmpaque } = parsePresentationMetrics(
          prod.nombre,
          prod.presentacion
        );
        const precioUnitarioAprox =
          disponible && prod.precio && unidadesPorEmpaque > 1
            ? Math.round(prod.precio / unidadesPorEmpaque)
            : null;

        const matchedExito = (EXITO_PRODUCT_IMAGES || []).find(
          (entry) =>
            (prod.codigoId && entry.id === prod.codigoId) ||
            (entry.nombre.toLowerCase() === prod.nombre.toLowerCase() &&
              entry.presentacion.toLowerCase() === prod.presentacion.toLowerCase())
        );

        const slug = `${prod.nombre}-${prod.presentacion}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-');

        const imagenUrl =
          prod.imagen ||
          prod.imagen_url ||
          matchedExito?.imagen_url ||
          `https://www.exito.com/medias/sys_master/images/images/h00/h00/11181234568099/${slug}.jpg`;

        const codigoId = prod.codigoId ?? matchedExito?.id;
        const subcategoria = prod.subcategoria || matchedExito?.categoria || cat.nombre;
        const estado = prod.estado || (disponible ? 'Disponible' : 'Agotada');

        const id = `${codigoId ? `${codigoId}__` : ''}${cat.nombre}__${marca.nombre}__${prod.nombre}__${prod.presentacion}`
          .replace(/\s+/g, '_')
          .toLowerCase();

        result.push({
          id,
          codigoId,
          categoria: cat.nombre,
          subcategoria,
          marca: marca.nombre,
          nombre: prod.nombre,
          presentacion: prod.presentacion,
          precio: prod.precio,
          disponible,
          estado,
          imagen: imagenUrl,
          volumenMl,
          unidadesPorEmpaque,
          precioUnitarioAprox,
          tipoEmpaque,
          destacado: codigoId ? FEATURED_IDS.has(codigoId) : false,
        });
      }
    }
  }

  return result;
}

export function formatCOP(amount: number | null): string {
  if (amount === null || amount === 0 || Number.isNaN(amount)) return 'Agotada';
  return `$ ${amount.toLocaleString('es-CO')}`;
}
