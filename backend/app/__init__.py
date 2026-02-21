from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os
from sqlalchemy import event
from sqlalchemy.engine import Engine

# Importar db desde el modelo base
from .models.persona import db

# Importar todos los modelos para que SQLAlchemy los registre
from .models.persona import Persona, TipoPersona, TipoIdentificacion, TipoGenero
from .models.contacto import Correo, Telefono, Direccion, TipoCorreo, TipoTelefono, TipoDireccion
from .models.carrera import Carrera
from .models.semestre import Semestre
from .models.asignatura import Asignatura
from .models.aula import Aula
# from .models.periodo_academico import PeriodoAcademico  # REMOVED - table deleted
from .models.seccion import Seccion
from .models.seccion_horario import SeccionHorario, DiaSemana
from .models.pensum import Pensum
from .models.prerrequisito import Prerrequisito
from .models.inscripcion import Inscripcion, EstadoInscripcion
from .models.evaluacion import Evaluacion, Calificacion
from .models.carnet import Carnet
from .models.profesor_notas import MateriaProfesor, NotaProfesor

# Importar blueprints
from .routes.auth_routes import auth_bp
from .routes.constancy_routes import constancy_bp
from .routes.carnet_routes import carnet_bp
from .routes.inscription_routes import inscription_bp
from .routes.calificaciones_routes import calificaciones_bp
from .routes.materias_routes import materias_bp
from .routes.profesor_notas_routes import profesor_notas_bp
from .routes.profesor_inscripciones_routes import profesor_inscripciones_bp


def create_app():
    app = Flask(__name__)
    
    # Deshabilitar redirección estricta de trailing slashes
    app.url_map.strict_slashes = False

    # Configuración PostgreSQL (por .env / variables de entorno)
    # - Preferimos DATABASE_URL si existe
    # - Si no, armamos con DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASS
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        db_host = os.getenv('DB_HOST', 'localhost')
        db_port = os.getenv('DB_PORT', '5432')
        db_name = os.getenv('DB_NAME', 'unexca')
        db_user = os.getenv('DB_USER', 'postgres')
        db_pass = os.getenv('DB_PASS', '1234')
        database_url = f"postgresql+psycopg2://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}?options=-csearch_path%3Dunexca,public"

    # ------------------------------------------------------------------
    # IMPORTANT: Ensure PostgreSQL search_path includes schema `unexca`.
    # Some triggers/functions in the provided dump reference tables
    # without schema qualification (e.g. FROM evaluaciones).
    #
    # Users often provide DATABASE_URL without the `options=-c search_path=...`
    # parameter, so we normalize it here.
    # ------------------------------------------------------------------
    if database_url and 'search_path' not in database_url:
        joiner = '&' if '?' in database_url else '?'
        database_url = f"{database_url}{joiner}options=-csearch_path%3Dunexca,public"
        

    app.config['SQLALCHEMY_DATABASE_URI'] = database_url

    # Extra safety: force connect_args as well.
    # This helps even if a connection is created before event listeners.
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'connect_args': {
            'options': '-c search_path=unexca,public'
        }
    }

    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SQLALCHEMY_ECHO'] = False  # Cambiar a True para debug de queries
    app.config['JWT_SECRET_KEY'] = '7481592630'

    # Configuración CORS más explícita
    CORS(app, resources={
        r"/api/*": {
            "origins": "*", 
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"], 
            "allow_headers": ["Content-Type", "Authorization", "ngrok-skip-browser-warning"]
        }
    })

    # Inicializar extensiones
    db.init_app(app)
    JWTManager(app)

    # ------------------------------------------------------------------
    # Fallback: set search_path on every DB-API connection.
    # (With ENGINE_OPTIONS above, this is mostly redundant but harmless.)
    # ------------------------------------------------------------------
    @event.listens_for(Engine, "connect")
    def _set_search_path(dbapi_connection, connection_record):
        try:
            cursor = dbapi_connection.cursor()
            cursor.execute("SET search_path TO unexca, public")
            cursor.close()
        except Exception:
            # Don't block app startup if DB driver doesn't support it.
            pass

    # Registrar blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(constancy_bp, url_prefix='/api/constancy')
    app.register_blueprint(carnet_bp, url_prefix='/api/carnet')
    app.register_blueprint(inscription_bp, url_prefix='/api/inscription')
    app.register_blueprint(calificaciones_bp, url_prefix='/api/calificaciones')
    app.register_blueprint(materias_bp, url_prefix='/api/materias')
    app.register_blueprint(profesor_notas_bp, url_prefix='/api/profesor-notas')
    app.register_blueprint(profesor_inscripciones_bp, url_prefix='/api/profesor')

    # Crear tablas si no existen (solo para desarrollo)
    # En producción usar migraciones con Alembic
    with app.app_context():
        # Comentar esta línea en producción
        # db.create_all()
        pass

    return app
