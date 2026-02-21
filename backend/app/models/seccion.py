from .persona import db
from datetime import datetime


class Seccion(db.Model):
    __tablename__ = 'secciones'
    __table_args__ = {'schema': 'unexca'}

    id = db.Column(db.Integer, primary_key=True)
    # periodo_id removed - periodos_academicos table no longer exists
    asignatura_id = db.Column(db.Integer, db.ForeignKey('unexca.asignaturas.id', ondelete='RESTRICT'), nullable=False)
    profesor_id = db.Column(db.Integer, db.ForeignKey('unexca.personas.id', ondelete='RESTRICT'), nullable=False)
    codigo_seccion = db.Column(db.String(10), nullable=False)  # Ej: "A", "B", "01", "02"
    capacidad_maxima = db.Column(db.Integer, default=30)
    modalidad = db.Column(db.String(50))  # Ej: "Presencial", "Virtual", "Semipresencial"
    turno = db.Column(db.String(50))  # Ej: "Matutino", "Vespertino", "Nocturno"
    nucleo = db.Column(db.String(100))  # Ej: "Altagracia"
    activo = db.Column(db.Boolean, default=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)
    actualizado_en = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    # periodo relationship removed - periodos_academicos table no longer exists
    asignatura = db.relationship('Asignatura', back_populates='secciones')
    profesor = db.relationship('Persona', foreign_keys=[profesor_id], back_populates='secciones_profesor')
    horarios = db.relationship('SeccionHorario', back_populates='seccion', lazy='dynamic', cascade='all, delete-orphan')
    inscripciones = db.relationship('Inscripcion', back_populates='seccion', lazy='dynamic')
    evaluaciones = db.relationship('Evaluacion', back_populates='seccion', lazy='dynamic', cascade='all, delete-orphan')

    @property
    def inscritos_count(self):
        """Cuenta los estudiantes inscritos activos"""
        from .inscripcion import EstadoInscripcion
        return self.inscripciones.filter_by(estado=EstadoInscripcion.activa, activo=True).count()

    @property
    def cupos_disponibles(self):
        """Calcula cupos disponibles"""
        return self.capacidad_maxima - self.inscritos_count

    @property
    def tiene_cupo(self):
        """Verifica si tiene cupo disponible"""
        return self.cupos_disponibles > 0

    @property
    def nombre_completo(self):
        """Retorna nombre completo de la sección (ej: MAT101 - Sección A)"""
        if self.asignatura:
            return f"{self.asignatura.codigo} - Sección {self.codigo_seccion}"
        return f"Sección {self.codigo_seccion}"

    def to_dict(self, include_horarios=False, include_profesor=False):
        data = {
            'id': self.id,
            # 'periodo_id': removed
            'asignatura_id': self.asignatura_id,
            'profesor_id': self.profesor_id,
            'codigo_seccion': self.codigo_seccion,
            'nombre_completo': self.nombre_completo,
            'capacidad_maxima': self.capacidad_maxima,
            'modalidad': self.modalidad,
            'turno': self.turno,
            'nucleo': self.nucleo,
            'inscritos': self.inscritos_count,
            'cupos_disponibles': self.cupos_disponibles,
            'tiene_cupo': self.tiene_cupo,
            'activo': self.activo
        }

        if self.asignatura:
            data['asignatura'] = self.asignatura.to_dict()

        if include_profesor and self.profesor:
            data['profesor'] = {
                'id': self.profesor.id,
                'nombre_completo': self.profesor.nombre_completo,
                'identificacion': self.profesor.identificacion_completa
            }

        if include_horarios:
            data['horarios'] = [h.to_dict() for h in self.horarios if h.activo]

        return data

    def __repr__(self):
        return f'<Seccion {self.nombre_completo}>'
