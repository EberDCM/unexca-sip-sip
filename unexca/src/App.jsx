// App.jsx
import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';

import { 
  AcademicCapIcon,
  Bars3Icon,
  ArrowRightOnRectangleIcon,
  BellIcon,
  Cog6ToothIcon
} from '@heroicons/react/20/solid';
import { useAuthContext } from './context/useAuth';
import AppRoutes from './routes/AppRoutes';
import Login from './Components/pages/Login';
import Sidebar from './Components/common/Sidebar';

function AppLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState(3);
  const { logout } = useAuthContext();
  
  const handleLogout = () => {
    logout();
  };

  // Close sidebar on mobile when clicking outside or resizing
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-row font-sans text-slate-900 leading-normal antialiased">
      <Sidebar 
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      
      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-md border-b border-gray-200/50 flex items-center px-4 md:px-8 shadow-sm">
          <button 
            className="mr-4 p-2 -ml-2 rounded-xl text-gray-500 hover:bg-gray-100 md:hidden transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <Bars3Icon className="w-6 h-6" />
          </button>

          <div className="flex items-center space-x-3 md:hidden">
            <h2 className="text-lg font-bold bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
              UNEXCA
            </h2>
          </div>

          <div className="hidden md:flex flex-col">
            <h2 className="text-lg font-bold text-gray-800">
              Panel Estudiantil
            </h2>
            <p className='text-xs text-gray-400'>Bienvenido de nuevo</p>
          </div>

          <div className="ml-auto flex items-center space-x-2 md:space-x-4">
            {/* Notifications */}
            <button className="relative p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200">
              <BellIcon className="w-6 h-6" />
              {notifications > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white"></span>
              )}
            </button>

            {/* Settings */}
            <button className="hidden sm:block p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200">
              <Cog6ToothIcon className="w-6 h-6" />
            </button>

            <div className="h-8 w-px bg-gray-200 mx-2"></div>

            {/* Logout */}
            <button 
              onClick={handleLogout} 
              className="flex items-center space-x-2 px-4 py-2 rounded-xl text-white font-medium text-sm bg-gray-900 hover:bg-gray-800 shadow-lg shadow-gray-200 transition-all duration-200 border border-transparent hover:scale-[1.02] active:scale-[0.98]"
            >
              <ArrowRightOnRectangleIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        {/* Main content area */}
        <main className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

function App() {
  const { currentUser, loading } = useAuthContext();
  
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-indigo-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
            <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-blue-600 rounded-full animate-spin mx-auto" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
          </div>
          <p className="text-gray-600 mt-4 font-medium">Cargando Sistema Académico...</p>
          <p className="text-gray-400 text-sm mt-1">Por favor espere</p>
        </div>
      </div>
    );
  }
 
  // No user, render only login page
  if (!currentUser) {
    return <Login />;
  }

  // User is authenticated, render app with layout
  return (
    <AppLayout>
      <AppRoutes />
    </AppLayout>
  );
}

export default App;