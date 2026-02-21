from .persona import db
from datetime import datetime


class Aula(db.Model):
    __tablename__ = 'aulas'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(50), unique=True, nullable=False)  # Ej: "AL10", "AL11"
    descripcion = db.Column(db.Text)

    # Relaciones
    horarios = db.relationship('SeccionHorario', back_populates='aula', lazy='dynamic')

    @property
    def nombre_completo(self):
        """Retorna el nombre completo del aula"""
        return f"Aula {self.codigo}"

    def to_dict(self):
        return {
            'id': self.id,
            'codigo': self.codigo,
            'nombre_completo': self.nombre_completo,
            'descripcion': self.descripcion
        }

    def __repr__(self):
        return f'<Aula {self.codigo}>'
