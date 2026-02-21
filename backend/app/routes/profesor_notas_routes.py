from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from ..models.persona import Persona, TipoPersona, db
from ..models.semestre import Semestre
from ..models.pensum import Pensum
from ..models.inscripcion import Inscripcion, EstadoInscripcion
from ..models.seccion import Seccion
from ..models.evaluacion import Evaluacion, Calificacion
from ..models.profesor_notas import MateriaProfesor, NotaProfesor

from sqlalchemy import and_
from sqlalchemy.exc import IntegrityError
from datetime import datetime

profesor_notas_bp = Blueprint("profesor_notas", __name__)


def _current_persona():
    persona_id = int(get_jwt_identity())
    return Persona.query.get(persona_id)


def _only_profesor(persona: Persona):
    return persona and persona.tipo == TipoPersona.profesor


@profesor_notas_bp.get("/semestres")
@jwt_required()
def listar_semestres():
    """
    Devuelve el catálogo de trayectos/semestres desde unexca.semestres.
    """
    persona = _current_persona()
    if not persona or persona.tipo not in (TipoPersona.profesor, TipoPersona.estudiante):
        return jsonify({"error": "No autorizado"}), 403

    # Nota: en el modelo el atributo es numero_semestre (columna 'numero')
    # En algunas cargas de datos pueden existir semestres duplicados (mismo numero)
    # Devolvemos un catálogo deduplicado por numero_semestre.
    semestres = (
        Semestre.query.filter_by(activo=True)
        .distinct(Semestre.numero_semestre)
        .order_by(Semestre.numero_semestre.asc())
        .all()
    )

    return jsonify(
        [{"id": s.id, "numero": s.numero_semestre, "nombre": s.nombre} for s in semestres]
    ), 200


@profesor_notas_bp.get("/materias-inscritas")
@jwt_required()
def materias_inscritas_por_estudiante():
    """Materias/inscripciones de un estudiante que le corresponden al profesor logueado.

    Query params:
      - cedula_estudiante=123...
      - semestre_id=XX (opcional; filtra via pensum)
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    cedula = str(request.args.get("cedula_estudiante", "")).strip()
    semestre_id = str(request.args.get("semestre_id", "")).strip()

    if not cedula:
        return jsonify({"error": "cedula_estudiante es requerido"}), 400

    estudiante = Persona.query.filter(
        and_(Persona.numero_identificacion == cedula, Persona.tipo == TipoPersona.estudiante)
    ).first()

    if not estudiante:
        return jsonify({"error": "Estudiante no encontrado"}), 404

    q = (
        db.session.query(Inscripcion, Seccion)
        .join(Seccion, Inscripcion.seccion_id == Seccion.id)
        .filter(
            Inscripcion.estudiante_id == estudiante.id,
            Inscripcion.activo == True,
        )
    )

    if semestre_id:
        # En varias cargas el catálogo de semestres puede tener registros duplicados
        # (mismo numero_semestre con distintos IDs). El frontend muestra el número
        # como "Trayecto X.Y" y guarda un ID representativo; para que el filtro no
        # deje el resultado en blanco, traducimos a numero_semestre y filtramos por
        # TODOS los IDs que tengan ese mismo numero_semestre.
        try:
            sem_id = int(semestre_id)
        except Exception:
            return jsonify({"error": "semestre_id inválido"}), 400

        sem = Semestre.query.get(sem_id)
        if not sem:
            return jsonify({"error": "semestre_id no existe"}), 400

        sem_ids = [
            s.id
            for s in Semestre.query.filter_by(
                activo=True, numero_semestre=sem.numero_semestre
            ).all()
        ]
        if sem_ids:
            q = (
                q.join(Pensum, Pensum.asignatura_id == Seccion.asignatura_id)
                .filter(Pensum.semestre_id.in_(sem_ids))
            )

    rows = q.all()
    data = []
    for insc, sec in rows:
        asig = sec.asignatura
        data.append(
            {
                "inscripcion_id": insc.id,
                "seccion_id": sec.id,
                "materia": asig.nombre if asig else "Sin nombre",
                "codigo": asig.codigo if asig else "N/A",
                "seccion": sec.codigo_seccion,
                "estado": insc.estado.value if insc.estado else None,
            }
        )

    return jsonify(data), 200


@profesor_notas_bp.post("/confirmar-inscripcion")
@jwt_required()
def confirmar_inscripcion():
    """Confirma (valida) una inscripción para que el estudiante la vea en Horario."""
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

    # En este MVP no bloqueamos por profesor_id para no romper flujos cuando la data no trae asignación profesor<->sección.

    insc.estado = EstadoInscripcion.aprobada
    insc.activo = True
    insc.actualizado_en = datetime.utcnow()
    db.session.commit()

    return jsonify({"message": "Inscripción confirmada"}), 200


@profesor_notas_bp.post("/guardar-calificaciones")
@jwt_required()
def guardar_calificaciones():
    """Guarda calificaciones reales (evaluaciones+calificaciones) asociadas a una inscripción."""
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json(silent=True) or {}
    try:
        inscripcion_id = int(data.get("inscripcion_id"))
    except Exception:
        return jsonify({"error": "inscripcion_id es requerido"}), 400

    evaluaciones = data.get("evaluaciones") or []

    try:
        total_peso = sum(float(e.get("weight") or 0) for e in evaluaciones)
    except Exception:
        total_peso = -1

    if round(total_peso, 2) != 100.0:
        return jsonify({"error": "La suma de los pesos (weight) debe ser 100%"}), 400

    insc = Inscripcion.query.get(inscripcion_id)
    if not insc or not insc.seccion:
        return jsonify({"error": "Inscripción no encontrada"}), 404

    # En este MVP no bloqueamos por profesor_id para no romper flujos cuando la data no trae asignación profesor<->sección.

    try:
        seccion_id = insc.seccion_id

        Calificacion.query.filter_by(inscripcion_id=inscripcion_id).delete()

        nota_final = 0.0

        for ev in evaluaciones:
            nombre = str(ev.get("description") or "Evaluación").strip()[:100]
            peso = float(ev.get("weight") or 0)
            score = float(ev.get("score") or 0)
            score = max(0.0, min(20.0, score))

            evaluacion = Evaluacion.query.filter_by(seccion_id=seccion_id, nombre=nombre).first()
            if not evaluacion:
                evaluacion = Evaluacion(
                    seccion_id=seccion_id,
                    nombre=nombre,
                    porcentaje=peso,
                    activo=True,
                )
                db.session.add(evaluacion)
                db.session.flush()
            else:
                evaluacion.porcentaje = peso
                evaluacion.activo = True
                evaluacion.actualizado_en = datetime.utcnow()

            db.session.add(
                Calificacion(
                    inscripcion_id=inscripcion_id,
                    evaluacion_id=evaluacion.id,
                    nota=score,
                )
            )

            nota_final += score * (peso / 100.0)

        insc.nota_final = nota_final
        insc.actualizado_en = datetime.utcnow()

        db.session.commit()
        return jsonify({"message": "Calificaciones guardadas", "nota_final": round(nota_final, 2)}), 201

    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "Conflicto guardando calificaciones"}), 409
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@profesor_notas_bp.get("/calificaciones")
@jwt_required()
def obtener_calificaciones_por_inscripcion():
    """Devuelve las calificaciones cargadas para una inscripción (si existen).

    Query params:
      - inscripcion_id=123

    Response:
      {"inscripcion_id":123, "nota_final": 15.5, "evaluaciones":[{"description":"Parcial 1","weight":30,"score":18}, ...]}
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    inscripcion_id = request.args.get("inscripcion_id", "").strip()
    try:
        inscripcion_id = int(inscripcion_id)
    except Exception:
        return jsonify({"error": "inscripcion_id es requerido"}), 400

    insc = Inscripcion.query.get(inscripcion_id)
    if not insc:
        return jsonify({"error": "Inscripción no encontrada"}), 404

    rows = (
        db.session.query(Calificacion, Evaluacion)
        .join(Evaluacion, Calificacion.evaluacion_id == Evaluacion.id)
        .filter(Calificacion.inscripcion_id == inscripcion_id)
        .order_by(Evaluacion.nombre.asc())
        .all()
    )

    if not rows:
        return jsonify({"inscripcion_id": inscripcion_id, "nota_final": insc.nota_final, "evaluaciones": []}), 200

    evaluaciones = []
    for cal, ev in rows:
        evaluaciones.append(
            {
                "description": ev.nombre,
                "weight": float(ev.porcentaje or 0),
                "score": float(cal.nota or 0),
            }
        )

    return jsonify({"inscripcion_id": inscripcion_id, "nota_final": insc.nota_final, "evaluaciones": evaluaciones}), 200


@profesor_notas_bp.get("/materias")
@jwt_required()
def obtener_materias():
    """
    Devuelve materias para poblar selects en el frontend.
    Query params:
      - solo_mis_materias=1  -> filtra por profesor logueado
      - semestre_id=XX       -> filtra por semestre/trayecto
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    solo_mis = request.args.get("solo_mis_materias", "").lower() in ("1", "true", "yes")
    semestre_id = request.args.get("semestre_id", "").strip()

    q = MateriaProfesor.query

    if solo_mis:
        q = q.filter(MateriaProfesor.profesor_cedula == persona.numero_identificacion)

    if semestre_id:
        try:
            q = q.filter(MateriaProfesor.semestre_id == int(semestre_id))
        except Exception:
            return jsonify({"error": "semestre_id inválido"}), 400

    materias = q.order_by(MateriaProfesor.nombre.asc()).all()
    return jsonify(
        [
            {
                "id": m.id,
                "nombre": m.nombre,
                "semestre_id": m.semestre_id,
                "semestre_nombre": m.semestre.nombre if m.semestre else None,
            }
            for m in materias
        ]
    ), 200


@profesor_notas_bp.post("/guardar")
@jwt_required()
def guardar_notas():
    """
    Guarda/reescribe el detalle de evaluaciones para un estudiante + materia.

    Body esperado:
    {
      "cedula_estudiante": "12345678",
      "nombre_materia": "Bases de Datos",
      "semestre_id": 86,
      "evaluaciones": [{"description": "Parcial 1", "weight": 30, "score": 18}, ...]
    }
    """
    persona = _current_persona()
    if not _only_profesor(persona):
        return jsonify({"error": "No autorizado"}), 403

    data = request.get_json(silent=True) or {}

    cedula_estudiante = str(data.get("cedula_estudiante", "")).strip()
    nombre_materia = str(data.get("nombre_materia", "")).strip()

    try:
        semestre_id = int(data.get("semestre_id"))
    except Exception:
        semestre_id = None

    evaluaciones = data.get("evaluaciones") or []

    if not cedula_estudiante or not nombre_materia or not semestre_id:
        return jsonify(
            {"error": "cedula_estudiante, nombre_materia y semestre_id son requeridos"}
        ), 400

    # validar que semestre exista
    sem = Semestre.query.get(semestre_id)
    if not sem or not sem.activo:
        return jsonify({"error": "semestre_id no existe o está inactivo"}), 400

    # Validación básica de pesos: deben sumar 100
    try:
        total_peso = sum(float(e.get("weight") or 0) for e in evaluaciones)
    except Exception:
        total_peso = -1

    if round(total_peso, 2) != 100.0:
        return jsonify({"error": "La suma de los pesos (weight) debe ser 100%"}), 400

    try:
        # Crear o buscar materia (por nombre + semestre_id + profesor)
        materia = MateriaProfesor.query.filter_by(
            nombre=nombre_materia,
            semestre_id=semestre_id,
            profesor_cedula=persona.numero_identificacion,
        ).first()

        if not materia:
            materia = MateriaProfesor(
                nombre=nombre_materia,
                semestre_id=semestre_id,
                profesor_cedula=persona.numero_identificacion,
            )
            db.session.add(materia)
            db.session.flush()  # obtiene materia.id

        # Reescribir notas del estudiante para esa materia
        NotaProfesor.query.filter_by(
            estudiante_cedula=cedula_estudiante, materia_id=materia.id
        ).delete()

        for ev in evaluaciones:
            desc = str(ev.get("description") or "").strip() or "Evaluación"
            peso = float(ev.get("weight") or 0)
            score = float(ev.get("score") or 0)

            nueva = NotaProfesor(
                estudiante_cedula=cedula_estudiante,
                materia_id=materia.id,
                descripcion=desc,
                peso_porcentaje=peso,
                puntaje=score,
            )
            db.session.add(nueva)

        db.session.commit()
        return jsonify({"message": "Notas guardadas correctamente"}), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@profesor_notas_bp.get("/estudiante/<cedula>/<int:semestre_id>")
@jwt_required()
def consultar_notas(cedula, semestre_id):
    """
    Consulta las notas de un estudiante filtradas por semestre_id.
    Acceso: profesor o estudiante.
    """
    persona = _current_persona()
    if not persona or persona.tipo not in (TipoPersona.profesor, TipoPersona.estudiante):
        return jsonify({"error": "No autorizado"}), 403

    try:
        notas = (
            db.session.query(NotaProfesor, MateriaProfesor)
            .join(MateriaProfesor, NotaProfesor.materia_id == MateriaProfesor.id)
            .filter(
                NotaProfesor.estudiante_cedula == str(cedula).strip(),
                MateriaProfesor.semestre_id == int(semestre_id),
            )
            .all()
        )

        if not notas:
            return jsonify({"mensaje": "No se encontraron notas"}), 404

        materias_dict = {}
        for nota, materia in notas:
            key = materia.nombre
            if key not in materias_dict:
                materias_dict[key] = {
                    "nombre": materia.nombre,
                    "semestre_id": materia.semestre_id,
                    "evaluaciones": [],
                    "notaFinal": 0.0,
                }

            peso = float(nota.peso_porcentaje or 0)
            puntaje = float(nota.puntaje or 0)

            materias_dict[key]["evaluaciones"].append(
                {"descripcion": nota.descripcion, "puntaje": puntaje, "peso": peso}
            )
            materias_dict[key]["notaFinal"] += puntaje * (peso / 100.0)

        return jsonify(
            {
                "cedula": str(cedula).strip(),
                "materias": list(materias_dict.values()),
            }
        ), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500
