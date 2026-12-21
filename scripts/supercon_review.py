"""Review immutable source IDs before calculating any Tc statistics."""
import json
import re
from pathlib import Path

REVIEWS = json.loads(Path(__file__).with_name("supercon-reviews.json").read_text("utf-8"))


def pressure_class(text):
    text = text.lower().strip().replace("ambi- ent", "ambient")
    if text in ("ambient", "ambient pressure", "ambient pressures") or re.fullmatch(r"0(?:\.0+)?\s*(?:gpa|kbar)", text):
        return "ambient"
    if text == "applied pressure" or re.fullmatch(r"[\d.]+(?:\s*(?:-|to)\s*[\d.]+)?\s*(?:[gmk]pa|kbar)(?: pressure)?", text):
        return "applied"
    return "unknown"


def review(groups):
    pending = {(v["source"], v["id"]): v for v in REVIEWS}
    if len(pending) != len(REVIEWS):
        raise ValueError("Duplicate review")
    history = []
    result = []
    for group in groups:
        kept = []
        for source, formula, original, pressure, key, doi in group:
            v = pending.pop((source, key), None)
            kind = "extracted" if source == "nims" else "compiled"
            value = original
            p = pressure_class(pressure)
            if v:
                if (formula, original, doi) != (v["formula"], v["before"], v["doi"]):
                    raise ValueError(f"Source changed: {key}")
                value, kind = v["after"], v["kind"]
                p = v.get("pressure", p)
                if kind not in {"experiment", "theory", "rejected", "corroborated"} or not v["evidence"]:
                    raise ValueError(key)
            # A high value is a review priority, not evidence of an error.
            if original >= 200 and not v:
                kind = "pending"
            use = kind not in {"theory", "rejected", "pending"}
            if v or original >= 200:
                history.append([source, formula, original, pressure, key, doi, kind, p,
                                value if use else None, v.get("evidence") if v else None])
            if use:
                if not 0 < value <= 300:
                    raise ValueError(key)
                kept.append([source, formula, value, pressure, key, doi, kind, p])
        # Keep the descriptor index stable even when all reports are pending.
        result.append(kept)
    if pending:
        raise ValueError(f"Reviewed IDs not found: {pending.keys()}")
    return result, history
