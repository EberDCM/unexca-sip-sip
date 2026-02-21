from flask_mail import Message
from flask import current_app, render_template_string
from . import mail
import os
from datetime import datetime


class EmailService:
    """Servicio para envío de correos electrónicos"""

    @staticmethod
    def send_email(subject, recipients, html_body, text_body=None, attachments=None):
        """
        Envía un correo electrónico

        Args:
            subject (str): Asunto del correo
            recipients (list): Lista de destinatarios
            html_body (str): Contenido HTML del correo
            text_body (str, optional): Contenido de texto plano. Por defecto None.
            attachments (list, optional): Lista de archivos adjuntos. Por defecto None.

        Returns:
            bool: True si se envió correctamente, False en caso contrario
        """
        try:
            msg = Message(
                subject=subject,
                recipients=recipients if isinstance(recipients, list) else [recipients],
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )

            msg.html = html_body
            if text_body:
                msg.body = text_body

            # Agregar archivos adjuntos si existen
            if attachments:
                for attachment in attachments:
                    if isinstance(attachment, dict):
                        msg.attach(
                            attachment.get('filename', 'archivo'),
                            attachment.get('content_type', 'application/octet-stream'),
                            attachment.get('data')
                        )

            mail.send(msg)
            return True

        except Exception as e:
            current_app.logger.error(f"Error al enviar correo: {str(e)}")
            return False

    @staticmethod
    def send_welcome_email(persona, correo):
        """
        Envía un correo de bienvenida a un nuevo estudiante

        Args:
            persona (Persona): Objeto persona del estudiante
            correo (str): Correo del destinatario

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_welcome_template

        subject = f"Bienvenido a {current_app.config.get('UNIVERSITY_SHORT_NAME', 'UNEXCA')}"
        html_body = get_welcome_template(persona)

        return EmailService.send_email(subject, [correo], html_body)

    @staticmethod
    def send_schedule_email(persona, correo, inscripciones, periodo):
        """
        Envía el horario académico del estudiante por correo

        Args:
            persona (Persona): Objeto persona del estudiante
            correo (str): Correo del destinatario
            inscripciones (list): Lista de inscripciones
            periodo (PeriodoAcademico): Periodo académico actual

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_schedule_template

        subject = f"Tu Horario Académico - {periodo.nombre if periodo else 'Periodo Actual'}"
        html_body = get_schedule_template(persona, inscripciones, periodo)

        return EmailService.send_email(subject, [correo], html_body)

    @staticmethod
    def send_constancy_email(persona, correo, pdf_data, constancy_type="Constancia de Estudios"):
        """
        Envía una constancia generada por correo

        Args:
            persona (Persona): Objeto persona del estudiante
            correo (str): Correo del destinatario
            pdf_data (bytes): Datos del PDF generado
            constancy_type (str): Tipo de constancia

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_constancy_template

        subject = f"{constancy_type} - {persona.nombre_completo}"
        html_body = get_constancy_template(persona, constancy_type)

        # Adjuntar el PDF
        attachments = [{
            'filename': f'constancia_{persona.numero_identificacion}.pdf',
            'content_type': 'application/pdf',
            'data': pdf_data
        }]

        return EmailService.send_email(subject, [correo], html_body, attachments=attachments)

    @staticmethod
    def send_inscription_confirmation(persona, correo, secciones_inscritas, periodo):
        """
        Envía confirmación de inscripción exitosa

        Args:
            persona (Persona): Objeto persona del estudiante
            correo (str): Correo del destinatario
            secciones_inscritas (list): Lista de secciones en las que se inscribió
            periodo (PeriodoAcademico): Periodo académico

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_inscription_confirmation_template

        subject = f"Confirmación de Inscripción - {periodo.nombre if periodo else 'Periodo Actual'}"
        html_body = get_inscription_confirmation_template(persona, secciones_inscritas, periodo)

        return EmailService.send_email(subject, [correo], html_body)

    @staticmethod
    def send_carnet_notification(persona, correo, carnet_url):
        """
        Notifica que el carnet está listo para descargar

        Args:
            persona (Persona): Objeto persona del estudiante
            correo (str): Correo del destinatario
            carnet_url (str): URL para descargar/ver el carnet

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_carnet_notification_template

        subject = "Tu Carnet Estudiantil está listo"
        html_body = get_carnet_notification_template(persona, carnet_url)

        return EmailService.send_email(subject, [correo], html_body)

    @staticmethod
    def send_password_reset(persona, correo, reset_token):
        """
        Envía un correo para restablecer contraseña

        Args:
            persona (Persona): Objeto persona
            correo (str): Correo del destinatario
            reset_token (str): Token de restablecimiento

        Returns:
            bool: True si se envió correctamente
        """
        from .templates import get_password_reset_template

        subject = "Restablecimiento de Contraseña"
        reset_url = f"{current_app.config.get('FRONTEND_URL', 'http://localhost:5173')}/reset-password?token={reset_token}"
        html_body = get_password_reset_template(persona, reset_url)

        return EmailService.send_email(subject, [correo], html_body)
