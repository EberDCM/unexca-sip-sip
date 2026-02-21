from .persona import db
from datetime import datetime


class Semestre(db.Model):
    __tablename__ = 'semestres'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    carrera_id = db.Column(db.Integer, db.ForeignKey('unexca.carreras.id', ondelete='RESTRICT'), nullable=False)
    numero_semestre = db.Column('numero', db.Integer, nullable=False)
    nombre = db.Column(db.String(100))

    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    carrera = db.relationship('Carrera', back_populates='semestres')
    pensums = db.relationship('Pensum', back_populates='semestre', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self, include_pensum=False):
        data = {
            'id': self.id,
            'carrera_id': self.carrera_id,
            'numero_semestre': self.numero_semestre,
            'nombre': self.nombre,

            'activo': self.activo
        }

        if include_pensum:
            data['asignaturas'] = [p.asignatura.to_dict() for p in self.pensums if p.asignatura]

        return data

    def __repr__(self):
        return f'<Semestre {self.numero_semestre} - {self.nombre}>'
