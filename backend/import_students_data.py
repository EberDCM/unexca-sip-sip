"""
Script para importar datos de estudiantes desde CSV
Ejecutar: python import_students_data.py
"""

from app import create_app, db
from app.models.persona import Persona, TipoPersona, TipoIdentificacion
from app.models.carrera import Carrera
from app.models.semestre import Semestre
import csv
import re

def parse_nombre_completo(apellido_str, nombre_str):
    """
    Parsea los nombres y apellidos de los campos del CSV
    apellido_str: puede ser "Apellido1 Apellido2" o "Apellido1"
    nombre_str: puede ser "Nombre1 Nombre2" o "Nombre1"
    """
    # Limpiar espacios extras
    apellido_str = ' '.join(apellido_str.strip().split())
    nombre_str = ' '.join(nombre_str.strip().split())
    
    # Separar apellidos
    apellidos = apellido_str.split()
    primer_apellido = apellidos[0] if len(apellidos) > 0 else ""
    segundo_apellido = ' '.join(apellidos[1:]) if len(apellidos) > 1 else None
    
    # Separar nombres
    nombres = nombre_str.split()
    primer_nombre = nombres[0] if len(nombres) > 0 else ""
    segundo_nombre = ' '.join(nombres[1:]) if len(nombres) > 1 else None
    
    return primer_nombre, segundo_nombre, primer_apellido, segundo_apellido

def mapear_carrera(nombre_carrera):
    """
    Mapea el nombre de carrera del CSV al código en la base de datos
    """
    mapeo = {
        'informatica': 'INFO',
        'informática': 'INFO',
        'turismo': 'TUR',
        'contabilidad': 'CP',  # Contaduría Pública
        'contaduria publica': 'CP',
        'contaduría pública': 'CP',
        'trabajo social': 'TS',
        'administracion': 'ADM',
        'administración': 'ADM'
    }
    
    nombre_lower = nombre_carrera.lower().strip()
    return mapeo.get(nombre_lower, None)

def importar_estudiantes():
    """Importa estudiantes desde el archivo CSV"""
    
    app = create_app()
    
    with app.app_context():
        print("👨‍🎓 Iniciando importación de estudiantes...\n")
        
        # Leer el archivo CSV
        csv_path = r'C:\Users\User\Downloads\estudiantes.csv'
        
        estudiantes_creados = 0
        estudiantes_actualizados = 0
        estudiantes_error = 0
        
        with open(csv_path, 'r', encoding='utf-8') as file:
            # Detectar si tiene BOM
            csv_reader = csv.DictReader(file)
            
            for idx, row in enumerate(csv_reader, start=2):  # start=2 porque la línea 1 es header
                try:
                    # Extraer datos del CSV
                    cedula = str(row['cedula']).strip()
                    apellido = row['apellido'].strip()
                    nombre = row['nombre'].strip()
                    carrera_nombre = row['carrera'].strip()
                    nucleo = row['nucleo'].strip()
                    
                    # Validar cédula (saltar si es 0 o vacío)
                    if not cedula or cedula == '0' or cedula == '':
                        print(f"  ⚠️  Línea {idx}: Cédula inválida, saltando registro")
                        estudiantes_error += 1
                        continue
                    
                    # Parsear nombres y apellidos
                    primer_nombre, segundo_nombre, primer_apellido, segundo_apellido = parse_nombre_completo(
                        apellido, nombre
                    )
                    
                    # Mapear carrera
                    codigo_carrera = mapear_carrera(carrera_nombre)
                    if not codigo_carrera:
                        print(f"  ⚠️  Línea {idx}: Carrera '{carrera_nombre}' no reconocida, saltando")
                        estudiantes_error += 1
                        continue
                    
                    # Buscar carrera en BD
                    carrera = Carrera.query.filter_by(codigo=codigo_carrera).first()
                    if not carrera:
                        print(f"  ⚠️  Línea {idx}: Carrera '{codigo_carrera}' no encontrada en BD, saltando")
                        estudiantes_error += 1
                        continue
                    
                    # Buscar el primer semestre de la carrera
                    primer_semestre = Semestre.query.filter_by(
                        carrera_id=carrera.id,
                        numero_semestre=1
                    ).first()
                    
                    # Verificar si el estudiante ya existe
                    estudiante = Persona.query.filter_by(
                        numero_identificacion=cedula
                    ).first()
                    
                    if estudiante:
                        # Actualizar datos existentes
                        estudiante.primer_nombre = primer_nombre
                        estudiante.segundo_nombre = segundo_nombre
                        estudiante.primer_apellido = primer_apellido
                        estudiante.segundo_apellido = segundo_apellido
                        estudiante.carrera_id = carrera.id
                        if primer_semestre:
                            estudiante.semestre_actual_id = primer_semestre.id
                        estudiante.set_password('1234')
                        
                        print(f"  🔄 Actualizado: {estudiante.nombre_completo} (C.I: {cedula})")
                        estudiantes_actualizados += 1
                    else:
                        # Crear nuevo estudiante
                        estudiante = Persona(
                            tipo=TipoPersona.estudiante,
                            tipo_identificacion=TipoIdentificacion.V,
                            numero_identificacion=cedula,
                            primer_nombre=primer_nombre,
                            segundo_nombre=segundo_nombre,
                            primer_apellido=primer_apellido,
                            segundo_apellido=segundo_apellido,
                            carrera_id=carrera.id,
                            semestre_actual_id=primer_semestre.id if primer_semestre else None,
                            activo=True
                        )
                        estudiante.set_password('1234')
                        db.session.add(estudiante)
                        
                        print(f"  ✅ Creado: {estudiante.nombre_completo} (C.I: {cedula}) - {carrera.nombre}")
                        estudiantes_creados += 1
                    
                    # Commit cada 10 estudiantes para evitar perder todo si hay error
                    if (estudiantes_creados + estudiantes_actualizados) % 10 == 0:
                        db.session.commit()
                
                except Exception as e:
                    print(f"  ❌ Error en línea {idx}: {str(e)}")
                    estudiantes_error += 1
                    db.session.rollback()
        
        # Commit final
        try:
            db.session.commit()
            print(f"\n✨ Importación completada!")
            print(f"📊 Resumen:")
            print(f"   ✅ Estudiantes creados: {estudiantes_creados}")
            print(f"   🔄 Estudiantes actualizados: {estudiantes_actualizados}")
            print(f"   ❌ Errores: {estudiantes_error}")
            print(f"   📚 Total en BD: {Persona.query.filter_by(tipo=TipoPersona.estudiante).count()}")
            
        except Exception as e:
            print(f"\n❌ Error al hacer commit final: {str(e)}")
            db.session.rollback()

if __name__ == '__main__':
    importar_estudiantes()
