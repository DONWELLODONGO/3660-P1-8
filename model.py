"""
model.py - Data access layer for TechSales Pro (MVC Model).

This module ONLY knows how to read data from JSON files in the dat/
directory. It has no knowledge of Flask, routing, or HTML templates.
Controllers (app.py) import these functions to fetch data, then pass
the result into templates (view).
"""

import json
import os

# Absolute path to the dat/ folder so we read reliably no matter where
# Flask is launched from.
_DAT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dat")


def _load_json(filename):
    """Internal helper: read a .dat file from dat/ as JSON."""
    path = os.path.join(_DAT_DIR, filename)
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def get_navlinks():
    """Return list of nav link dicts: [{label, url}, ...]"""
    return _load_json("nav.dat")


def get_professionals():
    """Return list of professional dicts: [{name, title, email, bio, image}, ...]"""
    return _load_json("professionals.dat")


def get_services():
    """Return list of service category dicts with nested services:
       [{category, description, services: [name, ...]}, ...]
    """
    return _load_json("services.dat")
