"""Composition-only labels for the Bussei Tc plots. No inference of crystal phase."""
import math
import re
from fractions import Fraction
from statistics import median
import numpy as np
from scipy.stats import rankdata


def system(formula):
    atoms = {el: Fraction(n or 1) for el, n in re.findall(r"([A-Z][a-z]?)(\d*(?:\.\d+)?)", formula)}
    elements = set(atoms)
    if len(elements) == 1:
        return 'element'
    if {'Cu', 'O'} <= elements:
        return 'cu'
    if 'Fe' in elements and elements & {'P', 'As', 'Sb', 'Bi', 'S', 'Se', 'Te'}:
        return 'fe'
    if 'H' in elements and not elements & {'C', 'N', 'O'} and 3 * atoms['H'] >= sum(atoms.values()):
        return 'hydride'
    if {'Ni', 'O'} <= elements:
        return 'ni'
    if 'O' in elements:
        return 'oxide'
    if {'Mg', 'B'} <= elements:
        return 'mgb'
    if 'B' in elements:
        return 'boron'
    if 'C' in elements:
        return 'carbon'
    if elements & {'S', 'Se', 'Te'}:
        return 'chalcogen'
    return 'other'


def correlation(a, b):
    x, y = a - a.mean(), b - b.mean()
    scale = math.sqrt(np.sum(x*x) * np.sum(y*y))
    return round(float(np.clip(np.sum(x*y)/scale, -1, 1)), 9) if scale else None


def score(x, y):
    valid = np.isfinite(x)
    a, b = x[valid], y[valid]
    n = len(a)
    if n < 3 or np.ptp(a) == 0 or np.ptp(b) == 0:
        return [None, None, n]
    return [correlation(a, b), correlation(rankdata(a), rankdata(b)), n]


def selected(row, db):
    source, _, _, _, _, _, kind, pressure = row
    if db == "verified":
        return kind == "experiment"
    if db == "paired":
        return source in ("lee", "uci")
    if db in ("all", "ambient"):
        return kind != "extracted" and (db == "all" or pressure == "ambient")
    return source == db


def summarize(groups, X, db, labels):
    # Count equal Tc values only once per composition, even when databases overlap.
    samples = [(i, median(set(values))) for i, group in enumerate(groups)
               if (values := [r[2] for r in group if selected(r, db)])]
    ids, y = map(np.asarray, zip(*samples))
    def scores(indices, values):
        return [score(col[indices], values) for col in X.T]
    by_system = {}
    subset = labels[ids]
    for key in np.unique(subset):
        mask = subset == key
        by_system[str(key)] = scores(ids[mask], y[mask])
    return samples, scores(ids, y), by_system
