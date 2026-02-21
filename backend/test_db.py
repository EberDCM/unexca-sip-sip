
print("Iniciando script de prueba...")
try:
    from app import create_app
    print("Módulo app importado.")
    app = create_app()
    print("App creada.")
    from app.models.persona import db, Persona
    print("Modelos importados.")
    
    with app.app_context():
        print("Dentro del contexto de la app.")
        count = Persona.query.count()
        print(f"Total personas: {count}")
except Exception as e:
    print(f"ERROR: {e}")
