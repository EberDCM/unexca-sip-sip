"""
Templates HTML para correos electrónicos
"""
from datetime import datetime
from flask import current_app


def get_base_template(content, title="Notificación"):
    """Template base para todos los correos"""
    university_name = current_app.config.get('UNIVERSITY_NAME', 'UNEXCA')
    university_short = current_app.config.get('UNIVERSITY_SHORT_NAME', 'UNEXCA')
    university_email = current_app.config.get('UNIVERSITY_EMAIL', 'info@unexca.edu')
    university_website = current_app.config.get('UNIVERSITY_WEBSITE', 'https://www.unexca.edu')
    current_year = datetime.now().year

    return f"""
    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>{title}</title>
        <style>
            body {{
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                background-color: #f4f4f4;
                margin: 0;
                padding: 0;
            }}
            .container {{
                max-width: 600px;
                margin: 20px auto;
                background-color: #ffffff;
                border-radius: 8px;
                overflow: hidden;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }}
            .header {{
                background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%);
                color: white;
                padding: 30px 20px;
                text-align: center;
            }}
            .header h1 {{
                margin: 0;
                font-size: 24px;
                font-weight: 600;
            }}
            .header p {{
                margin: 5px 0 0 0;
                font-size: 14px;
                opacity: 0.9;
            }}
            .content {{
                padding: 30px 20px;
            }}
            .greeting {{
                font-size: 16px;
                margin-bottom: 20px;
            }}
            .info-box {{
                background-color: #f8fafc;
                border-left: 4px solid #2563eb;
                padding: 15px;
                margin: 20px 0;
                border-radius: 4px;
            }}
            .button {{
                display: inline-block;
                padding: 12px 30px;
                background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%);
                color: white;
                text-decoration: none;
                border-radius: 6px;
                margin: 20px 0;
                font-weight: 600;
            }}
            .footer {{
                background-color: #f8fafc;
                padding: 20px;
                text-align: center;
                font-size: 12px;
                color: #64748b;
                border-top: 1px solid #e2e8f0;
            }}
            .footer a {{
                color: #2563eb;
                text-decoration: none;
            }}
            table {{
                width: 100%;
                border-collapse: collapse;
                margin: 15px 0;
            }}
            th, td {{
                padding: 12px;
                text-align: left;
                border-bottom: 1px solid #e2e8f0;
            }}
            th {{
                background-color: #f1f5f9;
                font-weight: 600;
                color: #1e293b;
            }}
            .badge {{
                display: inline-block;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: 600;
            }}
            .badge-success {{
                background-color: #dcfce7;
                color: #166534;
            }}
            .badge-info {{
                background-color: #dbeafe;
                color: #1e40af;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>{university_short}</h1>
                <p>{university_name}</p>
            </div>
            <div class="content">
                {content}
            </div>
            <div class="footer">
                <p><strong>{university_name}</strong></p>
                <p>Correo: <a href="mailto:{university_email}">{university_email}</a></p>
                <p>Web: <a href="{university_website}">{university_website}</a></p>
                <p style="margin-top: 15px; color: #94a3b8;">
                    © {current_year} {university_short}. Todos los derechos reservados.
                </p>
            </div>
        </div>
    </body>
    </html>
    """


def get_welcome_template(persona):
    """Template de bienvenida para nuevos estudiantes"""
    content = f"""
        <p class="greeting">¡Hola, {persona.nombre_completo}!</p>

        <p>Te damos la más cordial bienvenida a nuestra institución. Estamos muy contentos de que formes parte de nuestra comunidad universitaria.</p>

        <div class="info-box">
            <h3 style="margin-top: 0; color: #2563eb;">Información de tu cuenta:</h3>
            <p style="margin: 5px 0;"><strong>Número de Identificación:</strong> {persona.identificacion_completa or persona.numero_identificacion}</p>
            <p style="margin: 5px 0;"><strong>Tipo de Usuario:</strong> {persona.tipo.value.title()}</p>
        </div>

        <p>A través de nuestra plataforma podrás:</p>
        <ul>
            <li>Realizar inscripciones de materias</li>
            <li>Consultar tu horario académico</li>
            <li>Generar constancias de estudios</li>
            <li>Descargar tu carnet estudiantil</li>
            <li>Actualizar tu información personal</li>
        </ul>

        <p style="margin-top: 25px;">Si tienes alguna pregunta, no dudes en contactar a nuestro equipo de soporte.</p>

        <p style="margin-top: 25px; color: #64748b; font-size: 14px;">
            <strong>Nota:</strong> Si no solicitaste esta cuenta, por favor ignora este mensaje.
        </p>
    """
    return get_base_template(content, "Bienvenido a UNEXCA")


def get_schedule_template(persona, inscripciones, periodo):
    """Template para enviar horario académico"""

    # Mapeo de días
    dias_map = {
        'LUN': 'Lunes',
        'MAR': 'Martes',
        'MIE': 'Miércoles',
        'JUE': 'Jueves',
        'VIE': 'Viernes',
        'SAB': 'Sábado',
        'DOM': 'Domingo'
    }

    # Agrupar horarios por día
    horarios_por_dia = {}

    for inscripcion in inscripciones:
        seccion = inscripcion.seccion
        for horario in seccion.horarios:
            dia = dias_map.get(horario.dia.value, horario.dia.value)
            if dia not in horarios_por_dia:
                horarios_por_dia[dia] = []

            horarios_por_dia[dia].append({
                'hora': f"{horario.hora_inicio.strftime('%H:%M')} - {horario.hora_fin.strftime('%H:%M')}",
                'materia': seccion.asignatura.nombre,
                'seccion': seccion.codigo_seccion,
                'profesor': seccion.profesor.nombre_completo if seccion.profesor else 'No asignado',
                'aula': f"{horario.aula.edificio} - {horario.aula.numero}" if horario.aula else 'Por asignar'
            })

    # Construir tabla de horarios
    tabla_horarios = ""
    orden_dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

    for dia in orden_dias:
        if dia in horarios_por_dia:
            tabla_horarios += f"""
                <tr>
                    <td colspan="5" style="background-color: #f1f5f9; font-weight: 600; color: #2563eb;">
                        {dia}
                    </td>
                </tr>
            """
            for horario in sorted(horarios_por_dia[dia], key=lambda x: x['hora']):
                tabla_horarios += f"""
                    <tr>
                        <td>{horario['hora']}</td>
                        <td>{horario['materia']} <span class="badge badge-info">{horario['seccion']}</span></td>
                        <td>{horario['profesor']}</td>
                        <td>{horario['aula']}</td>
                    </tr>
                """

    content = f"""
        <p class="greeting">Hola, {persona.nombre_completo}</p>

        <p>Te enviamos tu horario académico para el periodo <strong>{periodo.nombre if periodo else 'actual'}</strong>.</p>

        <table>
            <thead>
                <tr>
                    <th>Hora</th>
                    <th>Materia</th>
                    <th>Profesor</th>
                    <th>Aula</th>
                </tr>
            </thead>
            <tbody>
                {tabla_horarios if tabla_horarios else '<tr><td colspan="4" style="text-align: center;">No hay inscripciones registradas</td></tr>'}
            </tbody>
        </table>

        <div class="info-box">
            <p style="margin: 0;"><strong>Total de materias inscritas:</strong> {len(inscripciones)}</p>
        </div>

        <p style="margin-top: 25px;">Puedes consultar tu horario en cualquier momento desde la plataforma estudiantil.</p>
    """

    return get_base_template(content, f"Horario Académico - {periodo.nombre if periodo else 'Periodo Actual'}")


def get_constancy_template(persona, constancy_type):
    """Template para enviar constancia"""
    content = f"""
        <p class="greeting">Hola, {persona.nombre_completo}</p>

        <p>Tu <strong>{constancy_type}</strong> ha sido generada exitosamente.</p>

        <div class="info-box">
            <h3 style="margin-top: 0; color: #2563eb;">Detalles del documento:</h3>
            <p style="margin: 5px 0;"><strong>Tipo:</strong> {constancy_type}</p>
            <p style="margin: 5px 0;"><strong>Estudiante:</strong> {persona.nombre_completo}</p>
            <p style="margin: 5px 0;"><strong>Identificación:</strong> {persona.identificacion_completa or persona.numero_identificacion}</p>
            <p style="margin: 5px 0;"><strong>Fecha de generación:</strong> {datetime.now().strftime('%d/%m/%Y %H:%M')}</p>
        </div>

        <p>El documento se encuentra adjunto a este correo en formato PDF.</p>

        <p style="margin-top: 25px; color: #64748b; font-size: 14px;">
            <strong>Nota:</strong> Este documento tiene validez oficial. Manténlo en un lugar seguro.
        </p>
    """
    return get_base_template(content, constancy_type)


def get_inscription_confirmation_template(persona, secciones_inscritas, periodo):
    """Template para confirmación de inscripción"""

    # Construir lista de materias
    lista_materias = ""
    total_creditos = 0

    for seccion in secciones_inscritas:
        creditos = seccion.asignatura.creditos if seccion.asignatura else 0
        total_creditos += creditos
        lista_materias += f"""
            <tr>
                <td>{seccion.asignatura.codigo if seccion.asignatura else 'N/A'}</td>
                <td>{seccion.asignatura.nombre if seccion.asignatura else 'Sin nombre'}</td>
                <td>{seccion.codigo_seccion}</td>
                <td style="text-align: center;">{creditos}</td>
            </tr>
        """

    content = f"""
        <p class="greeting">Hola, {persona.nombre_completo}</p>

        <p>Tu inscripción para el periodo <strong>{periodo.nombre if periodo else 'actual'}</strong> ha sido procesada exitosamente.</p>

        <div class="info-box">
            <p style="margin: 0;"><span class="badge badge-success">✓ Inscripción Confirmada</span></p>
        </div>

        <h3 style="color: #2563eb;">Materias Inscritas:</h3>
        <table>
            <thead>
                <tr>
                    <th>Código</th>
                    <th>Asignatura</th>
                    <th>Sección</th>
                    <th style="text-align: center;">Créditos</th>
                </tr>
            </thead>
            <tbody>
                {lista_materias}
                <tr style="background-color: #f1f5f9; font-weight: 600;">
                    <td colspan="3">TOTAL</td>
                    <td style="text-align: center;">{total_creditos}</td>
                </tr>
            </tbody>
        </table>

        <p style="margin-top: 25px;">Puedes consultar tu horario completo en la plataforma estudiantil.</p>

        <p style="margin-top: 20px; color: #64748b; font-size: 14px;">
            <strong>Recordatorio:</strong> Las clases inician según el calendario académico establecido.
        </p>
    """

    return get_base_template(content, "Confirmación de Inscripción")


def get_carnet_notification_template(persona, carnet_url):
    """Template para notificación de carnet listo"""
    content = f"""
        <p class="greeting">Hola, {persona.nombre_completo}</p>

        <p>¡Buenas noticias! Tu carnet estudiantil ha sido generado y está listo para descargar.</p>

        <div class="info-box">
            <h3 style="margin-top: 0; color: #2563eb;">Información del Carnet:</h3>
            <p style="margin: 5px 0;"><strong>Estudiante:</strong> {persona.nombre_completo}</p>
            <p style="margin: 5px 0;"><strong>Identificación:</strong> {persona.identificacion_completa or persona.numero_identificacion}</p>
            <p style="margin: 5px 0;"><strong>Estado:</strong> <span class="badge badge-success">Activo</span></p>
        </div>

        <div style="text-align: center;">
            <a href="{carnet_url}" class="button">Ver mi Carnet</a>
        </div>

        <p style="margin-top: 25px;">El carnet estudiantil es tu identificación oficial dentro de la universidad. Asegúrate de llevarlo contigo en todo momento.</p>

        <p style="color: #64748b; font-size: 14px;">
            <strong>Nota:</strong> Si no puedes acceder al enlace, copia y pega la siguiente URL en tu navegador:<br>
            <code style="background-color: #f1f5f9; padding: 5px; border-radius: 4px; display: inline-block; margin-top: 5px;">{carnet_url}</code>
        </p>
    """
    return get_base_template(content, "Tu Carnet Estudiantil está listo")


def get_password_reset_template(persona, reset_url):
    """Template para restablecimiento de contraseña"""
    content = f"""
        <p class="greeting">Hola, {persona.nombre_completo}</p>

        <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta.</p>

        <p>Si fuiste tú quien solicitó este cambio, haz clic en el siguiente botón para crear una nueva contraseña:</p>

        <div style="text-align: center;">
            <a href="{reset_url}" class="button">Restablecer Contraseña</a>
        </div>

        <div class="info-box" style="margin-top: 25px; background-color: #fef2f2; border-left-color: #dc2626;">
            <p style="margin: 0; color: #991b1b;">
                <strong>⚠️ Importante:</strong> Este enlace expirará en 1 hora por seguridad.
            </p>
        </div>

        <p style="margin-top: 20px;">Si no solicitaste este cambio, puedes ignorar este mensaje de forma segura. Tu contraseña actual seguirá siendo válida.</p>

        <p style="color: #64748b; font-size: 14px; margin-top: 25px;">
            Si no puedes hacer clic en el botón, copia y pega el siguiente enlace en tu navegador:<br>
            <code style="background-color: #f1f5f9; padding: 5px; border-radius: 4px; display: inline-block; margin-top: 5px; word-break: break-all;">{reset_url}</code>
        </p>
    """
    return get_base_template(content, "Restablecimiento de Contraseña")
