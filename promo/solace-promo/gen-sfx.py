"""Soft procedural sound effects for the Solace promo (numpy/scipy only, no samples). Writes assets/sfx/*.wav.
Recipes follow the faceless-shorts skill's mix.py: soft and rounded, nothing harsh above ~4.5 kHz.
Run with the Chatterbox venv python (it has scipy):  ~/tools/chatterbox/.venv/Scripts/python.exe gen-sfx.py
"""
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
rng = np.random.default_rng(11)
OUT = Path(__file__).parent / "assets" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)


def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), "low"); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], "band"); return signal.lfilter(b, a, x)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))


def env(n, a=0.005, r=5):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    rest = n - na; e[na:] = np.exp(-np.linspace(0, r, rest)) if rest > 0 else 1
    return e


def sweep(f0, f1, d):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def pop(pitch=1.0):
    return lp(sweep(560 * pitch, 240 * pitch, 0.11) * env(int(0.11 * SR), 0.002, 6), 3000) * 0.7


def tock(f=420):  # one tick of the streak counter
    t = tt(0.09)
    return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t)) * env(len(t), 0.001, 9) * 0.35


def thud():
    d = 0.35; t = tt(d)
    x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t * 30)) * t) * env(len(t), 0.002, 7)
    return x * 0.9 + lp(noise(d), 220) * env(len(t), 0.001, 12) * 0.3


def lock():  # a soft two-part latch: a low "kuh" then a tighter click
    a = thud() * 0.55
    t = tt(0.07); click = (bp(noise(0.07), 900, 3200) * env(len(t), 0.0008, 11)) * 0.5
    x = np.zeros(int(0.5 * SR)); x[: len(a)] += a; s = int(0.09 * SR); x[s : s + len(click)] += click
    return x


def sparkle(d=1.0):  # the moment a secret is safe
    notes = [784, 988, 1175, 1568]; x = np.zeros(int(d * SR) + SR // 2)
    for k, f in enumerate(notes):
        st = int(k * d / len(notes) * SR); n = int(0.4 * SR); t = tt(0.4)
        x[st : st + n] += (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(n, 0.004, 6) * 0.2
    return lp(x, 4500)


def riser(d=1.3):  # filtered noise swelling into the end card, once in the film
    n = bp(noise(d), 300, 3500); k = np.linspace(0, 1, len(n)) ** 2.2
    return n / (np.abs(n).max() + 1e-9) * k * 0.45


def keytick():  # one typed letter, soft
    t = tt(0.05); return bp(noise(0.05), 1200, 3800) * env(len(t), 0.0008, 12) * 0.22


def write(name, x):
    x = np.asarray(x, dtype=float); x = x / max(1.0, np.abs(x).max() / 0.89)
    wavfile.write(OUT / f"{name}.wav", SR, (x * 32767).astype(np.int16))
    print(f"{name:8s} {len(x) / SR:.2f}s")


for n, f in [("pop", pop), ("pop2", lambda: pop(1.25)), ("pop3", lambda: pop(1.5)), ("tock", tock), ("thud", thud),
             ("lock", lock), ("sparkle", sparkle), ("riser", riser), ("key", keytick)]:
    write(n, f())
