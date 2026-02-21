from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.inscription.inscription_service import InscriptionService

inscription_bp = Blueprint('inscription', __name__)


@inscription_bp.route('/secciones-disponibles', methods=['GET'])
@jwt_required()
def get_secciones_disponibles():
    """
    Obtiene las secciones disponibles para el estudiante autenticado en el periodo actual
    """
    persona_id = get_jwt_identity()
    result, status = InscriptionService.get_materias_disponibles(int(persona_id))
    return jsonify(result), status


@inscription_bp.route('/inscribir', methods=['POST'])
@jwt_required()
def inscribir_secciones():
    """
    Inscribe al estudiante en las secciones seleccionadas
    Body: {
        "secciones_ids": [1, 2, 3, 4]
    }
    """
    persona_id = get_jwt_identity()
    data = request.get_json()

    if not data or not data.get('secciones_ids'):
        return jsonify({"error": "Debe proporcionar IDs de secciones"}), 400

    secciones_ids = data.get('secciones_ids')

    if not isinstance(secciones_ids, list) or len(secciones_ids) == 0:
        return jsonify({"error": "secciones_ids debe ser una lista no vacía"}), 400

    # Validar máximo de secciones (opcional, ajusta según necesites)
    if len(secciones_ids) > 10:
        return jsonify({"error": "No puedes inscribir más de 10 secciones"}), 400

    result, status = InscriptionService.inscribir_materias(int(persona_id), secciones_ids)
    return jsonify(result), status


@inscription_bp.route('/mis-inscripciones', methods=['GET'])
@jwt_required()
def get_mis_inscripciones():
    """
    Obtiene todas las inscripciones activas del estudiante en el periodo actual
    """
    persona_id = get_jwt_identity()
    result, status = InscriptionService.get_mis_inscripciones(int(persona_id))
    return jsonify(result), status


@inscription_bp.route('/retirar/<int:seccion_id>', methods=['DELETE'])
@jwt_required()
def retirar_seccion(seccion_id):
    """
    Retira al estudiante de una sección específica
    """
    persona_id = get_jwt_identity()
    result, status = InscriptionService.retirar_materia(int(persona_id), seccion_id)
    return jsonify(result), status


# Route removed - periodos_academicos table no longer exists
# @inscription_bp.route('/periodo-actual', methods=['GET'])
# def get_periodo_actual(): ...
