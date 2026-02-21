from flask_jwt_extended import create_access_token
from datetime import timedelta
from ...models.persona import Persona, TipoPersona


class AuthService:
    @staticmethod
    def login(numero_identificacion, password):
        """
        Autentica a un usuario usando su número de identificación y contraseña
        """
        # Buscar persona por número de identificación
        persona = Persona.query.filter_by(
            numero_identificacion=numero_identificacion,
            activo=True
        ).first()

        if not persona or not persona.check_password(password):
            return None

        # Crear token con el ID de la persona como identidad
        access_token = create_access_token(
            identity=str(persona.id),
            additional_claims={
                "tipo": persona.tipo.value,
                "numero_identificacion": persona.numero_identificacion
            },
            expires_delta=timedelta(hours=24)
        )

        return {
            "access_token": access_token,
            "tipo": persona.tipo.value,
            "persona": persona.to_dict(include_relaciones=True)
        }

    @staticmethod
    def get_student_data(persona_id):
        """
        Obtiene los datos completos de un estudiante por su ID de persona
        """
        # from ...models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
        from ...models.inscripcion import Inscripcion, EstadoInscripcion
        from ...models.asignatura import Asignatura
        from ...models.seccion import Seccion
        
        persona = Persona.query.filter_by(
            id=persona_id,
            tipo=TipoPersona.estudiante,
            activo=True
        ).first()

        if not persona:
            return None

        data = persona.to_dict(include_relaciones=True)
        
        # Contar inscripciones activas
        inscripciones_activas = Inscripcion.query.filter_by(
            estudiante_id=persona_id,
            estado=EstadoInscripcion.activa,
            activo=True
        ).count()
        
        # Contar materias aprobadas
        materias_aprobadas = Inscripcion.query.filter_by(
            estudiante_id=persona_id,
            estado=EstadoInscripcion.aprobada,
            activo=True
        ).all()
        
        data['materias_cursadas'] = len(materias_aprobadas)
        
        # Calcular créditos aprobados
        creditos = 0
        for insc in materias_aprobadas:
            if insc.seccion and insc.seccion.asignatura:
                creditos += insc.seccion.asignatura.creditos or 0
        data['creditos_aprobados'] = creditos
        
        # Estimación de semestre: cada 5-6 materias = 1 semestre
        total_inscripciones = inscripciones_activas + len(materias_aprobadas)
        semestre_estimado = (total_inscripciones // 5) + 1 if total_inscripciones > 0 else 1
        data['semestre_actual'] = semestre_estimado
        
        # Calcular índice académico (promedio de notas finales)
        inscripciones_con_nota = Inscripcion.query.filter(
            Inscripcion.estudiante_id == persona_id,
            Inscripcion.nota_final.isnot(None)
        ).all()
        
        if inscripciones_con_nota:
            total_notas = sum(float(insc.nota_final) for insc in inscripciones_con_nota)
            data['indice_academico'] = round(total_notas / len(inscripciones_con_nota), 2)
        else:
            data['indice_academico'] = None

        return data

    @staticmethod
    def get_persona_by_id(persona_id):
        """
        Obtiene los datos de cualquier persona por su ID
        """
        persona = Persona.query.filter_by(
            id=persona_id,
            activo=True
        ).first()

        if not persona:
            return None

        return persona.to_dict(include_relaciones=True)

    @staticmethod
    def get_persona_by_numero_identificacion(numero_identificacion):
        """
        Obtiene los datos de una persona por su número de identificación
        """
        persona = Persona.query.filter_by(
            numero_identificacion=numero_identificacion,
            activo=True
        ).first()

        if not persona:
            return None

        return persona.to_dict(include_relaciones=True)
