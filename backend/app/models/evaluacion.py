from .persona import db
from datetime import datetime


class Evaluacion(db.Model):
    __tablename__ = 'evaluaciones'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    seccion_id = db.Column(db.Integer, db.ForeignKey('unexca.secciones.id', ondelete='CASCADE'), nullable=False)
    nombre = db.Column(db.String(100), nullable=False)  # Ajustado a 100 char como en DB
    porcentaje = db.Column(db.Numeric(5, 2))  # Campo existente en DB
    fecha = db.Column(db.Date)  # Campo existente en DB
    activo = db.Column(db.Boolean, default=True)  # Campo existente en DB
    creado_en = db.Column(db.DateTime, default=datetime.utcnow) # Campo existente en DB
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow) # Campo existente en DB

    # Relaciones
    seccion = db.relationship('Seccion', back_populates='evaluaciones')
    calificaciones = db.relationship('Calificacion', back_populates='evaluacion', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'seccion_id': self.seccion_id,
            'nombre': self.nombre,
            'porcentaje': float(self.porcentaje) if self.porcentaje else 0.0,
            'fecha': self.fecha.isoformat() if self.fecha else None,
            'activo': self.activo
        }

    def __repr__(self):
        return f'<Evaluacion {self.nombre} - Sección:{self.seccion_id}>'


class Calificacion(db.Model):
    __tablename__ = 'calificaciones'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    inscripcion_id = db.Column(db.Integer, db.ForeignKey('unexca.inscripciones.id', ondelete='CASCADE'), nullable=False)
    evaluacion_id = db.Column(db.Integer, db.ForeignKey('unexca.evaluaciones.id', ondelete='CASCADE'), nullable=False)
    nota = db.Column(db.Numeric(5, 2))  # La nota obtenida

    # Relaciones
    inscripcion = db.relationship('Inscripcion', back_populates='calificaciones')
    evaluacion = db.relationship('Evaluacion', back_populates='calificaciones')

    def to_dict(self, include_evaluacion=False):
        data = {
            'id': self.id,
            'inscripcion_id': self.inscripcion_id,
            'evaluacion_id': self.evaluacion_id,
            'nota': float(self.nota) if self.nota else None
        }

        if include_evaluacion and self.evaluacion:
            data['evaluacion'] = self.evaluacion.to_dict()

        return data

    def __repr__(self):
        return f'<Calificacion Inscripción:{self.inscripcion_id} Evaluación:{self.evaluacion_id} Nota:{self.nota}>'
