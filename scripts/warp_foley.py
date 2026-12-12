"""Synthesize the original stereo checkout cues from scratch.
Requires Python, NumPy, SciPy and ffmpeg with libmp3lame.
Run python scripts/warp_foley.py [--stems DIRECTORY] to audition lossless layers.
All cue positions are seconds relative to the first camera frame in journey.ts.
"""

import argparse
from pathlib import Path
import subprocess

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 48000
LIFT = 0.5
OUT = Path(__file__).resolve().parents[1] / "public" / "sounds" / "warp"
TAU = np.pi * 2


def seconds(duration):
    return np.arange(round(duration * RATE)) / RATE


def curve(t, *points):
    return np.interp(t, points[::2], points[1::2])


def smooth(t, a, b):
    f = np.clip((t - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)


def arc(t, attack, peak, end):
    return smooth(t, attack, peak) * (1 - smooth(t, peak, end))


def pluck(t, decay, rise=0.0012):
    return (1 - np.exp(-t / rise)) * np.exp(-t / decay)


def phase(hz):
    return np.cumsum(hz) * (TAU / RATE)


def wave(hz):
    return np.sin(phase(hz))


def band(x, lo, hi):
    return sosfilt(butter(3, [lo, hi], btype="bandpass", fs=RATE, output="sos"), x, axis=0)


def noise(t, lo, hi):
    x = band(rng.normal(size=len(t)), lo, hi)
    return x / (x.std() + 1e-8)


def formant(t, frequency, width):
    # Tilt two independent noise bands into quadrature around a moving resonance.
    p = phase(frequency)
    return noise(t, 4, width) * np.cos(p) + noise(t, 4, width) * np.sin(p)


def bell(t, frequency, decay, partials, attack=0.002):
    return sum(
        gain * np.sin(TAU * frequency * ratio * t) * pluck(t, decay / ratio**0.72, attack)
        for ratio, gain in partials
    )


class Mix:
    def __init__(self, duration):
        self.duration = duration
        self.layers = {}

    def add(self, layer, when, mono, gain, pan=0):
        if layer not in self.layers:
            self.layers[layer] = np.zeros((round((self.duration + LIFT) * RATE), 2))
        dest = self.layers[layer]
        i = round((LIFT + when) * RATE)
        n = min(len(mono), len(dest) - i)
        a = (pan + 1) * np.pi / 4
        sound = gain * mono
        dest[i : i + n] += np.stack([sound * np.cos(a), sound * np.sin(a)], axis=1)[:n]

    def echo(self, layer, spacing, gains):
        source = self.layers[layer]
        copy = source.copy()
        for i, gain in enumerate(gains, 1):
            delay = int(spacing * i * RATE)
            source[delay:] += gain * copy[:-delay, :: -1 if i % 2 else 1]

    def master(self, name, drive, stems):
        dry = sum(self.layers.values())
        # A small studio, with independent scattered reflections. The longest
        # decay is on the metal itself, so the destination arrives in quiet.
        t = seconds(0.49)
        wet = np.zeros_like(dry)
        for side in range(2):
            ir = noise(t, 210, 5160) * np.exp(-16 * t) * smooth(t, 0.009, 0.026)
            ir /= np.linalg.norm(ir)
            wet[:, side] = fftconvolve(dry[:, side], ir)[: len(dry)]
        x = band(dry + 0.17 * wet, 38, 13600)
        x *= (
            1
            - smooth(
                seconds(self.duration + LIFT), self.duration + LIFT - 0.083, self.duration + LIFT
            )
        )[:, None]
        y = 0.7 * np.tanh(x * drive / 0.7)
        if stems:
            stems.mkdir(exist_ok=True, parents=True)
            for tag, data in {**self.layers, "mix": y}.items():
                write(stems / f"{name}-{tag}.wav", RATE, data.astype("float32"))
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "f32le",
                "-ar",
                str(RATE),
                "-ac",
                "2",
                "-i",
                "pipe:0",
                "-codec:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(OUT / (name + ".mp3")),
            ],
            input=y.astype("<f4").tobytes(),
            check=True,
        )
        print(
            name,
            "peak",
            round(20 * np.log10(np.max(abs(y))), 1),
            "rms",
            round(10 * np.log10(np.mean(y * y)), 1),
        )


def lift(m):
    # A soft detent at the button followed by a rising brush off the page.
    t = seconds(0.21)
    click = (0.45 * noise(t, 750, 4600) + np.sin(TAU * 981 * t)) * pluck(t, 0.009)
    click += wave(83 + 165 * np.exp(-t / 0.014)) * pluck(t, 0.042)
    m.add("lift", -0.495, click, 0.238)
    t = seconds(0.45)
    f = 178 + 600 * smooth(t, 0, 0.35)
    brush = formant(t, f, 130) * 0.64 + noise(t, 290, 3100) * 0.19
    m.add("lift", -0.46, brush * arc(t, 0, 0.173, 0.45), 0.067, -0.2 + 0.36 * t / 0.45)
    m.add("lift", -0.463, wave(130 + 164 * smooth(t, 0, 0.303)) * arc(t, 0, 0.16, 0.422), 0.071)


def resolve(m, at):
    # D and A are the same two notes on every landing. A tiny wooden onset
    # carries the cue on phone speakers while the lower octave fades.
    for i, f in enumerate((587.33, 880)):
        t = seconds(0.7)
        onset = noise(t, 500, 2700) * pluck(t, 0.006, 0.0008)
        body = bell(t, f, 0.141, [(0.5, 0.44), (1, 1), (2.005, 0.22), (3.27, 0.086)], 0.006)
        m.add("arrival", at + i * 0.116, body + 0.095 * onset, 0.152 - 0.021 * i, -0.17 + 0.34 * i)
    t = seconds(0.57)
    m.add("arrival", at + 0.012, bell(t, 146.83, 0.145, [(1, 0.9), (2, 0.26)], 0.019), 0.138)


def latch(m, at, pan, f):
    # Gasket compression, metal strike and the spring catching the pawl.
    t = seconds(0.28)
    gasket = wave(63 + 99 * np.exp(-t / 0.032)) * pluck(t, 0.058, 0.003)
    m.add("doors", at - 0.007, gasket + 0.31 * noise(t, 67, 343) * pluck(t, 0.078), 0.49, pan * 0.8)
    hit = bell(t, f, 0.042, [(1, 0.83), (1.46, 0.5), (2.45, 0.2), (3.2, 0.27), (6.1, 0.19)])
    m.add("doors", at, hit + noise(t, 630, 2810) * pluck(t, 0.016), 0.19, pan)
    m.add("doors", at + 0.031, noise(t, 1570, 7400) * pluck(t, 0.012), 0.117, pan)
    m.add("doors", at + 0.046, bell(t, f * 2.15, 0.013, [(1, 1), (2.8, 0.23)]), 0.12, pan)


def delorean(m):
    # Distant door first. The driver's door latches inside the cabin.
    t = seconds(0.26)
    m.add(
        "doors",
        0.195,
        (0.8 * noise(t, 1230, 6200) + np.sin(TAU * 1850 * t)) * pluck(t, 0.009),
        0.134,
    )
    for at, pan, f in [(1.179, 0.51, 310), (1.683, -0.48, 262)]:
        t = seconds(0.45)
        rate = curve(t, 0, 51, 0.08, 103, 0.28, 131, 0.42, 70, 0.45, 39) + 0.8 * np.sin(
            TAU * 13 * t
        )
        p = phase(rate)
        whir = (
            0.3 * np.sin(4 * p)
            + 0.5 * np.sin(7 * p)
            + 0.34 * np.sin(7.03 * p)
            + 0.13 * np.sin(14 * p)
        )
        motor = whir + formant(t, rate * 5, 86) * 0.34 + noise(t, 130, 910) * 0.28
        m.add(
            "doors",
            at - 0.43,
            motor * smooth(t, 0, 0.084) * (1 - smooth(t, 0.355, 0.45)),
            0.076,
            pan,
        )
        latch(m, at, pan, f)

    t = seconds(4.17)
    # Uneven V8 exhaust pulses and intake harmonics. The throttle follows
    # the speedometer, shifts once, and falls in pitch as the car pulls away.
    hz = curve(
        t,
        0,
        34,
        0.38,
        39,
        0.52,
        88,
        0.76,
        62,
        1.35,
        70,
        1.62,
        129,
        1.762,
        169,
        1.833,
        115,
        2.13,
        221,
        2.44,
        198,
        2.9,
        192,
        3.36,
        224,
        3.49,
        246,
        3.84,
        92,
        4.17,
        58,
    )
    hz *= 1 + 0.013 * np.sin(TAU * 5.16 * t) + 0.0035 * noise(t, 2, 23)
    amount = curve(
        t,
        0,
        0,
        0.31,
        0,
        0.43,
        0.41,
        0.69,
        0.47,
        1.45,
        0.58,
        1.78,
        0.89,
        1.82,
        0.65,
        2.1,
        1,
        2.4,
        0.74,
        2.99,
        0.68,
        3.47,
        0.86,
        3.92,
        0.03,
        4.1,
        0,
    )
    p = phase(hz)
    rumble = (
        0.73 * np.sin(p)
        + 0.36 * np.sin(0.5 * p)
        + 0.26 * np.sin(1.5 * p - 0.54)
        + 0.29 * np.sin(2 * p + 1.41)
    )
    body = np.tanh(rumble * 1.82) + 0.34 * noise(t, 66, 243)
    rev = sum(np.cos(k * p + 0.17 * k * k) / k**0.83 for k in range(2, 17))
    growl = band(rev * (1 + 0.5 * np.cos(0.25 * p)) + 0.27 * noise(t, 180, 1250), 147, 2400)
    m.add("engine", 0, amount * body, 0.184)
    m.add("engine", 0, amount * growl, 0.135, 0.17)
    m.add("engine", 0.006, amount * growl, 0.061, -0.43)

    # Time circuits chirp at the moment both digits light, with a quiet relay echo.
    for at, f in [(2.064, 1174.66), (2.139, 1760)]:
        t = seconds(0.271)
        m.add("circuits", at, bell(t, f, 0.049, [(1, 1), (2, 0.09)], 0.003), 0.094, 0.21)
    m.echo("circuits", 0.108, [0.27, 0.1])

    t = seconds(1.32)
    hood = formant(t, 135 + 637 * arc(t, 0, 0.46, 1.2), 120) + 0.43 * noise(t, 240, 4150)
    m.add("roof", 2.22, hood * arc(t, 0, 0.52, 1.29), 0.067, 0.5 * np.cos(4.1 * t))

    # Spin-up in the twin vents, hot turbulent air, then a Doppler pass.
    t = seconds(1.42)
    for pan in (-0.55, 0.55):
        f = curve(t, 0, 116, 0.321, 640, 0.54, 1300, 0.6, 1380, 0.943, 280, 1.38, 120) * (
            1 + pan * 0.027
        )
        turbine = wave(f) + 0.25 * wave(f * 2.504) + 0.28 * formant(t, f, 88)
        m.add("jets", 2.825, turbine * arc(t, 0, 0.443, 1.13), 0.056, pan)
        blast = noise(t, 56, 230) + 0.58 * noise(t, 180, 1080) + 0.27 * noise(t, 780, 6390)
        env = 0.75 * arc(t, 0.071, 0.456, 0.993) + 0.36 * arc(t, 0.384, 0.644, 1.292)
        m.add("jets", 2.927 + 0.018 * pan, blast * env, 0.153, pan * (1 - smooth(t, 0.5, 1)))
    t = seconds(0.72)
    m.add("jets", 3.389, wave(45 + 94 * np.exp(-t / 0.076)) * pluck(t, 0.183, 0.021), 0.33)
    resolve(m, 3.82)


def tardis(m):
    # The brake comes off with a wooden clunk and a tiny spring return.
    t = seconds(0.34)
    clunk = bell(t, 133, 0.071, [(1, 1), (1.68, 0.58), (2.9, 0.26), (6.1, 0.066)])
    m.add("brake", 0.042, clunk + 0.47 * noise(t, 138, 903) * pluck(t, 0.023), 0.355)
    m.add("brake", 0.121, bell(t, 416, 0.038, [(1, 0.8), (1.68, 0.61), (5.2, 0.25)]), 0.182, 0.23)

    # A key over the windings of a bass string. A train of irregular ridges
    # excites the speaking length of the wire. Mirror the rasp on the return
    # stroke and send the decaying repeats to the opposite side of the room.
    t = seconds(3.1)
    p = t / m.duration
    turn = np.clip((p - 0.136) / 0.686, 0, 1)
    azimuth = TAU * (0.68 * turn + 1.77 * turn**2)
    pan = -0.67 * np.sin(azimuth) * smooth(p, 0.125, 0.313) * (1 - smooth(p, 0.445, 0.772))
    m.add("wind", 0, noise(t, 95, 367) * arc(t, 0.1, 1.64, 3.05), 0.051, pan)
    wire_t = seconds(0.135)
    wire = bell(
        wire_t,
        109,
        0.027,
        [
            (1, 0.58),
            (2.006, 0.8),
            (3.014, 0.44),
            (4.08, 0.32),
            (6.12, 0.23),
            (8.33, 0.14),
            (11.48, 0.086),
        ],
        0.0003,
    )
    for i, peak in enumerate((0.5, 1.5, 2.5, 3.5)):
        # Solve the actual roof lamp phase for each inhalation.
        center = (-3.64 + np.sqrt(3.64**2 + 7.04 * peak)) / 3.52 * m.duration
        span = (0.866, 0.816, 0.71, 0.651)[i]
        u = (t - center) / span
        env = arc(u, -0.485, -0.097, 0.072) * 0.63 + arc(u, -0.11, 0.046, 0.618)
        rate = (1.0 - 0.046 * i) * (
            80 + 157 * arc(u, -0.51, -0.12, 0.29) + 94 * arc(u, 0.059, 0.25, 0.61)
        )
        rate *= 1 + 0.0047 * noise(t, 1, 12) + 0.016 * noise(t, 9, 88)
        cycles = phase(rate) / TAU
        ridges = np.diff(np.floor(cycles), prepend=0) * rng.uniform(0.33, 1.31, len(t))
        rasp = fftconvolve(ridges, wire)[: len(t)]
        rasp = np.tanh(rasp * 0.96) + 0.17 * noise(t, 94, 580)
        # A resonant cavity opening and closing around the rasp.
        p = phase(rate)
        spoke = (
            np.sin(p + 0.76 * np.sin(p * 2.001))
            + 0.49 * np.sin(1.507 * p)
            + 0.37 * np.sin(2.003 * p)
        )
        belly = formant(t, rate * 1.59, 49) * 0.65 + formant(t, rate * 3.14, 93) * 0.32
        chiff = (
            noise(t, 890, 3420) * arc(u, 0.056, 0.177, 0.446) + formant(t, rate * 5.71, 129) * 0.32
        )
        voice = 0.82 * rasp + 0.365 * spoke + 0.61 * belly + 0.18 * chiff
        volume = (0.26, 0.218, 0.195, 0.133)[i]
        m.add("winding", 0, voice * env * arc(t, 0, center, min(3.1, center + span)), volume, pan)
        air = formant(t, 238 + 1462 * arc(u, -0.41, 0.087, 0.37), 126)
        m.add("reversal", 0, air * arc(u, -0.32, 0.05, 0.22), 0.18 * volume, pan)
        m.add(
            "beacon",
            0,
            wave(rate * 0.56) * arc(u, -0.38, 0.013, 0.466),
            0.57 * volume,
            pan * 0.53,
        )
    m.echo("winding", 0.138, [0.32, 0.142, 0.071, 0.035])
    m.echo("reversal", 0.193, [0.41, 0.17, 0.07])
    # Tail closes to a point instead of stopping the engine mid-stroke.
    t = seconds(0.62)
    slip = wave(51 + 207 * (1 - smooth(t, 0.013, 0.47))) + 0.7 * formant(t, 564 - 641 * t, 118)
    m.add("wind", 2.31, slip * arc(t, 0, 0.346, 0.62), 0.102)
    resolve(m, 2.838)


def stone(m):
    brass = [(1, 1), (1.488, 0.56), (2.41, 0.26), (3.516, 0.17), (6.39, 0.071)]
    glass = [(1, 1), (2.711, 0.264), (4.23, 0.139), (6.45, 0.036)]
    # Cord swings past the ear. The lugs touch the rim as it turns to face us.
    t = seconds(0.87)
    m.add("cord", 0, noise(t, 159, 724) * arc(t, 0, 0.361, 0.862), 0.064, 0.3 * np.cos(t * 5))
    for i in range(3):
        t = seconds(0.48)
        tone = bell(t, 1108 + i * 187, 0.082, brass) + 0.18 * noise(t, 2100, 7220) * pluck(t, 0.017)
        m.add("hinges", 0.28 + i * 0.038, tone, 0.055 / (1 + i), 0.21 - i * 0.22)

    # Two interleaved ratchets, speeding up through the middle of the iris travel.
    for i in range(14):
        t = seconds(0.178)
        u = (i + 0.5) / 14
        when = 0.834 + 1.225 * np.arccos(1 - 2 * u) / np.pi
        tooth = bell(t, rng.uniform(1110, 1450), 0.012, brass, 0.00048)
        tap = tooth + 0.73 * noise(t, 867, 3723) * pluck(t, 0.0075, 0.00039)
        m.add("hinges", when, tap, 0.086 * (1 - 0.39 * (i % 2)), 0.48 * (-1) ** i)
    for i, when in enumerate((1.078, 1.279, 1.736, 1.982)):
        t = seconds(0.33)
        bolt = bell(t, 371 + 64 * (i % 2), 0.052, brass) + 0.33 * noise(t, 200, 1629) * pluck(
            t, 0.036
        )
        m.add("hinges", when, bolt, 0.19, 0.32 * (-1) ** i)
    m.echo("hinges", 0.124, [0.14, 0.075])

    # The crystal sings in sympathetic partials. Ghost strikes play back
    # towards their attack as the two gold rings counter-rotate.
    t = seconds(2.92)
    env = 0.39 * arc(t, 0.04, 0.83, 1.9) + arc(t, 0.82, 2.13, 2.86)
    for i, f in enumerate((146.83, 219.9, 293.66, 440.0, 659.25)):
        p = phase(f * (1 + 0.0027 * np.sin(t * 4.6 + i)))
        body = np.sin(p + np.cos(6 * t) * 0.21) + 0.39 * np.sin(2.002 * p + 0.8)
        m.add("resonance", 0, body * env, 0.148 / (1 + 0.52 * i), 0.5 * np.sin(i + t * 4.6))
    for i in range(36):
        t = seconds(rng.uniform(0.102, 0.376))
        f = rng.choice([587, 660, 880, 1174, 1320, 1760, 2349]) * rng.uniform(0.986, 1.014)
        hit = bell(t, f, 0.059, glass, 0.0032)
        when = 0.305 + 2.1 * ((i + 1) / 36) ** 0.694
        m.add(
            "grains",
            when,
            hit[::-1] if i % 4 else hit,
            0.032 + 0.025 * i / 36,
            rng.uniform(-0.83, 0.83),
        )
    m.echo("grains", 0.167, [0.337, 0.176])
    t = seconds(0.94)
    m.add("crystal", 1.931, bell(t, 880, 0.258, glass, 0.007), 0.138, 0.04)
    m.add("crystal", 1.937, bell(t, 881.83, 0.247, glass, 0.009), 0.074, -0.4)

    # Rising air narrows to the optical centre. Leave a little negative
    # space after passing through the stone for the arrival chime.
    t = seconds(1.411)
    swirl = arc(t, 0, 1.05, 1.284)
    for side in (-1, 1):
        f = 164 + 1452 * smooth(t, 0, 1.141) ** 2
        air = 0.78 * formant(t, f, 117) + 0.43 * noise(t, 530, 4950) + 0.82 * noise(t, 118, 328)
        m.add("aperture", 1.631, swirl * air, 0.081, side * 0.87 * (1 - smooth(t, 0.52, 1.26)))
    t = seconds(0.612)
    thump = wave(46 + 98 * (1 - smooth(t, 0, 0.223))) * pluck(t, 0.15, 0.045)
    m.add("aperture", 2.644, thump, 0.488)
    resolve(m, 2.885)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--stems", type=Path)
    options = args.parse_args()
    OUT.mkdir(exist_ok=True, parents=True)
    for name, duration, design, level in [
        ("delorean", 4.5, delorean, 0.782),
        ("tardis", 3.6, tardis, 0.984),
        ("time-stone", 3.6, stone, 1.0),
    ]:
        rng = np.random.default_rng(471)
        scene = Mix(duration)
        lift(scene)
        design(scene)
        scene.master(name, level, options.stems)
