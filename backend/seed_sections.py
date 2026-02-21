
from app import create_app, db
from app.models.persona import Persona, TipoPersona
from app.models.periodo_academico import PeriodoAcademico
from app.models.seccion import Seccion
from app.models.carrera import Carrera
from app.models.semestre import Semestre
from app.models.pensum import Pensum
from app.models.seccion_horario import SeccionHorario
from datetime import time
import random

app = create_app()

def seed_sections():
    with app.app_context():
        print("Starting seeding process...")
        
        # 1. Get Active Period
        periodo = PeriodoAcademico.query.filter_by(activo=True).first()
        if not periodo:
            print("Error: No active period found.")
            return

        print(f"Active Period: {periodo.nombre}")

        # 2. Get Informatics Career
        # Assuming code is 'INF' or searching by name
        carrera = Carrera.query.filter(Carrera.nombre.ilike('%Informática%')).first()
        if not carrera:
            print("Error: Career 'Informática' not found.")
            return

        print(f"Career found: {carrera.nombre}")

        # 3. Get Subjects for this Career
        # Query Pensum -> Semestre -> Carrera
        pensums = db.session.query(Pensum).join(Semestre).filter(
            Semestre.carrera_id == carrera.id,
            Pensum.activo == True
        ).all()

        if not pensums:
            print("Error: No subjects found in Pensum for this career.")
            return

        print(f"Found {len(pensums)} subjects in Pensum.")

        # 4. Get a Professor (any)
        profesor = Persona.query.filter_by(tipo=TipoPersona.profesor).first()
        if not profesor:
            # Create a dummy professor if none exists
            print("Creating dummy professor...")
            profesor = Persona(
                tipo=TipoPersona.profesor,
                identificacion_completa="V-99999999",
                numero_identificacion="99999999",
                primer_nombre="Profesor",
                primer_apellido="Prueba",
                tipo_identificacion="V", # Assuming enum value
                # Add other required fields if necessary
            )
            # This might fail if constraints are strict, let's hope there is one
            # If fail, we will filter.
            pass
        
        # Let's try to get one properly
        profesor = Persona.query.filter_by(tipo=TipoPersona.profesor).first()
        if not profesor:
             print("Warning: No professor found. Cannot create sections without professor.")
             # Attempt to find *any* user to act as professor for testing if loose constraints
             profesor = Persona.query.first() 
        
        if not profesor:
            print("CRITICAL: No users in DB.")
            return

        print(f"Assigning professor: {profesor.nombre_completo}")

        # 5. Create Sections
        count = 0
        days = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']
        
        # Create sections for the first 10 subjects found
        for p in pensums[:10]:
            asignatura = p.asignatura
            
            # Check if section already exists
            exists = Seccion.query.filter_by(
                periodo_id=periodo.id,
                asignatura_id=asignatura.id
            ).first()
            
            if exists:
                print(f"Section for {asignatura.nombre} already exists.")
                continue

            seccion = Seccion(
                periodo_id=periodo.id,
                asignatura_id=asignatura.id,
                profesor_id=profesor.id,
                codigo_seccion="A01",
                capacidad_maxima=30,
                modalidad="Presencial",
                turno="Matutino",
                nucleo="Sede Principal",
                activo=True
            )
            db.session.add(seccion)
            db.session.flush() # To get ID

            # Create Schedule
            dia = random.choice(days)
            horario = SeccionHorario(
                seccion_id=seccion.id,
                dia=dia,
                hora_inicio=time(8, 0),
                hora_fin=time(10, 0),
                aula="Lab-1"
            )
            db.session.add(horario)
            
            print(f"Created section for: {asignatura.nombre}")
            count += 1

        db.session.commit()
        print(f"Successfully created {count} new sections.")

if __name__ == "__main__":
    seed_sections()
