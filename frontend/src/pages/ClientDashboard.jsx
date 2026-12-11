import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  MapPin,
  Dumbbell,
  Apple,
  Activity,
  Users,
  Star,
  Home,
  Calendar,
  Bell,
  ChevronDown,
  Camera,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export function ClientDashboard({
  userName,
  userPhoto,
  onUserPhotoChange,
  onSelectProfessional,
  onGoToProgress,
  onGoToBooking,
}) {
  const [professionals, setProfessionals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState('Todos');
  const [avatarUrl, setAvatarUrl] = useState(userPhoto || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [notifToast, setNotifToast] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    setAvatarUrl(userPhoto || '');
  }, [userPhoto]);

  const categories = [
    {
      name: 'Entrenadores personales',
      desc: 'Rutinas y entrenamiento según tu objetivo',
      icon: Dumbbell,
      color: 'from-emerald-500 to-teal-600',
      badge: 'Fuerza & Fitness',
    },
    {
      name: 'Nutricionistas',
      desc: 'Planes de alimentación saludable',
      icon: Apple,
      color: 'from-rose-500 to-pink-600',
      badge: 'Macros & Salud',
    },
    {
      name: 'Clases y actividades',
      desc: 'Yoga, baile, calistenia y más',
      icon: Activity,
      color: 'from-sky-500 to-indigo-600',
      badge: 'Grupal & Dinámico',
    },
    {
      name: 'Otros especialistas',
      desc: 'Fisioterapia, asesoría deportiva, etc.',
      icon: Users,
      color: 'from-violet-500 to-purple-600',
      badge: 'Recuperación',
    },
  ];

  useEffect(() => {
    let active = true;

    async function fetchServicesAndProfessionals() {
      try {
        const rows = await apiRequest('/profesionales');
        if (!active || !Array.isArray(rows)) return;

        const mapped = rows.map((row, idx) => ({
          id: row.id_servicio ? `srv-${row.id_servicio}` : `pro-${row.id_profesional}-${idx}`,
          id_profesional: row.id_profesional,
          id_servicio: row.id_servicio || null,
          name: row.nombre_profesional || 'Entrenador FitBalance',
          role: row.nombre_servicio || row.especialidad || 'Servicio de entrenamiento',
          rating: Number(row.calificacion_promedio || 5).toFixed(1),
          reviews: row.experiencia ? `${row.experiencia} años` : 24,
          location: row.ubicacion || 'Nuevo Chimbote',
          price: `S/ ${Number(row.precio ?? 40)}`,
          image: row.foto || '',
          tag: row.modalidad || 'Presencial',
        }));

        setProfessionals(mapped);
      } catch {
        setProfessionals([]);
      }
    }

    fetchServicesAndProfessionals();
    return () => {
      active = false;
    };
  }, []);

  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Image = String(reader.result || '');
      if (!base64Image.startsWith('data:image/')) return;

      setUploadingPhoto(true);
      try {
        const res = await apiRequest('/usuarios/foto', {
          method: 'POST',
          body: { foto: base64Image },
        });
        const nextFoto = res?.user?.foto || base64Image;
        setAvatarUrl(nextFoto);
        if (typeof onUserPhotoChange === 'function') {
          onUserPhotoChange(nextFoto);
        }
      } catch {
        // Si falla la subida, no rompe la vista
      } finally {
        setUploadingPhoto(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const filteredProfessionals = professionals.filter((pro) => {
    const matchesCoachName =
      !searchQuery.trim() ||
      pro.name.toLowerCase().includes(searchQuery.trim().toLowerCase());

    const matchesZone =
      selectedZone === 'Todos' ||
      pro.location.toLowerCase() === selectedZone.toLowerCase();

    return matchesCoachName && matchesZone;
  });

  const hasActiveFilters = Boolean(searchQuery.trim()) || selectedZone !== 'Todos';

  const handleFilterAction = () => {
    if (hasActiveFilters) {
      setSearchQuery('');
      setSelectedZone('Todos');
    } else {
      const section = document.getElementById('profesionales');
      if (section) section.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBellClick = () => {
    setNotifToast('Revisa tus reservas confirmadas y medidas físicas desde el menú lateral.');
    setTimeout(() => setNotifToast(''), 3500);
  };

  const displayName = userName || 'Usuario';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex min-h-[calc(100vh-8rem)]">
      {/* ===================== SIDEBAR ===================== */}
      <aside className="w-64 bg-white/85 backdrop-blur-xl border border-slate-200/70 p-6 flex-col justify-between hidden lg:flex sticky top-20 h-[calc(100vh-6rem)] rounded-3xl mr-6 shadow-sm">
        <div className="space-y-8">
          <div className="flex items-center space-x-2.5">
            <div className="bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 p-2.5 rounded-xl shadow-lg shadow-emerald-500/25">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-lg font-black bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent block leading-none">
                FITBALANCE
              </span>
              <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
                Client Studio
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Inicio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const section = document.getElementById('profesionales');
                if (section) section.scrollIntoView({ behavior: 'smooth' });
              }}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-700 transition-all duration-200 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>Buscar profesionales</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof onGoToBooking === 'function') onGoToBooking();
              }}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-700 transition-all duration-200 cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Mis servicios</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (typeof onGoToProgress === 'function') onGoToProgress();
              }}
              className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-600 hover:bg-emerald-50/70 hover:text-emerald-700 transition-all duration-200 cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              <span>Mi progreso</span>
            </button>
          </nav>
        </div>

        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white">
          <div className="flex items-center space-x-1.5 text-emerald-400 text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Modo Activo</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            Agenda sesiones o revisa tus avances semanales.
          </p>
        </div>
      </aside>

      {/* ===================== CONTENIDO PRINCIPAL ===================== */}
      <main className="flex-1 max-w-7xl space-y-10">
        {notifToast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-3 rounded-2xl shadow-sm animate-fade-up">
            {notifToast}
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 animate-fade-up">
          <div>
            <p className="text-sm font-semibold text-emerald-600 mb-1">
              Hola, {displayName} 👋
            </p>
            <h1 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              ¿Qué quieres{' '}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-600 bg-clip-text text-transparent">
                entrenar hoy?
              </span>
            </h1>
          </div>

          <div className="flex items-center space-x-3 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleBellClick}
              className="relative p-2.5 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 hover:-translate-y-0.5 transition-all duration-200 shadow-sm cursor-pointer"
              title="Avisos"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white animate-pulse"></span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2.5 bg-white border border-slate-200 hover:border-emerald-300 pl-1.5 pr-3.5 py-1.5 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer"
              title="Subir foto de perfil"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-9 h-9 rounded-xl object-cover ring-2 ring-emerald-500/20"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
                  {initial}
                </div>
              )}
              <span className="text-sm font-bold text-slate-800 hidden sm:block">
                {uploadingPhoto ? 'Subiendo...' : displayName}
              </span>
              <Camera className="w-4 h-4 text-emerald-600" />
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Buscador por nombre del entrenador + ubicación */}
        <div className="relative group animate-fade-up-delay-1">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-500"></div>
          <div className="relative bg-white p-2 rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/40 flex flex-col md:flex-row items-center gap-2">
            <div className="flex-1 flex items-center space-x-3 px-4 py-2.5 w-full">
              <Search className="w-5 h-5 text-emerald-600 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar entrenador por nombre..."
                className="w-full text-sm outline-none text-slate-800 placeholder-slate-400 bg-transparent"
              />
            </div>

            <div className="flex items-center space-x-2 px-4 py-2.5 border-t md:border-t-0 md:border-l border-slate-200 w-full md:w-auto">
              <MapPin className="w-4 h-4 text-teal-600 shrink-0" />
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="text-sm outline-none bg-transparent text-slate-700 font-semibold cursor-pointer w-full md:w-auto"
              >
                <option value="Todos">Todos</option>
                <option value="Nuevo Chimbote">Nuevo Chimbote</option>
                <option value="Chimbote">Chimbote</option>
                <option value="Virtual">Virtual</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleFilterAction}
              className="w-full md:w-auto inline-flex items-center justify-center space-x-1.5 bg-slate-900 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{hasActiveFilters ? 'Limpiar' : 'Ver todos'}</span>
            </button>
          </div>
        </div>

        {/* Categorías */}
        <section className="animate-fade-up-delay-2">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-bold text-slate-900 text-lg">Explora por categoría</h3>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              4 especialidades
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    const section = document.getElementById('profesionales');
                    if (section) section.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="group relative bg-white p-5 rounded-2xl border border-slate-200/70 shadow-sm hover:shadow-xl hover:border-emerald-200 hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`p-3 rounded-xl bg-gradient-to-br ${cat.color} text-white shadow-md group-hover:scale-105 transition-transform duration-300`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full">
                      {cat.badge}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mb-1 group-hover:text-emerald-700 transition-colors">
                    {cat.name}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{cat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Profesionales recomendados */}
        <section id="profesionales">
          <div className="flex justify-between items-center mb-5">
            <h3 className="font-bold text-slate-900 text-lg">
              Profesionales recomendados
            </h3>
            <span className="text-sm font-bold text-emerald-600">
              {filteredProfessionals.length} disponibles
            </span>
          </div>

          {filteredProfessionals.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <p className="text-sm font-bold text-slate-700">
                No se encontraron entrenadores con ese filtro
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedZone('Todos');
                }}
                className="mt-3 text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
              >
                Restablecer búsqueda
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProfessionals.map((pro) => (
                <div
                  key={pro.id}
                  className="group bg-white rounded-2xl border border-slate-200/70 overflow-hidden shadow-sm hover:shadow-2xl hover:border-emerald-200 hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                      {pro.image ? (
                        <img
                          src={pro.image}
                          alt={pro.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-2xl font-black flex items-center justify-center shadow-md">
                          {pro.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent"></div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span className="inline-block bg-white/20 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/30">
                          {pro.tag}
                        </span>
                        <span className="text-[11px] font-semibold text-white/95 bg-slate-950/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
                          {pro.location}
                        </span>
                      </div>
                    </div>

                    <div className="p-4">
                      <h4 className="font-bold text-slate-900 text-sm">{pro.name}</h4>
                      <p className="text-xs text-slate-500 mb-2.5 line-clamp-1">{pro.role}</p>

                      <div className="flex items-center space-x-1 text-amber-500 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{pro.rating}</span>
                        <span className="text-slate-400 font-normal">
                          ({pro.reviews})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                        Desde
                      </span>
                      <p className="text-base font-black text-slate-900">
                        {pro.price}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectProfessional(pro)}
                      className="bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-emerald-600/25 cursor-pointer"
                    >
                      Ver perfil
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Banner de progreso */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-7 text-white shadow-xl shadow-emerald-600/20">
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-white/15 rounded-full blur-2xl animate-float-glow"></div>
          <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-2">
                Constancia semanal
              </span>
              <h3 className="text-2xl font-black">¡Vas por muy buen camino!</h3>
              <p className="text-emerald-50/90 text-sm mt-1">
                Revisa tus mediciones, evolución de peso y sesiones recientes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof onGoToProgress === 'function') onGoToProgress();
              }}
              className="bg-white text-emerald-700 font-bold px-6 py-3 rounded-xl text-sm hover:bg-emerald-50 hover:-translate-y-0.5 transition-all shadow-lg cursor-pointer shrink-0"
            >
              Ver mi progreso
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}