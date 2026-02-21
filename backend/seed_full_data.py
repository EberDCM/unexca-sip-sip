
from app import create_app, db
from app.models.persona import Persona, TipoPersona
from app.models.periodo_academico import PeriodoAcademico
from app.models.seccion import Seccion
from app.models.carrera import Carrera
from app.models.semestre import Semestre
from app.models.pensum import Pensum
from app.models.asignatura import Asignatura
from app.models.seccion_horario import SeccionHorario, DiaSemana
from app.models.aula import Aula
from datetime import time
import random

from sqlalchemy import text

app = create_app()

def seed_full_data():
    with app.app_context():
        print("Starting FULL seeding process...")
        
        # Set search path to avoid trigger errors
        db.session.execute(text("SET search_path TO unexca, public"))
        db.session.commit()
        
        # 1. Active Period
        periodo = PeriodoAcademico.query.filter_by(activo=True).first()
        if not periodo:
            print("Creating default period...")
            periodo = PeriodoAcademico(nombre="2026-I", codigo="2026-1", fecha_inicio="2026-01-01", fecha_fin="2026-06-30", activo=True, en_inscripcion=True)
            db.session.add(periodo)
            db.session.commit()
        print(f"Period: {periodo.nombre}")

        # 2. Career
        carrera = Carrera.query.filter(Carrera.nombre.ilike('%Informática%')).first()
        if not carrera:
             # Try getting ID 1 as fallback
            carrera = Carrera.query.get(1)
            if not carrera:
                print("Creating Carrera Informática...")
                carrera = Carrera(codigo="INF", nombre="Ingeniería en Informática", duracion_semestres=10)
                db.session.add(carrera)
                db.session.commit()
        print(f"Carrera: {carrera.nombre}")

        # 3. Semesters (Ensure 1-6 exist)
        for i in range(1, 7):
            sem = Semestre.query.filter_by(carrera_id=carrera.id, numero_semestre=i).first()
            if not sem:
                print(f"Creating Semestre {i}...")
                sem = Semestre(carrera_id=carrera.id, numero_semestre=i, nombre=f"Semestre {i}")
                db.session.add(sem)
        db.session.commit()

        # 4. Pensum (Link Asignaturas to Semesters)
        # Get some random asignaturas to link if pensum is empty
        all_subjects = Asignatura.query.order_by(Asignatura.id).limit(20).all()
        
        sem1 = Semestre.query.filter_by(carrera_id=carrera.id, numero_semestre=1).first()
        if sem1:
            pensum_count = Pensum.query.filter_by(semestre_id=sem1.id).count()
            if pensum_count == 0 and all_subjects:
                print("Linking subjects to Semestre 1...")
                for idx, subj in enumerate(all_subjects[:5]):
                    p = Pensum(semestre_id=sem1.id, asignatura_id=subj.id, es_obligatoria=True)
                    db.session.add(p)
                db.session.commit()
        
        # 5. Sections
        # Get valid subjects from Pensum
        pensums = db.session.query(Pensum).join(Semestre).filter(Semestre.carrera_id == carrera.id).all()
        print(f"Total Pensum items found: {len(pensums)}")
        
        profesor = Persona.query.filter_by(tipo=TipoPersona.profesor).first()
        if not profesor:
             profesor = Persona.query.first() # Fallback

        if not profesor:
            print("No professor found, skipping section creation.")
            return

        # Create Default Aula
        aula = Aula.query.filter_by(codigo="LAB-1").first()
        if not aula:
            aula = Aula(codigo="LAB-1", descripcion="Laboratorio de Computación")
            db.session.add(aula)
            db.session.commit()

        
        # Get professor's busy slots
        busy_slots = []
        prof_sections = Seccion.query.filter_by(periodo_id=periodo.id, profesor_id=profesor.id).all()
        for s in prof_sections:
            for h in s.horarios:
                if h.activo:
                    busy_slots.append((h.dia, h.hora_inicio, h.hora_fin))
        
        print(f"Professor has {len(busy_slots)} busy slots.")

        dias = [DiaSemana.LUN, DiaSemana.MAR, DiaSemana.MIE, DiaSemana.JUE, DiaSemana.VIE]
        horas = [(8, 10), (10, 12), (13, 15), (15, 17)]
        
        # Generate all possible slots
        all_slots = []
        for d in dias:
            for h_start, h_end in horas:
                all_slots.append((d, time(h_start, 0), time(h_end, 0)))
        
        count = 0
        
        for p in pensums:
             # Check exists
            exists = Seccion.query.filter_by(
                periodo_id=periodo.id,
                asignatura_id=p.asignatura_id
            ).first()

            if exists:
                continue

            # Find a free slot
            chosen_slot = None
            for slot in all_slots:
                s_dia, s_start, s_end = slot
                
                # Check collision with busy_slots
                collision = False
                for b_dia, b_start, b_end in busy_slots:
                     if s_dia == b_dia:
                        # Overlap logic
                        if not (s_end <= b_start or b_end <= s_start):
                            collision = True
                            break
                
                if not collision:
                    chosen_slot = slot
                    # Mark as busy for next iterations
                    busy_slots.append(slot)
                    break
            
            if not chosen_slot:
                print(f"Warning: No free ID slot for {p.asignatura_id}, skipping.")
                continue

            seccion = Seccion(
                periodo_id=periodo.id,
                asignatura_id=p.asignatura_id,
                profesor_id=profesor.id,
                codigo_seccion="U01",
                capacidad_maxima=30,
                modalidad="Presencial",
                turno="Matutino",
                nucleo="Sede Principal",
                activo=True
            )
            db.session.add(seccion)
            db.session.flush()

            horario = SeccionHorario(
                seccion_id=seccion.id,
                dia=chosen_slot[0],
                hora_inicio=chosen_slot[1],
                hora_fin=chosen_slot[2],
                aula_id=aula.id
            )
            db.session.add(horario)
            count += 1
        
        db.session.commit()
        print(f"Created {count} new sections.")

if __name__ == "__main__":
    seed_full_data()
