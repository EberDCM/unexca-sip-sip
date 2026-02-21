from .persona import db
from datetime import datetime

class Prerrequisito(db.Model):
    __tablename__ = 'prerrequisitos'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    asignatura_id = db.Column(db.Integer, db.ForeignKey('unexca.asignaturas.id', ondelete='CASCADE'), nullable=False)
    prerrequisito_id = db.Column(db.Integer, db.ForeignKey('unexca.asignaturas.id', ondelete='CASCADE'), nullable=False)
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)

    # Relaciones
    asignatura = db.relationship('Asignatura', foreign_keys=[asignatura_id], back_populates='prerrequisitos_reversos')
    requisito = db.relationship('Asignatura', foreign_keys=[prerrequisito_id], back_populates='asignaturas_que_prela')

    def to_dict(self):
        return {
            'id': self.id,
            'asignatura_id': self.asignatura_id,
            'prerrequisito_id': self.prerrequisito_id,
            'nombre_requisito': self.requisito.nombre if self.requisito else None,
            'codigo_requisito': self.requisito.codigo if self.requisito else None,
            'activo': self.activo
        }

    def __repr__(self):
        return f'<Prerrequisito {self.id}: {self.asignatura_id} requiere {self.prerrequisito_id}>'
