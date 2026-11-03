import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  INITIAL_DATABASE,
  NormalizedProduct,
  RawCatalogDatabase,
  SEASONAL_THEMES,
  SeasonalThemeConfig,
  normalizeCatalog,
  formatCOP,
} from '../data/catalogData';

export type CustomerMode = 'B2B' | 'B2C';

export interface CartItem {
  product: NormalizedProduct;
  quantity: number;
}

export interface CustomerProfile {
  nombreContacto: string;
  nombreNegocio: string;
  documentoNit: string;
  telefono: string;
  direccion: string;
  barrioCiudad: string;
  metodoPagoPreferido:
    | 'Efectivo contra entrega'
    | 'Transferencia Nequi / Bancolombia'
    | 'Crédito Comercial B2B';
  whatsappDistribuidora: string;
}

export interface UserAccount {
  id: string;
  usernameOrEmail: string;
  password?: string;
  authProvider: 'credentials' | 'google' | 'demo';
  mode: CustomerMode;
  profile: CustomerProfile;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  fechaIso: string;
  modoCliente: CustomerMode;
  items: {
    productId: string;
    nombre: string;
    marca: string;
    presentacion: string;
    precioUnitario: number;
    cantidad: number;
  }[];
  totalUnidades: number;
  totalValor: number;
  cliente: CustomerProfile;
  notas: string;
}

interface CartContextValue {
  // Auth state
  currentUser: UserAccount | null;
  registeredUsers: UserAccount[];
  loginWithCredentials: (
    usernameOrEmail: string,
    password: string
  ) => { ok: boolean; error?: string };
  registerAccount: (data: {
    usernameOrEmail: string;
    password: string;
    mode: CustomerMode;
    profile: CustomerProfile;
  }) => { ok: boolean; error?: string };
  loginWithGoogleAccount: (data: {
    email: string;
    displayName: string;
    mode: CustomerMode;
    businessName?: string;
  }) => void;
  loginAsDemo: (mode: CustomerMode) => void;
  logout: () => void;

  // Catalog & Cart state
  catalogDb: RawCatalogDatabase;
  products: NormalizedProduct[];
  categories: string[];
  cart: Record<string, CartItem>;
  cartList: CartItem[];
  totalItems: number;
  totalPrice: number;
  customerMode: CustomerMode;
  setCustomerMode: (mode: CustomerMode) => void;
  customerProfile: CustomerProfile;
  updateCustomerProfile: (partial: Partial<CustomerProfile>) => void;
  orderHistory: OrderRecord[];
  seasonalTheme: SeasonalThemeConfig;
  setSeasonalThemeById: (id: string) => void;
  addItem: (product: NormalizedProduct, amount?: number) => void;
  incrementItem: (productId: string) => void;
  decrementItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getItemQuantity: (productId: string) => number;
  createOrder: (notas?: string) => OrderRecord | null;
  reorderFromHistory: (order: OrderRecord) => void;
  buildWhatsAppMessage: (order?: OrderRecord, notas?: string) => string;
  addNewProductToCatalog: (
    categoria: string,
    marca: string,
    nombre: string,
    presentacion: string,
    precio: number,
    imagenUrl?: string
  ) => void;
}

const DEFAULT_B2B_PROFILE: CustomerProfile = {
  nombreContacto: 'Carlos Andrés Gómez',
  nombreNegocio: 'Autoservicio y Estanco La Esquina',
  documentoNit: '901.452.890-1',
  telefono: '300 456 7890',
  direccion: 'Calle 45 # 18-22 Local 1',
  barrioCiudad: 'Centro',
  metodoPagoPreferido: 'Efectivo contra entrega',
  whatsappDistribuidora: '573000000000',
};

const DEFAULT_B2C_PROFILE: CustomerProfile = {
  nombreContacto: 'Laura Sofía Martínez',
  nombreNegocio: '',
  documentoNit: '1.020.458.912',
  telefono: '315 890 1234',
  direccion: 'Carrera 14 # 82-40 Apto 302',
  barrioCiudad: 'Chapinero',
  metodoPagoPreferido: 'Transferencia Nequi / Bancolombia',
  whatsappDistribuidora: '573000000000',
};

const INITIAL_DEMO_ACCOUNTS: UserAccount[] = [
  {
    id: 'usr-b2b-demo',
    usernameOrEmail: 'empresa@marcel.com',
    password: '123456',
    authProvider: 'credentials',
    mode: 'B2B',
    profile: DEFAULT_B2B_PROFILE,
    createdAt: '2026-10-01T10:00:00.000Z',
  },
  {
    id: 'usr-b2c-demo',
    usernameOrEmail: 'cliente@marcel.com',
    password: '123456',
    authProvider: 'credentials',
    mode: 'B2C',
    profile: DEFAULT_B2C_PROFILE,
    createdAt: '2026-10-01T10:00:00.000Z',
  },
];

const STORAGE_KEYS = {
  CURRENT_USER: 'marcel_auth_current_user_v1',
  REGISTERED_USERS: 'marcel_auth_users_v1',
  CART: 'marcel_cart_v3',
  MODE: 'marcel_customer_mode_v1',
  PROFILE: 'marcel_profile_v1',
  ORDERS: 'marcel_orders_v1',
  THEME: 'marcel_seasonal_theme_v1',
  CUSTOM_DB: 'marcel_custom_db_v3',
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [registeredUsers, setRegisteredUsers] = useState<UserAccount[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_DEMO_ACCOUNTS;
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });

  const [catalogDb, setCatalogDb] = useState<RawCatalogDatabase>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CUSTOM_DB);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage error
    }
    return INITIAL_DATABASE;
  });

  const products = useMemo(() => normalizeCatalog(catalogDb), [catalogDb]);

  const categories = useMemo(
    () => catalogDb.categorias.map((c) => c.nombre),
    [catalogDb]
  );

  const [cart, setCart] = useState<Record<string, CartItem>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CART);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  const [customerMode, setCustomerModeState] = useState<CustomerMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.MODE);
      if (saved === 'B2B' || saved === 'B2C') return saved;
    } catch {
      // ignore
    }
    return 'B2B';
  });

  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (saved) return { ...DEFAULT_B2B_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_B2B_PROFILE;
  });

  const [orderHistory, setOrderHistory] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [seasonalThemeId, setSeasonalThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) || 'estandar';
    } catch {
      return 'estandar';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const applyAuthenticatedSession = (account: UserAccount) => {
    setCurrentUser(account);
    setCustomerModeState(account.mode);
    setCustomerProfile(account.profile);
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(account));
      localStorage.setItem(STORAGE_KEYS.MODE, account.mode);
      localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(account.profile));
    } catch {
      // ignore
    }
  };

  const loginWithCredentials = (
    usernameOrEmail: string,
    password: string
  ): { ok: boolean; error?: string } => {
    const cleanInput = usernameOrEmail.trim().toLowerCase();
    if (!cleanInput || !password.trim()) {
      return {
        ok: false,
        error: 'Por favor ingresa tu usuario/correo y contraseña.',
      };
    }

    const found = registeredUsers.find(
      (u) => u.usernameOrEmail.toLowerCase() === cleanInput
    );

    if (!found) {
      return {
        ok: false,
        error:
          'No encontramos una cuenta con ese usuario o correo. Puedes crear tu perfil en la pestaña "Registrarse".',
      };
    }

    if (found.password && found.password !== password) {
      return {
        ok: false,
        error: 'La contraseña ingresada no coincide. Intenta nuevamente.',
      };
    }

    applyAuthenticatedSession(found);
    return { ok: true };
  };

  const registerAccount = (data: {
    usernameOrEmail: string;
    password: string;
    mode: CustomerMode;
    profile: CustomerProfile;
  }): { ok: boolean; error?: string } => {
    const cleanUser = data.usernameOrEmail.trim().toLowerCase();
    if (!cleanUser || data.password.trim().length < 4) {
      return {
        ok: false,
        error: 'Ingresa un correo/usuario válido y una contraseña de al menos 4 caracteres.',
      };
    }

    const exists = registeredUsers.some(
      (u) => u.usernameOrEmail.toLowerCase() === cleanUser
    );
    if (exists) {
      return {
        ok: false,
        error: 'Este correo o usuario ya está registrado. Inicia sesión con tus credenciales.',
      };
    }

    const newAccount: UserAccount = {
      id: `usr-${Date.now()}`,
      usernameOrEmail: data.usernameOrEmail.trim(),
      password: data.password,
      authProvider: 'credentials',
      mode: data.mode,
      profile: data.profile,
      createdAt: new Date().toISOString(),
    };

    const nextUsers = [newAccount, ...registeredUsers];
    setRegisteredUsers(nextUsers);
    try {
      localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(nextUsers));
    } catch {
      // ignore
    }

    applyAuthenticatedSession(newAccount);
    return { ok: true };
  };

  const loginWithGoogleAccount = (data: {
    email: string;
    displayName: string;
    mode: CustomerMode;
    businessName?: string;
  }) => {
    const cleanEmail = data.email.trim().toLowerCase();
    const existing = registeredUsers.find(
      (u) => u.usernameOrEmail.toLowerCase() === cleanEmail
    );

    if (existing) {
      applyAuthenticatedSession(existing);
      return;
    }

    const googleProfile: CustomerProfile = {
      nombreContacto: data.displayName.trim() || 'Usuario Google',
      nombreNegocio:
        data.mode === 'B2B'
          ? data.businessName?.trim() || `Comercializadora ${data.displayName.trim()}`
          : '',
      documentoNit: data.mode === 'B2B' ? '901.555.123-0' : '1.032.444.890',
      telefono: '300 000 0000',
      direccion: 'Dirección principal por confirmar',
      barrioCiudad: 'Principal',
      metodoPagoPreferido: 'Efectivo contra entrega',
      whatsappDistribuidora: '573000000000',
    };

    const newGoogleAccount: UserAccount = {
      id: `usr-google-${Date.now()}`,
      usernameOrEmail: data.email.trim(),
      authProvider: 'google',
      mode: data.mode,
      profile: googleProfile,
      createdAt: new Date().toISOString(),
    };

    const nextUsers = [newGoogleAccount, ...registeredUsers];
    setRegisteredUsers(nextUsers);
    try {
      localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(nextUsers));
    } catch {
      // ignore
    }

    applyAuthenticatedSession(newGoogleAccount);
  };

  const loginAsDemo = (mode: CustomerMode) => {
    const demoAccount =
      mode === 'B2B' ? INITIAL_DEMO_ACCOUNTS[0] : INITIAL_DEMO_ACCOUNTS[1];
    applyAuthenticatedSession(demoAccount);
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    } catch {
      // ignore
    }
  };

  const setCustomerMode = (mode: CustomerMode) => {
    setCustomerModeState(mode);
    try {
      localStorage.setItem(STORAGE_KEYS.MODE, mode);
    } catch {
      // ignore
    }
    if (currentUser) {
      const updatedUser: UserAccount = { ...currentUser, mode };
      setCurrentUser(updatedUser);
      try {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
      } catch {
        // ignore
      }
    }
  };

  const updateCustomerProfile = (partial: Partial<CustomerProfile>) => {
    setCustomerProfile((prev) => {
      const updated = { ...prev, ...partial };
      try {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(updated));
      } catch {
        // ignore
      }
      if (currentUser) {
        const updatedUser: UserAccount = { ...currentUser, profile: updated };
        setCurrentUser(updatedUser);
        setRegisteredUsers((users) => {
          const next = users.map((u) => (u.id === updatedUser.id ? updatedUser : u));
          try {
            localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(next));
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
          } catch {
            // ignore
          }
          return next;
        });
      }
      return updated;
    });
  };

  const setSeasonalThemeById = (id: string) => {
    setSeasonalThemeId(id);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, id);
    } catch {
      // ignore
    }
  };

  const seasonalTheme = useMemo(
    () => SEASONAL_THEMES.find((t) => t.id === seasonalThemeId) || SEASONAL_THEMES[0],
    [seasonalThemeId]
  );

  const addItem = (product: NormalizedProduct, amount = 1) => {
    if (!product.disponible || product.precio === null) return;
    setCart((prev) => {
      const existing = prev[product.id];
      const nextQty = (existing ? existing.quantity : 0) + amount;
      return {
        ...prev,
        [product.id]: {
          product,
          quantity: nextQty,
        },
      };
    });
  };

  const incrementItem = (productId: string) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantity: existing.quantity + 1,
        },
      };
    });
  };

  const decrementItem = (productId: string) => {
    setCart((prev) => {
      const existing = prev[productId];
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return {
        ...prev,
        [productId]: {
          ...existing,
          quantity: existing.quantity - 1,
        },
      };
    });
  };

  const removeItem = (productId: string) => {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  };

  const clearCart = () => {
    setCart({});
  };

  const getItemQuantity = (productId: string): number => {
    return cart[productId]?.quantity || 0;
  };

  const cartList = useMemo(() => Object.values(cart), [cart]);

  const totalItems = useMemo(
    () => cartList.reduce((acc, item) => acc + item.quantity, 0),
    [cartList]
  );

  const totalPrice = useMemo(
    () =>
      cartList.reduce(
        (acc, item) => acc + (item.product.precio || 0) * item.quantity,
        0
      ),
    [cartList]
  );

  const createOrder = (notas = ''): OrderRecord | null => {
    if (cartList.length === 0) return null;

    const newOrder: OrderRecord = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      fechaIso: new Date().toISOString(),
      modoCliente: customerMode,
      items: cartList.map((item) => ({
        productId: item.product.id,
        nombre: item.product.nombre,
        marca: item.product.marca,
        presentacion: item.product.presentacion,
        precioUnitario: item.product.precio || 0,
        cantidad: item.quantity,
      })),
      totalUnidades: totalItems,
      totalValor: totalPrice,
      cliente: { ...customerProfile },
      notas,
    };

    setOrderHistory((prev) => {
      const updated = [newOrder, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    return newOrder;
  };

  const reorderFromHistory = (order: OrderRecord) => {
    const newCart: Record<string, CartItem> = {};
    for (const savedItem of order.items) {
      const found = products.find((p) => p.id === savedItem.productId);
      if (found && found.disponible) {
        newCart[found.id] = {
          product: found,
          quantity: savedItem.cantidad,
        };
      }
    }
    setCart(newCart);
  };

  const buildWhatsAppMessage = (order?: OrderRecord, notas = ''): string => {
    const targetItems = order
      ? order.items
      : cartList.map((c) => ({
          nombre: c.product.nombre,
          marca: c.product.marca,
          presentacion: c.product.presentacion,
          precioUnitario: c.product.precio || 0,
          cantidad: c.quantity,
        }));

    const targetMode = order ? order.modoCliente : customerMode;
    const targetProfile = order ? order.cliente : customerProfile;
    const targetTotal = order ? order.totalValor : totalPrice;
    const targetQty = order ? order.totalUnidades : totalItems;
    const orderCode = order ? order.id : 'NUEVO PEDIDO';

    const lines: string[] = [
      `*DISTRIBUIDORA MARCEL — ${orderCode}*`,
      `Tipo de Cliente: *${targetMode === 'B2B' ? 'Negocio / Mayorista (B2B)' : 'Hogar / Particular (B2C)'}*`,
      targetMode === 'B2B' && targetProfile.nombreNegocio
        ? `Establecimiento: *${targetProfile.nombreNegocio}* (NIT/CC: ${targetProfile.documentoNit})`
        : `Cliente: *${targetProfile.nombreContacto}* (CC: ${targetProfile.documentoNit})`,
      `Contacto: ${targetProfile.nombreContacto} — Tel: ${targetProfile.telefono}`,
      `Dirección: ${targetProfile.direccion} (${targetProfile.barrioCiudad})`,
      `Pago: ${targetProfile.metodoPagoPreferido}`,
      `--------------------------------`,
      `*DETALLE DEL PEDIDO (${targetQty} pacas/unid):*`,
    ];

    targetItems.forEach((item, idx) => {
      const subtotal = item.precioUnitario * item.cantidad;
      lines.push(
        `${idx + 1}. *${item.cantidad}x* ${item.nombre} (${item.presentacion}) — ${formatCOP(subtotal)}`
      );
    });

    lines.push(`--------------------------------`);
    lines.push(`*TOTAL A PAGAR: ${formatCOP(targetTotal)}*`);

    const finalNotes = order ? order.notas : notas;
    if (finalNotes.trim()) {
      lines.push(`Observaciones: ${finalNotes.trim()}`);
    }

    return lines.join('\n');
  };

  const addNewProductToCatalog = (
    categoria: string,
    marca: string,
    nombre: string,
    presentacion: string,
    precio: number,
    imagenUrl?: string
  ) => {
    setCatalogDb((prev) => {
      const next: RawCatalogDatabase = JSON.parse(JSON.stringify(prev));
      let catObj = next.categorias.find(
        (c) => c.nombre.toLowerCase() === categoria.trim().toLowerCase()
      );
      if (!catObj) {
        catObj = { nombre: categoria.trim(), marcas: [] };
        next.categorias.push(catObj);
      }
      let brandObj = catObj.marcas.find(
        (m) => m.nombre.toLowerCase() === marca.trim().toLowerCase()
      );
      if (!brandObj) {
        brandObj = { nombre: marca.trim(), productos: [] };
        catObj.marcas.push(brandObj);
      }
      const cleaned = nombre.trim();
      const slug = `${cleaned}-${presentacion}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      brandObj.productos.push({
        nombre: cleaned,
        presentacion: presentacion.trim(),
        precio,
        estado: 'Disponible',
        subcategoria: categoria.trim(),
        imagen:
          imagenUrl?.trim() ||
          `https://www.exito.com/medias/sys_master/images/images/h00/h00/11181234568099/${slug}.jpg`,
      });

      try {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_DB, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  return (
    <CartContext.Provider
      value={{
        currentUser,
        registeredUsers,
        loginWithCredentials,
        registerAccount,
        loginWithGoogleAccount,
        loginAsDemo,
        logout,
        catalogDb,
        products,
        categories,
        cart,
        cartList,
        totalItems,
        totalPrice,
        customerMode,
        setCustomerMode,
        customerProfile,
        updateCustomerProfile,
        orderHistory,
        seasonalTheme,
        setSeasonalThemeById,
        addItem,
        incrementItem,
        decrementItem,
        removeItem,
        clearCart,
        getItemQuantity,
        createOrder,
        reorderFromHistory,
        buildWhatsAppMessage,
        addNewProductToCatalog,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart debe utilizarse dentro de un CartProvider');
  }
  return ctx;
}
