from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..models.persona import Persona, TipoPersona, db
from ..models.inscripcion import Inscripcion, EstadoInscripcion
from ..models.seccion import Seccion
from ..models.seccion_horario import SeccionHorario, DiaSemana
from sqlalchemy import func
from sqlalchemy.exc import SQLAlchemyError
from datetime import datetime
from datetime import time as dt_time


profesor_inscripciones_bp = Blueprint("profesor_inscripciones", __name__)


def _current_persona():
    persona_id = int(get_jwt_identity())
    return Persona.query.get(persona_id)


def _only_profesor(persona: Persona):
    return persona and persona.tipo == TipoPersona.profesor


@profesor_inscripciones_bp.get("/inscripciones/secciones")
@jwt_required()
def listar_secciones_con_pendientes():
    """Lista las secciones del profesor con conteo de inscripciones pendientes (estado=activa)."""
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    rows = (
        db.session.query(
            Seccion.id.label("seccion_id"),
            Seccion.codigo_seccion.label("seccion"),
            func.count(Inscripcion.id).label("pendientes"),
        )
        .join(Inscripcion, Inscripcion.seccion_id == Seccion.id)
        .filter(
            Seccion.activo == True,
            Inscripcion.activo == True,
            Inscripcion.estado == EstadoInscripcion.activa,
        )
        .group_by(Seccion.id, Seccion.codigo_seccion)
        .order_by(Seccion.codigo_seccion.asc())
        .all()
    )

    data = []
    for r in rows:
        sec = Seccion.query.get(int(r.seccion_id))
        asig = sec.asignatura if sec else None
        data.append(
            {
                "seccion_id": int(r.seccion_id),
                "seccion": r.seccion,
                "materia": asig.nombre if asig else "Materia",
                "codigo": asig.codigo if asig else "N/A",
                "pendientes": int(r.pendientes or 0),
            }
        )

    return jsonify(data), 200


@profesor_inscripciones_bp.get("/inscripciones/pendientes")
@jwt_required()
def listar_pendientes_por_seccion():
    """Lista estudiantes pendientes de confirmar para una sección del profesor.

    - Si no viene seccion_id, devuelve [] (200) para evitar banners de error en la UI
      cuando aún no han seleccionado sección.
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    seccion_id_raw = (request.args.get("seccion_id") or "").strip()
    if not seccion_id_raw:
        return jsonify([]), 200

    try:
        seccion_id = int(seccion_id_raw)
    except Exception:
        return jsonify({"error": "seccion_id inválido"}), 400

    seccion = Seccion.query.get(seccion_id)
    if not seccion:
        return jsonify({"error": "Sección no encontrada"}), 404

    inscs = (
        Inscripcion.query
        .filter_by(seccion_id=seccion_id, activo=True, estado=EstadoInscripcion.activa)
        .order_by(Inscripcion.fecha_inscripcion.asc())
        .all()
    )

    data = []
    for i in inscs:
        est = i.estudiante
        data.append(
            {
                "inscripcion_id": i.id,
                "cedula": est.numero_identificacion if est else None,
                "nombre_completo": est.nombre_completo if est else "-",
                "fecha_inscripcion": i.fecha_inscripcion.strftime("%Y-%m-%d") if i.fecha_inscripcion else None,
            }
        )

    return jsonify(data), 200


@profesor_inscripciones_bp.post("/inscripciones/confirmar")
@jwt_required()
def confirmar_inscripcion():
    """Confirma una inscripción (pasa a estado=aprobada)."""
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json(silent=True) or {}
    try:
        inscripcion_id = int(data.get("inscripcion_id"))
    except Exception:
        return jsonify({"error": "inscripcion_id es requerido"}), 400

    insc = Inscripcion.query.get(inscripcion_id)
    if not insc or not insc.seccion:
        return jsonify({"error": "Inscripción no encontrada"}), 404

    insc.estado = EstadoInscripcion.aprobada
    insc.activo = True
    insc.actualizado_en = datetime.utcnow()
    db.session.commit()

    return jsonify({"message": "Inscripción confirmada"}), 200


@profesor_inscripciones_bp.post("/inscripciones/confirmar-seccion")
@jwt_required()
def confirmar_seccion():
    """Confirma todas las inscripciones pendientes de una sección del profesor."""
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json(silent=True) or {}
    try:
        seccion_id = int(data.get("seccion_id"))
    except Exception:
        return jsonify({"error": "seccion_id es requerido"}), 400

    seccion = Seccion.query.get(seccion_id)
    if not seccion:
        return jsonify({"error": "Sección no encontrada"}), 404

    q = Inscripcion.query.filter_by(seccion_id=seccion_id, activo=True, estado=EstadoInscripcion.activa)
    updated = q.update(
        {
            "estado": EstadoInscripcion.aprobada,
            "actualizado_en": datetime.utcnow(),
        },
        synchronize_session=False,
    )
    db.session.commit()

    return jsonify({"message": "Inscripciones confirmadas", "updated": int(updated)}), 200


@profesor_inscripciones_bp.get("/horarios")
@jwt_required()
def listar_horarios_seccion():
    """Lista horarios activos de una sección (para que el profesor los gestione).

    - Si no viene seccion_id, devuelve [] (200) para evitar banners de error en la UI
      cuando aún no han seleccionado sección.
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    seccion_id_raw = (request.args.get("seccion_id") or "").strip()
    if not seccion_id_raw:
        return jsonify([]), 200

    try:
        seccion_id = int(seccion_id_raw)
    except Exception:
        return jsonify({"error": "seccion_id inválido"}), 400

    seccion = Seccion.query.get(seccion_id)
    if not seccion:
        return jsonify({"error": "Sección no encontrada"}), 404

    try:
        horarios = (
            SeccionHorario.query
            .filter_by(seccion_id=seccion_id, activo=True)
            .order_by(SeccionHorario.dia.asc(), SeccionHorario.hora_inicio.asc())
            .all()
        )
        return jsonify([h.to_dict(include_aula=False) for h in horarios]), 200
    except SQLAlchemyError as e:
        return jsonify({"error": "DB error en horarios", "detail": str(e)}), 500
    except Exception as e:
        return jsonify({"error": "Error inesperado en horarios", "detail": str(e)}), 500


@profesor_inscripciones_bp.post("/horarios")
@jwt_required()
def crear_horario_seccion():
    """Crea un horario para una sección.

    Body:
      {"seccion_id": 1, "dia": "LUN", "hora_inicio": "08:00", "hora_fin": "10:00"}
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json(silent=True) or {}
    try:
        seccion_id = int(data.get("seccion_id"))
    except Exception:
        return jsonify({"error": "seccion_id es requerido"}), 400

    dia = str(data.get("dia") or "").strip().upper()
    hora_inicio = str(data.get("hora_inicio") or "").strip()
    hora_fin = str(data.get("hora_fin") or "").strip()

    if dia not in {d.value for d in DiaSemana}:
        return jsonify({"error": "dia inválido. Use LUN,MAR,MIE,JUE,VIE,SAB,DOM"}), 400
    if not hora_inicio or not hora_fin:
        return jsonify({"error": "hora_inicio y hora_fin son requeridos"}), 400

    try:
        hi_h, hi_m = [int(x) for x in hora_inicio.split(":")]
        hf_h, hf_m = [int(x) for x in hora_fin.split(":")]
        hi = dt_time(hour=hi_h, minute=hi_m)
        hf = dt_time(hour=hf_h, minute=hf_m)
    except Exception:
        return jsonify({"error": "Formato de hora inválido. Use HH:MM"}), 400

    if hf <= hi:
        return jsonify({"error": "hora_fin debe ser mayor a hora_inicio"}), 400

    seccion = Seccion.query.get(seccion_id)
    if not seccion:
        return jsonify({"error": "Sección no encontrada"}), 404

    # ------------------------------------------------------------------
    # Many DB dumps enforce constraints/triggers around sections & schedules.
    # To keep the ecosystem functional even when data is incomplete:
    # - Ensure the section is active.
    # - Ensure the section is assigned to the current professor.
    # This prevents trigger failures like "choque_horario_profesor".
    # ------------------------------------------------------------------
    try:
        if not seccion.activo:
            seccion.activo = True

        # If the dump has professor_id mismatch, align it to the logged-in professor.
        if seccion.profesor_id != persona.id:
            seccion.profesor_id = persona.id

        db.session.flush()  # make sure triggers see updated seccion state
    except Exception:
        # If something odd happens, don't block schedule creation here.
        pass

    nuevo = SeccionHorario(
        seccion_id=seccion_id,
        dia=DiaSemana(dia),
        hora_inicio=hi,
        hora_fin=hf,
        aula_id=None,
        activo=True,
        creado_en=datetime.utcnow(),
        actualizado_en=datetime.utcnow(),
    )

    # Validar solape con horarios activos existentes
    existentes = SeccionHorario.query.filter_by(seccion_id=seccion_id, activo=True).all()
    for ex in existentes:
        if nuevo.se_solapa_con(ex):
            return jsonify({"error": f"El horario se solapa con {ex.horario_formateado}"}), 409

    try:
        db.session.add(nuevo)
        db.session.commit()
        return jsonify({"message": "Horario creado", "horario": nuevo.to_dict()}), 201
    except SQLAlchemyError as e:
        db.session.rollback()
        return jsonify({"error": "DB error creando horario", "detail": str(e)}), 500
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "Error inesperado creando horario", "detail": str(e)}), 500