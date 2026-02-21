import React, { useEffect, useMemo, useState } from "react";
import api from "../../services/api";

export default function ProfesorConfirmaciones() {
  const [secciones, setSecciones] = useState([]);
  const [seccionId, setSeccionId] = useState("");
  const [pendientes, setPendientes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // Gestión de horarios de la sección
  const [horarios, setHorarios] = useState([]);
  const [dia, setDia] = useState("LUN");
  const [horaInicio, setHoraInicio] = useState("08:00");
  const [horaFin, setHoraFin] = useState("10:00");

  const seccionActual = useMemo(
    () => secciones.find((s) => String(s.seccion_id) === String(seccionId)) || null,
    [secciones, seccionId]
  );

  const cargarSecciones = async () => {
    try {
      const { data } = await api.get("/profesor/inscripciones/secciones");
      setSecciones(Array.isArray(data) ? data : []);
    } catch {
      setSecciones([]);
    }
  };

  const cargarPendientes = async (id) => {
    if (!id) {
      setPendientes([]);
      return;
    }
    try {
      const { data } = await api.get("/profesor/inscripciones/pendientes", {
        params: { seccion_id: id },
      });
      setPendientes(Array.isArray(data) ? data : []);
    } catch {
      setPendientes([]);
    }
  };

  const cargarHorarios = async (id) => {
    if (!id) {
      setHorarios([]);
      return;
    }
    try {
      const { data } = await api.get("/profesor/horarios", { params: { seccion_id: id } });
      setHorarios(Array.isArray(data) ? data : []);
    } catch {
      setHorarios([]);
    }
  };

  useEffect(() => {
    cargarSecciones();
  }, []);

  useEffect(() => {
    cargarPendientes(seccionId);
    cargarHorarios(seccionId);
  }, [seccionId]);

  const confirmarUno = async (inscripcionId) => {
    setLoading(true);
    setMensaje("");
    try {
      await api.post("/profesor/inscripciones/confirmar", { inscripcion_id: inscripcionId });
      setMensaje("✅ Inscripción confirmada.");
      await cargarPendientes(seccionId);
      await cargarSecciones();
    } catch (e) {
      const msg = e?.response?.data?.error || "No se pudo confirmar";
      setMensaje(`❌ ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const confirmarTodos = async () => {
    if (!seccionId) return;
    setLoading(true);
    setMensaje("");
    try {
      await api.post("/profesor/inscripciones/confirmar-seccion", { seccion_id: Number(seccionId) });
      setMensaje("✅ Se confirmaron todas las inscripciones pendientes de la sección.");
      await cargarPendientes(seccionId);
      await cargarSecciones();
    } catch (e) {
      const msg = e?.response?.data?.error || "No se pudo confirmar";
      setMensaje(`❌ ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const crearHorario = async () => {
    if (!seccionId) return;
    setLoading(true);
    setMensaje("");
    try {
      await api.post("/profesor/horarios", {
        seccion_id: Number(seccionId),
        dia,
        hora_inicio: horaInicio,
        hora_fin: horaFin,
      });
      setMensaje("✅ Horario agregado a la sección.");
      await cargarHorarios(seccionId);
    } catch (e) {
      const msg = e?.response?.data?.error || "No se pudo agregar horario";
      setMensaje(`❌ ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#003366] outline-none transition-all text-sm";

  return (
    <section className="max-w-5xl mx-auto bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden my-8">
      <div className="bg-[#003366] p-6 text-center">
        <h2 className="text-2xl font-bold text-white uppercase tracking-wider">Confirmar Inscripciones (Profesor)</h2>
      </div>

      <div className="p-6 md:p-8 space-y-6">
        {mensaje && (
          <div
            className={`p-3 rounded-md text-center font-bold border ${
              mensaje.includes("❌") ? "bg-red-50 text-red-700 border-red-200" : "bg-green-50 text-green-700 border-green-200"
            }`}
          >
            {mensaje}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
          <div className="md:col-span-2">
            <label className="text-xs font-bold text-gray-700 mb-1 uppercase">Sección</label>
            <select
              className={`${inputClass} bg-white`}
              value={seccionId}
              onChange={(e) => setSeccionId(e.target.value)}
            >
              <option value="">Seleccione una sección...</option>
              {secciones.map((s) => (
                <option key={s.seccion_id} value={s.seccion_id}>
                  {s.materia} — Sec. {s.seccion} (Pendientes: {s.pendientes})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={confirmarTodos}
              disabled={!seccionId || pendientes.length === 0 || loading}
              className="w-full px-4 py-2 bg-[#003366] text-white rounded-md font-semibold hover:opacity-90 disabled:opacity-50"
            >
              Confirmar todos
            </button>
          </div>
        </div>

        {seccionActual && (
          <div className="text-sm text-gray-700">
            <b>Sección seleccionada:</b> {seccionActual.materia} — Sec. {seccionActual.seccion}
          </div>
        )}

        {/* Gestión de horarios */}
        {seccionId && (
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-gray-100 px-4 py-3 font-bold text-gray-800">Horarios de la sección</div>

            <div className="p-4 space-y-4">
              {horarios.length === 0 ? (
                <div className="text-sm text-gray-600">
                  Esta sección no tiene horarios activos. Agrega al menos uno para que el estudiante vea su Horario.
                </div>
              ) : (
                <ul className="text-sm text-gray-700 list-disc pl-5">
                  {horarios
                    .filter((h) => h)
                    .map((h) => (
                      <li key={h.id}>
                        {h.horario_formateado} {h.activo ? "" : "(inactivo)"}
                      </li>
                    ))}
                </ul>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1 uppercase">Día</label>
                  <select className={`${inputClass} bg-white`} value={dia} onChange={(e) => setDia(e.target.value)}>
                    <option value="LUN">LUN</option>
                    <option value="MAR">MAR</option>
                    <option value="MIE">MIE</option>
                    <option value="JUE">JUE</option>
                    <option value="VIE">VIE</option>
                    <option value="SAB">SAB</option>
                    <option value="DOM">DOM</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1 uppercase">Hora inicio</label>
                  <input className={inputClass} value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} placeholder="08:00" />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-700 mb-1 uppercase">Hora fin</label>
                  <input className={inputClass} value={horaFin} onChange={(e) => setHoraFin(e.target.value)} placeholder="10:00" />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={crearHorario}
                    disabled={loading}
                    className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md font-semibold hover:bg-indigo-700 disabled:opacity-60"
                  >
                    + Agregar horario
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="border rounded-lg overflow-hidden">
          <div className="bg-gray-100 px-4 py-3 font-bold text-gray-800">Estudiantes pendientes</div>
          {pendientes.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No hay inscripciones pendientes para esta sección.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white">
                  <tr className="text-left border-b">
                    <th className="p-3">Cédula</th>
                    <th className="p-3">Nombre</th>
                    <th className="p-3">Fecha</th>
                    <th className="p-3 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {pendientes.map((p) => (
                    <tr key={p.inscripcion_id} className="border-b last:border-b-0">
                      <td className="p-3">{p.cedula}</td>
                      <td className="p-3">{p.nombre_completo}</td>
                      <td className="p-3">{p.fecha_inscripcion || "-"}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => confirmarUno(p.inscripcion_id)}
                          disabled={loading}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-md font-semibold hover:bg-green-700 disabled:opacity-60"
                        >
                          Confirmar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
