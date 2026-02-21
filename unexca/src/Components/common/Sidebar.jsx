import { useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  ClipboardDocumentListIcon,
  IdentificationIcon,
  AcademicCapIcon,
  ClockIcon,
  UserIcon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  BookOpenIcon,
  ChartBarIcon,
} from '@heroicons/react/20/solid';
import logo from '../../assets/logo.jpg';
import { useAuthContext } from '../../context/useAuth';

function NavItem({ path, name, icon: Icon, collapsed, onClick }) {
  const location = useLocation();
  const isActive = location.pathname === path;

  return (
    <Link
      to={path}
      onClick={onClick}
      className={`group relative flex items-center px-3 py-3 my-1 rounded-xl transition-all duration-200 outline-none ${
        isActive
          ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-200'
          : 'text-gray-500 hover:bg-blue-50 hover:text-blue-600'
      }`}
      title={collapsed ? name : ''}
    >
      <Icon
        className={`flex-shrink-0 transition-all duration-200 ${
          isActive ? 'w-5 h-5 text-white' : 'w-5 h-5 group-hover:scale-110'
        }`}
      />

      {!collapsed && (
        <span
          className={`ml-3 font-medium text-sm transition-all duration-200 ${
            isActive ? 'text-white' : ''
          }`}
        >
          {name}
        </span>
      )}

      {collapsed && isActive && (
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-l-full"></div>
      )}

      {collapsed && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">
          {name}
        </div>
      )}
    </Link>
  );
}

export default function Sidebar({ isOpen, setIsOpen, collapsed, setCollapsed }) {
  const { currentUser } = useAuthContext();
  const sidebarRef = useRef(null);

  const isProfesor = currentUser?.tipo === 'profesor';
  const isEstudiante = currentUser?.tipo === 'estudiante';

  // ✅ etiqueta correcta en el bloque inferior
  const rolLabel = useMemo(() => {
    if (isProfesor) return 'Profesor';
    if (isEstudiante) return 'Estudiante';
    return currentUser?.tipo ? String(currentUser.tipo) : 'Usuario';
  }, [isProfesor, isEstudiante, currentUser?.tipo]);

  // ✅ Menú por rol (whitelist): control total de qué se muestra
  const menuItems = useMemo(() => {
    // Items comunes a cualquier usuario logueado
    const common = [
      { path: '/', name: 'Inicio', icon: HomeIcon },
      { path: '/perfil', name: 'Mi Perfil', icon: UserIcon },
    ];

    // Menú SOLO estudiante
    const studentMenu = [
      { path: '/inscripcion', name: 'Inscripción', icon: AcademicCapIcon },
      { path: '/constancia', name: 'Constancias', icon: ClipboardDocumentListIcon },
      { path: '/carnet', name: 'Carnet Digital', icon: IdentificationIcon },
      { path: '/horario', name: 'Horario', icon: ClockIcon },
      { path: '/materias', name: 'Materias', icon: BookOpenIcon },
      { path: '/calificaciones', name: 'Calificaciones', icon: ChartBarIcon },
    ];

    // Menú SOLO profesor (por ahora, solo notas)
    const profesorMenu = [
      { path: '/profesor/confirmaciones', name: 'Confirmar Inscripciones', icon: ClipboardDocumentListIcon },
      { path: '/profesor/notas', name: 'Carga de Notas', icon: ClipboardDocumentListIcon },
    ];

    // ✅ Decide exactamente qué se muestra
    if (isProfesor) return [common[0], ...profesorMenu, common[1]];
    if (isEstudiante) return [common[0], ...studentMenu, common[1]];

    // si no hay tipo (por ejemplo aún cargando), muestra mínimo
    return common;
  }, [isProfesor, isEstudiante]);

  const sidebarWidth = collapsed ? 'w-[4.5rem]' : 'w-72';

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-40 transition-opacity duration-300 md:hidden ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      />

      {/* Sidebar Container */}
      <aside
        ref={sidebarRef}
        className={`fixed md:sticky top-0 h-screen bg-white border-r border-gray-100 shadow-xl shadow-gray-100/50 z-50 flex flex-col transition-all duration-300 ease-in-out ${sidebarWidth} ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Toggle Button (Desktop) */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex absolute -right-3 top-8 w-6 h-6 bg-white border border-gray-200 rounded-full items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all z-10"
        >
          {collapsed ? <ChevronRightIcon className="w-3 h-3" /> : <ChevronLeftIcon className="w-3 h-3" />}
        </button>

        {/* Close Button (Mobile) */}
        <button
          onClick={() => setIsOpen(false)}
          className="md:hidden absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <XMarkIcon className="w-5 h-5" />
        </button>

        {/* Logo Section */}
        <div className={`flex flex-col items-center justify-center pt-8 pb-6 transition-all duration-300 ${collapsed ? 'px-2' : 'px-6'}`}>
          <div className="relative group cursor-pointer">
            <div
              className={`absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-200 ${
                collapsed ? 'hidden' : 'block'
              }`}
            ></div>
            <img
              src={logo}
              alt="Logo"
              className={`relative object-contain rounded-xl shadow-sm transition-all duration-300 bg-white ${collapsed ? 'w-10 h-10' : 'w-16 h-16'}`}
            />
          </div>

          {!collapsed && (
            <div className="mt-4 text-center">
              <h1 className="text-lg font-bold text-gray-800 tracking-tight">UNEXCA</h1>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-widest mt-0.5">Académico</p>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3 space-y-1 custom-scrollbar">
          {menuItems.map((item) => (
            <NavItem
              key={item.path}
              {...item}
              collapsed={collapsed}
              onClick={() => window.innerWidth < 768 && setIsOpen(false)}
            />
          ))}
        </nav>

        {/* User Profile Section */}
        <div className={`p-4 border-t border-gray-50 bg-gray-50/50 ${collapsed ? 'items-center justify-center' : ''}`}>
          <Link to="/perfil" className="flex items-center gap-3 p-2 rounded-xl hover:bg-white hover:shadow-sm transition-all group">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm ring-2 ring-white">
                {currentUser?.nombre ? currentUser.nombre.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
            </div>

            {!collapsed && (
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-semibold text-gray-700 truncate group-hover:text-blue-600 transition-colors">
                  {currentUser?.nombre || 'Usuario'}
                </p>
                {/* ✅ ahora sí muestra Profesor/Estudiante */}
                <p className="text-xs text-gray-400 truncate">{rolLabel}</p>
              </div>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}
