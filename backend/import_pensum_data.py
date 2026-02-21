"""
Script para importar datos de pensum desde el archivo SQL
Este script NO borra las asignaturas existentes, solo agrega las nuevas
Ejecutar: python import_pensum_data.py
"""

from app import create_app, db
from app.models.carrera import Carrera
from app.models.semestre import Semestre
from app.models.asignatura import Asignatura
from app.models.pensum import Pensum
from sqlalchemy import text
import re

def limpiar_datos_pensum():
    """Elimina datos de pensum y semestres, pero NO asignaturas (por las secciones existentes)"""
    print("🗑️  Limpiando datos de pensum y semestres...")
    
    try:
        # Eliminar solo pensum y semestres
        # NO eliminamos asignaturas porque podrían estar siendo usadas por secciones
        deleted_pensum = Pensum.query.delete()
        print(f"  ✅ Eliminados {deleted_pensum} registros de pensum")
        
        deleted_semestres = Semestre.query.delete()
        print(f"  ✅ Eliminados {deleted_semestres} registros de semestres")
        
        # NO eliminar carreras ni asignaturas porque están siendo usadas
        # deleted_carreras = Carrera.query.delete()
        
        db.session.commit()
        print("  ✅ Datos limpiados correctamente\n")
        
    except Exception as e:
        print(f"  ❌ Error al limpiar datos: {str(e)}")
        db.session.rollback()
        raise

def generar_codigo_asignatura(nombre):
    """Genera un código único para una asignatura basado en su nombre"""
    # Tomar las primeras letras de cada palabra
    palabras = nombre.upper().split()
    codigo = ''.join(palabra[:3] for palabra in palabras[:3])
    return codigo[:10]  # Limitar a 10 caracteres

def get_or_create_carrera(codigo, nombre, descripcion, duracion_semestres):
    """Obtiene una carrera existente o crea una nueva"""
    # Buscar por código o por nombre (las carreras existentes pueden tener códigos diferentes)
    carrera = Carrera.query.filter_by(nombre=nombre).first()
    
    if not carrera:
        # Si no existe por nombre, buscar por código
        carrera = Carrera.query.filter_by(codigo=codigo).first()
    
    if carrera:
        print(f"  ℹ️  Carrera '{nombre}' ya existe (ID: {carrera.id}, Código: {carrera.codigo}), se reutilizará")
        # NO actualizar el código para no romper referencias existentes
        carrera.descripcion = descripcion
        carrera.duracion_semestres = duracion_semestres
        return carrera
    else:
        carrera = Carrera(
            codigo=codigo,
            nombre=nombre,
            descripcion=descripcion,
            duracion_semestres=duracion_semestres
        )
        db.session.add(carrera)
        db.session.flush()
        print(f"  ✅ Carrera '{nombre}' creada")
        return carrera


def importar_pensum():
    """Importa toda la estructura de pensum desde el archivo SQL"""
    
    app = create_app()
    
    with app.app_context():
        print("📚 Iniciando importación de pensum...\n")
        
        # Limpiar datos existentes
        limpiar_datos_pensum()
        
        # Diccionario para almacenar asignaturas ya creadas (evitar duplicados)
        asignaturas_dict = {}
        
        # Cargar asignaturas existentes en el diccionario
        for asig in Asignatura.query.all():
            asignaturas_dict[asig.nombre] = asig
        print(f"  ℹ️  Se encontraron {len(asignaturas_dict)} asignaturas existentes que se reutilizarán\n")
        
        # INFORMÁTICA
        print("📖 Importando carrera: Informática")
        carrera_info = get_or_create_carrera(
            codigo='INFO',
            nombre='Informática',
            descripcion='Programa Nacional de Formación en Informática',
            duracion_semestres=8
        )
        
        # Semestres de Informática
        semestres_info = [
            (1, 'Trayecto I / Semestre I', ['ACTIVIDADES ACREDITABLES I', 'ALGORÍTMICA Y PROGRAMACIÓN MÓDULO I', 
                                            'ARQUITECTURA DEL COMPUTADOR MÓDULO I', 'INGLÉS I MÓDULO I', 
                                            'MATEMÁTICA I MÓDULO I', 'PROYECTO SOCIO TECNOLÓGICO I MÓDULO I', 
                                            'FORMACIÓN SOCIO CRÍTICA I MÓDULO I']),
            (2, 'Trayecto I / Semestre II', ['ELECTIVA I', 'INGLÉS I MÓDULO II', 'FORMACIÓN SOCIO CRÍTICA I MÓDULO II']),
            (3, 'Trayecto II / Semestre I', ['MATEMÁTICA II', 'PROGRAMACIÓN I MÓDULO I', 'REDES DE COMPUTADORAS', 
                                             'FORMACIÓN SOCIO CRÍTICA II MÓDULO I', 'INGENIERÍA DE SOFTWARE MÓDULO I', 
                                             'ACTIVIDADES ACREDITABLES II']),
            (4, 'Trayecto II / Semestre II', ['FORMACIÓN SOCIO CRÍTICA II MÓDULO II']),
            (5, 'Trayecto III / Semestre I', ['ACTIVIDADES ACREDITABLES III', 'MATEMÁTICA APLICADA', 
                                              'FORMACIÓN SOCIO CRÍTICA III MÓDULO I']),
            (6, 'Trayecto III / Semestre II', ['MODELADO DE BASE DE DATOS', 'FORMACIÓN SOCIO CRÍTICA III MÓDULO II']),
            (7, 'Trayecto IV / Semestre I', ['ACTIVIDADES ACREDITABLES IV', 'REDES AVANZADAS', 'SEGURIDAD EN INFORMÁTICA', 
                                             'PROYECTO SOCIO TECNOLÓGICO IV MÓDULO I', 'FORMACIÓN SOCIO CRÍTICA IV MÓDULO I']),
            (8, 'Trayecto IV / Semestre II', ['FORMACIÓN SOCIO CRÍTICA IV MÓDULO II', 'AUDITORÍA DE INFORMÁTICA', 
                                              'ELECTIVA IV', 'GESTIÓN DE PROYECTOS EN INFORMÁTICA', 'INGLÉS II MÓDULO II'])
        ]
        
        crear_semestres_y_asignaturas(carrera_info, semestres_info, asignaturas_dict)
        
        # TURISMO
        print("\n📖 Importando carrera: Turismo")
        carrera_turismo = get_or_create_carrera(
            codigo='TUR',
            nombre='Turismo',
            descripcion='Programa Nacional de Formación en Turismo',
            duracion_semestres=8
        )
        
        semestres_turismo = [
            (1, 'Trayecto I / Semestre I', ['NUEVA VISIÓN TERRITORIAL Y TURISMO', 'PROYECTO SOCIOINTEGRADOR I', 
                                            'IDIOMA I', 'MÉTODOS CUANTITATIVOS', 'CONTABILIDAD BÁSICA', 
                                            'LEGISLACIÓN', 'ACTIVIDADES ACREDITABLES I']),
            (2, 'Trayecto I / Semestre II', ['PROYECTO SOCIOINTEGRADOR II', 'FORMULACIÓN, EVALUACIÓN Y PLANIFICACIÓN POR PRODUCTOS', 
                                             'CONTABILIDAD APLICADA AL TURISMO', 'IDIOMA II', 'ALIMENTOS Y BEBIDAS', 
                                             'GESTIÓN DE VIAJES Y OPERACIONES TURÍSTICAS']),
            (3, 'Trayecto II / Semestre I', ['TÉCNICA Y SERVICIO TURÍSTICO AVANZADO', 'EQUIPAMIENTO, MANTENIMIENTO Y SEGURIDAD DEL ALOJAMIENTO', 
                                             'PROYECTO SOCIOINTEGRADOR III', 'GESTIÓN DE EVENTO Y PROTOCOLO', 
                                             'GESTIÓN DEL ALOJAMIENTO', 'IDIOMA III']),
            (4, 'Trayecto II / Semestre II', ['TURISMO, GESTIÓN Y AMBIENTE', 'ASOCIATIVIDAD Y COMERCIALIZACIÓN TURÍSTICA', 
                                              'PROMOCIÓN TURÍSTICA', 'ADMINISTRACIÓN Y ORGANIZACIÓN DE EMPRENDIMIENTOS FINANCIERAS DE EMPRENDIMIENTOS', 
                                              'PROYECTO IV']),
            (5, 'Trayecto III / Semestre I', ['TURISMO, GESTIÓN Y CLIENTES', 'INDICADORES DE GESTIÓN Y CUENTAS SATÉLITES', 
                                              'ESTADÍSTICA Y PRONÓSTICOS TURÍSTICOS', 'LEGISLACIÓN APLICADA AL TURISMO', 
                                              'FORMULACIÓN DE PROYECTOS TURÍSTICOS', 'MANEJO DE TIC Y PROCESOS OPERATIVOS PARA TURISMO']),
            (6, 'Trayecto III / Semestre II', ['TURISMO, ALOJAMIENTO COMERCIALIZACIÓN Y PROMOCIÓN DE LOS SERVICIOS DE ALOJAMIENTO', 
                                               'PROYECTO SOCIOINTEGRADOR IV', 'ACREDITABLE IV', 'GESTIÓN FINANCIERA DEL ALOJAMIENTO', 
                                               'MODELO SOCIO PRODUCTIVO EN LAS ORGANIZACIONES DE ALOJAMIENTO', 'IDIOMA IV']),
            (7, 'Trayecto IV / Semestre I', ['TURISMO, GESTIÓN DE EVENTOS, CEREMONIAL Y PROTOCOLO', 'IDIOMA V', 
                                             'TURISMO ALTERNATIVO', 'FORMULACIÓN Y GESTIÓN DEL PLAN DE NEGOCIOS TURÍSTICOS PARA DESTINOS', 
                                             'FORMULACIÓN DE PROYECTOS DE INFRAESTRUCTURA Y SERVICIOS PARA EMPRENDIMIENTOS TURÍSTICOS']),
            (8, 'Trayecto IV / Semestre II', ['TURISMO, TÉCNICA Y GESTIÓN FINANCIERA DE EMPRENDIMIENTOS', 
                                              'GESTIÓN DE RECREACIÓN Y ESPARCIMIENTO'])
        ]
        
        crear_semestres_y_asignaturas(carrera_turismo, semestres_turismo, asignaturas_dict)
        
        # TRABAJO SOCIAL
        print("\n📖 Importando carrera: Trabajo Social")
        carrera_ts = get_or_create_carrera(
            codigo='TS',
            nombre='Trabajo Social',
            descripcion='Programa Nacional de Formación en Trabajo Social',
            duracion_semestres=5
        )
        
        semestres_ts = [
            (1, 'Trayecto I / Semestre I', ['DESARROLLO SOCIOHISTÓRICO DEL TRABAJO SOCIAL', 'HISTORIA CONTEMPORÁNEA VENEZOLANA', 
                                            'SOCIOLOGÍA', 'ESTADÍSTICA APLICADA AL TRABAJO SOCIAL', 
                                            'TEORÍA DE TRABAJO SOCIAL CON COMUNIDADES Y GRUPOS MÓDULO I', 
                                            'PRÁCTICA PROFESIONAL I MÓDULO I', 'PROYECTO I MÓDULO I']),
            (2, 'Trayecto I / Semestre II', ['DEMOGRAFÍA']),
            (3, 'Trayecto II / Semestre I', ['ANTROPOLOGÍA SOCIOCULTURAL', 'PSICOLOGÍA SOCIAL Y TRABAJO SOCIAL I MÓDULO I', 
                                             'DERECHO APLICADO AL TRABAJO SOCIAL', 'TEORÍA DE TRABAJO SOCIAL CON PERSONAS Y FAMILIA MÓDULO I', 
                                             'PROYECTO II MÓDULO I', 'PRÁCTICA PROFESIONAL II MÓDULO I']),
            (5, 'Trayecto III / Semestre I', ['ACTIVIDAD ACREDITABLE III', 'PLANIFICACIÓN ESTRATÉGICA I', 
                                              'GESTIÓN DE LOS SERVICIOS SOCIALES MÓDULO I', 'LAS TIC Y LA GESTIÓN DE SERVICIOS SOCIALES', 
                                              'PRÁCTICA PROFESIONAL III MÓDULO I', 'PROYECTO III MÓDULO I'])
        ]
        
        crear_semestres_y_asignaturas(carrera_ts, semestres_ts, asignaturas_dict)
        
        # CONTADURÍA PÚBLICA
        print("\n📖 Importando carrera: Contaduría Pública")
        carrera_cp = get_or_create_carrera(
            codigo='CP',
            nombre='Contaduría Pública',
            descripcion='Programa Nacional de Formación en Contaduría Pública',
            duracion_semestres=8
        )
        
        semestres_cp = [
            (1, 'Trayecto I / Semestre I', ['CONTABILIDAD I (MÓDULO I)', 'MATEMÁTICA', 'FUNDAMENTOS DE LA ADMINISTRACIÓN', 
                                            'INGLÉS', 'ORIGEN Y EVOLUCIÓN DEL SISTEMA SOCIOECONÓMICO', 
                                            'TECNOLOGÍA DE LA COMUNICACIÓN E INFORMACIÓN', 'PROYECTO I (MÓDULO I)']),
            (2, 'Trayecto I / Semestre II', ['MARCO LEGAL EN LAS EMPRESAS', 'DEBERES FORMALES DEL CONTRIBUYENTE', 
                                             'ÉTICA', 'ELECTIVA I', 'OPERACIONES FINANCIERAS']),
            (3, 'Trayecto II / Semestre I', ['CONTABILIDAD II (MÓDULO I)', 'PRESUPUESTO Y CONTABILIDAD PARA ENTES PÚBLICOS', 
                                             'SISTEMA ECONÓMICO Y MODELO DE DESARROLLO (MÓDULO I)']),
            (4, 'Trayecto II / Semestre II', ['CONTABILIDAD DE COSTOS I', 'ESTADÍSTICA I', 'LEGISLACIÓN LABORAL Y SEGURIDAD SOCIAL', 
                                              'ORGANIZACIÓN Y MÉTODOS']),
            (5, 'Trayecto III / Semestre I', ['HERRAMIENTAS TECNOLÓGICAS', 'PRESUPUESTO PÚBLICO', 'CONTABILIDAD BANCARIA', 
                                              'ESTADÍSTICA APLICADA', 'DEPORTE, ARTE Y RECREACIÓN (MÓDULO I)', 
                                              'GESTIÓN Y PARTICIPACIÓN SOCIAL (MÓDULO I)', 'PROYECTO II (MÓDULO I)']),
            (6, 'Trayecto III / Semestre II', ['DEPORTE, ARTE Y RECREACIÓN (MÓDULO II)', 'DEPORTE', 'FINANZAS PÚBLICAS', 'TRIBUTACIÓN']),
            (7, 'Trayecto IV / Semestre I', ['AUDITORÍA I', 'BASES EPISTEMOLÓGICAS', 'CONTABILIDAD GUBERNAMENTAL', 
                                             'IMPUESTOS Y TASAS APLICADAS AL EJERCICIO PROFESIONAL', 
                                             'MODELOS DE INTERVENCIÓN ECONÓMICA EN AMÉRICA LATINA (MÓDULO I)', 
                                             'IDIOMA (LECTURA Y REDACCIÓN DE INFORMES)']),
            (8, 'Trayecto IV / Semestre II', ['CONTROL DE GESTIÓN', 'COMPORTAMIENTO ORGANIZACIONAL', 
                                              'MODELOS DE INTERVENCIÓN ECONÓMICA EN AMÉRICA LATINA (MÓDULO II)', 
                                              'AUDITORÍA II', 'ANÁLISIS FINANCIERO'])
        ]
        
        crear_semestres_y_asignaturas(carrera_cp, semestres_cp, asignaturas_dict)
        
        # ADMINISTRACIÓN
        print("\n📖 Importando carrera: Administración")
        carrera_adm = get_or_create_carrera(
            codigo='ADM',
            nombre='Administración',
            descripcion='Programa Nacional de Formación en Administración',
            duracion_semestres=8
        )
        
        semestres_adm = [
            (1, 'Trayecto I / Semestre I', ['CONTABILIDAD I (MÓDULO I)', 'ESTADÍSTICA', 'LENGUA ORAL Y ESCRITA', 
                                            'FORMACIÓN SOCIO CRÍTICA I', 'FUNDAMENTOS DE LA ADMINISTRACIÓN', 
                                            'MARCO JURÍDICO I', 'PROYECTO SOCIO INTEGRADOR I', 
                                            'TECNOLOGÍA DE LA INFORMACIÓN Y COMUNICACIÓN']),
            (2, 'Trayecto I / Semestre II', ['CONTABILIDAD II (MÓDULO I)', 'FORMACIÓN SOCIO CRÍTICA I', 
                                             'ELECTIVA I', 'FUNDAMENTOS DE LA ADMINISTRACIÓN', 
                                             'OPERACIONES FINANCIERAS', 'TEORÍA Y PRÁCTICA DEL MERCADEO']),
            (3, 'Trayecto II / Semestre I', ['ACTIVIDADES ACREDITABLES I', 'CONTABILIDAD III', 
                                             'FORMACIÓN SOCIO CRÍTICA II', 'GESTIÓN DEL TALENTO HUMANO', 
                                             'ORGANIZACIÓN Y SISTEMAS', 'MARCO JURÍDICO II']),
            (4, 'Trayecto II / Semestre II', ['FORMACIÓN SOCIO CRÍTICA II', 'ADMINISTRACIÓN DE COSTOS I', 
                                              'HABILIDADES DIRECTIVAS', 'PRESUPUESTO PÚBLICO Y PRIVADO']),
            (5, 'Trayecto III / Semestre I', ['HABILIDADES GERENCIALES', 'PLANIFICACIÓN Y GESTIÓN', 
                                              'FORMACIÓN SOCIO CRÍTICA III', 'PROYECTO SOCIO INTEGRADOR III', 
                                              'ACTIVIDADES ACREDITABLES II', 'CONTABILIDAD GUBERNAMENTAL']),
            (6, 'Trayecto III / Semestre II', ['ADMINISTRACIÓN DE LA PRODUCCIÓN', 'ADMINISTRACIÓN DEL MERCADEO', 
                                               'ANÁLISIS E INTERPRETACIÓN DE ESTADOS FINANCIEROS', 'ESTADÍSTICA II', 
                                               'SISTEMAS ADMINISTRATIVOS']),
            (7, 'Trayecto IV / Semestre I', ['ACTIVIDADES ACREDITABLES III', 'ADMINISTRACIÓN FINANCIERA', 
                                             'CONTROL DE GESTIÓN ADMINISTRATIVA', 'ELECTIVA IV', 
                                             'FORMULACIÓN Y EVALUACIÓN DE PROYECTOS']),
            (8, 'Trayecto IV / Semestre II', ['AUDITORÍA ADMINISTRATIVA', 'GESTIÓN PÚBLICA', 
                                              'INVESTIGACIÓN DE OPERACIONES', 'SISTEMAS FINANCIEROS'])
        ]
        
        crear_semestres_y_asignaturas(carrera_adm, semestres_adm, asignaturas_dict)
        
        # EDUCACIÓN INICIAL
        print("\n📖 Importando carrera: Educación Inicial")
        carrera_ei = get_or_create_carrera(
            codigo='EDI',
            nombre='Educación Inicial',
            descripcion='Programa Nacional de Formación en Educación Inicial',
            duracion_semestres=7
        )
        
        semestres_ei = [
            (1, 'Trayecto I / Semestre I', ['FORMACIÓN SOCIOCRÍTICA I', 'PROYECTO I', 'DINÁMICA DE GRUPO Y DESARROLLO PERSONAL', 
                                            'INTRODUCCIÓN A LA PEDAGOGÍA', 'PRÁCTICA PROFESIONAL I']),
            (3, 'Trayecto II / Semestre I', ['DIDÁCTICA GENERAL', 'PROYECTO II', 
                                             'MATEMÁTICA Y ESTADÍSTICA APLICADA A LOS SOCIOPRODUCTIVO', 
                                             'CURRÍCULO EN EL SISTEMA EDUCATIVO VENEZOLANO', 'PSICOLOGÍA EDUCATIVA', 
                                             'PRÁCTICA PROFESIONAL II']),
            (5, 'Trayecto III / Semestre I', ['PROYECTO III', 'FORMACIÓN SOCIOCRÍTICA III', 'PRÁCTICA PROFESIONAL III', 
                                              'PENSAMIENTO PEDAGÓGICO EN VENEZUELA', 'DESARROLLO DE LA LENGUA ORAL Y LA LENGUA ESCRITA', 
                                              'CULTURA ECOLÓGICA SOCIAL', 'ELECTIVA II']),
            (7, 'Trayecto IV / Semestre I', ['USO SOCIAL DE LA LENGUA', 'PRÁCTICA PROFESIONAL IV', 'EXPRESIÓN CORPORAL Y MUSICAL', 
                                             'PROYECTO IV', 'ACTIVIDAD FÍSICA, JUEGO Y RECREACIÓN'])
        ]
        
        crear_semestres_y_asignaturas(carrera_ei, semestres_ei, asignaturas_dict)
        
        # DISTRIBUCIÓN Y LOGÍSTICA
        print("\n📖 Importando carrera: Distribución y Logística")
        carrera_dl = get_or_create_carrera(
            codigo='DL',
            nombre='Distribución y Logística',
            descripcion='Programa Nacional de Formación en Distribución y Logística',
            duracion_semestres=8
        )
        
        semestres_dl = [
            (1, 'Trayecto I / Semestre I', ['FUNDAMENTOS ÉTICO POLÍTICO I', 'GEOPOLÍTICA Y PROCESOS DE INTEGRACIÓN ECONÓMICA', 
                                            'COMUNICACIÓN, COMERCIO Y RESPONSABILIDAD AMBIENTAL I', 'MATEMÁTICA APLICADA I', 
                                            'LOGÍSTICA I', 'PROYECTO I', 'ESTADÍSTICA I']),
            (2, 'Trayecto I / Semestre II', ['MATEMÁTICA APLICADA II', 'LOGÍSTICA II', 'REGULACIÓN DEL TRANSPORTE NACIONAL', 
                                             'ACREDITABLE I', 'FUNDAMENTOS ÉTICO POLÍTICO II', 
                                             'GEOPOLÍTICA Y PROCESOS DE INTEGRACIÓN ECONÓMICA', 
                                             'COMUNICACIÓN, COMERCIO Y RESPONSABILIDAD AMBIENTAL I', 'ESTADÍSTICA II']),
            (3, 'Trayecto II / Semestre I', ['CONTABILIDAD I', 'LOGÍSTICA DE PRODUCCIÓN, ENVASE Y EMBALAJE I', 
                                             'MEDIOS Y MODOS DE TRANSPORTE I']),
            (4, 'Trayecto II / Semestre II', ['ACREDITABLE II']),
            (5, 'Trayecto III / Semestre I', ['LEGISLACIÓN ADUANERA', 'MATEMÁTICA FINANCIERA', 'ENVASE Y EMBALAJE PARA EXPORTACIÓN I', 
                                              'FUNDAMENTOS ÉTICO POLÍTICO III', 'GEOPOLÍTICA, TÉCNICA INTERNACIONAL Y CONSTRUCCIÓN SOCIALISTA']),
            (6, 'Trayecto III / Semestre II', ['ENVASE Y EMBALAJE PARA EXPORTACIÓN II', 'ACREDITABLE III', 
                                               'FUNDAMENTOS ÉTICO POLÍTICO IV', 'GEOPOLÍTICA, TÉCNICA INTERNACIONAL Y CONSTRUCCIÓN SOCIALISTA', 
                                               'SISTEMA TRIBUTARIO']),
            (7, 'Trayecto IV / Semestre I', ['INVESTIGACIÓN DE OPERACIONES I', 'LOGÍSTICA DE COMERCIALIZACIÓN INTERNACIONAL I', 
                                             'OPERACIONES ADUANERAS Y COMERCIO']),
            (8, 'Trayecto IV / Semestre II', ['INVESTIGACIÓN DE OPERACIONES II', 'LOGÍSTICA DE COMERCIALIZACIÓN INTERNACIONAL II', 
                                              'ACREDITABLE IV'])
        ]
        
        crear_semestres_y_asignaturas(carrera_dl, semestres_dl, asignaturas_dict)
        
        # Commit final
        db.session.commit()
        
        print(f"\n✨ Importación completada exitosamente!")
        print(f"📊 Resumen:")
        print(f"   🎓 Carreras: {Carrera.query.count()}")
        print(f"   📚 Semestres: {Semestre.query.count()}")
        print(f"   📖 Asignaturas: {Asignatura.query.count()}")
        print(f"   🔗 Relaciones Pensum: {Pensum.query.count()}")

def crear_semestres_y_asignaturas(carrera, semestres_data, asignaturas_dict):
    """Crea semestres y asignaturas para una carrera"""
    
    for num_semestre, nombre_semestre, asignaturas_nombres in semestres_data:
        # Crear semestre
        semestre = Semestre(
            carrera_id=carrera.id,
            numero_semestre=num_semestre,
            nombre=nombre_semestre
        )
        db.session.add(semestre)
        db.session.flush()
        
        print(f"  ✅ Semestre {num_semestre}: {nombre_semestre}")
        
        # Crear asignaturas y relaciones en pensum
        for asig_nombre in asignaturas_nombres:
            # Verificar si la asignatura ya existe
            if asig_nombre in asignaturas_dict:
                asignatura = asignaturas_dict[asig_nombre]
            else:
                # Crear nueva asignatura
                codigo = generar_codigo_asignatura(asig_nombre)
                # Asegurar que el código sea único
                contador = 1
                codigo_original = codigo
                while Asignatura.query.filter_by(codigo=codigo).first() is not None:
                    codigo = f"{codigo_original}{contador}"
                    contador += 1
                
                asignatura = Asignatura(
                    codigo=codigo,
                    nombre=asig_nombre,
                    creditos=3,
                    horas_semanales=4
                )
                db.session.add(asignatura)
                db.session.flush()
                asignaturas_dict[asig_nombre] = asignatura
            
            # Crear relación en pensum
            pensum_item = Pensum(
                semestre_id=semestre.id,
                asignatura_id=asignatura.id,
                es_obligatoria=True
            )
            db.session.add(pensum_item)
        
        db.session.flush()

if __name__ == '__main__':
    importar_pensum()
