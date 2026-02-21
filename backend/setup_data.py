"""
Script para verificar y crear datos de prueba para materias y calificaciones
"""
from app import create_app
from app.models.persona import db, Persona, TipoPersona
from app.models.periodo_academico import PeriodoAcademico
from app.models.inscripcion import Inscripcion, EstadoInscripcion
from app.models.seccion import Seccion
from app.models.asignatura import Asignatura
from app.models.seccion_horario import SeccionHorario, DiaSemana
from datetime import datetime, date, time

app = create_app()

with app.app_context():
    print("=== VERIFICANDO DATOS EXISTENTES ===\n")
    
    # 1. Verificar personas
    personas = Persona.query.all()
    print(f"Personas encontradas: {len(personas)}")
    estudiantes = [p for p in personas if p.tipo == TipoPersona.estudiante]
    profesores = [p for p in personas if p.tipo == TipoPersona.profesor]
    print(f"  - Estudiantes: {len(estudiantes)}")
    print(f"  - Profesores: {len(profesores)}")
    
    for p in personas:
        print(f"    ID: {p.id}, {p.nombre_completo}, Tipo: {p.tipo.value}")
    
    # 2. Verificar periodo activo
    periodo = PeriodoAcademico.query.filter_by(activo=True).first()
    if periodo:
        print(f"\nPeriodo activo: {periodo.nombre} (ID: {periodo.id})")
    else:
        print("\nNo hay periodo activo!")
    
    # 3. Verificar asignaturas
    asignaturas = Asignatura.query.all()
    print(f"\nAsignaturas: {len(asignaturas)}")
    for a in asignaturas:
        print(f"  ID: {a.id}, {a.codigo}: {a.nombre}")
    
    # 4. Verificar secciones
    secciones = Seccion.query.all()
    print(f"\nSecciones: {len(secciones)}")
    for s in secciones:
        asig = s.asignatura.nombre if s.asignatura else "N/A"
        print(f"  ID: {s.id}, Periodo: {s.periodo_id}, Asignatura: {asig}, Profesor ID: {s.profesor_id}")
    
    # 5. Verificar inscripciones
    inscripciones = Inscripcion.query.all()
    print(f"\nInscripciones: {len(inscripciones)}")
    for i in inscripciones:
        print(f"  ID: {i.id}, Estudiante: {i.estudiante_id}, Seccion: {i.seccion_id}, Estado: {i.estado.value}")
    
    # 6. Crear datos adicionales si faltan
    estudiante = Persona.query.filter_by(tipo=TipoPersona.estudiante).first()
    profesor = Persona.query.filter_by(tipo=TipoPersona.profesor).first()
    
    if estudiante and periodo and len(secciones) < 3:
        print("\n=== CREANDO DATOS ADICIONALES ===\n")
        
        # Crear más secciones si hay pocas
        for asig in asignaturas[1:]:  # Usar las otras asignaturas
            seccion_existente = Seccion.query.filter_by(
                periodo_id=periodo.id,
                asignatura_id=asig.id
            ).first()
            
            if not seccion_existente and profesor:
                nueva_seccion = Seccion(
                    periodo_id=periodo.id,
                    asignatura_id=asig.id,
                    profesor_id=profesor.id,
                    codigo_seccion="A",
                    capacidad_maxima=30,
                    activo=True
                )
                db.session.add(nueva_seccion)
                print(f"Creada sección para: {asig.nombre}")
        
        db.session.commit()
        
        # Obtener todas las secciones actualizadas
        secciones = Seccion.query.filter_by(periodo_id=periodo.id).all()
        
        # Inscribir al estudiante en todas las secciones
        for seccion in secciones:
            insc_existente = Inscripcion.query.filter_by(
                estudiante_id=estudiante.id,
                seccion_id=seccion.id
            ).first()
            
            if not insc_existente:
                nueva_inscripcion = Inscripcion(
                    estudiante_id=estudiante.id,
                    seccion_id=seccion.id,
                    estado=EstadoInscripcion.activa,
                    activo=True
                )
                db.session.add(nueva_inscripcion)
                print(f"Inscrito en: {seccion.asignatura.nombre if seccion.asignatura else 'N/A'}")
        
        db.session.commit()
        
        # Crear horarios para las secciones
        for seccion in secciones:
            horarios_existentes = SeccionHorario.query.filter_by(seccion_id=seccion.id).first()
            if not horarios_existentes:
                horario = SeccionHorario(
                    seccion_id=seccion.id,
                    dia_semana=DiaSemana.lunes,
                    hora_inicio=time(8, 0),
                    hora_fin=time(10, 0),
                    activo=True
                )
                db.session.add(horario)
                print(f"Horario creado para sección ID: {seccion.id}")
        
        db.session.commit()
        print("\nDatos adicionales creados!")
    
    # Resumen final
    print("\n=== RESUMEN FINAL ===")
    inscripciones = Inscripcion.query.filter_by(estudiante_id=estudiante.id if estudiante else 0).all()
    print(f"Total inscripciones del estudiante: {len(inscripciones)}")
    for i in inscripciones:
        if i.seccion and i.seccion.asignatura:
            print(f"  - {i.seccion.asignatura.nombre} ({i.seccion.codigo_seccion})")
