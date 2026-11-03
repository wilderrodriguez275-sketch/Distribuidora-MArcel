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
  correoElectronico?: string;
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

export type OrderStatus = 'Recibido' | 'En preparación' | 'En camino' | 'Entregado';

export interface OrderRecord {
  id: string;
  fechaIso: string;
  updatedAtIso?: string;
  modoCliente: CustomerMode;
  estado: OrderStatus;
  items: {
    productId: string;
    nombre: string;
    marca: string;
    presentacion: string;
    precioUnitario: number;
    cantidad: number;
    imagen?: string;
  }[];
  totalUnidades: number;
  totalValor: number;
  cliente: CustomerProfile;
  notas: string;
}

export interface OrderNotificationItem {
  id: string;
  orderId: string;
  previousStatus: OrderStatus;
  newStatus: 'En camino' | 'Entregado';
  title: string;
  message: string;
  timestampIso: string;
  read: boolean;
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
  updateOrderStatus: (orderId: string, estado: OrderStatus) => void;
  updateOrderItemQuantity: (orderId: string, itemIdx: number, delta: number) => void;
  removeOrderItem: (orderId: string, itemIdx: number) => void;
  editOrderInCart: (order: OrderRecord) => void;
  deleteOrder: (orderId: string) => void;
  reorderFromHistory: (order: OrderRecord, mode?: 'replace' | 'merge') => void;
  buildWhatsAppMessage: (order?: OrderRecord, notas?: string) => string;
  addNewProductToCatalog: (
    categoria: string,
    marca: string,
    nombre: string,
    presentacion: string,
    precio: number,
    imagenUrl?: string
  ) => void;

  // Push & Desktop Notifications
  notifications: OrderNotificationItem[];
  activeToastNotifications: OrderNotificationItem[];
  unreadNotificationsCount: number;
  notificationsEnabled: boolean;
  desktopPermission: NotificationPermission | 'unsupported';
  requestDesktopPermission: () => Promise<NotificationPermission | 'unsupported'>;
  setNotificationsEnabled: (enabled: boolean) => void;
  dismissToastNotification: (notificationId: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotificationsHistory: () => void;

  // Global Dark Mode
  darkMode: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (dark: boolean) => void;

  // High-Rotation Daily Login & 10-Min Rotation State
  dailyRotationSession: {
    dateKey: string;
    sessionCount: number;
    sessionStartedAtMs: number;
  };
}

const DEFAULT_B2B_PROFILE: CustomerProfile = {
  nombreContacto: 'Carlos Andrés Gómez',
  nombreNegocio: 'Autoservicio y Estanco La Esquina',
  documentoNit: '901.452.890-1',
  telefono: '300 456 7890',
  correoElectronico: 'empresa@marcel.com',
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
  correoElectronico: 'cliente@marcel.com',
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
  ORDERS: 'marcel_orders_v2',
  THEME: 'marcel_seasonal_theme_v1',
  CUSTOM_DB: 'marcel_custom_db_v3',
  NOTIFICATIONS: 'marcel_order_notifications_v1',
  NOTIFICATIONS_ENABLED: 'marcel_notifications_enabled_v1',
  DARK_MODE: 'marcel_dark_mode_v1',
  ROTATION_SESSION: 'marcel_daily_rotation_session_v1',
};

function getLocalDateKey(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const EDIT_WINDOW_MS = 2 * 60 * 1000; // 2 minutes in 'Recibido'
const PREP_TO_TRANSIT_MS = 30 * 1000; // 30s in 'En preparación' before moving to 'En camino'
const TRANSIT_TO_DELIVERED_MS = 35 * 1000; // 35s in 'En camino' before moving to 'Entregado'

function playNotificationChime(status: 'En camino' | 'Entregado') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(status === 'Entregado' ? 587.33 : 523.25, now);
    osc1.frequency.setValueAtTime(
      status === 'Entregado' ? 880 : 659.25,
      now + 0.12
    );

    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.38);
  } catch {
    // Ignore audio context restrictions if user hasn't interacted yet
  }
}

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

  const [dailyRotationSession, setDailyRotationSession] = useState<{
    dateKey: string;
    sessionCount: number;
    sessionStartedAtMs: number;
  }>(() => {
    const today = getLocalDateKey();
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ROTATION_SESSION);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed &&
          parsed.dateKey === today &&
          typeof parsed.sessionCount === 'number' &&
          typeof parsed.sessionStartedAtMs === 'number'
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    const initial = {
      dateKey: today,
      sessionCount: 1,
      sessionStartedAtMs: Date.now(),
    };
    try {
      localStorage.setItem(STORAGE_KEYS.ROTATION_SESSION, JSON.stringify(initial));
    } catch {
      // ignore
    }
    return initial;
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

  // Push & Desktop Notifications State
  const [notifications, setNotifications] = useState<OrderNotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [activeToastNotifications, setActiveToastNotifications] = useState<
    OrderNotificationItem[]
  >([]);

  const [notificationsEnabled, setNotificationsEnabledState] = useState<boolean>(
    () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS_ENABLED);
        if (saved !== null) return JSON.parse(saved);
      } catch {
        // ignore
      }
      return true;
    }
  );

  const [desktopPermission, setDesktopPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return window.Notification.permission;
  });

  const [darkMode, setDarkModeState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DARK_MODE);
      if (saved !== null) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return false;
  });

  useEffect(() => {
    try {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('dark', darkMode);
        document.body.classList.toggle('dark', darkMode);
      }
      localStorage.setItem(STORAGE_KEYS.DARK_MODE, JSON.stringify(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  const setDarkMode = (dark: boolean) => {
    setDarkModeState(dark);
  };

  const toggleDarkMode = () => {
    setDarkModeState((prev) => !prev);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const setNotificationsEnabled = (enabled: boolean) => {
    setNotificationsEnabledState(enabled);
    try {
      localStorage.setItem(
        STORAGE_KEYS.NOTIFICATIONS_ENABLED,
        JSON.stringify(enabled)
      );
    } catch {
      // ignore
    }
  };

  const requestDesktopPermission = async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setDesktopPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await window.Notification.requestPermission();
      setDesktopPermission(result);
      if (result === 'granted') {
        setNotificationsEnabled(true);
      }
      return result;
    } catch {
      return desktopPermission;
    }
  };

  const dismissToastNotification = (notificationId: string) => {
    setActiveToastNotifications((prev) =>
      prev.filter((item) => item.id !== notificationId)
    );
    setNotifications((prev) => {
      const updated = prev.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      try {
        localStorage.setItem(
          STORAGE_KEYS.NOTIFICATIONS,
          JSON.stringify(updated)
        );
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem(
          STORAGE_KEYS.NOTIFICATIONS,
          JSON.stringify(updated)
        );
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const clearNotificationsHistory = () => {
    setNotifications([]);
    setActiveToastNotifications([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
    } catch {
      // ignore
    }
  };

  const emitOrderTransitionNotification = (
    order: OrderRecord,
    previousStatus: OrderStatus,
    newStatus: 'En camino' | 'Entregado'
  ) => {
    if (!notificationsEnabled) return;

    const title =
      newStatus === 'En camino'
        ? `🚚 ¡Pedido ${order.id} En camino!`
        : `✅ ¡Pedido ${order.id} Entregado!`;

    const message =
      newStatus === 'En camino'
        ? `Tu pedido pasó de "${previousStatus}" a "En camino" hacia ${order.cliente.direccion} (${order.totalUnidades} unid · ${formatCOP(order.totalValor)}).`
        : `Tu pedido (${order.totalUnidades} unid · ${formatCOP(order.totalValor)}) pasó a "Entregado" en ${order.cliente.direccion}.`;

    const newItem: OrderNotificationItem = {
      id: `notif-${order.id}-${newStatus}-${Date.now()}`,
      orderId: order.id,
      previousStatus,
      newStatus,
      title,
      message,
      timestampIso: new Date().toISOString(),
      read: false,
    };

    // 1. Save to persistent notification history
    setNotifications((prev) => {
      const updated = [newItem, ...prev].slice(0, 30);
      try {
        localStorage.setItem(
          STORAGE_KEYS.NOTIFICATIONS,
          JSON.stringify(updated)
        );
      } catch {
        // ignore
      }
      return updated;
    });

    // 2. Push to floating toast queue
    setActiveToastNotifications((prev) => [newItem, ...prev].slice(0, 4));

    // Auto-dismiss floating toast after 8 seconds
    setTimeout(() => {
      setActiveToastNotifications((prev) =>
        prev.filter((item) => item.id !== newItem.id)
      );
    }, 8000);

    // 3. Play subtle audio chime
    playNotificationChime(newStatus);

    // 4. Trigger Browser Desktop Notification if granted
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(title, {
          body: message,
          tag: `${order.id}-${newStatus}`,
        });
      } catch {
        // Fallback already handled by in-app push toast
      }
    }
  };

  // Global background watcher to progress order statuses and fire push/desktop notifications
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();

      setOrderHistory((prev) => {
        let changed = false;
        const pendingNotifications: {
          order: OrderRecord;
          prevStatus: OrderStatus;
          nextStatus: 'En camino' | 'Entregado';
        }[] = [];

        const updated = prev.map((ord) => {
          const currentSt = ord.estado || 'Recibido';
          const createdMs = new Date(ord.fechaIso).getTime();
          const lastUpdatedMs = ord.updatedAtIso
            ? new Date(ord.updatedAtIso).getTime()
            : createdMs;

          // Step 1: Recibido -> En preparación after 2 minutes
          if (currentSt === 'Recibido' && now - createdMs >= EDIT_WINDOW_MS) {
            changed = true;
            return {
              ...ord,
              estado: 'En preparación' as OrderStatus,
              updatedAtIso: new Date(now).toISOString(),
            };
          }

          // Step 2: En preparación -> En camino after PREP_TO_TRANSIT_MS
          if (
            currentSt === 'En preparación' &&
            now - lastUpdatedMs >= PREP_TO_TRANSIT_MS
          ) {
            changed = true;
            const nextOrder: OrderRecord = {
              ...ord,
              estado: 'En camino',
              updatedAtIso: new Date(now).toISOString(),
            };
            pendingNotifications.push({
              order: nextOrder,
              prevStatus: 'En preparación',
              nextStatus: 'En camino',
            });
            return nextOrder;
          }

          // Step 3: En camino -> Entregado after TRANSIT_TO_DELIVERED_MS
          if (
            currentSt === 'En camino' &&
            now - lastUpdatedMs >= TRANSIT_TO_DELIVERED_MS
          ) {
            changed = true;
            const nextOrder: OrderRecord = {
              ...ord,
              estado: 'Entregado',
              updatedAtIso: new Date(now).toISOString(),
            };
            pendingNotifications.push({
              order: nextOrder,
              prevStatus: 'En camino',
              nextStatus: 'Entregado',
            });
            return nextOrder;
          }

          return ord;
        });

        if (changed) {
          try {
            localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
          } catch {
            // ignore
          }
          // Fire notifications outside state reducer
          setTimeout(() => {
            pendingNotifications.forEach((n) => {
              emitOrderTransitionNotification(n.order, n.prevStatus, n.nextStatus);
            });
          }, 0);
          return updated;
        }

        return prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [notificationsEnabled]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const applyAuthenticatedSession = (account: UserAccount) => {
    setCurrentUser(account);
    setCustomerModeState(account.mode);
    setCustomerProfile(account.profile);

    setDailyRotationSession((prev) => {
      const today = getLocalDateKey();
      const nextSession =
        prev.dateKey === today
          ? {
              dateKey: today,
              sessionCount: prev.sessionCount + 1,
              sessionStartedAtMs: Date.now(),
            }
          : {
              dateKey: today,
              sessionCount: 1,
              sessionStartedAtMs: Date.now(),
            };
      try {
        localStorage.setItem(
          STORAGE_KEYS.ROTATION_SESSION,
          JSON.stringify(nextSession)
        );
      } catch {
        // ignore
      }
      return nextSession;
    });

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

    const nowIso = new Date().toISOString();
    const newOrder: OrderRecord = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      fechaIso: nowIso,
      updatedAtIso: nowIso,
      modoCliente: customerMode,
      estado: 'Recibido',
      items: cartList.map((item) => ({
        productId: item.product.id,
        nombre: item.product.nombre,
        marca: item.product.marca,
        presentacion: item.product.presentacion,
        precioUnitario: item.product.precio || 0,
        cantidad: item.quantity,
        imagen: item.product.imagen,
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

  const updateOrderStatus = (orderId: string, estado: OrderStatus) => {
    setOrderHistory((prev) => {
      let transitionAlert: {
        order: OrderRecord;
        prevStatus: OrderStatus;
        nextStatus: 'En camino' | 'Entregado';
      } | null = null;

      const updated = prev.map((ord) => {
        if (ord.id !== orderId) return ord;
        const prevStatus = ord.estado || 'Recibido';
        if (prevStatus === estado) return ord;

        const nextOrd: OrderRecord = {
          ...ord,
          estado,
          updatedAtIso: new Date().toISOString(),
        };

        if (estado === 'En camino' || estado === 'Entregado') {
          transitionAlert = {
            order: nextOrd,
            prevStatus,
            nextStatus: estado,
          };
        }

        return nextOrd;
      });

      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }

      if (transitionAlert) {
        const alertData = transitionAlert as {
          order: OrderRecord;
          prevStatus: OrderStatus;
          nextStatus: 'En camino' | 'Entregado';
        };
        setTimeout(() => {
          emitOrderTransitionNotification(
            alertData.order,
            alertData.prevStatus,
            alertData.nextStatus
          );
        }, 0);
      }

      return updated;
    });
  };

  const deleteOrder = (orderId: string) => {
    setOrderHistory((prev) => {
      const updated = prev.filter((ord) => ord.id !== orderId);
      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const updateOrderItemQuantity = (
    orderId: string,
    itemIdx: number,
    delta: number
  ) => {
    setOrderHistory((prev) => {
      const updated = prev
        .map((ord) => {
          if (ord.id !== orderId) return ord;
          const elapsedMs = Date.now() - new Date(ord.fechaIso).getTime();
          if (elapsedMs >= EDIT_WINDOW_MS) return ord; // Locked after 2 minutes

          const nextItems = ord.items
            .map((it, idx) =>
              idx === itemIdx ? { ...it, cantidad: it.cantidad + delta } : it
            )
            .filter((it) => it.cantidad > 0);

          if (nextItems.length === 0) return null;

          const totalUnidades = nextItems.reduce(
            (acc, it) => acc + it.cantidad,
            0
          );
          const totalValor = nextItems.reduce(
            (acc, it) => acc + it.precioUnitario * it.cantidad,
            0
          );
          return {
            ...ord,
            items: nextItems,
            totalUnidades,
            totalValor,
          };
        })
        .filter((ord): ord is OrderRecord => ord !== null);

      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const removeOrderItem = (orderId: string, itemIdx: number) => {
    setOrderHistory((prev) => {
      const updated = prev
        .map((ord) => {
          if (ord.id !== orderId) return ord;
          const elapsedMs = Date.now() - new Date(ord.fechaIso).getTime();
          if (elapsedMs >= EDIT_WINDOW_MS) return ord; // Locked after 2 minutes

          const nextItems = ord.items.filter((_, idx) => idx !== itemIdx);
          if (nextItems.length === 0) return null;

          const totalUnidades = nextItems.reduce(
            (acc, it) => acc + it.cantidad,
            0
          );
          const totalValor = nextItems.reduce(
            (acc, it) => acc + it.precioUnitario * it.cantidad,
            0
          );
          return {
            ...ord,
            items: nextItems,
            totalUnidades,
            totalValor,
          };
        })
        .filter((ord): ord is OrderRecord => ord !== null);

      try {
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const reorderFromHistory = (
    order: OrderRecord,
    mode: 'replace' | 'merge' = 'replace'
  ) => {
    setCart((prevCart) => {
      const nextCart: Record<string, CartItem> =
        mode === 'merge' ? { ...prevCart } : {};

      for (const savedItem of order.items) {
        const found = products.find(
          (p) =>
            p.id === savedItem.productId ||
            (p.nombre.toLowerCase() === savedItem.nombre.toLowerCase() &&
              p.presentacion.toLowerCase() === savedItem.presentacion.toLowerCase())
        );
        if (found && found.disponible) {
          const existingQty = nextCart[found.id]?.quantity || 0;
          nextCart[found.id] = {
            product: found,
            quantity:
              mode === 'merge'
                ? existingQty + savedItem.cantidad
                : savedItem.cantidad,
          };
        }
      }
      return nextCart;
    });
  };

  const editOrderInCart = (order: OrderRecord) => {
    const elapsedMs = Date.now() - new Date(order.fechaIso).getTime();
    if (elapsedMs >= EDIT_WINDOW_MS) return;
    reorderFromHistory(order, 'replace');
    deleteOrder(order.id);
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
        updateOrderStatus,
        updateOrderItemQuantity,
        removeOrderItem,
        editOrderInCart,
        deleteOrder,
        reorderFromHistory,
        buildWhatsAppMessage,
        addNewProductToCatalog,
        notifications,
        activeToastNotifications,
        unreadNotificationsCount,
        notificationsEnabled,
        desktopPermission,
        requestDesktopPermission,
        setNotificationsEnabled,
        dismissToastNotification,
        markAllNotificationsAsRead,
        clearNotificationsHistory,
        darkMode,
        toggleDarkMode,
        setDarkMode,
        dailyRotationSession,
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
