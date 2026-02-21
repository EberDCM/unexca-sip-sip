from datetime import datetime

from .persona import db
from .semestre import Semestre  # ya existe en tu proyecto


class MateriaProfesor(db.Model):
    """
    MVP: materias asociadas al profesor por trayecto/semestre (catálogo unexca.semestres).
    """
    __tablename__ = "materias_profesor"
    __table_args__ = {"schema": "unexca"}

    id = db.Column(db.Integer, primary_key=True)
    nombre = db.Column(db.String(255), nullable=False)

    # ✅ normalizado: FK a unexca.semestres(id)
    semestre_id = db.Column(
        db.Integer,
        db.ForeignKey("unexca.semestres.id"),
        nullable=False,
        index=True,
    )

    horario = db.Column(db.String(100), nullable=True)
    profesor_cedula = db.Column(db.String(20), nullable=True)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)

    # relaciones
    semestre = db.relationship(Semestre, lazy="joined")
    notas = db.relationship(
        "NotaProfesor",
        back_populates="materia",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class NotaProfesor(db.Model):
    __tablename__ = "notas_profesor"
    __table_args__ = {"schema": "unexca"}

    id = db.Column(db.Integer, primary_key=True)
    estudiante_cedula = db.Column(db.String(20), nullable=False, index=True)

    materia_id = db.Column(
        db.Integer,
        db.ForeignKey("unexca.materias_profesor.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    descripcion = db.Column(db.String(100), nullable=False)
    peso_porcentaje = db.Column(db.Numeric(5, 2), nullable=False)
    puntaje = db.Column(db.Numeric(5, 2), nullable=False)
    creado_en = db.Column(db.DateTime, default=datetime.utcnow)

    materia = db.relationship("MateriaProfesor", back_populates="notas")
