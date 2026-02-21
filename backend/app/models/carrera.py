from .persona import db
from datetime import datetime


class Carrera(db.Model):
    __tablename__ = 'carreras'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(10), unique=True, nullable=False)
    nombre = db.Column(db.String(255), nullable=False)
    descripcion = db.Column(db.Text)
    duracion_semestres = db.Column(db.Integer, nullable=False)
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    semestres = db.relationship('Semestre', back_populates='carrera', lazy='dynamic', cascade='all, delete-orphan')
    estudiantes = db.relationship('Persona', back_populates='carrera', lazy='dynamic')

    def to_dict(self, include_semestres=False):
        data = {
            'id': self.id,
            'codigo': self.codigo,
            'nombre': self.nombre,
            'descripcion': self.descripcion,
            'duracion_semestres': self.duracion_semestres,
            'activo': self.activo
        }

        if include_semestres:
            data['semestres'] = [sem.to_dict() for sem in self.semestres]

        return data

    def __repr__(self):
        return f'<Carrera {self.codigo} - {self.nombre}>'
