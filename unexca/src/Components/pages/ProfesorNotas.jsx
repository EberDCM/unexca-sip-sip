import React, { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import { useAuthContext } from "../../context/useAuth";

export default function ProfesorNotas() {
  const { currentUser } = useAuthContext();

  const [cedula, setCedula] = useState("");
  const [trayectoKey, setTrayectoKey] = useState(""); // "INTRO" | "T1_1" etc.
  const [semestreId, setSemestreId] = useState("");   // id real de unexca.semestres
  const [materia, setMateria] = useState("");
  const [materiasDisponibles, setMateriasDisponibles] = useState([]);
  const [inscripcionSeleccionada, setInscripcionSeleccionada] = useState(null); // {inscripcion_id, ...}

  const [notas, setNotas] = useState([{ id: 1, score: "", weight: 100, description: "Examen Final" }]);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  // catálogo desde backend
  const [semestres, setSemestres] = useState([]); // [{id, numero, nombre}]

  const materiasConfirmadas = useMemo(
    () => materiasDisponibles.filter((m) => m && m.estado === "aprobada"),
    [materiasDisponibles]
  );

  // Mapea numero (1..8) a etiquetas solicitadas
  const labelPorNumero = {
    1: "Trayecto 1.1",
    2: "Trayecto 1.2",
    3: "Trayecto 2.1",
    4: "Trayecto 2.2",
    5: "Trayecto 3.1",
    6: "Trayecto 3.2",
    7: "Trayecto 4.1",
    8: "Trayecto 4.2",
  };

  // Cargar semestres/trayectos
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/profesor-notas/semestres");
        setSemestres(Array.isArray(data) ? data : []);
      } catch (e) {
        setSemestres([]);
      }
    })();
  }, []);

  // Cuando cambia semestreId o cédula: cargar materias inscritas del estudiante para ESTE profesor
  useEffect(() => {
    (async () => {
      if (!semestreId || !cedula) {
        setMateriasDisponibles([]);
        setInscripcionSeleccionada(null);
        return;
      }
      try {
        const { data } = await api.get("/profesor-notas/materias-inscritas", {
          params: { cedula_estudiante: cedula, semestre_id: semestreId },
        });
        setMateriasDisponibles(Array.isArray(data) ? data : []);
      } catch (e) {
        setMateriasDisponibles([]);
        setInscripcionSeleccionada(null);
      }
    })();
  }, [semestreId, cedula]);

  const { finalScore, totalWeight, isWeightValid } = useMemo(() => {
    let calculatedTotalWeight = 0;
    let weightedScoreSum = 0;

    notas.forEach((nota) => {
      const score = parseFloat(nota.score) || 0;
      const weight = parseFloat(nota.weight) || 0;
      calculatedTotalWeight += weight;
      weightedScoreSum += score * (weight / 100);
    });

    const calculatedFinalScore = Math.min(weightedScoreSum, 20).toFixed(2);
    const valid = calculatedTotalWeight === 100;

    return {
      finalScore: calculatedFinalScore,
      totalWeight: calculatedTotalWeight,
      isWeightValid: valid,
    };
  }, [notas]);

  const handleAddNotaField = () => {
    const newId = notas.length ? Math.max(...notas.map((n) => n.id)) + 1 : 1;
    setNotas([...notas, { id: newId, score: "", weight: "", description: `Evaluación ${newId}` }]);
  };

  const handleDeleteNotaField = (id) => {
    if (notas.length > 1) setNotas(notas.filter((n) => n.id !== id));
  };

  const handleFieldChange = (id, field, value) => {
    const newNotas = notas.map((n) => {
      if (n.id !== id) return n;

      if (field === "weight") {
        const numValue = Math.min(Math.max(0, parseFloat(value || 0)), 100);
        return { ...n, [field]: value === "" ? "" : numValue };
      }
      if (field === "score") {
        const numValue = Math.min(Math.max(0, parseFloat(value || 0)), 20);
        return { ...n, [field]: value === "" ? "" : numValue };
      }
      return { ...n, [field]: value };
    });
    setNotas(newNotas);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (currentUser?.tipo !== "profesor") {
      setMensaje("❌ No autorizado: este módulo es solo para profesores.");
      return;
    }

    if (!isWeightValid) {
      setMensaje("Error: La suma de los pesos porcentuales debe ser 100%.");
      return;
    }

    if (!semestreId) {
      setMensaje("❌ Selecciona un Trayecto.");
      return;
    }

    if (!inscripcionSeleccionada?.inscripcion_id) {
      setMensaje("❌ Selecciona una materia inscrita (y confirma la inscripción si aplica).");
      return;
    }

    setCargando(true);
    setMensaje("");

    const payload = {
      inscripcion_id: Number(inscripcionSeleccionada.inscripcion_id),
      evaluaciones: notas,
    };

    try {
      await api.post("/profesor-notas/guardar-calificaciones", payload);
      setMensaje(`✅ Notas guardadas. Nota Final: ${finalScore}`);
      setCedula("");
      setMateria("");
      setInscripcionSeleccionada(null);
      setNotas([{ id: 1, score: "", weight: 100, description: "Examen Final" }]);
    } catch (error) {
      const msg = error?.response?.data?.error || "No se pudo guardar";
      setMensaje(`❌ Error: ${msg}`);
    } finally {
      setCargando(false);
      setTimeout(() => setMensaje(""), 5000);
    }
  };

  const cargarNotasExistentes = async (inscripcionId) => {
    if (!inscripcionId) return;
    try {
      const { data } = await api.get("/profesor-notas/calificaciones", {
        params: { inscripcion_id: inscripcionId },
      });
      const evals = Array.isArray(data?.evaluaciones) ? data.evaluaciones : [];
      if (evals.length > 0) {
        // Normalizar para el estado local
        const mapped = evals.map((e, idx) => ({
          id: idx + 1,
          description: e.description,
          weight: e.weight,
          score: e.score,
        }));
        setNotas(mapped);
      } else {
        setNotas([{ id: 1, score: "", weight: 100, description: "Examen Final" }]);
      }
    } catch {
      // si falla, no rompemos el flujo
      setNotas([{ id: 1, score: "", weight: 100, description: "Examen Final" }]);
    }
  };

  const inputClass =
    "w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-[#003366] outline-none transition-all text-sm";

  // Construir opciones visibles con la nomenclatura solicitada
  const opcionesTrayecto = useMemo(() => {
    // Ordenar por numero y deduplicar por numero (en BD pueden existir semestres duplicados)
    const ordenados = [...semestres]
      .filter((s) => s && s.id && s.numero)
      .sort((a, b) => (a.numero || 0) - (b.numero || 0));

    const seen = new Set();
    const opts = [];
    for (const s of ordenados) {
      if (seen.has(s.numero)) continue;
      seen.add(s.numero);
      const label = labelPorNumero[s.numero] || s.nombre || `Semestre ${s.numero}`;
      opts.push({ key: `N${s.numero}`, label, semestreId: String(s.id) });
    }

    return opts;
  }, [semestres]);

  return (
    <section className="max-w-4xl mx-auto bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden my-8">
      <div className="bg-[#003366] p-6 text-center">
        <h2 className="text-2xl font-bold text-white uppercase tracking-wider">Carga de Notas (Profesor)</h2>
      </div>

      <div className="p-6 md:p-8">
        {mensaje && (
          <div
            className={`p-3 rounded-md mb-6 text-center font-bold border ${
              mensaje.includes("Error") || mensaje.includes("❌")
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-green-50 text-green-700 border-green-200"
            }`}
          >
            {mensaje}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-gray-50 rounded-lg border border-gray-100">
            <div className="flex flex-col">
              <label htmlFor="cedula" className="text-xs font-bold text-gray-700 mb-1 uppercase">
                Cédula Estudiante
              </label>
              <input
                type="text"
                id="cedula"
                placeholder="Ej: 12345678"
                value={cedula}
                className={inputClass}
                onChange={(e) => setCedula(e.target.value.replace(/\D/g, "").slice(0, 10))}
                maxLength="10"
                required
              />
            </div>

            <div className="flex flex-col">
              <label htmlFor="trayecto" className="text-xs font-bold text-gray-700 mb-1 uppercase">
                Trayecto
              </label>
              <select
                id="trayecto"
                value={trayectoKey}
                className={`${inputClass} bg-white`}
                onChange={(e) => {
                  const key = e.target.value;
                  setTrayectoKey(key);
                  setMateria("");
                  setInscripcionSeleccionada(null);

                  const opt = opcionesTrayecto.find((o) => o.key === key);
                  setSemestreId(opt ? opt.semestreId : "");
                }}
                required
              >
                <option value="">Seleccione...</option>
                {opcionesTrayecto.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label htmlFor="materia" className="text-xs font-bold text-gray-700 mb-1 uppercase">
                Materia
              </label>
              <select
                id="materia"
                value={materia}
                className={`${inputClass} bg-white`}
                onChange={async (e) => {
                  const v = e.target.value;
                  setMateria(v);
                  const selected = materiasDisponibles.find(
                    (m) => `${m.materia}||${m.seccion}||${m.inscripcion_id}` === v
                  );
                  setInscripcionSeleccionada(selected || null);
                  if (selected?.inscripcion_id) {
                    await cargarNotasExistentes(selected.inscripcion_id);
                  }
                }}
                disabled={!semestreId}
                required
              >
                <option value="">
                  {semestreId ? "Seleccione Materia" : "Primero Trayecto"}
                </option>

                {materiasConfirmadas.map((m) => (
                  <option key={m.inscripcion_id} value={`${m.materia}||${m.seccion}||${m.inscripcion_id}`}>
                    {m.materia} — Sec. {m.seccion} ({m.estado})
                  </option>
                ))}
              </select>

              {/* Si no hay materias aún, igual permite escribir */}
              {semestreId && materiasConfirmadas.length === 0 && (
                <input
                  className={`${inputClass} mt-2`}
                  placeholder="No hay materias confirmadas aún. Confirma inscripciones en el módulo correspondiente."
                  value={materia}
                  onChange={(e) => setMateria(e.target.value)}
                />
              )}
            </div>
          </div>

          {semestreId && cedula && materiasDisponibles.some((m) => m?.estado !== "aprobada") && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
              Hay inscripciones <b>pendientes por confirmar</b>. Ve a <b>Confirmar Inscripciones</b> para aprobarlas y luego podrás cargar notas.
            </div>
          )}

          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-100 p-3 border-b border-gray-200 flex justify-between items-center">
              <span className="font-bold text-gray-700 text-sm">EVALUACIONES Y PONDERACIÓN</span>
              <button
                type="button"
                onClick={handleAddNotaField}
                className="text-xs bg-[#003366] text-white px-3 py-1 rounded hover:bg-blue-800 transition"
              >
                + Agregar Evaluación
              </button>
            </div>

            <div className="p-4 bg-white">
              <div className="hidden md:grid grid-cols-12 gap-4 mb-2 text-xs font-bold text-gray-500 uppercase">
                <div className="col-span-5">Descripción</div>
                <div className="col-span-3">Peso (%)</div>
                <div className="col-span-3">Nota (0-20)</div>
                <div className="col-span-1 text-center">Borrar</div>
              </div>

              {notas.map((notaField) => (
                <div
                  key={notaField.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3 items-center pb-3 border-b border-gray-100 last:border-0 last:pb-0"
                >
                  <div className="col-span-5">
                    <label className="md:hidden text-xs font-bold text-gray-500">Descripción</label>
                    <input
                      type="text"
                      placeholder="Ej: Examen Final"
                      value={notaField.description}
                      className={inputClass}
                      onChange={(e) => handleFieldChange(notaField.id, "description", e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-span-3">
                    <label className="md:hidden text-xs font-bold text-gray-500">Peso %</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="%"
                        value={notaField.weight}
                        className={`${inputClass} pr-6 text-center`}
                        onChange={(e) => handleFieldChange(notaField.id, "weight", e.target.value)}
                        required
                      />
                      <span className="absolute right-3 top-2 text-gray-400 text-xs">%</span>
                    </div>
                  </div>

                  <div className="col-span-3">
                    <label className="md:hidden text-xs font-bold text-gray-500">Nota</label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      placeholder="0-20"
                      value={notaField.score}
                      className={`${inputClass} text-center font-bold ${
                        (parseFloat(notaField.score) || 0) >= 10 ? "text-green-700" : "text-red-700"
                      }`}
                      onChange={(e) => handleFieldChange(notaField.id, "score", e.target.value)}
                      required
                    />
                  </div>

                  <div className="col-span-1 text-center mt-4 md:mt-0">
                    {notas.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteNotaField(notaField.id)}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-full transition"
                        title="Eliminar"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-gray-50 p-4 border-t border-gray-200 flex flex-col md:flex-row justify-end items-center gap-4 text-sm">
              <div
                className={`flex items-center gap-2 ${
                  totalWeight === 100 ? "text-green-700" : "text-red-600 font-bold"
                }`}
              >
                <span>Total Peso:</span>
                <span className="text-lg">{totalWeight}%</span>
                {totalWeight !== 100 && (
                  <span className="text-xs bg-red-100 px-2 py-1 rounded">Debe sumar 100%</span>
                )}
              </div>
              <div className="h-6 w-px bg-gray-300 hidden md:block"></div>
              <div className="flex items-center gap-2 font-bold text-gray-800">
                <span>Nota Final Ponderada:</span>
                <span className="text-xl bg-white px-3 py-1 border rounded shadow-sm">
                  {isWeightValid ? finalScore : "--"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className={`w-full font-bold py-4 rounded-md shadow-lg transform active:scale-[0.98] transition-all uppercase tracking-widest ${
              !isWeightValid || cargando
                ? "bg-gray-400 cursor-not-allowed text-gray-200"
                : "bg-[#003366] hover:bg-blue-900 text-white"
            }`}
            disabled={!isWeightValid || cargando}
          >
            {cargando ? "Guardando Notas..." : "Guardar Notas"}
          </button>
        </form>
      </div>
    </section>
  );
}
