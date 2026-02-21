from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import enum

db = SQLAlchemy()

# Enums según la base de datos - valores en minúsculas para coincidir con PostgreSQL
class TipoPersona(enum.Enum):
    estudiante = 'estudiante'
    profesor = 'profesor'
    administrativo = 'administrativo'
    director = 'director'

class TipoIdentificacion(enum.Enum):
    V = 'V'  # Venezolano
    E = 'E'  # Extranjero
    P = 'P'  # Pasaporte
    G = 'G'  # Gubernamental
    J = 'J'  # Jurídico

class TipoGenero(enum.Enum):
    M = 'M'  # Masculino
    F = 'F'  # Femenino
    O = 'O'  # Otro

class Persona(db.Model):
    __tablename__ = 'personas'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    tipo = db.Column(db.Enum(TipoPersona, name='tipo_persona', schema='unexca', create_type=False), nullable=False)
    tipo_identificacion = db.Column(db.Enum(TipoIdentificacion, name='tipo_identificacion', schema='unexca', create_type=False), default=TipoIdentificacion.V, nullable=False)
    numero_identificacion = db.Column(db.String(20), nullable=False, unique=True, index=True)
    primer_nombre = db.Column(db.String(100), nullable=False)
    segundo_nombre = db.Column(db.String(100))
    primer_apellido = db.Column(db.String(100), nullable=False)
    segundo_apellido = db.Column(db.String(100))
    fecha_nacimiento = db.Column(db.Date)
    genero = db.Column(db.Enum(TipoGenero, name='tipo_genero', schema='unexca', create_type=False))
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    correos = db.relationship('Correo', back_populates='persona', lazy='dynamic', cascade='all, delete-orphan')
    telefonos = db.relationship('Telefono', back_populates='persona', lazy='dynamic', cascade='all, delete-orphan')
    direcciones = db.relationship('Direccion', back_populates='persona', lazy='dynamic', cascade='all, delete-orphan')

    # Relaciones específicas por tipo
    # Como profesor
    secciones_profesor = db.relationship('Seccion', foreign_keys='Seccion.profesor_id', back_populates='profesor', lazy='dynamic')

    # Como estudiante
    carrera_id = db.Column(db.Integer, db.ForeignKey('unexca.carreras.id', ondelete='RESTRICT'), nullable=True)
    carrera = db.relationship('Carrera', back_populates='estudiantes')
    semestre_actual_id = db.Column(db.Integer, db.ForeignKey('unexca.semestres.id', ondelete='SET NULL'), nullable=True)
    semestre_actual = db.relationship('Semestre', foreign_keys=[semestre_actual_id])
    inscripciones = db.relationship('Inscripcion', foreign_keys='Inscripcion.estudiante_id', back_populates='estudiante', lazy='dynamic')

    # Password hash (para login)
    password_hash = db.Column(db.String(255))

    def set_password(self, password):
        """Establece el hash de la contraseña"""
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        """Verifica la contraseña (soporta hash y texto plano para migración)"""
        if not self.password_hash:
            return False
        # Si el hash comienza con los prefijos típicos de werkzeug, es un hash real
        if self.password_hash.startswith(('pbkdf2:', 'scrypt:', 'sha256:')):
            return check_password_hash(self.password_hash, password)
        # Si no, es texto plano (para desarrollo/migración)
        return self.password_hash == password

    @property
    def nombre_completo(self):
        """Retorna el nombre completo de la persona"""
        nombres = [self.primer_nombre]
        if self.segundo_nombre:
            nombres.append(self.segundo_nombre)
        nombres.append(self.primer_apellido)
        if self.segundo_apellido:
            nombres.append(self.segundo_apellido)
        return ' '.join(nombres)

    @property
    def identificacion_completa(self):
        """Retorna la identificación completa (ej: V-12345678)"""
        return f"{self.tipo_identificacion.value}-{self.numero_identificacion}"

    def to_dict(self, include_relaciones=False):
        """Convierte el objeto a diccionario"""
        data = {
            'id': self.id,
            'tipo': self.tipo.value,
            'tipo_identificacion': self.tipo_identificacion.value,
            'numero_identificacion': self.numero_identificacion,
            'identificacion_completa': self.identificacion_completa,
            'primer_nombre': self.primer_nombre,
            'segundo_nombre': self.segundo_nombre,
            'primer_apellido': self.primer_apellido,
            'segundo_apellido': self.segundo_apellido,
            'nombre_completo': self.nombre_completo,
            'fecha_nacimiento': self.fecha_nacimiento.isoformat() if self.fecha_nacimiento else None,
            'genero': self.genero.value if self.genero else None,
            'activo': self.activo,
            'creado_en': self.creado_en.isoformat() if self.creado_en else None
        }

        if include_relaciones:
            data['correos'] = [correo.to_dict() for correo in self.correos]
            data['telefonos'] = [tel.to_dict() for tel in self.telefonos]
            data['direcciones'] = [dir.to_dict() for dir in self.direcciones]
            
            # Agregar carrera si es estudiante
            if self.carrera:
                data['carrera'] = self.carrera.to_dict()

        return data

    def __repr__(self):
        return f'<Persona {self.nombre_completo} ({self.identificacion_completa})>'
