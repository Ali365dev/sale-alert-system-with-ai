"""Brand-name matching between Offer.brand and Brand.name.

Offer.brand is whatever the AI extracted from the email ("SAPPHIRE",
"Hush Puppies"), so it rarely equals the curated Brand.name ("Sapphire",
"Hush Puppies Pakistan") exactly. brand_key mirrors the mobile app's
normalizeBrandKey (app/src/utils/dealAdapters.js) so the server's region
filter keeps exactly the offers the app can attach to a brand.
"""
import re

from database.models import Offer

_REGIONAL_SUFFIXES = ("-pakistan", "-pak", "-pk", "-official")


def brand_key(name: str | None) -> str:
    key = re.sub(r"[^a-z0-9]+", "-", (name or "").lower()).strip("-")
    for suffix in _REGIONAL_SUFFIXES:
        if key.endswith(suffix):
            key = key[: -len(suffix)]
    return key


def matching_offer_brand_names(session, brand_names: set[str]) -> set[str]:
    """Raw Offer.brand values that refer to any of the given Brand names."""
    keys = {brand_key(n) for n in brand_names} - {""}
    if not keys:
        return set()
    rows = session.query(Offer.brand).filter(Offer.brand.isnot(None)).distinct()
    return {name for (name,) in rows if brand_key(name) in keys}
