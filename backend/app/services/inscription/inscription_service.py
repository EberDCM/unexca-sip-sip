from ...models.persona import db, Persona, TipoPersona
from ...models.inscripcion import Inscripcion, EstadoInscripcion
from ...models.seccion import Seccion
from ...models.seccion_horario import SeccionHorario
from ...models.asignatura import Asignatura
# from ...models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
from ...models.pensum import Pensum
from ...models.semestre import Semestre
from ...models.carrera import Carrera
from sqlalchemy import and_, or_
from sqlalchemy.exc import IntegrityError
from datetime import datetime


class InscriptionService:

    # REMOVED - get_periodo_actual() no longer needed

    @staticmethod
    def get_materias_disponibles(persona_id):
        """
        Obtiene las secciones disponibles para un estudiante en el periodo actual
        """
        try:
            # Verificar que sea un estudiante
            estudiante = Persona.query.filter_by(
                id=persona_id,
                tipo=TipoPersona.estudiante,
                activo=True
            ).first()

            if not estudiante:
                return {"error": "Estudiante no encontrado"}, 404

            # Get all active sections (no periodo filter needed)
            query_secciones = Seccion.query.filter_by(activo=True)

            # Apply career filter if student has a career
            if estudiante.carrera_id:
                # Get all subjects from the student's career pensum
                # Pensum -> Semestre -> Carrera (Pensum doesn't have carrera_id directly)
                asignaturas_pensum = db.session.query(Pensum.asignatura_id).join(
                    Semestre, Pensum.semestre_id == Semestre.id
                ).filter(
                    Semestre.carrera_id == estudiante.carrera_id
                ).all()
                
                if asignaturas_pensum:
                    filtro_asignaturas = [a[0] for a in asignaturas_pensum]
                    query_secciones = query_secciones.filter(Seccion.asignatura_id.in_(filtro_asignaturas))

            secciones = query_secciones.all()

            # Get student's active inscriptions (all periods)
            inscripciones_actuales = Inscripcion.query.filter(
                and_(
                    Inscripcion.estudiante_id == persona_id,
                    Inscripcion.estado == EstadoInscripcion.activa,
                    Inscripcion.activo == True
                )
            ).all()

            # IDs de secciones ya inscritas
            secciones_inscritas_ids = [insc.seccion_id for insc in inscripciones_actuales]

            # Filtrar secciones disponibles
            secciones_disponibles = []
            for seccion in secciones:
                # Saltar si ya está inscrito
                if seccion.id in secciones_inscritas_ids:
                    continue

                # Verificar si tiene cupo
                if not seccion.tiene_cupo:
                    continue

                # Agregar información completa de la sección
                seccion_dict = seccion.to_dict(include_horarios=True, include_profesor=True)
                secciones_disponibles.append(seccion_dict)

            return {
                "estudiante": estudiante.to_dict(),
                "secciones_disponibles": secciones_disponibles,
                "total_disponibles": len(secciones_disponibles)
            }, 200

        except Exception as e:
            print(f"Error en get_materias_disponibles: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"error": str(e)}, 500

    @staticmethod
    def verificar_conflicto_horario(estudiante_id, seccion_id, periodo_id):
        """
        Verifica si hay conflicto de horarios entre una nueva sección
        y las secciones ya inscritas del estudiante
        """
        try:
            # Obtener horarios de la nueva sección
            seccion_nueva = Seccion.query.get(seccion_id)
            if not seccion_nueva:
                return True  # Si no existe, hay conflicto

            horarios_nuevos = SeccionHorario.query.filter_by(
                seccion_id=seccion_id,
                activo=True
            ).all()

            # Get active inscriptions for this student
            inscripciones = Inscripcion.query.filter(
                and_(
                    Inscripcion.estudiante_id == estudiante_id,
                    Inscripcion.estado == EstadoInscripcion.activa,
                    Inscripcion.activo == True
                )
            ).all()

            # Verificar conflicto con cada inscripción
            for inscripcion in inscripciones:
                horarios_inscritos = SeccionHorario.query.filter_by(
                    seccion_id=inscripcion.seccion_id,
                    activo=True
                ).all()

                # Comparar horarios
                for horario_nuevo in horarios_nuevos:
                    for horario_inscrito in horarios_inscritos:
                        if horario_nuevo.se_solapa_con(horario_inscrito):
                            return True  # Hay conflicto

            return False  # No hay conflicto

        except Exception as e:
            print(f"Error en verificar_conflicto_horario: {str(e)}")
            return True  # En caso de error, asumir conflicto por seguridad

    @staticmethod
    def inscribir_materias(persona_id, secciones_ids):
        """
        Inscribe a un estudiante en múltiples secciones
        """
        try:
            # Verificar que sea un estudiante
            estudiante = Persona.query.filter_by(
                id=persona_id,
                tipo=TipoPersona.estudiante,
                activo=True
            ).first()

            if not estudiante:
                return {"error": "Estudiante no encontrado"}, 404

            # Inscriptions are always open (no periodo check needed)

            secciones_inscritas = []
            secciones_rechazadas = []

            # Evitar autoflush prematuro (puede disparar UniqueViolation al hacer queries)
            # y hacer la operación idempotente con la constraint UNIQUE (estudiante_id, seccion_id).
            with db.session.no_autoflush:

                # Procesar cada sección
                for seccion_id in secciones_ids:
                    seccion = Seccion.query.get(seccion_id)

                    if not seccion:
                        secciones_rechazadas.append({
                            "seccion_id": seccion_id,
                            "razon": "Sección no encontrada"
                        })
                        continue

                    # Buscar inscripción existente (cualquier estado).
                    # La BD tiene UNIQUE (estudiante_id, seccion_id) y por eso NO podemos insertar duplicados
                    # aunque esté "retirada". En ese caso reactivamos.
                    insc_existente = Inscripcion.query.filter(
                        and_(
                            Inscripcion.estudiante_id == persona_id,
                            Inscripcion.seccion_id == seccion_id,
                        )
                    ).first()

                    if insc_existente:
                        # Si ya está activa, es idempotente: no es error.
                        if insc_existente.activo and insc_existente.estado == EstadoInscripcion.activa:
                            secciones_rechazadas.append({
                                "seccion_id": seccion_id,
                                "seccion": seccion.nombre_completo,
                                "razon": "Ya estás inscrito en esta sección"
                            })
                            continue

                        # Si existe pero está retirada/inactiva, reactivamos
                        if InscriptionService.verificar_conflicto_horario(persona_id, seccion_id, None):
                            secciones_rechazadas.append({
                                "seccion_id": seccion_id,
                                "seccion": seccion.nombre_completo,
                                "razon": "Conflicto de horario con otra sección inscrita"
                            })
                            continue

                        insc_existente.activo = True
                        insc_existente.estado = EstadoInscripcion.activa
                        insc_existente.fecha_inscripcion = datetime.utcnow()
                        insc_existente.actualizado_en = datetime.utcnow()
                        insc_existente.nota_final = None

                        secciones_inscritas.append({
                            "seccion_id": seccion_id,
                            "seccion": seccion.nombre_completo,
                            "asignatura": seccion.asignatura.to_dict() if seccion.asignatura else None,
                            "profesor": seccion.profesor.nombre_completo if seccion.profesor else None,
                            "reactivada": True
                        })
                        continue

                    # Verificar cupos
                    if not seccion.tiene_cupo:
                        secciones_rechazadas.append({
                            "seccion_id": seccion_id,
                            "seccion": seccion.nombre_completo,
                            "razon": "Sin cupos disponibles"
                        })
                        continue

                    # Check for schedule conflicts (removed periodo parameter)
                    if InscriptionService.verificar_conflicto_horario(persona_id, seccion_id, None):
                        secciones_rechazadas.append({
                            "seccion_id": seccion_id,
                            "seccion": seccion.nombre_completo,
                            "razon": "Conflicto de horario con otra sección inscrita"
                        })
                        continue

                    # Todo OK, inscribir (nuevo)
                    nueva_inscripcion = Inscripcion(
                        estudiante_id=persona_id,
                        seccion_id=seccion_id,
                        estado=EstadoInscripcion.activa,
                        activo=True,
                        fecha_inscripcion=datetime.utcnow(),
                        creado_en=datetime.utcnow(),
                        actualizado_en=datetime.utcnow(),
                    )

                    db.session.add(nueva_inscripcion)

                    # Agregar a la lista de inscritas
                    secciones_inscritas.append({
                        "seccion_id": seccion_id,
                        "seccion": seccion.nombre_completo,
                        "asignatura": seccion.asignatura.to_dict() if seccion.asignatura else None,
                        "profesor": seccion.profesor.nombre_completo if seccion.profesor else None,
                        "reactivada": False
                    })

            # Commit de todas las inscripciones (manejo de condición de carrera)
            try:
                db.session.commit()
            except IntegrityError:
                # Si dos requests paralelos intentan insertar lo mismo, la UNIQUE puede disparar aquí.
                # Respondemos de forma idempotente.
                db.session.rollback()
                return {
                    "success": True,
                    "mensaje": "Inscripción procesada (algunas secciones ya estaban inscritas)",
                    "secciones_inscritas": secciones_inscritas,
                    "secciones_rechazadas": secciones_rechazadas,
                    "total_inscritas": len(secciones_inscritas),
                    "total_rechazadas": len(secciones_rechazadas)
                }, 200

            return {
                "success": True,
                "mensaje": "Proceso de inscripción completado",
                "secciones_inscritas": secciones_inscritas,
                "secciones_rechazadas": secciones_rechazadas,
                "total_inscritas": len(secciones_inscritas),
                "total_rechazadas": len(secciones_rechazadas)
            }, 200

        except Exception as e:
            db.session.rollback()
            print(f"Error en inscribir_materias: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"error": str(e)}, 500

    @staticmethod
    def get_mis_inscripciones(persona_id):
        """
        Obtiene todas las inscripciones activas del estudiante en el periodo actual
        """
        try:
            # Get all active inscriptions for this student
            inscripciones = Inscripcion.query.filter(
                and_(
                    Inscripcion.estudiante_id == persona_id,
                    Inscripcion.activo == True,
                    Inscripcion.estado.in_([EstadoInscripcion.activa, EstadoInscripcion.aprobada]),
                )
            ).all()

            resultado = []
            for inscripcion in inscripciones:
                insc_dict = inscripcion.to_dict(include_seccion=True, include_estudiante=False)
                resultado.append(insc_dict)

            return {
                "total_inscripciones": len(resultado),
                "inscripciones": resultado
            }, 200

        except Exception as e:
            print(f"Error en get_mis_inscripciones: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"error": str(e)}, 500

    @staticmethod
    def retirar_materia(persona_id, seccion_id):
        """
        Permite retirar una sección inscrita
        """
        try:
            # Find the inscription
            inscripcion = Inscripcion.query.filter(
                and_(
                    Inscripcion.estudiante_id == persona_id,
                    Inscripcion.seccion_id == seccion_id,
                    Inscripcion.activo == True,
                    Inscripcion.estado.in_([EstadoInscripcion.activa, EstadoInscripcion.aprobada]),
                )
            ).first()

            if not inscripcion:
                return {"error": "No estás inscrito en esta sección"}, 404

            # Cambiar estado a retirada
            inscripcion.estado = EstadoInscripcion.retirada
            inscripcion.activo = False
            inscripcion.actualizado_en = datetime.utcnow()

            db.session.commit()

            return {
                "success": True,
                "mensaje": "Sección retirada exitosamente"
            }, 200

        except Exception as e:
            db.session.rollback()
            print(f"Error en retirar_materia: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"error": str(e)}, 500
