from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..services.auth.auth_service import AuthService

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/login', methods=['POST'])
def login():
    """
    Endpoint para autenticación de usuarios
    Body: {
        "numero_identificacion": "12345678",
        "password": "contraseña"
    }
    """
    data = request.get_json()

    if not data or not data.get('numero_identificacion') or not data.get('password'):
        return jsonify({"error": "Número de identificación y contraseña son requeridos"}), 400

    result = AuthService.login(data.get('numero_identificacion'), data.get('password'))

    if not result:
        return jsonify({"error": "Credenciales incorrectas"}), 401

    return jsonify(result), 200


@auth_bp.route('/perfil', methods=['GET'])
@jwt_required()
def get_profile():
    """
    Endpoint para obtener el perfil del usuario autenticado
    Requiere token JWT
    """
    # El identity ahora es el ID de la persona
    persona_id = get_jwt_identity()

    persona_data = AuthService.get_persona_by_id(int(persona_id))

    if not persona_data:
        return jsonify({"error": "Persona no encontrada"}), 404

    return jsonify(persona_data), 200


@auth_bp.route('/estudiante', methods=['GET'])
@jwt_required()
def get_student_profile():
    """
    Endpoint para obtener datos específicos de estudiante
    Requiere token JWT y que el usuario sea estudiante
    """
    persona_id = get_jwt_identity()

    student_data = AuthService.get_student_data(int(persona_id))

    if not student_data:
        return jsonify({"error": "Estudiante no encontrado o usuario no es estudiante"}), 404

    return jsonify(student_data), 200


@auth_bp.route('/complete-profile', methods=['GET'])
@jwt_required()
def get_complete_profile():
    """
    Endpoint consolidado que devuelve datos del usuario (estudiante o profesor)
    en una sola llamada.

    Estudiante: incluye métricas (créditos, índice, semestre estimado, etc.)
    Profesor: devuelve el perfil base (persona con relaciones).
    """
    from datetime import datetime

    persona_id = int(get_jwt_identity())

    # Perfil base (sirve para profesor y estudiante)
    persona_data = AuthService.get_persona_by_id(persona_id)
    if not persona_data:
        return jsonify({"error": "Persona no encontrada"}), 404

    tipo = persona_data.get('tipo')

    # Si es estudiante, armamos el perfil extendido
    if tipo == 'estudiante':
        profile = AuthService.get_student_data(persona_id)
        if not profile:
            return jsonify({"error": "Datos de estudiante no encontrados"}), 404
    else:
        # Profesor (o cualquier otro tipo): usamos el perfil base
        profile = persona_data

    response = {
        "user": {
            "id": persona_id,
            "tipo": tipo
        },
        "profile": profile,
        "timestamp": datetime.now().isoformat()
    }

    return jsonify(response), 200
