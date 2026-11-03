export interface ExpoSourceFile {
  filename: string;
  path: string;
  description: string;
  code: string;
}

export const REACT_NATIVE_EXPO_FILES: ExpoSourceFile[] = [
  {
    filename: 'App.tsx',
    path: 'App.tsx',
    description:
      'Punto de entrada en React Native (Expo). Si no hay sesión activa muestra AuthScreen (Login/Registro independiente); al autenticar cambia a MainTabs.',
    code: `import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { CartProvider, useCart } from './src/context/CartContext';
import AuthScreen from './src/screens/AuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import CategoriesScreen from './src/screens/CategoriesScreen';
import CartScreen from './src/screens/CartScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Tab = createBottomTabNavigator();

function RootNavigator() {
  const { currentUser, totalItems } = useCart();

  // Si el usuario o empresa no ha iniciado sesión, muestra el apartado de Login/Registro independiente
  if (!currentUser) {
    return <AuthScreen />;
  }

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#059669',
        tabBarInactiveTintColor: '#4B5563',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E7EB',
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';

          if (route.name === 'Inicio') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Categorías') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Carrito') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === 'Perfil') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Inicio" component={HomeScreen} />
      <Tab.Screen name="Categorías" component={CategoriesScreen} />
      <Tab.Screen
        name="Carrito"
        component={CartScreen}
        options={{
          tabBarBadge: totalItems > 0 ? totalItems : undefined,
          tabBarBadgeStyle: {
            backgroundColor: '#10B981',
            color: '#FFFFFF',
            fontSize: 11,
            fontWeight: '700',
          },
        }}
      />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <CartProvider>
        <NavigationContainer>
          <StatusBar style="dark" backgroundColor="#FFFFFF" />
          <RootNavigator />
        </NavigationContainer>
      </CartProvider>
    </SafeAreaProvider>
  );
}`,
  },
  {
    filename: 'AuthScreen.tsx',
    path: 'src/screens/AuthScreen.tsx',
    description:
      'Pantalla independiente de Inicio de Sesión y Registro de Perfil (Empresa B2B / Persona B2C) con soporte de usuario/contraseña, Google y correo.',
    code: `import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart, CustomerMode } from '../context/CartContext';

export default function AuthScreen() {
  const { login, register, loginDemo } = useCart();
  const [modeTab, setModeTab] = useState<'login' | 'register'>('login');
  const [accountType, setAccountType] = useState<CustomerMode>('B2B');

  const [emailOrUser, setEmailOrUser] = useState('');
  const [password, setPassword] = useState('');
  const [nombreContacto, setNombreContacto] = useState('');
  const [nombreNegocio, setNombreNegocio] = useState('');
  const [nitOrCedula, setNitOrCedula] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');

  const handleSubmit = () => {
    if (modeTab === 'login') {
      login(emailOrUser, password);
    } else {
      register({
        usernameOrEmail: emailOrUser,
        mode: accountType,
        nombreContacto,
        nombreNegocio: accountType === 'B2B' ? nombreNegocio : '',
        documentoNit: nitOrCedula,
        telefono,
        direccion,
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Encabezado de Marca */}
          <View style={styles.brandBox}>
            <Text style={styles.brandTag}>PLATAFORMA OFICIAL</Text>
            <Text style={styles.brandTitle}>Distribuidora Marcel</Text>
            <Text style={styles.brandSub}>
              Inicia sesión o crea tu perfil de Empresa (B2B) o Persona (B2C)
            </Text>
          </View>

          {/* Selector Iniciar Sesión / Registrarse */}
          <View style={styles.tabSwitch}>
            <TouchableOpacity
              style={[styles.tabBtn, modeTab === 'login' && styles.tabBtnActive]}
              onPress={() => setModeTab('login')}
            >
              <Text style={[styles.tabText, modeTab === 'login' && styles.tabTextActive]}>
                Iniciar Sesión
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, modeTab === 'register' && styles.tabBtnActive]}
              onPress={() => setModeTab('register')}
            >
              <Text style={[styles.tabText, modeTab === 'register' && styles.tabTextActive]}>
                Registrarse
              </Text>
            </TouchableOpacity>
          </View>

          {modeTab === 'register' && (
            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[styles.typeCard, accountType === 'B2B' && styles.typeCardActive]}
                onPress={() => setAccountType('B2B')}
              >
                <Ionicons name="business" size={18} color={accountType === 'B2B' ? '#059669' : '#4B5563'} />
                <Text style={styles.typeTitle}>Empresa (B2B)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.typeCard, accountType === 'B2C' && styles.typeCardActive]}
                onPress={() => setAccountType('B2C')}
              >
                <Ionicons name="home" size={18} color={accountType === 'B2C' ? '#059669' : '#4B5563'} />
                <Text style={styles.typeTitle}>Persona (B2C)</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Campos del Formulario */}
          <View style={styles.form}>
            {modeTab === 'register' && accountType === 'B2B' && (
              <TextInput
                style={styles.input}
                placeholder="Nombre del Negocio / Empresa"
                value={nombreNegocio}
                onChangeText={setNombreNegocio}
              />
            )}

            {modeTab === 'register' && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder={accountType === 'B2B' ? 'Persona de Contacto' : 'Nombre Completo'}
                  value={nombreContacto}
                  onChangeText={setNombreContacto}
                />
                <TextInput
                  style={styles.input}
                  placeholder={accountType === 'B2B' ? 'NIT del Negocio' : 'Cédula'}
                  value={nitOrCedula}
                  onChangeText={setNitOrCedula}
                />
              </>
            )}

            <TextInput
              style={styles.input}
              placeholder="Usuario o Correo Electrónico"
              autoCapitalize="none"
              value={emailOrUser}
              onChangeText={setEmailOrUser}
            />

            <TextInput
              style={styles.input}
              placeholder="Contraseña"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            {modeTab === 'register' && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Teléfono / WhatsApp"
                  keyboardType="phone-pad"
                  value={telefono}
                  onChangeText={setTelefono}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Dirección de Entrega"
                  value={direccion}
                  onChangeText={setDireccion}
                />
              </>
            )}

            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
              <Text style={styles.submitBtnText}>
                {modeTab === 'login' ? 'Iniciar Sesión' : 'Crear Perfil e Ingresar'}
              </Text>
            </TouchableOpacity>

            {/* Botón Google y Accesos Demo */}
            <TouchableOpacity
              style={styles.googleBtn}
              onPress={() => loginDemo('B2B')}
            >
              <Ionicons name="logo-google" size={18} color="#374151" />
              <Text style={styles.googleBtnText}>Continuar con Google</Text>
            </TouchableOpacity>

            <View style={styles.demoRow}>
              <TouchableOpacity style={styles.demoBtn} onPress={() => loginDemo('B2B')}>
                <Text style={styles.demoBtnText}>Demo Empresa B2B</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.demoBtn} onPress={() => loginDemo('B2C')}>
                <Text style={styles.demoBtnText}>Demo Persona B2C</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  scrollContent: { padding: 24, justifyContent: 'center' },
  brandBox: { marginBottom: 24 },
  brandTag: { fontSize: 11, fontWeight: '700', color: '#059669' },
  brandTitle: { fontSize: 28, fontWeight: '800', color: '#374151', marginTop: 4 },
  brandSub: { fontSize: 14, color: '#4B5563', marginTop: 4 },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#4B5563' },
  tabTextActive: { color: '#374151', fontWeight: '700' },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  typeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  typeCardActive: { borderColor: '#10B981', backgroundColor: '#ECFDF5' },
  typeTitle: { fontSize: 13, fontWeight: '700', color: '#374151' },
  form: { gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: '#374151',
    backgroundColor: '#F9FAFB',
  },
  submitBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: 12,
    borderRadius: 12,
  },
  googleBtnText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  demoRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  demoBtn: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: '#059669' },
});`,
  },
  {
    filename: 'CartContext.tsx',
    path: 'src/context/CartContext.tsx',
    description:
      'Estado global (Context API) para sesión de usuario (B2B/B2C), manejo de carrito (agregar, sumar, restar, calcular total) y catálogo.',
    code: `import React, { createContext, useContext, useState, useMemo } from 'react';
import catalogJson from '../data/productos.json';

export type CustomerMode = 'B2B' | 'B2C';

export interface ProductItem {
  id: string;
  categoria: string;
  marca: string;
  nombre: string;
  presentacion: string;
  precio: number | null;
  stock?: boolean;
}

export interface CartEntry {
  product: ProductItem;
  quantity: number;
}

export interface UserSession {
  usernameOrEmail: string;
  mode: CustomerMode;
  nombreContacto: string;
  nombreNegocio?: string;
  documentoNit?: string;
  telefono?: string;
  direccion?: string;
}

interface CartContextType {
  currentUser: UserSession | null;
  login: (usernameOrEmail: string, password: string) => void;
  register: (data: UserSession) => void;
  loginDemo: (mode: CustomerMode) => void;
  logout: () => void;
  customerMode: CustomerMode;
  setCustomerMode: (mode: CustomerMode) => void;
  cart: Record<string, CartEntry>;
  addItem: (product: ProductItem) => void;
  incrementItem: (id: string) => void;
  decrementItem: (id: string) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  catalog: typeof catalogJson;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [customerMode, setCustomerMode] = useState<CustomerMode>('B2B');
  const [cart, setCart] = useState<Record<string, CartEntry>>({});

  const login = (usernameOrEmail: string, _password: string) => {
    const isB2C = usernameOrEmail.toLowerCase().includes('cliente');
    const mode: CustomerMode = isB2C ? 'B2C' : 'B2B';
    setCustomerMode(mode);
    setCurrentUser({
      usernameOrEmail,
      mode,
      nombreContacto: isB2C ? 'Cliente Particular' : 'Comercio Asociado',
    });
  };

  const register = (data: UserSession) => {
    setCustomerMode(data.mode);
    setCurrentUser(data);
  };

  const loginDemo = (mode: CustomerMode) => {
    setCustomerMode(mode);
    setCurrentUser({
      usernameOrEmail: mode === 'B2B' ? 'empresa@marcel.com' : 'cliente@marcel.com',
      mode,
      nombreContacto: mode === 'B2B' ? 'Autoservicio La Esquina' : 'Laura Martínez',
    });
  };

  const logout = () => setCurrentUser(null);

  const addItem = (product: ProductItem) => {
    if (product.stock === false || product.precio === null) return;
    setCart((prev) => {
      const current = prev[product.id]?.quantity || 0;
      return {
        ...prev,
        [product.id]: { product, quantity: current + 1 },
      };
    });
  };

  const incrementItem = (id: string) => {
    setCart((prev) => {
      if (!prev[id]) return prev;
      return {
        ...prev,
        [id]: { ...prev[id], quantity: prev[id].quantity + 1 },
      };
    });
  };

  const decrementItem = (id: string) => {
    setCart((prev) => {
      const current = prev[id];
      if (!current) return prev;
      if (current.quantity <= 1) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return {
        ...prev,
        [id]: { ...current, quantity: current.quantity - 1 },
      };
    });
  };

  const clearCart = () => setCart({});

  const { totalItems, totalPrice } = useMemo(() => {
    return Object.values(cart).reduce(
      (acc, entry) => {
        acc.totalItems += entry.quantity;
        acc.totalPrice += (entry.product.precio || 0) * entry.quantity;
        return acc;
      },
      { totalItems: 0, totalPrice: 0 }
    );
  }, [cart]);

  return (
    <CartContext.Provider
      value={{
        currentUser,
        login,
        register,
        loginDemo,
        logout,
        customerMode,
        setCustomerMode,
        cart,
        addItem,
        incrementItem,
        decrementItem,
        clearCart,
        totalItems,
        totalPrice,
        catalog: catalogJson,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart debe usarse dentro de CartProvider');
  return context;
};`,
  },
  {
    filename: 'CategoriesScreen.tsx',
    path: 'src/screens/CategoriesScreen.tsx',
    description:
      'Pantalla de Categorías con Acordeones desplegables por Marca (estilo BEES / Juntos+) y presentaciones ordenadas por volumen.',
    code: `import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart, ProductItem } from '../context/CartContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function CategoriesScreen() {
  const { catalog, cart, addItem, incrementItem, decrementItem } = useCart();
  const [selectedCategoryIdx, setSelectedCategoryIdx] = useState(0);
  const [expandedBrands, setExpandedBrands] = useState<Record<string, boolean>>({
    Poker: true,
    'Coca-Cola': true,
  });

  const activeCategory = catalog.categorias[selectedCategoryIdx];

  const toggleBrand = (brandName: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedBrands((prev) => ({
      ...prev,
      [brandName]: !prev[brandName],
    }));
  };

  const formatCOP = (value: number | null) =>
    value === null ? 'Agotado' : \`$ \${value.toLocaleString('es-CO')}\`;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Catálogo por Categorías</Text>
        <Text style={styles.headerSub}>Selecciona marca y presentación</Text>
      </View>

      <View style={styles.categoryTabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {catalog.categorias.map((cat, idx) => {
            const isSelected = idx === selectedCategoryIdx;
            return (
              <TouchableOpacity
                key={cat.nombre}
                onPress={() => setSelectedCategoryIdx(idx)}
                style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
              >
                <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextActive]}>
                  {cat.nombre}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.brandsList}>
        {activeCategory.marcas.map((marca) => {
          const isExpanded = !!expandedBrands[marca.nombre];

          return (
            <View key={marca.nombre} style={styles.brandCard}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => toggleBrand(marca.nombre)}
                style={styles.brandHeader}
              >
                <View>
                  <Text style={styles.brandTitle}>{marca.nombre}</Text>
                  <Text style={styles.brandCount}>
                    {marca.productos.length} presentaciones disponibles
                  </Text>
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color="#059669"
                />
              </TouchableOpacity>

              {isExpanded && (
                <View style={styles.presentationsContainer}>
                  {marca.productos.map((prod) => {
                    const id = \`\${activeCategory.nombre}_\${marca.nombre}_\${prod.nombre}_\${prod.presentacion}\`;
                    const isAvailable = prod.stock !== false && prod.precio !== null;
                    const qty = cart[id]?.quantity || 0;

                    const itemObj: ProductItem = {
                      id,
                      categoria: activeCategory.nombre,
                      marca: marca.nombre,
                      nombre: prod.nombre,
                      presentacion: prod.presentacion,
                      precio: prod.precio,
                      stock: prod.stock,
                      imagen: prod.imagen,
                    };

                    return (
                      <View key={id} style={styles.productRow}>
                        {prod.imagen ? (
                          <Image
                            source={{ uri: prod.imagen }}
                            style={styles.productThumb}
                            resizeMode="contain"
                          />
                        ) : null}
                        <View style={styles.productInfo}>
                          <Text style={styles.productName}>{prod.nombre}</Text>
                          <Text style={styles.productVolume}>
                            Presentación: {prod.presentacion}
                          </Text>
                          <Text style={[styles.productPrice, !isAvailable && styles.outOfStockText]}>
                            {formatCOP(prod.precio)}
                          </Text>
                        </View>

                        {!isAvailable ? (
                          <View style={styles.disabledBadge}>
                            <Text style={styles.disabledBadgeText}>Sin stock</Text>
                          </View>
                        ) : qty === 0 ? (
                          <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => addItem(itemObj)}
                          >
                            <Ionicons name="add" size={18} color="#FFFFFF" />
                            <Text style={styles.addButtonText}>Agregar</Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.stepperContainer}>
                            <TouchableOpacity
                              style={styles.stepperBtn}
                              onPress={() => decrementItem(id)}
                            >
                              <Ionicons name="remove" size={18} color="#059669" />
                            </TouchableOpacity>
                            <Text style={styles.stepperValue}>{qty}</Text>
                            <TouchableOpacity
                              style={styles.stepperBtn}
                              onPress={() => incrementItem(id)}
                            >
                              <Ionicons name="add" size={18} color="#059669" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#374151' },
  headerSub: { fontSize: 13, color: '#4B5563', marginTop: 2 },
  categoryTabsWrapper: { borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingVertical: 10 },
  categoryScroll: { paddingHorizontal: 16, gap: 8 },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  categoryChipActive: { backgroundColor: '#10B981' },
  categoryChipText: { fontSize: 13, fontWeight: '600', color: '#374151' },
  categoryChipTextActive: { color: '#FFFFFF' },
  brandsList: { padding: 16, paddingBottom: 40 },
  brandCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
    overflow: 'hidden',
  },
  brandHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
  },
  brandTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  brandCount: { fontSize: 12, color: '#4B5563', marginTop: 2 },
  presentationsContainer: { borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  productRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  productThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    marginRight: 12,
  },
  productInfo: { flex: 1, paddingRight: 12 },
  productName: { fontSize: 14, fontWeight: '600', color: '#374151' },
  productVolume: { fontSize: 12, color: '#4B5563', marginTop: 2 },
  productPrice: { fontSize: 15, fontWeight: '700', color: '#059669', marginTop: 4 },
  outOfStockText: { color: '#9CA3AF' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    gap: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#10B981',
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
  },
  stepperBtn: { paddingHorizontal: 10, paddingVertical: 7 },
  stepperValue: { fontSize: 14, fontWeight: '700', color: '#059669', minWidth: 24, textAlign: 'center' },
  disabledBadge: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#F3F4F6', borderRadius: 6 },
  disabledBadgeText: { fontSize: 12, color: '#6B7280', fontWeight: '600' },
});`,
  },
  {
    filename: 'CartScreen.tsx',
    path: 'src/screens/CartScreen.tsx',
    description:
      'Pantalla de Carrito con cálculo de subtotales, ajuste de cantidades y envío directo a WhatsApp mediante Linking de React Native.',
    code: `import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';

export default function CartScreen() {
  const { cart, incrementItem, decrementItem, clearCart, totalItems, totalPrice, customerMode } = useCart();
  const cartEntries = Object.values(cart);

  const sendOrderViaWhatsApp = async () => {
    if (cartEntries.length === 0) return;

    const lines = [
      '*PEDIDO DISTRIBUIDORA MARCEL*',
      \`Modo: \${customerMode === 'B2B' ? 'Negocio (B2B)' : 'Hogar (B2C)'}\`,
      '--------------------------------',
      ...cartEntries.map(
        (entry, i) =>
          \`\${i + 1}. \${entry.quantity}x \${entry.product.nombre} (\${entry.product.presentacion}) - $ \${(
            (entry.product.precio || 0) * entry.quantity
          ).toLocaleString('es-CO')}\`
      ),
      '--------------------------------',
      \`*TOTAL: $ \${totalPrice.toLocaleString('es-CO')}*\`,
    ];

    const text = encodeURIComponent(lines.join('\\n'));
    const url = \`https://wa.me/573000000000?text=\${text}\`;

    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Pedido listo', lines.join('\\n'));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Mi Carrito ({totalItems})</Text>
        {cartEntries.length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Vaciar</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={cartEntries}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="cart-outline" size={48} color="#9CA3AF" />
            <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
            <Text style={styles.emptySub}>Explora las categorías para agregar bebidas.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.itemName}>{item.product.nombre}</Text>
              <Text style={styles.itemMeta}>
                {item.product.marca} · {item.product.presentacion}
              </Text>
              <Text style={styles.itemSubtotal}>
                $ {((item.product.precio || 0) * item.quantity).toLocaleString('es-CO')}
              </Text>
            </View>
            <View style={styles.stepper}>
              <TouchableOpacity onPress={() => decrementItem(item.product.id)} style={styles.stepBtn}>
                <Ionicons name="remove" size={18} color="#059669" />
              </TouchableOpacity>
              <Text style={styles.stepVal}>{item.quantity}</Text>
              <TouchableOpacity onPress={() => incrementItem(item.product.id)} style={styles.stepBtn}>
                <Ionicons name="add" size={18} color="#059669" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {cartEntries.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total del Pedido</Text>
            <Text style={styles.totalAmount}>$ {totalPrice.toLocaleString('es-CO')}</Text>
          </View>
          <TouchableOpacity style={styles.checkoutBtn} onPress={sendOrderViaWhatsApp}>
            <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
            <Text style={styles.checkoutBtnText}>Confirmar y Enviar por WhatsApp</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#374151' },
  clearText: { fontSize: 13, fontWeight: '600', color: '#DC2626' },
  listContent: { padding: 16 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151', marginTop: 12 },
  emptySub: { fontSize: 13, color: '#4B5563', marginTop: 4 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemName: { fontSize: 14, fontWeight: '600', color: '#374151' },
  itemMeta: { fontSize: 12, color: '#4B5563', marginTop: 2 },
  itemSubtotal: { fontSize: 15, fontWeight: '700', color: '#059669', marginTop: 4 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#10B981',
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
  },
  stepBtn: { paddingHorizontal: 10, paddingVertical: 7 },
  stepVal: { fontSize: 14, fontWeight: '700', color: '#059669', minWidth: 24, textAlign: 'center' },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  totalLabel: { fontSize: 15, color: '#4B5563', fontWeight: '600' },
  totalAmount: { fontSize: 20, color: '#374151', fontWeight: '800' },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 10,
    gap: 8,
  },
  checkoutBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});`,
  },
  {
    filename: 'package.json (Expo)',
    path: 'package.json',
    description:
      'Dependencias requeridas para ejecutar el proyecto directamente con npx expo start en iOS y Android.',
    code: `{
  "name": "distribuidora-marcel-mobile",
  "version": "1.0.0",
  "main": "node_modules/expo/AppEntry.js",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web"
  },
  "dependencies": {
    "expo": "~52.0.0",
    "expo-status-bar": "~2.0.0",
    "react": "18.3.1",
    "react-native": "0.76.5",
    "react-native-safe-area-context": "4.12.0",
    "react-native-screens": "~4.1.0",
    "@react-navigation/native": "^6.1.18",
    "@react-navigation/bottom-tabs": "^6.6.1",
    "@expo/vector-icons": "^14.0.2"
  },
  "devDependencies": {
    "@babel/core": "^7.25.2",
    "@types/react": "~18.3.12",
    "typescript": "^5.3.3"
  },
  "private": true
}`,
  },
];
