from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models.persona import db, Persona
from ..models.inscripcion import Inscripcion, EstadoInscripcion
from ..models.seccion import Seccion
from ..models.evaluacion import Evaluacion, Calificacion
# from ..models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
from sqlalchemy import and_

calificaciones_bp = Blueprint('calificaciones', __name__)


@calificaciones_bp.route('', methods=['GET'])
@jwt_required()
def get_calificaciones():
    """
    Obtiene las calificaciones del estudiante autenticado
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
        
        calificaciones_data = []
        total_nota = 0
        total_materias = 0
        
        for inscripcion in inscripciones:
            seccion = inscripcion.seccion
            asignatura = seccion.asignatura if seccion else None
            
            # Obtener todas las evaluaciones y calificaciones de esta inscripción
            calificaciones = Calificacion.query.filter_by(
                inscripcion_id=inscripcion.id
            ).all()
            
            notas_parciales = []
            nota_final = 0
            
            for calif in calificaciones:
                if calif.evaluacion:
                    nota_parcial = {
                        'nombre': calif.evaluacion.nombre,
                        'nota': float(calif.nota) if calif.nota else 0,
                        'valor': 100,
                        'nota_maxima': 20
                    }
                    notas_parciales.append(nota_parcial)
                    
                    if calif.nota:
                        nota_final += float(calif.nota)
            
            materia_data = {
                'nombre': asignatura.nombre if asignatura else 'Sin nombre',
                'codigo': asignatura.codigo if asignatura else 'N/A',
                'seccion': seccion.codigo_seccion if seccion else 'N/A',
                'nota_final': nota_final if nota_final > 0 else None,
                'notas_parciales': notas_parciales,
                'estado': inscripcion.estado.value,
                'profesor': seccion.profesor.nombre_completo if seccion and seccion.profesor else None
            }
            
            calificaciones_data.append(materia_data)
            
            if nota_final > 0:
                total_nota += nota_final
                total_materias += 1
        
        promedio = total_nota / total_materias if total_materias > 0 else 0
        
        return jsonify({
            "calificaciones": calificaciones_data,
            "promedio": promedio
        }), 200
        
    except Exception as e:
        print(f"Error en get_calificaciones: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "calificaciones": [],
            "promedio": 0,
            "error": str(e)
        }), 500
