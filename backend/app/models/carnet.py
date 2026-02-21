from .persona import db
from datetime import datetime, timedelta


class Carnet(db.Model):
    __tablename__ = 'carnets'
    __table_args__ = {'schema': 'unexca'}  # Cambiado a schema unexca para consistencia

    id = db.Column(db.Integer, primary_key=True)
    persona_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='CASCADE'), nullable=False)
    fecha_emision = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_vencimiento = db.Column(db.DateTime)
    ruta_imagen = db.Column(db.String(255))

    # Relación con Persona
    persona = db.relationship('Persona', backref='carnets')

    def __init__(self, persona_id, duracion_meses=12):
        """
        Inicializar carnet para una persona
        """
        self.persona_id = persona_id
        self.fecha_emision = datetime.utcnow()
        self.fecha_vencimiento = self.fecha_emision + timedelta(days=30 * duracion_meses)

    def to_dict(self):
        return {
            'id': self.id,
            'persona_id': self.persona_id,
            'fecha_emision': self.fecha_emision.isoformat() if self.fecha_emision else None,
            'fecha_vencimiento': self.fecha_vencimiento.isoformat() if self.fecha_vencimiento else None,
            'ruta_imagen': self.ruta_imagen
        }

    def esta_vigente(self):
        """Verifica si el carnet está vigente"""
        if not self.fecha_vencimiento:
            return False
        return datetime.utcnow() < self.fecha_vencimiento

    def __repr__(self):
        return f'<Carnet ID:{self.id} Persona:{self.persona_id}>'
