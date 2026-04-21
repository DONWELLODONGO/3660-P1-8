"""
passenger_wsgi.py - Entry point for Phusion Passenger on the webhost.

The webhost (e.g. DreamHost, cPanel) uses Passenger to run Flask apps.
It looks for a WSGI callable named `application` in this file.
"""

from app import app as application
