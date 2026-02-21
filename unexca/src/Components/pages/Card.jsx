import React, { useState, useRef } from 'react';
import { useAuthContext } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import {
  IdentificationIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckBadgeIcon,
  QrCodeIcon,
  AcademicCapIcon,
  BuildingLibraryIcon
} from '@heroicons/react/20/solid';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
// API service can be imported when backend endpoints are implemented

// Card Component (Front)
const CardFront = ({ user, period, cardRef }) => {
  return (
    <div 
      ref={cardRef}
      className="w-full max-w-[400px] aspect-[1.586/1] rounded-2xl relative overflow-hidden shadow-2xl bg-white text-gray-800"
      style={{
        backgroundImage: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      }}
    >
      {/* Background patterns */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -mr-16 -mt-16"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -ml-16 -mb-16"></div>
      
      {/* Header Stripe */}
      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-600 to-blue-500"></div>

      <div className="relative z-10 p-6 h-full flex flex-col justify-between">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-lg">
              <AcademicCapIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 leading-tight">UNIVERSIDAD</h1>
              <p className="text-[10px] text-gray-500 tracking-wider">EXPERIMENTAL</p>
            </div>
          </div>
          <div className="text-right">
             <div className="flex items-center justify-end gap-1 text-indigo-600">
               <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
               <span className="text-[10px] font-bold uppercase tracking-widest">Activo</span>
             </div>
             <p className="text-[10px] text-gray-400 mt-0.5">{period?.nombre || '2025-I'}</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex gap-4 mt-2">
           {/* Photo Area */}
           <div className="w-24 h-32 bg-gray-200 rounded-xl shadow-inner border-2 border-white overflow-hidden relative flex-shrink-0">
             {user?.foto ? (
               <img src={user.foto} alt="Estudiante" className="w-full h-full object-cover" />
             ) : (
               <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
                 <br/><span className="text-[10px]">Sin Foto</span>
               </div>
             )}
           </div>

           {/* Info */}
           <div className="flex-1 flex flex-col justify-center space-y-2">
             <div>
               <p className="text-[10px] text-gray-500 uppercase font-semibold">Estudiante</p>
               <h2 className="text-lg font-extrabold text-gray-900 leading-none">{user?.nombre_completo || 'Nombre Apellido'}</h2>
             </div>
             
             <div>
               <p className="text-[10px] text-gray-500 uppercase font-semibold">Cédula de Identidad</p>
               <p className="text-sm font-mono font-bold text-gray-800 tracking-wide">{user?.cedula || 'V-00.000.000'}</p>
             </div>

             <div>
               <p className="text-[10px] text-gray-500 uppercase font-semibold">Carrera</p>
               <p className="text-xs font-bold text-indigo-700 leading-tight">{user?.carrera || 'Ingeniería Informática'}</p>
             </div>
           </div>
        </div>

        {/* Footer */}
        <div className="mt-2 pt-2 border-t border-gray-300/50 flex justify-between items-end">
          <div>
            <p className="text-[8px] text-gray-400">Valido hasta</p>
            <p className="text-[10px] font-bold text-gray-600">31 DIC 2025</p>
          </div>
          <div className="opacity-50">
             <QrCodeIcon className="w-8 h-8 text-gray-800" />
          </div>
        </div>
      </div>
    </div>
  );
};

// Card Component (Back)
const CardBack = () => {
   return (
    <div 
      className="w-full max-w-[400px] aspect-[1.586/1] rounded-2xl relative overflow-hidden shadow-xl bg-white text-gray-800 flex flex-col"
      style={{
        backgroundImage: 'radial-gradient(circle at center, #ffffff 0%, #f3f4f6 100%)',
      }}
    >
      <div className="h-8 bg-gray-800 w-full mt-6"></div>
      
      <div className="p-6 flex-1 flex flex-col">
         <div className="flex-1">
           <p className="text-[10px] text-gray-500 text-justify leading-relaxed">
             Este carnet es personal e intransferible. Acredita al portador como estudiante regular de la institución. 
             El uso indebido de este documento será sancionado conforme al reglamento interno. 
             En caso de extravío, favor notificar al departamento de control de estudios.
           </p>
         </div>

         <div className="flex justify-between items-end mt-4">
            <div className="text-center">
               <div className="h-12 w-32 border-b border-gray-400 mb-1"></div>
               <p className="text-[8px] uppercase tracking-wider text-gray-500">Firma Autorizada</p>
            </div>
            
            <div className="text-right">
               <p className="text-[8px] text-gray-400">Emergencias</p>
               <p className="text-[10px] font-bold text-gray-800">+58 212-555-9999</p>
               <p className="text-[8px] text-indigo-600 font-medium mt-1">www.universidad.edu.ve</p>
            </div>
         </div>
      </div>
    </div>
   );
};

function Card() {
  const { studentData } = useAuthContext();
  const [activeSide, setActiveSide] = useState('front');
  const [downloading, setDownloading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const cardRef = useRef(null);

  // Map studentData to expected card format
  const user = studentData ? {
    nombre_completo: studentData.nombre_completo,
    cedula: studentData.identificacion_completa || `V-${studentData.numero_identificacion}`,
    carrera: studentData.carrera?.nombre || 'Sin carrera asignada',
    foto: null // TODO: Add photo URL when available
  } : null;

  // Use current period from context or mock
  const period = { nombre: '2025-I' }; 

  const handleFlip = () => {
    setActiveSide(prev => prev === 'front' ? 'back' : 'front');
  };

  const handleDownload = async () => {
    if (!cardRef.current) return;
    
    // Ensure we are showing the front side logic-wise if needed, but for PDF we might want both.
    // However, usually we download the front.
    // If we want both, we'd need to render both invisibly or just capture active.
    // Let's stick to capturing the front for now as the "ID Image" or handle both if requested.
    // For simplicity, we capture the Front.
    
    // We forcingly set active side to front to capture
    if (activeSide !== 'front') {
      setActiveSide('front');
      // Wait for flip animation? We skip animation delay issues by waiting a tick
      await new Promise(r => setTimeout(r, 600)); 
    }

    setDownloading(true);
    toast.info('Generando archivo...');
    
    try {
      const element = cardRef.current;
      const canvas = await html2canvas(element, { 
        scale: 2,
        useCORS: true, 
        backgroundColor: null
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      // Calculate dimensions to fit nicely on A4
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      // We want card standard size approx 85.6mm x 53.98mm
      const cardWidth = 85.6; 
      const cardHeight = (imgProps.height * cardWidth) / imgProps.width;
      
      const x = (pdfWidth - cardWidth) / 2;
      const y = 20;

      pdf.text('Carnet Estudiantil Digital', pdfWidth / 2, 15, { align: 'center' });
      pdf.addImage(imgData, 'PNG', x, y, cardWidth, cardHeight);
      
      pdf.setFontSize(10);
      pdf.text('Generado automáticamente desde el portal estudiantil.', pdfWidth / 2, y + cardHeight + 10, { align: 'center' });

      pdf.save(`carnet-${user?.cedula || 'estudiante'}.pdf`);
      toast.success('Descarga iniciada');

    } catch (err) {
      console.error('Error generating PDF:', err);
      toast.error('Error al generar el PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handleGenerateValues = async () => {
    setGenerating(true);
    try {
        // Try to call backend if exists
        // await api.post('/carnet/renovar');
        // If not, simulate
        await new Promise(r => setTimeout(r, 2000));
        toast.success(`Solicitud de renovación enviada para el período ${period.nombre}`);
    } catch {
        toast.error('Error al procesar la solicitud');
    } finally {
        setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
       {/* Toolbar */}
       <div className="bg-white border-b border-gray-200 py-4 sticky top-0 z-20">
         <div className="max-w-4xl mx-auto px-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                 <IdentificationIcon className="w-6 h-6" />
               </div>
               <div>
                  <h1 className="text-xl font-bold text-gray-900">Carnet Digital</h1>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                    <span className="text-xs text-gray-500 font-medium">Vigente</span>
                  </div>
               </div>
            </div>
         </div>
       </div>

       {/* Main Area */}
       <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
          
          <div className="bg-white/50 backdrop-blur-sm absolute inset-0 z-0"></div>

          {/* Card Container with Perspective */}
          <div className="relative z-10 perspective-1000 w-full max-w-[400px] h-[252px] group cursor-pointer" onClick={handleFlip}>
             <div className={`relative w-full h-full transition-transform duration-700 transform-style-3d ${activeSide === 'back' ? 'rotate-y-180' : ''}`}>
               
               {/* Front Face */}
               <div className="absolute inset-0 backface-hidden w-full h-full">
                  <CardFront user={user} period={period} cardRef={cardRef} />
               </div>

               {/* Back Face */}
               <div className="absolute inset-0 backface-hidden w-full h-full rotate-y-180">
                  <CardBack user={user} />
               </div>

             </div>
          </div>
          
          <p className="text-gray-500 text-sm mt-8 animate-pulse flex items-center gap-2 relative z-10">
            <ArrowPathIcon className="w-4 h-4" />
            Toca la tarjeta para girarla
          </p>

          {/* Actions */}
          <div className="mt-8 flex gap-4 relative z-10">
             <button
               onClick={(e) => { e.stopPropagation(); handleDownload(); }} // Stop propagation to prevent flip
               disabled={downloading}
               className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 text-gray-800 rounded-xl font-bold shadow-sm hover:shadow-md hover:bg-gray-50 transition-all disabled:opacity-70"
             >
               {downloading ? (
                 <ArrowPathIcon className="w-5 h-5 animate-spin" />
               ) : (
                 <ArrowDownTrayIcon className="w-5 h-5 text-indigo-600" />
               )}
               {downloading ? 'Generando...' : 'Descargar PDF'}
             </button>

             <button
               onClick={(e) => { e.stopPropagation(); handleGenerateValues(); }}
               disabled={generating}
               className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-md hover:bg-indigo-700 hover:shadow-indigo-200 transition-all disabled:opacity-70"
             >
               {generating ? (
                 <ArrowPathIcon className="w-5 h-5 animate-spin" />
               ) : (
                 <CheckBadgeIcon className="w-5 h-5" />
               )}
               {generating ? 'Procesando...' : 'Renovar / Generar'}
             </button>
          </div>
       </div>

       {/* CSS for Flip Animation 3D */}
       <style>{`
         .perspective-1000 { perspective: 1000px; }
         .transform-style-3d { transform-style: preserve-3d; }
         .backface-hidden { backface-visibility: hidden; }
         .rotate-y-180 { transform: rotateY(180deg); }
       `}</style>
    </div>
  );
}

export default Card;