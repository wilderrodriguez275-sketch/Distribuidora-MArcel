import React, { useState } from 'react';
import {
  Building2,
  Home,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  MapPin,
  FileText,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { CustomerMode, useCart } from '../context/CartContext';

export const AuthView: React.FC = () => {
  const {
    loginWithCredentials,
    registerAccount,
    loginWithGoogleAccount,
    loginAsDemo,
    darkMode,
    toggleDarkMode,
  } = useCart();

  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [accountType, setAccountType] = useState<CustomerMode>('B2B');

  // Login Form State
  const [loginUser, setLoginUser] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Register Form State
  const [regEmailOrUser, setRegEmailOrUser] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regNombreContacto, setRegNombreContacto] = useState('');
  const [regNombreNegocio, setRegNombreNegocio] = useState('');
  const [regNitOrCedula, setRegNitOrCedula] = useState('');
  const [regTelefono, setRegTelefono] = useState('');
  const [regDireccion, setRegDireccion] = useState('');
  const [regBarrio, setRegBarrio] = useState('');

  // Google Interactive Modal State
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('comercio.cliente@gmail.com');
  const [googleName, setGoogleName] = useState('Andrés Felipe Ríos');
  const [googleMode, setGoogleMode] = useState<CustomerMode>('B2B');
  const [googleBusiness, setGoogleBusiness] = useState('Supermercado y Licores Ríos');

  const switchAuthTab = (tab: 'login' | 'register') => {
    setAuthTab(tab);
    setErrorMsg(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = loginWithCredentials(loginUser, loginPassword);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (accountType === 'B2B' && !regNombreNegocio.trim()) {
      setErrorMsg('Por favor ingresa el nombre de tu empresa o establecimiento.');
      return;
    }

    const res = registerAccount({
      usernameOrEmail: regEmailOrUser,
      password: regPassword,
      mode: accountType,
      profile: {
        nombreContacto: regNombreContacto.trim(),
        nombreNegocio: accountType === 'B2B' ? regNombreNegocio.trim() : '',
        documentoNit: regNitOrCedula.trim(),
        telefono: regTelefono.trim(),
        direccion: regDireccion.trim(),
        barrioCiudad: regBarrio.trim() || 'Principal',
        metodoPagoPreferido: 'Efectivo contra entrega',
        whatsappDistribuidora: '573000000000',
      },
    });

    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleGoogleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleEmail.trim() || !googleName.trim()) return;
    loginWithGoogleAccount({
      email: googleEmail,
      displayName: googleName,
      mode: googleMode,
      businessName: googleMode === 'B2B' ? googleBusiness : undefined,
    });
    setShowGoogleModal(false);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-slate-900 text-[#374151] dark:text-slate-100 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-5xl w-full mx-auto flex justify-end mb-3">
        <button
          type="button"
          onClick={toggleDarkMode}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-xs font-bold text-[#374151] dark:text-slate-200 flex items-center gap-2 transition-colors cursor-pointer shadow-2xs"
        >
          {darkMode ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Modo Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#059669]" />
              <span>Modo Oscuro</span>
            </>
          )}
        </button>
      </div>
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-800 rounded-3xl border border-gray-200 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Left Column (5 cols): Brand Presentation & Value Proposition */}
        <div className="lg:col-span-5 bg-[#059669] text-white p-7 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <span className="text-xs font-bold tracking-wider text-emerald-100 uppercase">
                Plataforma Oficial de Pedidos
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1">
                Distribuidora Marcel
              </h1>
              <p className="text-sm text-emerald-50/90 mt-2 leading-relaxed">
                Abastecimiento ágil de cervezas, gaseosas, maltas, jugos y aguas para negocios (B2B) y hogares (B2C).
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-white/15">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Perfiles para Empresas y Personas
                  </h2>
                  <p className="text-xs text-emerald-100/90 mt-0.5 leading-relaxed">
                    Precios por paca/caja, cálculo de costo unitario para comercios y domicilios directos para el hogar.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Catálogo Ordenado por Marcas y Volúmenes
                  </h2>
                  <p className="text-xs text-emerald-100/90 mt-0.5 leading-relaxed">
                    Encuentra todas las presentaciones de cada marca en segundos sin saturación visual.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Datos Guardados y Recompra en 1 Clic
                  </h2>
                  <p className="text-xs text-emerald-100/90 mt-0.5 leading-relaxed">
                    Tu dirección, NIT o cédula quedan listos para despachar tus pedidos por WhatsApp al instante.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Demo Access Box */}
          <div className="mt-8 pt-5 border-t border-white/15 space-y-2.5">
            <p className="text-xs font-semibold text-emerald-100">
              ¿Deseas explorar la aplicación de inmediato?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loginAsDemo('B2B')}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white text-[#059669] hover:bg-emerald-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Demo Empresa B2B</span>
              </button>
              <button
                type="button"
                onClick={() => loginAsDemo('B2C')}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-black/20 hover:bg-black/30 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>Demo Persona B2C</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Sober & Fluid Login / Registration Form */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          {/* Mode Switcher Tabs: Iniciar Sesión vs. Registrarse */}
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => switchAuthTab('login')}
              className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                authTab === 'login'
                  ? 'bg-white text-[#374151] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#374151]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => switchAuthTab('register')}
              className={`flex-1 min-h-[44px] py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                authTab === 'register'
                  ? 'bg-white text-[#374151] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#374151]'
              }`}
            >
              Crear Cuenta / Registrarse
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {authTab === 'login' ? (
            /* ================= INICIAR SESIÓN ================= */
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#374151]">
                  Bienvenido de nuevo
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                  Ingresa tu usuario o correo electrónico para acceder al catálogo y a tu perfil.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Usuario o Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={loginUser}
                      onChange={(e) => setLoginUser(e.target.value)}
                      placeholder="Ej. empresa@marcel.com o cliente@marcel.com"
                      className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] placeholder:text-gray-400 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Ingresa tu contraseña (Demo: 123456)"
                      className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] placeholder:text-gray-400 focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="min-w-[40px] min-h-[40px] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#4B5563] hover:text-[#374151] cursor-pointer"
                      aria-label="Mostrar u ocultar contraseña"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                >
                  <span>Iniciar Sesión</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Divider */}
              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-gray-200" />
                <span className="shrink-0 mx-3 text-xs text-[#4B5563]">
                  O continúa con
                </span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              {/* Google & Email Registration Quick Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(true)}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-[#374151] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  {/* Official Google G SVG */}
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continuar con Google</span>
                </button>

                <button
                  type="button"
                  onClick={() => switchAuthTab('register')}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:border-[#10B981] hover:bg-gray-50 text-[#374151] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-[#059669] shrink-0" />
                  <span>Crear con Correo</span>
                </button>
              </div>

              <p className="text-center text-xs text-[#4B5563] pt-2">
                ¿Eres cliente nuevo en Distribuidora Marcel?{' '}
                <button
                  type="button"
                  onClick={() => switchAuthTab('register')}
                  className="font-bold text-[#059669] hover:underline cursor-pointer"
                >
                  Regístrate como Empresa o Persona
                </button>
              </p>
            </div>
          ) : (
            /* ================= CREAR CUENTA / REGISTRARSE ================= */
            <div className="space-y-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#374151]">
                  Crear Perfil de Cliente
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
                  Elige tu tipo de perfil para personalizar precios, empaques y datos de entrega.
                </p>
              </div>

              {/* Selector Empresa B2B vs Persona B2C */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAccountType('B2B')}
                  className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    accountType === 'B2B'
                      ? 'border-[#10B981] bg-[#10B981]/[0.06]'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      accountType === 'B2B'
                        ? 'bg-[#10B981] text-white'
                        : 'bg-gray-100 text-[#4B5563]'
                    }`}
                  >
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#374151] truncate">
                      Empresa (B2B)
                    </p>
                    <p className="text-[11px] text-[#4B5563] truncate">
                      Tienda, bar o negocio
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAccountType('B2C')}
                  className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                    accountType === 'B2C'
                      ? 'border-[#10B981] bg-[#10B981]/[0.06]'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      accountType === 'B2C'
                        ? 'bg-[#10B981] text-white'
                        : 'bg-gray-100 text-[#4B5563]'
                    }`}
                  >
                    <Home className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#374151] truncate">
                      Persona (B2C)
                    </p>
                    <p className="text-[11px] text-[#4B5563] truncate">
                      Hogar o reuniones
                    </p>
                  </div>
                </button>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-3.5 pt-1">
                {accountType === 'B2B' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Nombre del Negocio o Empresa *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={regNombreNegocio}
                        onChange={(e) => setRegNombreNegocio(e.target.value)}
                        placeholder="Ej. Autoservicio y Estanco El Sol"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      {accountType === 'B2B'
                        ? 'Nombre del Encargado *'
                        : 'Nombre Completo *'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={regNombreContacto}
                        onChange={(e) => setRegNombreContacto(e.target.value)}
                        placeholder="Ej. Juan Pérez"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      {accountType === 'B2B' ? 'NIT del Negocio *' : 'Cédula *'}
                    </label>
                    <div className="relative">
                      <FileText className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={regNitOrCedula}
                        onChange={(e) => setRegNitOrCedula(e.target.value)}
                        placeholder={
                          accountType === 'B2B'
                            ? 'Ej. 901.234.567-8'
                            : 'Ej. 1.020.345.678'
                        }
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Correo Electrónico o Usuario *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={regEmailOrUser}
                        onChange={(e) => setRegEmailOrUser(e.target.value)}
                        placeholder="correo@ejemplo.com"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Contraseña *
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="password"
                        required
                        minLength={4}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Mínimo 4 caracteres"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        value={regTelefono}
                        onChange={(e) => setRegTelefono(e.target.value)}
                        placeholder="Ej. 300 123 4567"
                        className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#374151] mb-1">
                      Barrio / Sector *
                    </label>
                    <input
                      type="text"
                      required
                      value={regBarrio}
                      onChange={(e) => setRegBarrio(e.target.value)}
                      placeholder="Ej. Centro / Norte"
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Dirección de Entrega *
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#4B5563] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={regDireccion}
                      onChange={(e) => setRegDireccion(e.target.value)}
                      placeholder="Ej. Calle 20 # 15-40 Local 2"
                      className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-xl bg-white border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#10B981] hover:bg-[#059669] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                >
                  <span>
                    Crear Cuenta de {accountType === 'B2B' ? 'Empresa' : 'Persona'} e Ingresar
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Google Account Selector Modal */}
      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-gray-200 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2.5">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <h3 className="text-base font-bold text-[#374151]">
                  Acceder con Google
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="w-8 h-8 rounded-lg text-gray-400 hover:text-gray-600 flex items-center justify-center cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGoogleContinue} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Correo de Google
                </label>
                <input
                  type="email"
                  required
                  value={googleEmail}
                  onChange={(e) => setGoogleEmail(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Nombre de la Cuenta
                </label>
                <input
                  type="text"
                  required
                  value={googleName}
                  onChange={(e) => setGoogleName(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  ¿Cómo usarás Distribuidora Marcel?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGoogleMode('B2B')}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      googleMode === 'B2B'
                        ? 'border-[#10B981] bg-[#10B981] text-white'
                        : 'border-gray-200 text-[#4B5563]'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Empresa (B2B)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGoogleMode('B2C')}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      googleMode === 'B2C'
                        ? 'border-[#10B981] bg-[#10B981] text-white'
                        : 'border-gray-200 text-[#4B5563]'
                    }`}
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>Persona (B2C)</span>
                  </button>
                </div>
              </div>

              {googleMode === 'B2B' && (
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Nombre del Negocio
                  </label>
                  <input
                    type="text"
                    required
                    value={googleBusiness}
                    onChange={(e) => setGoogleBusiness(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#10B981] text-sm text-[#374151] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold cursor-pointer"
                >
                  Continuar a la App
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
