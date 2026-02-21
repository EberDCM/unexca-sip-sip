from .persona import db
from datetime import datetime
import enum


class DiaSemana(enum.Enum):
    LUN = 'LUN'
    MAR = 'MAR'
    MIE = 'MIE'
    JUE = 'JUE'
    VIE = 'VIE'
    SAB = 'SAB'
    DOM = 'DOM'


class SeccionHorario(db.Model):
    __tablename__ = 'seccion_horarios'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    seccion_id = db.Column(db.Integer, db.ForeignKey('unexca.secciones.id', ondelete='CASCADE'), nullable=False)
    # Use the existing enum type in schema `unexca` (from the DB dump)
    # so inserts/selects don't fail due to type/name mismatch.
    dia = db.Column(db.Enum(DiaSemana, name='dia_semana', schema='unexca'), nullable=False)
    hora_inicio = db.Column(db.Time, nullable=False)
    hora_fin = db.Column(db.Time, nullable=False)
    aula_id = db.Column(db.Integer, db.ForeignKey('unexca.aulas.id', ondelete='SET NULL'))
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    seccion = db.relationship('Seccion', back_populates='horarios')
    aula = db.relationship('Aula', back_populates='horarios')

    def se_solapa_con(self, otro_horario):
        """Verifica si este horario se solapa con otro"""
        if self.dia != otro_horario.dia:
            return False

        # Verificar si los horarios se solapan
        return not (self.hora_fin <= otro_horario.hora_inicio or
                   otro_horario.hora_fin <= self.hora_inicio)

    @property
    def horario_formateado(self):
        """Retorna el horario en formato legible (ej: LUN 08:00-10:00)"""
        return f"{self.dia.value} {self.hora_inicio.strftime('%H:%M')}-{self.hora_fin.strftime('%H:%M')}"

    def to_dict(self, include_aula=False):
        data = {
            'id': self.id,
            'seccion_id': self.seccion_id,
            'dia': self.dia.value,
            'hora_inicio': self.hora_inicio.strftime('%H:%M'),
            'hora_fin': self.hora_fin.strftime('%H:%M'),
            'horario_formateado': self.horario_formateado,
            'activo': self.activo
        }

        if include_aula and self.aula:
            data['aula'] = self.aula.to_dict()

        return data

    def __repr__(self):
        return f'<SeccionHorario {self.horario_formateado}>'
