from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models.persona import db, Persona
from ..models.inscripcion import Inscripcion, EstadoInscripcion
from ..models.seccion import Seccion
# from ..models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
from sqlalchemy import and_

materias_bp = Blueprint('materias', __name__)


@materias_bp.route('', methods=['GET'])
@jwt_required()
def get_materias():
    """
    Obtiene las materias inscritas del estudiante autenticado
    """
    try:
        persona_id = get_jwt_identity()
        
        # Get all active inscriptions for the student
        inscripciones = Inscripcion.query.filter(
            and_(
                Inscripcion.estudiante_id == int(persona_id),
                Inscripcion.activo == True
            )
        ).all()
        
        materias_data = []
        
        for inscripcion in inscripciones:
            seccion = inscripcion.seccion
            asignatura = seccion.asignatura if seccion else None
            
            # Obtener horarios de la sección
            horarios_str = ""
            if seccion and seccion.horarios:
                horarios_list = []
                for horario in seccion.horarios:
                    if horario.activo:
                        dia = horario.dia.value if horario.dia else "N/A"
                        hora_i = horario.hora_inicio.strftime('%H:%M') if horario.hora_inicio else "N/A"
                        hora_f = horario.hora_fin.strftime('%H:%M') if horario.hora_fin else "N/A"
                        horarios_list.append(f"{dia} {hora_i}-{hora_f}")
                horarios_str = ", ".join(horarios_list) if horarios_list else "Por confirmar"
            
            materia_data = {
                'nombre': asignatura.nombre if asignatura else 'Sin nombre',
                'codigo': asignatura.codigo if asignatura else 'N/A',
                'seccion': seccion.codigo_seccion if seccion else 'N/A',
                'profesor': seccion.profesor.nombre_completo if seccion and seccion.profesor else 'Por asignar',
                'horario': horarios_str if horarios_str else 'Por confirmar',
                'creditos': asignatura.creditos if asignatura else None,
                'aprobada': inscripcion.estado == EstadoInscripcion.aprobada,
                'estado': inscripcion.estado.value
            }
            
            materias_data.append(materia_data)
        
        return jsonify({
            "materias": materias_data,
            "total": len(materias_data)
        }), 200
        
    except Exception as e:
        print(f"Error en get_materias: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "materias": [],
            "error": str(e)
        }), 500
