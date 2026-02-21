from .persona import db
from datetime import datetime


class Asignatura(db.Model):
    __tablename__ = 'asignaturas'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    codigo = db.Column(db.String(20), unique=True, nullable=False)
    nombre = db.Column(db.String(255), nullable=False)
    creditos = db.Column(db.Integer, default=3)
    horas_semanales = db.Column(db.Integer, default=4)

    # Relaciones
    secciones = db.relationship('Seccion', back_populates='asignatura', lazy='dynamic')
    pensums = db.relationship('Pensum', back_populates='asignatura', lazy='dynamic')
    
    # Prerrequisitos (Materia requiere de...)
    prerrequisitos_reversos = db.relationship('Prerrequisito', 
                                    foreign_keys='Prerrequisito.asignatura_id', 
                                    back_populates='asignatura', 
                                    lazy='dynamic', 
                                    cascade='all, delete-orphan')
    
    # Asignaturas que prela (Materia es requisito de...)
    asignaturas_que_prela = db.relationship('Prerrequisito', 
                                   foreign_keys='Prerrequisito.prerrequisito_id', 
                                   back_populates='requisito', 
                                   lazy='dynamic')

    @property
    def prerrequisitos(self):
        """Devuelve los objetos Asignatura que son requisito para esta"""
        return [p.requisito for p in self.prerrequisitos_reversos if p.activo]

    def to_dict(self):
        return {
            'id': self.id,
            'codigo': self.codigo,
            'nombre': self.nombre,
            'creditos': self.creditos,
            'horas_semanales': self.horas_semanales
        }

    def __repr__(self):
        return f'<Asignatura {self.codigo} - {self.nombre}>'
