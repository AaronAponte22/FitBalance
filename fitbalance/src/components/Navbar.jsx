import React from 'react';
import { Dumbbell, Users, Activity, LogOut } from 'lucide-react';

export function Navbar({ activeTab, setActiveTab, user, onLogout }) {
  const isCoach = user?.tipo_usuario === 'profesional';

  const navItems = isCoach
    ? [{ id: 'dashboard', label: 'Panel Entrenador', icon: Dumbbell }]
    : [
        { id: 'dashboard', label: 'Inicio / Dashboard', icon: Dumbbell },
        { id: 'booking', label: 'Reserva & Pago', icon: Users },
        { id: 'progress', label: 'Progreso Físico', icon: Activity },
      ];

  return (
    <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => setActiveTab('dashboard')}
          >
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-2 rounded-xl shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
              <Dumbbell className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xl font-black bg-gradient-to-r from-emerald-600 to-teal-700 bg-clip-text text-transparent">
                FitBalance
              </span>
              <span className="block text-xs text-slate-400 font-medium">
                {isCoach ? 'Panel Profesional' : 'Plataforma Integral B2B2C'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <nav className="hidden md:flex space-x-1 lg:space-x-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 shadow-sm ring-1 ring-emerald-200/70'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 transition-colors ${
                        isActive ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}