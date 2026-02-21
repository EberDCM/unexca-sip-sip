from .persona import db
from datetime import datetime
import enum


class EstadoInscripcion(enum.Enum):
    activa = 'activa'
    retirada = 'retirada'
    aprobada = 'aprobada'
    reprobada = 'reprobada'


class Inscripcion(db.Model):
    __tablename__ = 'inscripciones'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    estudiante_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='RESTRICT'), nullable=False)
    seccion_id = db.Column(db.Integer, db.ForeignKey('unexca.secciones.id', ondelete='RESTRICT'), nullable=False)
    fecha_inscripcion = db.Column(db.DateTime, default=datetime.utcnow)
    estado = db.Column(db.Enum(EstadoInscripcion, name='estado_inscripcion', schema='unexca', create_type=False), default=EstadoInscripcion.activa)
    nota_final = db.Column(db.Numeric(5, 2))  # Campo Nuevo
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    estudiante = db.relationship('Persona', foreign_keys=[estudiante_id], back_populates='inscripciones')
    seccion = db.relationship('Seccion', back_populates='inscripciones')
    calificaciones = db.relationship('Calificacion', back_populates='inscripcion', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_seccion=False, include_estudiante=False):
        data = {
            'id': self.id,
            'estudiante_id': self.estudiante_id,
            'seccion_id': self.seccion_id,
            'fecha_inscripcion': self.fecha_inscripcion.isoformat() if self.fecha_inscripcion else None,
            'estado': self.estado.value,
            'nota_final': float(self.nota_final) if self.nota_final else None,
            'activo': self.activo
        }

        if include_estudiante and self.estudiante:
            data['estudiante'] = {
                'id': self.estudiante.id,
                'nombre_completo': self.estudiante.nombre_completo,
                'identificacion': self.estudiante.identificacion_completa
            }

        if include_seccion and self.seccion:
            data['seccion'] = self.seccion.to_dict(include_horarios=True, include_profesor=True)

        return data

    def __repr__(self):
        return f'<Inscripcion ID:{self.id} Estudiante:{self.estudiante_id} Sección:{self.seccion_id}>'
