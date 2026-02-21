from .persona import db
from datetime import datetime
import enum

# Enums para tipos de contacto - valores en minúsculas para coincidir con PostgreSQL
class TipoCorreo(enum.Enum):
    personal = 'personal'
    institucional = 'institucional'
    trabajo = 'trabajo'
    otro = 'otro'

class TipoTelefono(enum.Enum):
    movil = 'movil'
    casa = 'casa'
    trabajo = 'trabajo'
    otro = 'otro'

class TipoDireccion(enum.Enum):
    casa = 'casa'
    trabajo = 'trabajo'
    otro = 'otro'


class Correo(db.Model):
    __tablename__ = 'correos'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    persona_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='CASCADE'), nullable=False)
    correo = db.Column(db.String(255), nullable=False)
    tipo = db.Column(db.Enum(TipoCorreo, name='tipo_correo', schema='unexca', create_type=False), nullable=False)
    es_principal = db.Column(db.Boolean, default=False)
    verificado = db.Column(db.Boolean, default=False)
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relación con Persona
    persona = db.relationship('Persona', back_populates='correos')

    def to_dict(self):
        return {
            'id': self.id,
            'correo': self.correo,
            'tipo': self.tipo.value if self.tipo else None,
            'es_principal': self.es_principal,
            'verificado': self.verificado,
            'activo': self.activo
        }

    def __repr__(self):
        return f'<Correo {self.correo} ({self.tipo.value if self.tipo else "N/A"})>'


class Telefono(db.Model):
    __tablename__ = 'telefonos'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    persona_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='CASCADE'), nullable=False)
    tipo = db.Column(db.Enum(TipoTelefono, name='tipo_telefono', schema='unexca', create_type=False), nullable=False)
    codigo_pais = db.Column(db.String(10))
    numero = db.Column(db.String(20), nullable=False)
    es_principal = db.Column(db.Boolean, default=False)
    es_whatsapp = db.Column(db.Boolean, default=False)
    activo = db.Column(db.Boolean, default=True)

    # Relación con Persona
    persona = db.relationship('Persona', back_populates='telefonos')

    def to_dict(self):
        return {
            'id': self.id,
            'numero': self.numero,
            'codigo_pais': self.codigo_pais,
            'tipo': self.tipo.value if self.tipo else None,
            'es_principal': self.es_principal,
            'es_whatsapp': self.es_whatsapp,
            'activo': self.activo
        }

    def __repr__(self):
        return f'<Telefono {self.numero} ({self.tipo.value if self.tipo else "N/A"})>'


class Direccion(db.Model):
    __tablename__ = 'direcciones'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    persona_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='CASCADE'), nullable=False)
    tipo = db.Column(db.Enum(TipoDireccion, name='tipo_direccion', schema='unexca', create_type=False), nullable=False)
    linea1 = db.Column(db.Text, nullable=False)
    linea2 = db.Column(db.Text)
    ciudad = db.Column(db.String(100))
    estado = db.Column(db.String(100))
    codigo_postal = db.Column(db.String(20))
    pais = db.Column(db.String(100))
    es_principal = db.Column(db.Boolean, default=False)
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relación con Persona
    persona = db.relationship('Persona', back_populates='direcciones')

    def to_dict(self):
        return {
            'id': self.id,
            'tipo': self.tipo.value if self.tipo else None,
            'linea1': self.linea1,
            'linea2': self.linea2,
            'ciudad': self.ciudad,
            'estado': self.estado,
            'codigo_postal': self.codigo_postal,
            'pais': self.pais,
            'es_principal': self.es_principal,
            'activo': self.activo
        }

    def __repr__(self):
        return f'<Direccion {self.ciudad}, {self.estado} ({self.tipo.value if self.tipo else "N/A"})>'
