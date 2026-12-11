import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Users,
  Scale,
  Plus,
  CheckCircle2,
  Clock,
  DollarSign,
  Camera,
  Award,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export function ProfessionalDashboard({
  userName,
  userPhoto,
  onUserPhotoChange,
}) {
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [progressRecords, setProgressRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [photoUrl, setPhotoUrl] = useState(userPhoto || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const coachPhotoInputRef = useRef(null);

  const [showServiceForm, setShowServiceForm] = useState(false);
  const [newService, setNewService] = useState({
    title: '',
    modality: 'Presencial',
    location: 'Nuevo Chimbote',
    duration: '60 min',
    price: '',
  });

  const [measureForm, setMeasureForm] = useState({
    client: '',
    peso: '',
    cintura: '',
    grasa_corporal: '',
    fecha: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    setPhotoUrl(userPhoto || '');
  }, [userPhoto]);

  async function loadCoachResumen() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/coach/resumen');

      const mappedServices = (Array.isArray(data?.services) ? data.services : []).map((s) => ({
        id: s.id_servicio,
        title: s.title,
        modality: s.modality || 'Presencial',
        location: s.location || 'Nuevo Chimbote',
        duration: `${s.duration_min || 60} min`,
        price: `S/ ${Number(s.precio).toFixed(0)}`,
        active: true,
      }));

      const mappedBookings = (Array.isArray(data?.bookings) ? data.bookings : []).map((b) => ({
        id: b.id_reserva,
        client: b.client_name,
        clientEmail: b.client_email,
        service: b.service_title,
        date: String(b.fecha).slice(0, 10),
        time: String(b.hora).slice(0, 5),
        status: b.estado === 'confirmada' ? 'Confirmada' : 'Pendiente',
      }));

      const mappedProgress = (Array.isArray(data?.clientProgress) ? data.clientProgress : []).map((p) => ({
        id: p.id_medida,
        client: p.client_name,
        peso: Number(p.peso),
        cintura: p.cintura ? Number(p.cintura) : null,
        grasa: p.grasa_corporal ? Number(p.grasa_corporal) : null,
        fecha: String(p.fecha).slice(0, 10),
      }));

      setServices(mappedServices);
      setBookings(mappedBookings);
      setProgressRecords(mappedProgress);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los datos desde PostgreSQL');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCoachResumen();
  }, []);

  const handleCoachPhotoChange = (e) => {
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
        setPhotoUrl(nextFoto);
        if (typeof onUserPhotoChange === 'function') {
          onUserPhotoChange(nextFoto);
        }
      } catch (err) {
        setError(err.message || 'No se pudo subir la foto');
      } finally {
        setUploadingPhoto(false);
        e.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newService.title.trim() || !newService.price.trim()) return;
    setError('');
    setSuccessMsg('');

    const numericPrice = Number(newService.price.replace(/[^\d.]/g, ''));
    const durationMin = Number(String(newService.duration).replace(/[^\d]/g, '')) || 60;

    try {
      const res = await apiRequest('/coach/servicios', {
        method: 'POST',
        body: {
          title: newService.title.trim(),
          modality: newService.modality,
          location: newService.location,
          duration_min: durationMin,
          price: numericPrice,
        },
      });

      const created = res?.service;
      if (created) {
        setServices((prev) => [
          {
            id: created.id_servicio,
            title: created.title,
            modality: created.modality || newService.modality,
            location: created.location || newService.location,
            duration: `${created.duration_min || durationMin} min`,
            price: `S/ ${Number(created.precio).toFixed(0)}`,
            active: true,
          },
          ...prev,
        ]);
        setSuccessMsg(`Servicio publicado en ${created.location || newService.location}.`);
      }

      setNewService({
        title: '',
        modality: 'Presencial',
        location: 'Nuevo Chimbote',
        duration: '60 min',
        price: '',
      });
      setShowServiceForm(false);
    } catch (err) {
      setError(err.message || 'Error al guardar el servicio');
    }
  };

  const handleBookingStatus = async (id, nextStatus) => {
    setError('');
    const dbStatus = nextStatus.toLowerCase();
    try {
      await apiRequest(`/reservas/${id}/estado`, {
        method: 'PATCH',
        body: { estado: dbStatus },
      });

      setBookings((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      setError(err.message || 'Error al actualizar el estado de la reserva');
    }
  };

  const handleSaveClientProgress = async (e) => {
    e.preventDefault();
    if (!measureForm.client.trim() || !measureForm.peso) return;
    setError('');
    setSuccessMsg('');

    try {
      const res = await apiRequest('/coach/progreso', {
        method: 'POST',
        body: {
          client: measureForm.client.trim(),
          peso: Number(measureForm.peso),
          cintura: measureForm.cintura ? Number(measureForm.cintura) : null,
          grasa_corporal: measureForm.grasa_corporal ? Number(measureForm.grasa_corporal) : null,
          fecha: measureForm.fecha,
        },
      });

      if (res?.record) {
        setProgressRecords((prev) => [
          {
            id: res.record.id_medida,
            client: res.record.client_name,
            peso: Number(res.record.peso),
            cintura: res.record.cintura ? Number(res.record.cintura) : null,
            grasa: res.record.grasa_corporal ? Number(res.record.grasa_corporal) : null,
            fecha: String(res.record.fecha).slice(0, 10),
          },
          ...prev,
        ]);
        setSuccessMsg(
          `Medidas guardadas para ${res.record.client_name}. Ya son visibles en su panel.`
        );
      }

      setMeasureForm((prev) => ({
        ...prev,
        peso: '',
        cintura: '',
        grasa_corporal: '',
      }));
    } catch (err) {
      setError(err.message || 'Error al guardar las medidas del cliente');
    }
  };

  const uniqueClients = Array.from(
    new Map(bookings.map((b) => [b.client, b])).values()
  );

  const confirmedCount = bookings.filter((b) => b.status === 'Confirmada').length;

  const summaryCards = [
    {
      label: 'Clientes con reserva',
      value: `${uniqueClients.length}`,
      sub: 'Registrados en tu agenda',
      icon: Users,
      badgeClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Sesiones agendadas',
      value: `${bookings.length}`,
      sub: `${confirmedCount} confirmadas`,
      icon: Calendar,
      badgeClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Servicios publicados',
      value: `${services.length}`,
      sub: 'Disponibles para reservar',
      icon: DollarSign,
      badgeClass: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Evaluaciones registradas',
      value: `${progressRecords.length}`,
      sub: 'Medidas enviadas a clientes',
      icon: Scale,
      badgeClass: 'bg-violet-50 text-violet-600',
    },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Banner superior */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 bg-emerald-500/15 rounded-full blur-2xl animate-float-glow"></div>
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="inline-flex items-center space-x-2 text-xs font-bold text-emerald-300 bg-white/10 px-3 py-1 rounded-full mb-2">
              <Award className="w-3.5 h-3.5" />
              <span>Panel Profesional • FitBalance</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight">
              Hola, {userName || 'Coach'}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Gestiona tus citas, publica servicios con su ubicación y registra el control de medidas de tus clientes.
            </p>
          </div>

          <input
            ref={coachPhotoInputRef}
            type="file"
            accept="image/*"
            onChange={handleCoachPhotoChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => coachPhotoInputRef.current?.click()}
              className="inline-flex items-center space-x-2 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-sm font-bold px-4 py-3 rounded-xl transition-all cursor-pointer"
            >
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={userName || 'Coach'}
                  className="w-6 h-6 rounded-full object-cover ring-2 ring-emerald-400"
                />
              ) : (
                <Camera className="w-4 h-4 text-emerald-400" />
              )}
              <span>{uploadingPhoto ? 'Subiendo foto...' : 'Cambiar foto'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowServiceForm((prev) => !prev)}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-sm font-black px-5 py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showServiceForm ? 'Cerrar formulario' : 'Nuevo servicio'}</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-xs font-semibold px-4 py-3.5 rounded-2xl border border-red-200 animate-fade-up">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 text-emerald-700 text-xs font-semibold px-4 py-3.5 rounded-2xl border border-emerald-200 animate-fade-up">
          {successMsg}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-2xl bg-white border border-slate-100 animate-pulse p-5"
            />
          ))}
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up-delay-1">
            {summaryCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div
                  key={idx}
                  className="group bg-white rounded-2xl border border-slate-200/70 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                      {card.label}
                    </span>
                    <div className={`p-2.5 rounded-xl ${card.badgeClass} group-hover:scale-105 transition-transform`}>
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-3xl font-black text-slate-900">{card.value}</p>
                  <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Formulario nuevo servicio con ubicación */}
          {showServiceForm && (
            <form
              onSubmit={handleAddService}
              className="bg-white rounded-2xl border border-emerald-200/80 p-6 shadow-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 animate-fade-up"
            >
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Nombre del servicio
                </label>
                <input
                  type="text"
                  value={newService.title}
                  onChange={(e) => setNewService({ ...newService, title: e.target.value })}
                  placeholder="Ej: Evaluación física y rutina inicial"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Modalidad
                </label>
                <select
                  value={newService.modality}
                  onChange={(e) => setNewService({ ...newService, modality: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="Presencial">Presencial</option>
                  <option value="Virtual">Virtual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Ubicación
                </label>
                <select
                  value={newService.location}
                  onChange={(e) => setNewService({ ...newService, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  <option value="Nuevo Chimbote">Nuevo Chimbote</option>
                  <option value="Chimbote">Chimbote</option>
                  <option value="Virtual">Virtual</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Tarifa (S/)
                </label>
                <input
                  type="text"
                  value={newService.price}
                  onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                  placeholder="Ej: 40"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  required
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white text-sm font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  Publicar
                </button>
              </div>
            </form>
          )}

          {/* Agenda + Control de Medidas Corporales del Cliente */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-up-delay-2">
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                  <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span>Agenda de reservas</span>
                </h2>
                <span className="text-xs font-bold text-slate-400">
                  {bookings.length} citas
                </span>
              </div>

              {bookings.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
                  No hay reservas registradas aún.
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-slate-50/90 hover:bg-slate-100/70 border border-slate-200/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900">{b.client}</p>
                        <p className="text-xs text-slate-600">{b.service}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {b.date} • {b.time}
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            b.status === 'Confirmada'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.status}
                        </span>

                        {b.status !== 'Confirmada' && (
                          <button
                            type="button"
                            onClick={() => handleBookingStatus(b.id, 'Confirmada')}
                            className="inline-flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-all hover:scale-[1.02] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirmar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                    <Scale className="w-4 h-4" />
                  </div>
                  <span>Control de medidas del cliente</span>
                </h2>
                <span className="text-xs font-bold text-emerald-600">
                  Sincronizado con usuario
                </span>
              </div>

              <form onSubmit={handleSaveClientProgress} className="space-y-3 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Cliente (nombre o correo)
                    </label>
                    <input
                      type="text"
                      list="clientes-reservados"
                      value={measureForm.client}
                      onChange={(e) => setMeasureForm({ ...measureForm, client: e.target.value })}
                      placeholder="Ej: MIRELLA GALLO"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      required
                    />
                    <datalist id="clientes-reservados">
                      {uniqueClients.map((c) => (
                        <option key={c.id} value={c.client} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Fecha de medición
                    </label>
                    <input
                      type="date"
                      value={measureForm.fecha}
                      onChange={(e) => setMeasureForm({ ...measureForm, fecha: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Peso (kg) *
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={measureForm.peso}
                      onChange={(e) => setMeasureForm({ ...measureForm, peso: e.target.value })}
                      placeholder="72.5"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Cintura (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={measureForm.cintura}
                      onChange={(e) => setMeasureForm({ ...measureForm, cintura: e.target.value })}
                      placeholder="81"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      % Grasa
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={measureForm.grasa_corporal}
                      onChange={(e) =>
                        setMeasureForm({ ...measureForm, grasa_corporal: e.target.value })
                      }
                      placeholder="18.4"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  Registrar medidas en el progreso del cliente
                </button>
              </form>

              {progressRecords.length === 0 ? (
                <p className="text-xs text-slate-500 py-5 text-center bg-slate-50 rounded-xl">
                  Aún no has registrado medidas para tus clientes.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {progressRecords.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">{item.client}</p>
                        <p className="text-slate-400">{item.fecha}</p>
                      </div>
                      <div className="flex items-center space-x-2 font-bold">
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-1 rounded-lg">
                          {item.peso} kg
                        </span>
                        {item.cintura != null && (
                          <span className="bg-slate-200/70 text-slate-700 px-2 py-1 rounded-lg">
                            {item.cintura} cm
                          </span>
                        )}
                        {item.grasa != null && (
                          <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-lg">
                            {item.grasa}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Servicios publicados */}
          <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 text-base mb-4">Mis servicios publicados</h2>
            {services.length === 0 ? (
              <p className="text-xs text-slate-500">Aún no has publicado servicios.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className="p-4 rounded-2xl border border-slate-200/80 hover:border-emerald-300 bg-gradient-to-b from-white to-slate-50/60 flex flex-col justify-between transition-all hover:-translate-y-0.5"
                  >
                    <div>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        {srv.modality} • {srv.location} • {srv.duration}
                      </span>
                      <h3 className="font-bold text-slate-900 text-sm mt-2.5">{srv.title}</h3>
                    </div>
                    <p className="text-xl font-black text-slate-900 mt-4">{srv.price}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}