"""Brand-name key shared with app_server/services/brand_names.py.

Offer.brand is whatever the AI extracted from the email ("SAPPHIRE",
"Hush Puppies"), so two offers of one brand rarely spell it identically.
Mirrors the mobile app's normalizeBrandKey (app/src/utils/dealAdapters.js).
"""
import re

_REGIONAL_SUFFIXES = ("-pakistan", "-pak", "-pk", "-official")


def brand_key(name: str | None) -> str:
    key = re.sub(r"[^a-z0-9]+", "-", (name or "").lower()).strip("-")
    for suffix in _REGIONAL_SUFFIXES:
        if key.endswith(suffix):
            key = key[: -len(suffix)]
    return key
