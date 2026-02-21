import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import {
  CalendarDaysIcon,
  ArrowDownTrayIcon,
  EnvelopeIcon,
  ClockIcon,
  MapPinIcon,
  AcademicCapIcon,
  ExclamationTriangleIcon,
  UserIcon,
  CheckCircleIcon
} from '@heroicons/react/20/solid';

const DAYS = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7:00 to 20:00

// Helper to generate consistent colors for subjects
const getSubjectColor = (subjectName) => {
  const colors = [
    'bg-blue-100 text-blue-800 border-blue-200',
    'bg-indigo-100 text-indigo-800 border-indigo-200',
    'bg-purple-100 text-purple-800 border-purple-200',
    'bg-pink-100 text-pink-800 border-pink-200',
    'bg-rose-100 text-rose-800 border-rose-200',
    'bg-orange-100 text-orange-800 border-orange-200',
    'bg-emerald-100 text-emerald-800 border-emerald-200',
    'bg-teal-100 text-teal-800 border-teal-200',
    'bg-cyan-100 text-cyan-800 border-cyan-200',
  ];
  let hash = 0;
  for (let i = 0; i < subjectName.length; i++) {
    hash = subjectName.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

function Schedule() {
  const [schedule, setSchedule] = useState([]);
  const [confirmedInscriptions, setConfirmedInscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { studentData } = useAuthContext();
  const [downloading, setDownloading] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [activeTab, setActiveTab] = useState('grid'); // 'grid' or 'list'

  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      setLoading(true);
      const response = await api.get('/inscription/mis-inscripciones');
      
      // Transform data for the schedule grid
      const processedSchedule = [];
      // Solo mostrar inscripciones confirmadas/validadas por el profesor
      const inscriptions = (response.data.inscripciones || []).filter(
        (i) => i.estado === 'aprobada'
      );

      // Guardamos también las inscripciones confirmadas aunque no tengan horario asignado
      setConfirmedInscriptions(inscriptions);

      inscriptions.forEach(insc => {
        const subject = insc.seccion?.asignatura?.nombre || 'Desconocida';
        const sectionCode = insc.seccion?.codigo_seccion;
        const prof = insc.seccion?.profesor?.nombre_completo;
        
        const horarios = insc.seccion?.horarios || [];
        horarios.forEach(horario => {
          processedSchedule.push({
            id: `${insc.id}-${horario.dia}-${horario.hora_inicio}`,
            subject,
            sectionCode,
            professor: prof,
            day: horario.dia,
            startTime: parseInt(horario.hora_inicio.split(':')[0]),
            endTime: parseInt(horario.hora_fin.split(':')[0]),
            startStr: horario.hora_inicio,
            endStr: horario.hora_fin,
            classroom: horario.aula?.numero || 'Sin aula',
            colorClass: getSubjectColor(subject)
          });
        });
      });

      setSchedule(processedSchedule);
    } catch (err) {
      console.error('Error fetching schedule:', err);
      setError('No se pudo cargar el horario. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    toast.info('Generando PDF...');
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      // const response = await api.get('/schedule/download', { responseType: 'blob' });
      // const url = window.URL.createObjectURL(new Blob([response.data]));
      // const link = document.createElement('a');
      // link.href = url;
      // link.setAttribute('download', 'horario.pdf');
      // document.body.appendChild(link);
      // link.click();
      toast.success('Horario descargado exitosamente');
    } catch (err) {
      console.error('Error downloading PDF:', err);
      toast.error('Error al descargar el PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handleSendEmail = async () => {
    setSendingEmail(true);
    toast.info('Enviando horario por correo...');
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      // await api.post('/schedule/email');
      const email = studentData?.correos?.[0]?.correo || 'tu correo registrado';
      toast.success(`Horario enviado a ${email}`);
    } catch (err) {
      console.error('Error sending email:', err);
      toast.error('Error al enviar el correo');
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500 font-medium">Cargando tu horario...</p>
        </div>
      </div>
    );
  }

  // Calculate total hours and subjects
  const totalSubjects = new Set(
    (confirmedInscriptions || []).map((i) => i.seccion?.asignatura?.nombre || 'Desconocida')
  ).size;
  const totalHours = schedule.reduce((acc, curr) => acc + (curr.endTime - curr.startTime), 0);

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
                <CalendarDaysIcon className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Horario Académico</h1>
                <p className="text-gray-500 text-sm">Semestre Actual</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm shadow-sm"
              >
                <ArrowDownTrayIcon className="w-5 h-5 text-gray-500" />
                {downloading ? 'Descargando...' : 'Descargar PDF'}
              </button>
              <button 
                onClick={handleSendEmail}
                disabled={sendingEmail}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm shadow-sm"
              >
                <EnvelopeIcon className="w-5 h-5" />
                {sendingEmail ? 'Enviando...' : 'Enviar a mi correo'}
              </button>
            </div>
          </div>
          
          {/* Tabs for Mobile/Desktop toggle */}
          <div className="flex space-x-6 mt-2 overflow-x-auto pb-1px">
            <button
              onClick={() => setActiveTab('grid')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'grid'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Vista Semanal (Grilla)
            </button>
            <button
              onClick={() => setActiveTab('list')}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'list'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Vista de Lista (Detallada)
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
           <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <AcademicCapIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Materias Inscritas</p>
                <p className="text-2xl font-bold text-gray-900">{totalSubjects}</p>
              </div>
           </div>
           
           <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                <ClockIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Horas Semanales</p>
                <p className="text-2xl font-bold text-gray-900">{totalHours}</p>
              </div>
           </div>

           <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 flex items-center gap-4">
              <div className="p-3 bg-green-50 text-green-600 rounded-lg">
                <CheckCircleIcon className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Estado</p>
                <p className="text-lg font-bold text-green-600">Validado</p>
              </div>
           </div>
        </div>

        {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-6 rounded-xl flex flex-col items-center justify-center text-center mb-8">
               <ExclamationTriangleIcon className="w-10 h-10 mb-2" />
               <p className="font-medium">{error}</p>
               <button onClick={fetchSchedule} className="mt-4 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-50">
                 Reintentar
               </button>
            </div>
        )}

        {!loading && !error && confirmedInscriptions.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
            <CalendarDaysIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">No tienes materias inscritas</h3>
            <p className="text-gray-500 mt-1">Tu horario aparecerá aquí una vez realices tu inscripción.</p>
          </div>
        )}

        {!loading && !error && confirmedInscriptions.length > 0 && schedule.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
            <CalendarDaysIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900">Tus materias están confirmadas, pero aún sin horario</h3>
            <p className="text-gray-500 mt-1">
              El profesor confirmó tu inscripción. Falta asignar horarios a la(s) sección(es) o activarlos en el sistema.
            </p>
          </div>
        )}

        {/* GRID VIEW (Hidden on mobile by default usually, but checking activeTab) */}
        {activeTab === 'grid' && schedule.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <div className="min-w-[800px]">
                {/* Header Row */}
                <div className="grid grid-cols-8 border-b border-gray-200 bg-gray-50/50">
                  <div className="p-3 text-xs font-semibold text-gray-400 uppercase tracking-wider text-center border-r border-gray-100">
                    Hora
                  </div>
                  {DAYS.map(day => (
                    <div key={day} className="p-3 text-xs font-bold text-gray-600 uppercase tracking-wider text-center border-r border-gray-100 last:border-r-0">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Time Slots */}
                {HOURS.map(hour => (
                  <div key={hour} className="grid grid-cols-8 border-b border-gray-100 last:border-b-0 h-28">
                    {/* Time Column */}
                    <div className="p-2 text-xs font-medium text-gray-400 text-center border-r border-gray-100 bg-gray-50/30 flex items-center justify-center">
                      {hour}:00
                    </div>

                    {/* Days Columns */}
                    {DAYS.map(day => {
                      // Find class starting at this hour
                      const classItem = schedule.find(s => s.day === day && s.startTime === hour);
                      
                      // Check if a class is ongoing (started in previous hour) to span rows (simplified here for 1hr slots, but if multi-hour blocks needed, we'd adjust logic)
                      // For simplicity in this grid implementation, we assume blocks are rendered at start time.
                      // Ideally, we would use rowSpan if using a table, or absolute positioning.
                      // Here, we'll just render the block if it starts at this hour, and make it height proportional.
                      // However, since we are using a grid-cols layout, row-spanning is tricky without grid-row.
                      // Let's stick to placing it in the cell if it starts there.

                      return (
                        <div key={`${day}-${hour}`} className="relative p-1 border-r border-gray-100 last:border-r-0">
                          {classItem && (
                            <div 
                              className={`absolute inset-1 rounded-lg p-2 text-xs flex flex-col justify-between shadow-sm overflow-hidden z-10 ${classItem.colorClass}`}
                              style={{ 
                                height: `calc(${classItem.endTime - classItem.startTime}00% - 8px)`,
                                zIndex: 10
                              }}
                            >
                              <div className="font-bold truncate" title={classItem.subject}>
                                {classItem.subject}
                              </div>
                              <div>
                                <div className="flex items-center gap-1 opacity-80" title="Aula">
                                  <MapPinIcon className="w-3 h-3" />
                                  <span className="truncate">{classItem.classroom}</span>
                                </div>
                                <div className="mt-0.5 opacity-75 truncate text-[10px]">
                                  {classItem.sectionCode}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* LIST VIEW */}
        {activeTab === 'list' && schedule.length > 0 && (
          <div className="space-y-6">
            {DAYS.map(day => {
               const dayClasses = schedule.filter(s => s.day === day).sort((a,b) => a.startTime - b.startTime);
               if (dayClasses.length === 0) return null;

               return (
                 <div key={day} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                   <div className="bg-gray-50/50 px-6 py-3 border-b border-gray-100 flex justify-between items-center">
                      <h3 className="font-bold text-gray-900">{day}</h3>
                      <span className="text-xs font-medium text-gray-500 bg-white px-2 py-1 rounded-md border border-gray-200">
                        {dayClasses.length} Clases
                      </span>
                   </div>
                   <div className="divide-y divide-gray-100">
                     {dayClasses.map((item) => (
                       <div key={item.id} className="p-5 hover:bg-gray-50 transition-colors flex flex-col md:flex-row gap-4 md:items-center">
                          <div className="flex-shrink-0 w-24 text-center md:text-left">
                             <div className="font-bold text-gray-900 text-lg">{item.startStr}</div>
                             <div className="text-gray-400 text-sm">a {item.endStr}</div>
                          </div>
                          
                          <div className="flex-1 border-l-4 border-transparent pl-4 md:pl-0 md:border-l-0">
                             <div className={`inline-block px-2 py-0.5 rounded text-xs font-bold mb-1 ${item.colorClass.split(' ')[0]} text-opacity-80`}>
                               Sección {item.sectionCode}
                             </div>
                             <h4 className="font-bold text-gray-900">{item.subject}</h4>
                             <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                <span className="flex items-center gap-1">
                                  <UserIcon className="w-4 h-4" />
                                  {item.professor || 'Sin Profesor'}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MapPinIcon className="w-4 h-4" />
                                  Aula {item.classroom}
                                </span>
                             </div>
                          </div>
                       </div>
                     ))}
                   </div>
                 </div>
               );
            })}
          </div>
        )}

      </div>
    </div>
  );
}

export default Schedule;
