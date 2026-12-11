import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CreditCard,
  CheckCircle,
  Receipt,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export function BookingConfirmation({ professional, onBackToHome }) {
  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [createdBooking, setCreatedBooking] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [form, setForm] = useState({
    fecha: '',
    hora: '10:00',
    metodoPago: 'yape',
  });

  const isBookingMode = Boolean(professional);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoadingHistory(true);
      setError('');
      try {
        const rows = await apiRequest('/reservas/mias');
        if (!active) return;
        setHistory(Array.isArray(rows) ? rows : []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'No se pudo cargar tu historial de servicios');
      } finally {
        if (active) setLoadingHistory(false);
      }
    }

    if (!isBookingMode) {
      loadHistory();
    }

    return () => {
      active = false;
    };
  }, [isBookingMode]);

  useEffect(() => {
    let active = true;

    async function loadServices() {
      if (!professional?.id_profesional) return;
      try {
        const detail = await apiRequest(`/profesionales/${professional.id_profesional}`);
        if (!active) return;

        const list = Array.isArray(detail?.servicios) ? detail.servicios : [];
        setServices(list);

        if (
          professional.id_servicio &&
          list.some((s) => s.id_servicio === professional.id_servicio)
        ) {
          setSelectedServiceId(String(professional.id_servicio));
        } else if (list.length > 0) {
          setSelectedServiceId(String(list[0].id_servicio));
        }
      } catch {
        // Si aún no tiene servicios en BD, se muestra el aviso al enviar
      }
    }

    if (isBookingMode) {
      loadServices();
    }

    return () => {
      active = false;
    };
  }, [isBookingMode, professional?.id_profesional, professional?.id_servicio]);

  // Modo historial ("Mis servicios"): solo historial de servicios comprados
  if (!isBookingMode) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          type="button"
          onClick={onBackToHome}
          className="flex items-center space-x-2 text-sm text-slate-500 hover:text-emerald-600 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-black text-slate-900 mb-1">
            Historial de servicios comprados
          </h1>
          <p className="text-slate-500 text-sm">
            Aquí aparecen las sesiones y servicios que has reservado.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-xs font-medium px-4 py-3 rounded-xl border border-red-100 mb-6">
            {error}
          </div>
        )}

        {loadingHistory ? (
          <p className="text-sm text-slate-500">Cargando historial...</p>
        ) : history.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
            <Receipt className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">
              Aún no tienes servicios comprados
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Selecciona un entrenador en el inicio y haz clic en Ver perfil para agendar.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item) => (
              <div
                key={item.id_reserva}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div>
                  <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 mb-1">
                    {item.estado || 'pendiente'}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    {item.nombre_servicio || item.especialidad || 'Servicio'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Profesional: {item.nombre_profesional}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {String(item.fecha).slice(0, 10)} • {String(item.hora).slice(0, 5)} •{' '}
                    {item.metodo_pago || 'yape'}
                  </p>
                </div>

                <div className="sm:text-right">
                  <span className="text-xs text-slate-400 block">Total pagado</span>
                  <span className="text-lg font-black text-emerald-600">
                    S/ {Number(item.monto || 0)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Modo reserva ("Ver perfil" en la carta del entrenador)
  const activeService = services.find(
    (s) => String(s.id_servicio) === String(selectedServiceId)
  );
  const displayPrice = activeService
    ? `S/ ${Number(activeService.precio)}`
    : professional.price || 'S/ 40';

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.fecha) {
      return setError('Selecciona una fecha');
    }
    if (!selectedServiceId) {
      return setError(
        'Este profesional aún no tiene servicios registrados en la base de datos'
      );
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/reservas', {
        method: 'POST',
        body: {
          id_servicio: Number(selectedServiceId),
          fecha: form.fecha,
          hora: form.hora,
          metodo_pago: form.metodoPago,
        },
      });
      setCreatedBooking(res.reserva);
      setStep(2);
    } catch (err) {
      setError(err.message || 'No se pudo confirmar la reserva');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 2) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">
          ¡Reserva confirmada!
        </h2>
        <p className="text-slate-500 mb-8">
          Tu sesión con <strong>{professional.name}</strong> ha sido agendada
          correctamente.
        </p>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-left mb-8 shadow-sm">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Profesional</span>
              <span className="font-semibold text-slate-800">{professional.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fecha</span>
              <span className="font-semibold text-slate-800">
                {createdBooking?.fecha
                  ? String(createdBooking.fecha).slice(0, 10)
                  : form.fecha}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hora</span>
              <span className="font-semibold text-slate-800">
                {createdBooking?.hora || form.hora}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Monto</span>
              <span className="font-semibold text-emerald-600">
                {createdBooking?.monto
                  ? `S/ ${Number(createdBooking.monto)}`
                  : displayPrice}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToHome}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-8 py-3 rounded-xl transition-all"
        >
          Volver al Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button
        type="button"
        onClick={onBackToHome}
        className="flex items-center space-x-2 text-sm text-slate-500 hover:text-emerald-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Volver al inicio</span>
      </button>

      <h1 className="text-2xl font-black text-slate-900 mb-2">Confirmar reserva</h1>
      <p className="text-slate-500 text-sm mb-8">
        Completa los datos para agendar tu sesión
      </p>

      {error && (
        <div className="bg-red-50 text-red-600 text-xs font-medium px-4 py-3 rounded-xl border border-red-100 mb-6">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
          <div className="w-full h-36 bg-slate-100 rounded-xl mb-4 flex items-center justify-center text-slate-400 font-bold text-center px-2">
            {professional.name}
          </div>
          <h3 className="font-bold text-slate-800">{professional.name}</h3>
          <p className="text-xs text-slate-500 mb-3">{professional.role}</p>
          <div className="flex items-center space-x-1 text-xs text-slate-500 mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>{professional.location || 'Nuevo Chimbote'}</span>
          </div>
          <div className="pt-3 border-t border-slate-100 mt-3">
            <span className="text-xs text-slate-400">Precio de la sesión</span>
            <p className="text-xl font-black text-emerald-600">{displayPrice}</p>
          </div>
        </div>

        <form
          onSubmit={handleConfirm}
          className="md:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
        >
          {services.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Servicio publicado
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {services.map((s) => (
                  <option key={s.id_servicio} value={s.id_servicio}>
                    {s.nombre_servicio} — S/ {Number(s.precio)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Fecha de la sesión
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="date"
                value={form.fecha}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Hora
            </label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={form.hora}
                onChange={(e) => setForm({ ...form, hora: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none"
              >
                <option value="08:00">08:00 AM</option>
                <option value="09:00">09:00 AM</option>
                <option value="10:00">10:00 AM</option>
                <option value="11:00">11:00 AM</option>
                <option value="16:00">04:00 PM</option>
                <option value="17:00">05:00 PM</option>
                <option value="18:00">06:00 PM</option>
                <option value="19:00">07:00 PM</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Método de pago
            </label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={form.metodoPago}
                onChange={(e) => setForm({ ...form, metodoPago: e.target.value })}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 appearance-none"
              >
                <option value="yape">Yape</option>
                <option value="plin">Plin</option>
                <option value="tarjeta">Tarjeta de crédito/débito</option>
                <option value="efectivo">Efectivo (presencial)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-emerald-600/20 mt-4"
          >
            {submitting ? 'Confirmando...' : `Confirmar y pagar ${displayPrice}`}
          </button>
        </form>
      </div>
    </div>
  );
}