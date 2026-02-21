#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script para importar datos desde Excel a la base de datos
IMPORTANTE: Normaliza datos, elimina duplicados, maneja mayúsculas/minúsculas
"""

import pandas as pd
import sys
import os
import re
from datetime import datetime, date, time
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Añadir el directorio app al sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app, db
from app.models.persona import Persona, TipoPersona, TipoIdentificacion, TipoGenero
from app.models.carrera import Carrera
from app.models.asignatura import Asignatura
from app.models.aula import Aula
from app.models.semestre import Semestre
from app.models.periodo_academico import PeriodoAcademico
from app.models.seccion import Seccion
from app.models.seccion_horario import SeccionHorario, DiaSemana
from app.models.contacto import Correo, Telefono, TipoCorreo, TipoTelefono

class DataImporter:
    def __init__(self, app, dry_run=False):
        self.app = app
        self.dry_run = dry_run
        self.stats = {
            'carreras': 0,
            'asignaturas': 0,
            'aulas': 0,
            'profesores': 0,
            'secciones': 0,
            'horarios': 0,
            'correos': 0,
            'telefonos': 0
        }
        
    def normalize_text(self, text):
        """Normaliza texto: elimina espacios extras, capitaliza correctamente"""
        if pd.isna(text) or text is None:
            return None
        
        text = str(text).strip()
        if not text:
            return None
            
        # Eliminar espacios múltiples
        text = re.sub(r'\s+', ' ', text)
        
        return text
    
    def normalize_name(self, name):
        """Normaliza nombres propios (primera letra mayúscula)"""
        if not name:
            return None
        
        name = self.normalize_text(name)
        if not name:
            return None
        
        # Convertir a título (cada palabra con primera mayúscula)
        return name.title()
    
    def normalize_codigo(self, codigo):
        """Normaliza códigos (mayúsculas, sin espacios)"""
        if not codigo:
            return None
        
        codigo = str(codigo).strip().upper()
        codigo = re.sub(r'\s+', '', codigo)  # Eliminar todos los espacios
        
        return codigo if codigo else None
    
    def parse_cedula(self, cedula_value):
        """Extrae el número de cédula limpio"""
        if pd.isna(cedula_value) or cedula_value is None:
            return None
        
        # Convertir a string y limpiar
        cedula = str(cedula_value).strip()
        
        # Remover caracteres no numéricos
        cedula = re.sub(r'[^0-9]', '', cedula)
        
        # Validación: si es muy larga (ej: > 12 dígitos), probablemente sea un error o un teléfono
        if len(cedula) > 12:
            return None
        
        return cedula if cedula else None
    
    def parse_telefono(self, telefono_value):
        """Normaliza número de teléfono"""
        if pd.isna(telefono_value) or telefono_value is None:
            return None
        
        # Convertir a string y limpiar
        telefono = str(telefono_value).strip()
        
        # Remover caracteres no numéricos
        telefono = re.sub(r'[^0-9]', '', telefono)
        
        # Los teléfonos venezolanos tienen 11 dígitos (0414XXXXXXX)
        # Si hay múltiples números concatenados, tomar solo los primeros 15 dígitos
        if len(telefono) > 15:
            telefono = telefono[:15]  # Truncar a 15 caracteres máximo
        
        return telefono if telefono and len(telefono) >= 7 else None
    
    def parse_email(self, email_value):
        """Extrae emails de un campo (puede contener múltiples separados por comas/espacios)"""
        if pd.isna(email_value) or email_value is None:
            return []
        
        email_str = str(email_value).strip()
        
        # Buscar todos los emails en el string
        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        emails = re.findall(email_pattern, email_str)
        
        return [e.lower() for e in emails]
    
    def parse_nombre_profesor(self, nombre):
        """Parsea el nombre del profesor para extraer primer nombre, segundo nombre, apellidos"""
        if not nombre:
            return None, None, None, None
        
        nombre = self.normalize_name(nombre)
        partes = nombre.split()
        
        if len(partes) == 0:
            return None, None, None, None
        elif len(partes) == 1:
            return partes[0], None, None, None
        elif len(partes) == 2:
            return partes[0], None, partes[1], None
        elif len(partes) == 3:
            return partes[0], partes[1], partes[2], None
        else:
            # 4 o más partes: asumimos dos nombres y dos apellidos
            return partes[0], partes[1], partes[2], ' '.join(partes[3:])
    
    def parse_trayecto_semestre(self, trayecto_str):
        """Convierte TRAYECTO-SEMESTRE a número de semestre
        Ej: I-I → 1, I-II → 2, II-I → 3, II-II → 4, III-I → 5, etc.
        """
        if pd.isna(trayecto_str) or not trayecto_str:
            return None
        
        # Normalizar: convertir a mayúsculas y quitar espacios
        trayecto_str = str(trayecto_str).strip().upper()
        
        # Mapeo de trayecto-semestre a número
        mapeo = {
            'I-I': 1,
            'I-II': 2,
            'II-I': 3,
            'II-II': 4,
            'III-I': 5,
            'III-II': 6,
            'IV-I': 7,
            'IV-II': 8,
            'V-I': 9,
            'V-II': 10
        }
        
        return mapeo.get(trayecto_str)
    
    def parse_dia(self, dia_str):
        """Convierte día en español a enum DiaSemana"""
        if pd.isna(dia_str) or not dia_str:
            return None
        
        dia_str = str(dia_str).strip().upper()
        
        mapeo = {
            'LUNES': DiaSemana.LUN,
            'MARTES': DiaSemana.MAR,
            'MIERCOLES': DiaSemana.MIE,
            'MIÉRCOLES': DiaSemana.MIE,
            'JUEVES': DiaSemana.JUE,
            'VIERNES': DiaSemana.VIE,
            'SABADO': DiaSemana.SAB,
            'SÁBADO': DiaSemana.SAB,
            'DOMINGO': DiaSemana.DOM
        }
        
        return mapeo.get(dia_str)
    
    def parse_hora(self, hora_str):
        """Parsea string de hora a objeto time"""
        if pd.isna(hora_str) or not hora_str:
            return None
        
        hora_str = str(hora_str).strip()
        
        # Limpiar formato común: "8:00:a 9:20" -> extraer primera hora
        # Patrones comunes: "HH:MM", "H:MM", "HH:MM:a HH:MM"
        
        # Intentar extraer hora de inicio si hay rango
        if 'a' in hora_str.lower():
            partes = re.split(r'\s*a\s*', hora_str, flags=re.IGNORECASE)
            hora_str = partes[0].strip()
        
        # Limpiar caracteres extras
        hora_str = hora_str.replace(':', ':').strip()
        
        # Intentar parsear
        try:
            # Formato HH:MM
            if ':' in hora_str:
                partes = hora_str.split(':')
                hora = int(partes[0])
                minuto = int(partes[1][:2])  # Solo primeros 2 dígitos
                return time(hora, minuto)
            else:
                # Solo hora
                hora = int(hora_str)
                return time(hora, 0)
        except:
            return None
    
    def parse_horario_completo(self, horario_str):
        """Parsea un string de horario completo (ej: '8:00:a 9:20')"""
        if pd.isna(horario_str) or not horario_str:
            return None, None
        
        horario_str = str(horario_str).strip()
        
        # Separar por 'a' o '-'
        sep_pattern = r'\s*[aA]\s*|\s*-\s*'
        partes = re.split(sep_pattern, horario_str)
        
        if len(partes) != 2:
            return None, None
        
        hora_inicio = self.parse_hora(partes[0])
        hora_fin = self.parse_hora(partes[1])
        
        return hora_inicio, hora_fin
    
    def import_data(self, excel_path):
        """Importa todos los datos del Excel"""
        print(f"\n{'='*80}")
        print(f"INICIANDO IMPORTACIÓN DE DATOS")
        print(f"Modo: {'DRY RUN (sin guardar)' if self.dry_run else 'REAL (guardando en BD)'}")
        print(f"{'='*80}\n")
        
        with self.app.app_context():
            try:
                # Leer Excel
                print("📖 Leyendo archivo Excel...")
                df = pd.read_excel(excel_path, header=None, skiprows=11)  # Saltar las primeras 11 filas, sin header
                
                # Establecer el search_path para que los triggers encuentren los tipos
                db.session.execute(text("SET search_path TO unexca, public"))
                
                # Asignar nombres de columnas manualmente basado en el análisis
                column_names = [
                    'No', 'GRUPO', 'CONDICIÓN', 'CÓDIGO', 'UNIDAD CURRICULAR',
                    'TRAYECTO-SEMESTRE', 'PNF', 'TURNO', 'NUCLEO',
                    'DÍA 1', 'HORA D-1', 'AULA 1',
                    'DÍA 2', 'HORA D-2', 'AULA 2',
                    'SEDE', 'SEMANA', 'PROFESOR',  'C.I.', 'CONTACTO', 'E-MAIL',
                    'Unnamed_21', 'Unnamed_22'
                ]
                df.columns = column_names
                
                print(f"   ✓ {len(df)} filas leídas\n")
                
                # Paso 1: Importar Carreras
                print("1️⃣  Importando Carreras...")
                self.import_carreras(df)
                
                # Paso 2: Importar Asignaturas
                print("\n2️⃣  Importando Asignaturas...")
                self.import_asignaturas(df)
                
                # Paso 3: Importar Aulas
                print("\n3️⃣  Importando Aulas...")
                self.import_aulas(df)
                
                # Paso 4: Importar Profesores
                print("\n4️⃣  Importando Profesores...")
                self.import_profesores(df)
                
                # Paso 5: Crear/verificar Periodo Académico
                print("\n5️⃣  Creando Periodo Académico 2024-2...")
                periodo = self.get_or_create_periodo()
                
                # Paso 6: Crear Estructura de Pensum
                self.import_pensum(df)

                # Paso 7: Importar Secciones y Horarios
                print("\n8️⃣  Importando Secciones y Horarios...")
                self.import_secciones(df, periodo)
                
                if not self.dry_run:
                    db.session.commit()
                    print("\n✅ Cambios guardados en la base de datos")
                else:
                    db.session.rollback()
                    print("\n⚠️  DRY RUN: Cambios no guardados (rollback)")
                
                # Mostrar estadísticas
                print(f"\n{'='*80}")
                print("RESUMEN DE IMPORTACIÓN")
                print(f"{'='*80}")
                for key, value in self.stats.items():
                    print(f"  {key.capitalize()}: {value}")
                print(f"{'='*80}\n")
                
            except Exception as e:
                db.session.rollback()
                print(f"\n❌ ERROR: {str(e)}")
                import traceback
                traceback.print_exc()
                raise
    
    def import_carreras(self, df):
        """Importa carreras únicas desde el Excel"""
        # Obtener PNFs únicos
        pnfs_col = 'PNF'  # Sin espacio al final
        if pnfs_col not in df.columns:
            print(f"   ⚠️  Columna '{pnfs_col}' no encontrada")
            return
        
        pnfs_unicos = df[pnfs_col].dropna().unique()
        
        for pnf_nombre in pnfs_unicos:
            pnf_nombre = self.normalize_text(pnf_nombre)
            if not pnf_nombre:
                continue
            
            # Generar código automático
            codigo = ''.join([palabra[0] for palabra in pnf_nombre.split()[:3]]).upper()
            
            # Verificar si ya existe
            carrera = Carrera.query.filter_by(codigo=codigo).first()
            if not carrera:
                carrera = Carrera(
                    codigo=codigo,
                    nombre=pnf_nombre,
                    descripcion=f"PNF en {pnf_nombre}",
                    duracion_semestres=8,  # Valor por defecto
                    activo=True
                )
                db.session.add(carrera)
                self.stats['carreras'] += 1
                print(f"   + Carrera: {codigo} - {pnf_nombre}")
    
    def import_asignaturas(self, df):
        """Importa asignaturas únicas"""
        codigo_col = 'CÓDIGO'
        nombre_col = 'UNIDAD CURRICULAR'
        
        if codigo_col not in df.columns or nombre_col not in df.columns:
            print("   ⚠️  Columnas no encontradas")
            return
        
        # Obtener asignaturas únicas por código
        asignaturas_df = df[[codigo_col, nombre_col]].drop_duplicates(subset=[codigo_col])
        
        for _, row in asignaturas_df.iterrows():
            codigo = self.normalize_codigo(row[codigo_col])
            nombre = self.normalize_name(row[nombre_col])
            
            if not codigo or not nombre:
                continue
            
            # Verificar si ya existe
            asignatura = Asignatura.query.filter_by(codigo=codigo).first()
            if not asignatura:
                asignatura = Asignatura(
                    codigo=codigo,
                    nombre=nombre,
                    creditos=3,  # Valor por defecto
                    horas_semanales=4,  # Valor por defecto
                    activo=True
                )
                db.session.add(asignatura)
                self.stats['asignaturas'] += 1
                print(f"   + Asignatura: {codigo} - {nombre}")
    
    def import_aulas(self, df):
        """Importa aulas únicas"""
        aula_cols = ['AULA 1', 'AULA 2']
        aulas_unicas = set()
        
        for col in aula_cols:
            if col in df.columns:
                aulas = df[col].dropna().unique()
                for aula in aulas:
                    aula_codigo = self.normalize_codigo(aula)
                    if aula_codigo:
                        aulas_unicas.add(aula_codigo)
        
        for codigo_aula in sorted(aulas_unicas):
            # Verificar si ya existe
            aula = Aula.query.filter_by(codigo=codigo_aula).first()
            if not aula:
                aula = Aula(
                    codigo=codigo_aula,
                    descripcion=f"Aula {codigo_aula}",
                    activo=True
                )
                db.session.add(aula)
                self.stats['aulas'] += 1
                print(f"   + Aula: {codigo_aula}")
    
    def import_profesores(self, df):
        """Importa profesores con sus contactos"""
        nombre_col = 'PROFESOR'
        ci_col = 'C.I.'
        contacto_col = 'CONTACTO'
        email_col = 'E-MAIL'
        
        # Obtener profesores únicos por CI
        profesores_df = df[[nombre_col, ci_col, contacto_col, email_col]].copy()
        profesores_df = profesores_df.dropna(subset=[nombre_col])
        profesores_df = profesores_df.drop_duplicates(subset=[ci_col])
        
        for _, row in profesores_df.iterrows():
            nombre = self.normalize_name(row[nombre_col])
            cedula = self.parse_cedula(row[ci_col])
            
            if not nombre:
                continue
            
            # Si no tiene cédula, usar nombre como identificador único
            if not cedula:
                # Generar un número único basado en el nombre
                cedula = str(abs(hash(nombre)) % 100000000)
            
            # Parsear nombre
            primer_nombre, segundo_nombre, primer_apellido, segundo_apellido = self.parse_nombre_profesor(nombre)
            
            if not primer_nombre or not primer_apellido:
                print(f"   ⚠️  Salteando profesor con nombre incompleto: {nombre}")
                continue
            
            # Verificar si ya existe
            profesor = Persona.query.filter_by(numero_identificacion=cedula).first()
            if not profesor:
                profesor = Persona(
                    tipo=TipoPersona.profesor,
                    tipo_identificacion=TipoIdentificacion.V,
                    numero_identificacion=cedula,
                    primer_nombre=primer_nombre,
                    segundo_nombre=segundo_nombre,
                    primer_apellido=primer_apellido,
                    segundo_apellido=segundo_apellido,
                    activo=True
                )
                db.session.add(profesor)
                db.session.flush()  # Para obtener el ID
                
                self.stats['profesores'] += 1
                print(f"   + Profesor: {profesor.nombre_completo} (CI: {cedula})")
                
                # Agregar emails
                emails = self.parse_email(row[email_col])
                for idx, email in enumerate(emails):
                    # Verificar si el correo ya existe
                    correo_existente = Correo.query.filter_by(correo=email).first()
                    if not correo_existente:
                        correo = Correo(
                            persona_id=profesor.id,
                            correo=email,
                            tipo=TipoCorreo.personal,
                            es_principal=(idx == 0),
                            activo=True
                        )
                        db.session.add(correo)
                        self.stats['correos'] += 1
                
                # Agregar teléfono
                telefono = self.parse_telefono(row[contacto_col])
                if telefono:
                    tel = Telefono(
                        persona_id=profesor.id,
                        tipo=TipoTelefono.movil,
                        numero=telefono,
                        es_principal=True,
                        es_whatsapp=True,
                        activo=True
                    )
                    db.session.add(tel)
                    self.stats['telefonos'] += 1
    
    def get_or_create_periodo(self):
        """Obtiene o crea el periodo académico 2024-2"""
        periodo = PeriodoAcademico.query.filter_by(codigo='2024-2').first()
        
        if not periodo:
            periodo = PeriodoAcademico(
                codigo='2024-2',
                nombre='Periodo 2024-II',
                fecha_inicio=date(2024, 9, 1),
                fecha_fin=date(2025, 1, 31),
                inscripcion_inicio=date(2024, 8, 1),
                inscripcion_fin=date(2024, 8, 31),
                activo=True
            )
            db.session.add(periodo)
            db.session.flush()
            print(f"   + Periodo: {periodo.nombre}")
        else:
            print(f"   ✓ Periodo existente: {periodo.nombre}")
        
        return periodo
    

    def import_pensum(self, df):
        """Importa la estructura del pensum (Semestres y relación con Asignaturas)"""
        print("\n7️⃣  Importando Pensum (Semestres y Materias)...")
        
        pnf_col = 'PNF'
        trayecto_col = 'TRAYECTO-SEMESTRE'
        codigo_col = 'CÓDIGO'
        
        if not all(col in df.columns for col in [pnf_col, trayecto_col, codigo_col]):
            print("   ⚠️  Faltan columnas necesarias para importar pensum")
            return

        # Iterar sobre las filas únicas de asignaturas
        # Agrupamos por carrera, semestre y asignatura para evitar duplicados en el loop
        pensum_df = df[[pnf_col, trayecto_col, codigo_col]].drop_duplicates()
        
        for _, row in pensum_df.iterrows():
            # 1. Obtener Carrera
            pnf_nombre = self.normalize_text(row[pnf_col])
            if not pnf_nombre:
                continue
            
            codigo_carrera = ''.join([palabra[0] for palabra in pnf_nombre.split()[:3]]).upper()
            carrera = Carrera.query.filter_by(codigo=codigo_carrera).first()
            
            if not carrera:
                continue

            # 2. Obtener Semestre
            numero_semestre = self.parse_trayecto_semestre(row[trayecto_col])
            if not numero_semestre:
                continue
                
            # Buscar o crear Semestre
            semestre = Semestre.query.filter_by(
                carrera_id=carrera.id,
                numero_semestre=numero_semestre
            ).first()
            
            if not semestre:
                semestre = Semestre(
                    carrera_id=carrera.id,
                    numero_semestre=numero_semestre,
                    nombre=f"Semestre {numero_semestre}",
                    activo=True
                )
                db.session.add(semestre)
                db.session.flush() # Para obtener ID
                # print(f"   + Semestre creado: {semestre}")

            # 3. Obtener Asignatura
            codigo_asignatura = self.normalize_codigo(row[codigo_col])
            if not codigo_asignatura:
                continue
                
            asignatura = Asignatura.query.filter_by(codigo=codigo_asignatura).first()
            if not asignatura:
                continue

            # 4. Crear relación en Pensum
            from app.models.pensum import Pensum
            
            pensum_entry = Pensum.query.filter_by(
                semestre_id=semestre.id,
                asignatura_id=asignatura.id
            ).first()
            
            if not pensum_entry:
                pensum_entry = Pensum(
                    semestre_id=semestre.id,
                    asignatura_id=asignatura.id,
                    es_obligatoria=True,
                    activo=True
                )
                db.session.add(pensum_entry)
                # print(f"   + Pensum: {carrera.codigo} Sem{numero_semestre} -> {asignatura.nombre}")
                
        # Commit intermedio si no es dry run para asegurar que los semestres existan
        if not self.dry_run:
            db.session.commit()
            print("   ✓ Estructura de Pensum actualizada")
        else:
             print("   ✓ Simulación de Pensum completada")

    def import_secciones(self, df, periodo):
        """Importa secciones con sus horarios"""
        codigo_asig_col = 'CÓDIGO'
        grupo_col = 'GRUPO'
        profesor_col = 'PROFESOR'
        ci_col = 'C.I.'
        dia1_col = 'DÍA 1'
        hora1_col = 'HORA D-1'
        aula1_col = 'AULA 1'
        dia2_col = 'DÍA 2'
        hora2_col = 'HORA D-2'
        aula2_col = 'AULA 2'
        modalidad_col = 'CONDICIÓN'
        turno_col = 'TURNO'
        nucleo_col = 'NUCLEO'
        
        print(f"   Procesando {len(df)} filas...")
        
        for idx, row in df.iterrows():
            codigo_asig = self.normalize_codigo(row[codigo_asig_col])
            if not codigo_asig:
                continue
            
            # Buscar asignatura
            asignatura = Asignatura.query.filter_by(codigo=codigo_asig).first()
            if not asignatura:
                continue
            
            # Buscar profesor
            cedula_prof = self.parse_cedula(row[ci_col])
            nombre_prof = self.normalize_name(row[profesor_col])
            
            if not cedula_prof and nombre_prof:
                cedula_prof = str(abs(hash(nombre_prof)) % 100000000)
            
            profesor = Persona.query.filter_by(numero_identificacion=cedula_prof).first()
            if not profesor:
                continue
            
            # Código de sección
            grupo = row[grupo_col] if not pd.isna(row[grupo_col]) else 0
            codigo_seccion = str(int(grupo)) if isinstance(grupo, (int, float)) else str(grupo)
            
            # Normalizar modalidad, turno, nucleo
            modalidad = self.normalize_name(row[modalidad_col]) if modalidad_col in df.columns and not pd.isna(row[modalidad_col]) else None
            turno = self.normalize_name(row[turno_col]) if turno_col in df.columns and not pd.isna(row[turno_col]) else None
            nucleo = self.normalize_name(row[nucleo_col]) if nucleo_col in df.columns and not pd.isna(row[nucleo_col]) else 'Altagracia'
            
            # Verificar si la sección ya existe
            seccion_existente = Seccion.query.filter_by(
                periodo_id=periodo.id,
                asignatura_id=asignatura.id,
                codigo_seccion=codigo_seccion
            ).first()
            
            if seccion_existente:
                continue  # Ya existe, saltar
            
            # Crear sección
            seccion = Seccion(
                periodo_id=periodo.id,
                asignatura_id=asignatura.id,
                profesor_id=profesor.id,
                codigo_seccion=codigo_seccion,
                capacidad_maxima=30,
                modalidad=modalidad,
                turno=turno,
                nucleo=nucleo,
                activo=True
            )
            db.session.add(seccion)
            db.session.flush()  # Para obtener ID
            
            self.stats['secciones'] += 1
            
            # Crear horarios
            horarios_importados = 0
            
            # Crear horarios
            horarios_importados = 0
            
            # Horario 1
            dia1 = self.parse_dia(row[dia1_col])
            hora1_str = row[hora1_col]
            if dia1 and not pd.isna(hora1_str):
                hora_inicio, hora_fin = self.parse_horario_completo(hora1_str)
                if hora_inicio and hora_fin:
                    aula1_codigo = self.normalize_codigo(row[aula1_col])
                    aula1 = Aula.query.filter_by(codigo=aula1_codigo).first() if aula1_codigo else None
                    
                    try:
                        # Usar nested transaction para capturar error de choque de horario
                        with db.session.begin_nested():
                            horario1 = SeccionHorario(
                                seccion_id=seccion.id,
                                dia=dia1,
                                hora_inicio=hora_inicio,
                                hora_fin=hora_fin,
                                aula_id=aula1.id if aula1 else None,
                                activo=True
                            )
                            db.session.add(horario1)
                            db.session.flush()
                        horarios_importados += 1
                    except Exception as e:
                        print(f"   ⚠️  Error al guardar horario 1 (choque): {str(e).splitlines()[0]}")

            # Horario 2 (si existe)
            dia2 = self.parse_dia(row[dia2_col])
            hora2_str = row[hora2_col]
            if dia2 and not pd.isna(hora2_str):
                hora_inicio, hora_fin = self.parse_horario_completo(hora2_str)
                if hora_inicio and hora_fin:
                    aula2_codigo = self.normalize_codigo(row[aula2_col])
                    aula2 = Aula.query.filter_by(codigo=aula2_codigo).first() if aula2_codigo else None
                    
                    try:
                        # Usar nested transaction para capturar error de choque de horario
                        with db.session.begin_nested():
                            horario2 = SeccionHorario(
                                seccion_id=seccion.id,
                                dia=dia2,
                                hora_inicio=hora_inicio,
                                hora_fin=hora_fin,
                                aula_id=aula2.id if aula2 else None,
                                activo=True
                            )
                            db.session.add(horario2)
                            db.session.flush()
                        horarios_importados += 1
                    except Exception as e:
                        print(f"   ⚠️  Error al guardar horario 2 (choque): {str(e).splitlines()[0]}")
            
            self.stats['horarios'] += horarios_importados
            
            if (idx + 1) % 100 == 0:
                print(f"   Procesadas {idx + 1} filas...")


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Importar datos desde Excel')
    parser.add_argument('--dry-run', action='store_true', help='Ejecutar sin guardar cambios')
    parser.add_argument('--file', default=r"C:\Users\User\Downloads\OF. AC. ALTAGRACIA.xls", help='Ruta al archivo Excel')
    
    args = parser.parse_args()
    
    # Crear app Flask
    app = create_app()
    
    # Iniciar importación
    importer = DataImporter(app, dry_run=args.dry_run)
    importer.import_data(args.file)
