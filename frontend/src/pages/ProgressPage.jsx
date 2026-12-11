import React, { useEffect, useState } from 'react';
import { Scale, TrendingUp, Dumbbell, CalendarCheck } from 'lucide-react';
import progressImg from '../assets/progressfit.webp';
import { apiRequest } from '../services/api';

export function ProgressPage() {
  const [bodyMeasures, setBodyMeasures] = useState([]);
  const [recentWorkouts, setRecentWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadUserProgress() {
      setLoading(true);
      setError('');
      try {
        const [medidasRes, entrenamientosRes] = await Promise.all([
          apiRequest('/progreso/medidas').catch(() => []),
          apiRequest('/progreso/entrenamientos').catch(() => []),
        ]);

        if (!active) return;

        const mappedMeasures = (Array.isArray(medidasRes) ? medidasRes : []).map((m) => ({
          id: m.id_medida,
          date: String(m.fecha).slice(0, 10),
          peso: Number(m.peso),
          cintura: m.cintura != null ? Number(m.cintura) : null,
          grasa: m.grasa_corporal != null ? Number(m.grasa_corporal) : null,
        }));

        const mappedWorkouts = (Array.isArray(entrenamientosRes) ? entrenamientosRes : []).map((w) => ({
          id: w.id_registro,
          date: String(w.fecha).slice(0, 10),
          name: w.nombre_ejercicio || w.nombre_rutina || 'Sesión registrada',
          detail: `${w.series_realizadas || 0} series × ${w.repeticiones_realizadas || 0} reps${
            w.peso_utilizado ? ` • ${w.peso_utilizado} kg` : ''
          }`,
        }));

        setBodyMeasures(mappedMeasures);
        setRecentWorkouts(mappedWorkouts);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'No se pudo cargar tu progreso físico');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUserProgress();
    return () => {
      active = false;
    };
  }, []);

  const latest = bodyMeasures[0] || null;
  const previous = bodyMeasures[1] || latest;

  const weightDiff =
    latest && previous ? Number((latest.peso - previous.peso).toFixed(1)) : 0;

  const fatDiff =
    latest?.grasa != null && previous?.grasa != null
      ? Number((latest.grasa - previous.grasa).toFixed(1))
      : 0;

  const stats = [
    {
      label: 'Peso actual',
      value: latest ? `${latest.peso} kg` : 'Sin registro',
      change:
        bodyMeasures.length > 1
          ? `${weightDiff > 0 ? '+' : ''}${weightDiff} kg vs registro anterior`
          : 'Registrado por tu entrenador',
      positive: weightDiff <= 0,
    },
    {
      label: '% Grasa',
      value: latest?.grasa != null ? `${latest.grasa}%` : '—',
      change:
        bodyMeasures.length > 1 && latest?.grasa != null && previous?.grasa != null
          ? `${fatDiff > 0 ? '+' : ''}${fatDiff}% vs registro anterior`
          : 'Control corporal',
      positive: fatDiff <= 0,
    },
    {
      label: 'Cintura actual',
      value: latest?.cintura != null ? `${latest.cintura} cm` : '—',
      change: latest ? `Medido el ${latest.date}` : 'Pendiente de evaluación',
      positive: true,
    },
    {
      label: 'Entrenamientos',
      value: `${recentWorkouts.length}`,
      change: 'sesiones registradas',
      positive: true,
    },
  ];

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="relative overflow-hidden rounded-3xl h-48 sm:h-56 shadow-lg">
        <img
          src={progressImg}
          alt="Progreso"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-transparent"></div>
        <div className="relative h-full flex flex-col justify-center px-8">
          <span className="inline-block w-fit text-[11px] font-bold uppercase tracking-wider text-emerald-300 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full mb-2">
            Actualizado por tu coach
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
            Mi Progreso Físico
          </h1>
          <p className="text-slate-300 text-sm max-w-md">
            Seguimiento de entrenamientos y medidas corporales registradas por tu entrenador
          </p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 text-xs font-semibold px-4 py-3 rounded-2xl border border-red-200">
          {error}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-up-delay-1">
            {stats.map((stat, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200/70 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
              >
                <p className="text-xs text-slate-500 mb-1 font-semibold">{stat.label}</p>
                <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                <p
                  className={`text-xs font-bold mt-1 ${
                    stat.positive ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {stat.change}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-up-delay-2">
            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-slate-900 flex items-center space-x-2">
                  <div className="p-2 bg-emerald-100 rounded-xl">
                    <Dumbbell className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span>Últimos entrenamientos</span>
                </h3>
              </div>

              {recentWorkouts.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl">
                  <CalendarCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600">
                    Aún no tienes entrenamientos registrados
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Aquí aparecerán tus sesiones conforme avances con tu plan.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentWorkouts.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 hover:border-emerald-200 transition-colors"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-800">{w.name}</p>
                        <p className="text-xs text-slate-500">{w.detail}</p>
                      </div>
                      <span className="text-xs font-semibold text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200/70">
                        {w.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-slate-900 flex items-center space-x-2">
                  <div className="p-2 bg-emerald-100 rounded-xl">
                    <Scale className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span>Historial de medidas</span>
                </h3>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Control del entrenador
                </span>
              </div>

              {bodyMeasures.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl">
                  <Scale className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-600">
                    Aún no tienes medidas registradas
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Cuando tu entrenador registre tu evaluación, aparecerá aquí automáticamente.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500 border-b border-slate-100">
                        <th className="pb-3 font-semibold">Fecha</th>
                        <th className="pb-3 font-semibold">Peso</th>
                        <th className="pb-3 font-semibold">Cintura</th>
                        <th className="pb-3 font-semibold">% Grasa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bodyMeasures.map((m) => (
                        <tr
                          key={m.id}
                          className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 text-slate-600">{m.date}</td>
                          <td className="py-3.5 font-bold text-slate-900">{m.peso} kg</td>
                          <td className="py-3.5 text-slate-600">
                            {m.cintura != null ? `${m.cintura} cm` : '—'}
                          </td>
                          <td className="py-3.5 text-slate-600">
                            {m.grasa != null ? `${m.grasa}%` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-6 text-white shadow-lg shadow-emerald-600/20">
            <div className="relative flex items-start space-x-4">
              <div className="p-3 bg-white/20 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-lg">Resumen de evolución</p>
                <p className="text-emerald-50 text-sm mt-1 max-w-lg">
                  {bodyMeasures.length > 1 ? (
                    <>
                      Variación reciente:{' '}
                      <strong>{weightDiff > 0 ? `+${weightDiff}` : weightDiff} kg</strong> en peso y{' '}
                      <strong>{fatDiff > 0 ? `+${fatDiff}` : fatDiff}%</strong> en grasa corporal
                      respecto a tu evaluación anterior.
                    </>
                  ) : bodyMeasures.length === 1 ? (
                    <>
                      Tu entrenador registró tu primera evaluación con{' '}
                      <strong>{latest.peso} kg</strong>. En tu próxima medición verás la comparativa
                      automática.
                    </>
                  ) : (
                    <>
                      Tu entrenador actualizará aquí tu peso, cintura y porcentaje de grasa corporal en cada evaluación.
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}