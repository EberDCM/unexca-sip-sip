
from app import create_app
from app.models.persona import db, Persona, TipoPersona
from app.models.carrera import Carrera
from app.models.semestre import Semestre
from app.models.pensum import Pensum
from app.models.inscripcion import Inscripcion
from app.models.asignatura import Asignatura
from app.models.seccion import Seccion
from sqlalchemy.orm import joinedload

def verify_students():
    app = create_app()
    with app.app_context():
        print("\n" + "="*50)
        print("VERIFICACIÓN DE DATOS DE ESTUDIANTES")
        print("="*50)

        # Buscar todos los estudiantes
        estudiantes = Persona.query.filter_by(tipo=TipoPersona.estudiante).all()
        
        if not estudiantes:
            print("❌ No se encontraron estudiantes en la base de datos.")
            return

        print(f"Total de estudiantes encontrados: {len(estudiantes)}")

        for est in estudiantes:
            print("\n" + "-"*30)
            print(f"Estudiante: {est.nombre_completo} (ID: {est.id})")
            print(f"Cédula: {est.identificacion_completa}")
            
            # 1. Verificar Carrera
            if est.carrera:
                print(f"✅ Carrera: {est.carrera.nombre} (Código: {est.carrera.codigo})")
            else:
                print("❌ NO TIENE CARRERA ASIGNADA")

            # 2. Verificar Semestre Actual
            if est.semestre_actual:
                print(f"✅ Semestre Actual: {est.semestre_actual.numero_semestre} - {est.semestre_actual.nombre}")
                
                # Verificar si el semestre pertenece a la carrera
                if est.carrera and est.semestre_actual.carrera_id == est.carrera.id:
                    print("   ✅ El semestre pertenece a su carrera.")
                elif est.carrera:
                    print(f"   ❌ ALERTA: El semestre (ID: {est.semestre_actual.id}) NO pertenece a la carrera del estudiante (Carrera ID: {est.carrera.id}). Pertenece a Carrera ID: {est.semestre_actual.carrera_id}")
            else:
                print("⚠️ NO TIENE SEMESTRE ACTUAL ASIGNADO")

            # 3. Asignaturas que le tocan ver (según semestre actual)
            if est.semestre_actual:
                pensum_items = Pensum.query.filter_by(semestre_id=est.semestre_actual.id).all()
                if pensum_items:
                    print(f"\n   📚 Asignaturas del Semestre {est.semestre_actual.numero_semestre}:")
                    for p in pensum_items:
                        asig = p.asignatura
                        obligatoria = "Obligatoria" if p.es_obligatoria else "Electiva"
                        print(f"      - {asig.codigo} {asig.nombre} ({obligatoria})")
                else:
                    print(f"   ⚠️ El Semestre {est.semestre_actual.numero_semestre} no tiene asignaturas registradas en el Pensum.")

            # 4. Verificar Inscripciones
            inscripciones = Inscripcion.query.filter_by(estudiante_id=est.id).all()
            if inscripciones:
                print(f"\n   📝 Inscripciones Activas ({len(inscripciones)}):")
                for insc in inscripciones:
                    seccion = insc.seccion
                    asig_nombre = seccion.asignatura.nombre if seccion.asignatura else "DESCONOCIDA"
                    asig_codigo = seccion.asignatura.codigo if seccion.asignatura else "???"
                    profesor = seccion.profesor.nombre_completo if seccion.profesor else "SIN PROFESOR"
                    print(f"      - {asig_codigo} {asig_nombre} | Sección: {seccion.codigo_seccion} | Prof: {profesor} | Estado: {insc.estado.value}")
            else:
                print("\n   ⚠️ El estudiante NO tiene inscripciones registradas.")

if __name__ == "__main__":
    verify_students()
