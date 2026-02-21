from flask import Blueprint, request, jsonify, Response
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.pdf_generator.constancy_generator import ConstancyPDFGenerator
from ..models.persona import Persona, TipoPersona
from ..models.inscripcion import Inscripcion
# from ..models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
from sqlalchemy import and_

constancy_bp = Blueprint('constancy', __name__)


@constancy_bp.route('/generate', methods=['POST'])
@jwt_required()
def generate_constancy():
    """
    Genera una constancia de estudios para el estudiante autenticado
    """
    try:
        persona_id = get_jwt_identity()

        # Obtener estudiante
        estudiante = Persona.query.filter_by(
            id=int(persona_id),
            tipo=TipoPersona.estudiante,
            activo=True
        ).first()

        if not estudiante:
            return jsonify({'error': 'Estudiante no encontrado'}), 404

        # Use current year for periodo (no table needed)
        from datetime import datetime
        current_year = datetime.now().year
        periodo_nombre = f"{current_year}-I"  # Default to first period
        
        # TODO: Get these from student's data
        carrera = estudiante.carrera.nombre if estudiante.carrera else "PNF Informática"
        seccion = "A"  # Could be derived from student's current inscriptions
        turno = "Mañana"
        nucleo = "Caracas"

        # Prepare data for PDF
        data = {
            'nombre': estudiante.primer_nombre + (f" {estudiante.segundo_nombre}" if estudiante.segundo_nombre else ""),
            'apellido': estudiante.primer_apellido + (f" {estudiante.segundo_apellido}" if estudiante.segundo_apellido else ""),
            'cedula': estudiante.numero_identificacion,
            'nucleo': nucleo,
            'periodo': periodo_nombre,
            'carrera': carrera,
            'seccion': seccion,
            'turno': turno
        }

        # Generar el PDF
        pdf_generator = ConstancyPDFGenerator()
        pdf_buffer = pdf_generator.generate_pdf(data)

        # Devolver el PDF como respuesta
        return Response(
            pdf_buffer.getvalue(),
            mimetype='application/pdf',
            headers={
                'Content-Disposition': 'inline; filename=constancia.pdf',
                'Content-Type': 'application/pdf'
            }
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@constancy_bp.route('/generate-custom', methods=['POST'])
@jwt_required()
def generate_custom_constancy():
    """
    Genera una constancia de estudios con datos personalizados (para administrativos)
    Body: {
        "nombre": "...",
        "apellido": "...",
        "cedula": "...",
        "nucleo": "...",
        "periodo": "...",
        "carrera": "...",
        "seccion": "...",
        "turno": "..."
    }
    """
    try:
        # Obtener datos del formulario
        data = request.json
        required_fields = ['nombre', 'apellido', 'cedula', 'nucleo', 'periodo', 'carrera', 'seccion', 'turno']

        # Verificar que todos los campos requeridos estén presentes
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'El campo {field} es obligatorio'}), 400

        # Generar el PDF
        pdf_generator = ConstancyPDFGenerator()
        pdf_buffer = pdf_generator.generate_pdf(data)

        # Devolver el PDF como respuesta
        return Response(
            pdf_buffer.getvalue(),
            mimetype='application/pdf',
            headers={
                'Content-Disposition': 'inline; filename=constancia.pdf',
                'Content-Type': 'application/pdf'
            }
        )

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500
