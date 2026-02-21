from .persona import db
from datetime import datetime


class Pensum(db.Model):
    __tablename__ = 'pensum'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    semestre_id = db.Column(db.Integer, db.ForeignKey('unexca.semestres.id', ondelete='CASCADE'), nullable=False)
    asignatura_id = db.Column(db.Integer, db.ForeignKey('unexca.asignaturas.id', ondelete='RESTRICT'), nullable=False)
    es_obligatoria = db.Column(db.Boolean, default=True)

    # Relaciones
    semestre = db.relationship('Semestre', back_populates='pensums')
    asignatura = db.relationship('Asignatura', back_populates='pensums')

    def to_dict(self):
        data = {
            'id': self.id,
            'semestre_id': self.semestre_id,
            'asignatura_id': self.asignatura_id,
            'es_obligatoria': self.es_obligatoria
        }

        if self.asignatura:
            data['asignatura'] = self.asignatura.to_dict()

        if self.semestre:
            data['semestre'] = {
                'id': self.semestre.id,
                'numero': self.semestre.numero_semestre,
                'nombre': self.semestre.nombre
            }

        return data

    def __repr__(self):
        return f'<Pensum Semestre:{self.semestre_id} Asignatura:{self.asignatura_id}>'
