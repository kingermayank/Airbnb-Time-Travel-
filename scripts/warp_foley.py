"""Synthesize the original stereo checkout cues from scratch.
Requires Python, NumPy, SciPy and ffmpeg with libmp3lame.
Run python scripts/warp_foley.py [--stems DIRECTORY] to audition lossless layers.
All cue positions are seconds relative to the first camera frame in journey.ts.
"""

import argparse
import subprocess
from pathlib import Path

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 48000
LIFT = 0.76  # INTRO_MS in journey.ts
RIDE = 3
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
    return sosfilt(
        butter(3, [lo, hi], btype="bandpass", fs=RATE, output="sos"), x, axis=0
    )


def noise(t, lo, hi):
    x = band(rng.normal(size=len(t)), lo, hi)
    return x / (x.std() + 1e-8)


def formant(t, frequency, width):
    # Tilt two independent noise bands into quadrature around a moving resonance.
    p = phase(frequency)
    return noise(t, 4, width) * np.cos(p) + noise(t, 4, width) * np.sin(p)


def bell(t, frequency, decay, partials, attack=0.002):
    return sum(
        gain
        * np.sin(TAU * frequency * ratio * t)
        * pluck(t, decay / ratio**0.72, attack)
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
        # Keep the button gesture and landing at the same level across rides.
        for cue in ("lift", "arrival"):
            self.layers[cue] /= drive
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
                seconds(self.duration + LIFT),
                self.duration + LIFT - 0.083,
                self.duration + LIFT,
            )
        )[:, None]
        # A slow renderer can hold the lifted pose. Leave a silence of
        # a few milliseconds either side of the audio buffer split.
        gap = np.abs(seconds(self.duration + LIFT) - LIFT)
        x *= smooth(gap, 0.002, 0.008)[:, None]
        y = 0.74 * np.tanh(x * drive / 0.74)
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
    click = (0.32 * noise(t, 710, 3900) + np.sin(TAU * 981 * t)) * pluck(t, 0.009)
    click += wave(83 + 165 * np.exp(-t / 0.014)) * pluck(t, 0.042)
    m.add("lift", -LIFT + 0.005, click, 0.18)
    # Peak just as the thumbnail reaches maximum speed, after the wipe.
    t = seconds(0.346)
    f = 179 + 514 * smooth(t, 0, 0.27)
    brush = formant(t, f, 130) * 0.64 + noise(t, 290, 3100) * 0.19
    m.add(
        "lift",
        -0.365,
        brush * arc(t, 0, 0.125, 0.346),
        0.06,
        -0.16 + 0.32 * t / 0.346,
    )
    m.add(
        "lift",
        -0.369,
        wave(130 + 164 * smooth(t, 0, 0.276)) * arc(t, 0, 0.14, 0.337),
        0.062,
    )


def resolve(m, at):
    # D and A are the same two notes on every landing. A tiny wooden onset
    # carries the cue on phone speakers while the lower octave fades.
    for i, f in enumerate((587.33, 880)):
        t = seconds(0.7)
        onset = noise(t, 500, 2700) * pluck(t, 0.006, 0.0008)
        body = bell(
            t, f, 0.141, [(0.5, 0.44), (1, 1), (2.005, 0.22), (3.27, 0.086)], 0.006
        )
        m.add(
            "arrival",
            at + i * 0.077,
            body + 0.077 * onset,
            0.12 - 0.025 * i,
            -0.17 + 0.34 * i,
        )
    t = seconds(0.57)
    m.add(
        "arrival",
        at + 0.012,
        bell(t, 146.83, 0.145, [(1, 0.9), (2, 0.26)], 0.019),
        0.138,
    )


def latch(m, at, pan, f):
    # Gasket compression, metal strike and the spring catching the pawl.
    t = seconds(0.28)
    gasket = wave(63 + 99 * np.exp(-t / 0.032)) * pluck(t, 0.058, 0.003)
    m.add(
        "doors",
        at - 0.007,
        gasket + 0.31 * noise(t, 67, 343) * pluck(t, 0.078),
        0.397,
        pan * 0.8,
    )
    hit = bell(
        t, f, 0.042, [(1, 0.83), (1.46, 0.5), (2.45, 0.2), (3.2, 0.27), (6.1, 0.19)]
    )
    m.add("doors", at, hit + noise(t, 630, 2810) * pluck(t, 0.016), 0.126, pan)
    m.add("doors", at + 0.031, noise(t, 1570, 7400) * pluck(t, 0.012), 0.072, pan)
    m.add(
        "doors", at + 0.046, bell(t, f * 2.15, 0.013, [(1, 1), (2.8, 0.23)]), 0.12, pan
    )


def delorean(m):
    # The doors settle against the seals 126 ms apart as the camera passes
    # the driver. Each motor coasts down before its latch takes the weight.
    for at, pan, f in [(0.54, -0.38, 319), (0.666, 0.36, 268)]:
        t = seconds(0.452)
        rate = 67 + 54 * arc(t, 0, 0.28, 0.452) + 1.7 * np.sin(TAU * 12 * t)
        p = phase(rate)
        whir = (
            0.26 * np.sin(4 * p)
            + 0.41 * np.sin(7 * p)
            + 0.27 * np.sin(7.026 * p)
            + 0.13 * np.sin(14 * p)
        )
        motor = whir + formant(t, rate * 5, 91) * 0.43 + noise(t, 140, 970) * 0.28
        m.add("doors", at - 0.448, motor * arc(t, 0, 0.234, 0.452), 0.106, pan)
        latch(m, at, pan, f)

    # A low starter, then a cross-plane engine. The uneven firing intervals
    # of each exhaust bank interlock to form a single pulse train. Run it
    # through short, differently tuned metal tubes for the left and right tips.
    t = seconds(2.756)
    rpm = curve(
        t,
        0,
        820,
        0.26,
        945,
        0.55,
        1020,
        0.724,
        865,
        1.152,
        2540,
        1.217,
        2490,
        1.452,
        1650,
        1.727,
        2190,
        2.14,
        4980,
        2.195,
        4990,
        2.388,
        2085,
        2.68,
        1400,
    )
    rpm = np.maximum(0, rpm + 30 * noise(t, 1, 10))
    p = phase(rpm / 120)
    load = (
        0.2 * arc(t, 0.034, 0.48, 0.93)
        + 0.61 * arc(t, 0.585, 1.197, 1.77)
        + 0.89 * arc(t, 1.244, 2.018, 2.459)
    )
    for side, order in [(-1, (0, 2, 5, 7)), (1, (1, 3, 4, 6))]:
        fired = sum(np.diff(np.floor(p / TAU - step / 8), prepend=0) for step in order)
        fired *= rng.uniform(0.73, 1.18, len(t))
        u = seconds(0.091)
        cabinet = bell(
            u,
            104 + side * 4.3,
            0.012,
            [(1, 0.96), (1.999, 0.33), (3.495, 0.21), (5.121, 0.09)],
            0.0006,
        )
        pipe = fftconvolve(fired, cabinet)[: len(t)]
        grit = (0.27 * noise(t, 116, 350) + 0.145 * noise(t, 280, 1730)) * (
            0.41 + abs(pipe)
        )
        out = np.tanh(pipe * 1.45 + grit) + 0.18 * np.sin(8 * p + 0.12 * side)
        m.add("exhaust", 0, load * out, 0.179, side * 0.43)
    m.add("engine", 0, load * (np.sin(4 * p) + 0.45 * np.sin(8 * p)), 0.086)

    # Air moving around the car as the camera passes the rear pillar.
    t = seconds(1.026)
    sweep = formant(t, 188 + 540 * arc(t, 0, 0.435, 0.955), 128)
    m.add(
        "pass", 0.407, sweep * arc(t, 0.03, 0.461, 0.968), 0.049, 0.61 * np.cos(3.2 * t)
    )

    # Each shutter meets its stop in the same top-to-bottom order as the rig.
    t = seconds(0.143)
    for row in range(4):
        for side in (-1, 1):
            at = 1.65 + 0.051 * row + 0.012 * (side + 1)
            hinge = bell(
                t,
                (608 - 48 * row) * (1.0 + 0.04 * side),
                0.028,
                [(1, 0.85), (1.427, 0.47), (3.14, 0.22)],
                0.0007,
            )
            click = noise(t, 860, 4530) * pluck(t, 0.008, 0.00035)
            m.add(
                "shutters", at, hinge + 0.67 * click, 0.112 - row * 0.009, 0.28 * side
            )
    t = seconds(0.477)
    valves = noise(t, 1100, 6560) * arc(t, 0, 0.18, 0.417)
    m.add("shutters", 1.379, valves, 0.035, 0.23)
    m.echo("shutters", 0.064, [0.14, 0.046])

    # The two turbines spool at slightly different rates. Their whistles
    # merge into turbulent air, then bend down together as the car recedes.
    t = seconds(1.184)
    for pan in (-0.55, 0.55):
        f = curve(t, 0, 162, 0.312, 568, 0.562, 1060, 0.65, 1110, 0.858, 309, 1.1, 126)
        f *= 1.0 + 0.033 * pan + 0.0026 * noise(t, 4, 32)
        turbine = 0.68 * wave(f) + 0.22 * wave(f * 2.504) + 0.51 * formant(t, f, 94)
        m.add("jets", 1.486, turbine * arc(t, 0, 0.563, 0.948), 0.064, pan)
        blast = (
            noise(t, 61, 209) + 0.54 * noise(t, 194, 1067) + 0.17 * noise(t, 668, 4530)
        )
        gust = 1 + 0.091 * np.sin(phase(31 + 59 * smooth(t, 0, 0.417)))
        env = 0.52 * arc(t, 0, 0.232, 0.577) + 0.87 * arc(t, 0.142, 0.396, 0.821)
        m.add(
            "jets",
            1.71 + 0.012 * pan,
            blast * gust * env,
            0.119,
            pan * (1 - smooth(t, 0.38, 0.73)),
        )
    # The electrical whine locks to the two turbines, then discharges
    # as the car clears the camera. Let the engine fall away underneath.
    t = seconds(0.68)
    charge = 337 + 768 * smooth(t, 0, 0.45)
    field = wave(charge) + 0.47 * wave(charge * 1.014)
    m.add("charge", 1.648, field * arc(t, 0, 0.42, 0.486), 0.044)
    t = seconds(0.228)
    for i, delay in enumerate((0, 0.016, 0.041)):
        arc_noise = formant(t, 510 + 2850 * np.exp(-t / 0.021), 238)
        spark = arc_noise + 0.58 * noise(t, 700, 4230)
        m.add(
            "charge",
            2.102 + delay,
            spark * pluck(t, 0.034),
            0.123 / (1 + i),
            (i - 1) * 0.29,
        )
    m.echo("charge", 0.081, [0.19, 0.076])
    t = seconds(0.579)
    m.add(
        "launch",
        2.092,
        wave(47 + 104 * np.exp(-t / 0.062)) * pluck(t, 0.13, 0.023),
        0.331,
    )
    m.add("launch", 2.141, noise(t, 193, 1700) * pluck(t, 0.103, 0.009), 0.081)
    resolve(m, 2.573)


def tardis(m):
    # The brake comes off with a wooden clunk and a tiny spring return.
    t = seconds(0.34)
    clunk = bell(t, 133, 0.071, [(1, 1), (1.68, 0.58), (2.9, 0.26), (6.1, 0.066)])
    m.add("brake", 0.042, clunk + 0.47 * noise(t, 138, 903) * pluck(t, 0.023), 0.355)
    m.add(
        "brake",
        0.121,
        bell(t, 416, 0.038, [(1, 0.8), (1.68, 0.61), (5.2, 0.25)]),
        0.182,
        0.23,
    )

    # A key over the windings of a bass string. A train of irregular ridges
    # excites the speaking length of the wire. Mirror the rasp on the return
    # stroke and send the decaying repeats to the opposite side of the room.
    t = seconds(2.684)
    p = t / RIDE
    # Mirror flight() in journey.ts, including its eased close pass.
    u = np.clip((p - 0.17) / 0.659, 0, 1)
    turn = u + 0.026 * (
        smooth(u, 0, 0.34) - 2 * smooth(u, 0.39, 0.83) + smooth(u, 0.83, 1)
    )
    azimuth = TAU * (1.13 * turn * (1 - np.exp(-turn * 19)) + 1.021 * turn**2)
    near = np.exp(-(((p - 0.573) / 0.098) ** 2))
    distance = smooth(p, 0.135, 0.302) * (1 - smooth(p, 0.576, 0.829))
    pan = 0.6 * np.cos(azimuth - 0.85) * distance
    m.add("wind", 0, noise(t, 95, 347) * arc(t, 0.1, 1.16, 2.476), 0.048, pan)
    # A second, closer pass crosses the stereo field as the box rolls
    # toward the lens. The pitch turns with the depth of the spiral.
    flyby = formant(t, 823 - 551 * smooth(p, 0.512, 0.647), 131)
    m.add("wind", 0, near * (flyby + 0.39 * noise(t, 250, 2130)), 0.064, pan)
    wire_t = seconds(0.135)
    wire = bell(
        wire_t,
        94,
        0.037,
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
        center = (-3.5 + np.sqrt(3.5**2 + 6.6 * peak)) / 3.3 * RIDE
        span = (0.761, 0.694, 0.608, 0.528)[i]
        u = (t - center) / span
        pull = arc(u, -0.51, -0.095, 0.087)
        release = arc(u, -0.117, 0.095, 0.605)
        env = 0.74 * pull + release
        rate = (1.0 - 0.046 * i) * (
            53 + 193 * arc(u, -0.51, -0.092, 0.32) + 74 * arc(u, 0.077, 0.245, 0.61)
        )
        rate *= 1 + 0.0047 * noise(t, 1, 12) + 0.016 * noise(t, 9, 88)
        cycles = phase(rate) / TAU
        ridges = np.diff(np.floor(cycles), prepend=0) * rng.uniform(0.33, 1.31, len(t))
        rasp = fftconvolve(ridges, wire)[: len(t)]
        rasp = np.tanh(rasp * 0.96) + 0.17 * noise(t, 94, 580)
        # A resonant cavity opening and closing around the rasp.
        winding_phase = phase(rate)
        spoke = (
            np.sin(winding_phase + 0.76 * np.sin(winding_phase * 2.001))
            + 0.49 * np.sin(1.507 * winding_phase)
            + 0.37 * np.sin(2.003 * winding_phase)
        )
        belly = formant(t, rate * 1.59, 49) * 0.65 + formant(t, rate * 3.14, 93) * 0.32
        chiff = (
            noise(t, 890, 3420) * arc(u, 0.056, 0.177, 0.446)
            + formant(t, rate * 5.71, 129) * 0.32
        )
        # A quieter reversed strike leads each scrape, like a tape echo
        # running into the start of the next turn.
        reverse = fftconvolve(ridges[::-1], wire)[: len(t)][::-1]
        # Reverse the resonant tail on the pull, then let the string
        # decay forwards as the lamp falls. Alternate the bow direction.
        bow = smooth(u, -0.14, 0.09)
        if i % 2:
            bow = 1 - bow
        scrape = (1 - bow) * np.tanh(reverse) + bow * rasp
        voice = 0.96 * scrape + 0.159 * spoke + 0.61 * belly + 0.128 * chiff
        volume = (0.225, 0.176, 0.188, 0.092)[i]
        m.add(
            "winding",
            0,
            voice * env * arc(t, 0, center, min(2.63, center + span)),
            volume,
            pan,
        )
        air = formant(t, 238 + 1462 * arc(u, -0.41, 0.087, 0.37), 126)
        m.add("reversal", 0, air * arc(u, -0.32, 0.05, 0.22), 0.18 * volume, pan)
        m.add(
            "beacon",
            0,
            wave(rate * 0.56) * arc(u, -0.38, 0.013, 0.466),
            0.48 * volume,
            pan * 0.53,
        )
        # The lamp glass rings just at the crest of each pulse.
        w = seconds(0.42)
        ping = bell(
            w, 1107 - i * 21, 0.088, [(1, 1), (1.996, 0.2), (3.085, 0.074)], 0.017
        )
        m.add("beacon", center - 0.035, ping, 0.019, np.interp(center, t, pan))
    m.echo("winding", 0.148, [0.285, 0.132, 0.051, 0.021])
    m.echo("reversal", 0.165, [0.35, 0.145, 0.053])
    # Tail closes to a point instead of stopping the engine mid-stroke.
    t = seconds(0.62)
    slip = wave(51 + 207 * (1 - smooth(t, 0.013, 0.47))) + 0.7 * formant(
        t, 564 - 641 * t, 118
    )
    m.add("wind", 1.892, slip * arc(t, 0, 0.324, 0.62), 0.091)
    resolve(m, 2.456)


def stone(m):
    brass = [(1, 1), (1.488, 0.56), (2.41, 0.26), (3.516, 0.17), (6.39, 0.071)]
    glass = [(1, 1), (2.711, 0.264), (4.23, 0.139), (6.45, 0.036)]
    # Cord swings past the ear. The lugs touch the rim as it turns to face us.
    t = seconds(0.87)
    m.add(
        "cord",
        0,
        noise(t, 159, 724) * arc(t, 0, 0.361, 0.862),
        0.064,
        0.3 * np.cos(t * 5),
    )
    for i in range(3):
        t = seconds(0.48)
        tone = bell(t, 1108 + i * 187, 0.082, brass) + 0.18 * noise(
            t, 2100, 7220
        ) * pluck(t, 0.017)
        m.add("hinges", 0.222 + i * 0.031, tone, 0.055 / (1 + i), 0.21 - i * 0.22)

    # Two interleaved ratchets, speeding up through the middle of the iris travel.
    for i in range(8):
        t = seconds(0.178)
        u = (i + 0.5) / 8
        when = 0.694 + 0.994 * np.arccos(1 - 2 * u) / np.pi
        tooth = bell(t, rng.uniform(1110, 1450), 0.012, brass, 0.00048)
        tap = tooth + 0.73 * noise(t, 867, 3723) * pluck(t, 0.0075, 0.00039)
        m.add("hinges", when, tap, 0.057 * (1 - 0.39 * (i % 2)), 0.48 * (-1) ** i)
    for i, when in enumerate((0.902, 1.654)):
        t = seconds(0.33)
        bolt = bell(t, 371 + 64 * (i % 2), 0.052, brass) + 0.33 * noise(
            t, 200, 1629
        ) * pluck(t, 0.036)
        m.add("hinges", when, bolt, 0.132, 0.32 * (-1) ** i)
    m.echo("hinges", 0.124, [0.14, 0.075])

    # The crystal sings in sympathetic partials. Ghost strikes play back
    # towards their attack as the two gold rings counter-rotate.
    t = seconds(2.92)
    env = 0.335 * arc(t, 0.04, 0.69, 1.56) + arc(t, 0.68, 1.618, 2.253)
    for i, f in enumerate((146.83, 219.9, 293.66, 440.0, 659.25)):
        p = phase(f * (1 + 0.0027 * np.sin(t * 4.6 + i)))
        body = np.sin(p + np.cos(6 * t) * 0.21) + 0.39 * np.sin(2.002 * p + 0.8)
        m.add(
            "resonance",
            0,
            body * env,
            0.132 / (1 + 0.52 * i),
            0.5 * np.sin(i + t * 4.6),
        )
    for i in range(24):
        t = seconds(rng.uniform(0.102, 0.376))
        f = rng.choice([587, 660, 880, 1174, 1320, 1760, 2349]) * rng.uniform(
            0.986, 1.014
        )
        hit = bell(t, f, 0.059, glass, 0.0032)
        when = 0.242 + 1.244 * ((i + 1) / 24) ** 0.694
        m.add(
            "grains",
            when,
            hit[::-1] if i % 4 else hit,
            0.023 + 0.016 * i / 24,
            rng.uniform(-0.83, 0.83),
        )
    m.echo("grains", 0.14, [0.265, 0.123])
    # Fold a glass strike backwards into its own attack as the iris
    # unlocks. Its reflection contracts to mono at the first visible hole.
    open_at = 0.564 * RIDE
    t = seconds(0.493)
    for side in (-1, 1):
        ghost = bell(t, 440 + side * 1.3, 0.119, glass, 0.006)
        m.add(
            "crystal",
            open_at - 0.493,
            ghost[::-1] * smooth(t, 0, 0.04),
            0.101,
            side * 0.74 * (1 - smooth(t, 0, 0.493)),
        )
    t = seconds(0.94)
    m.add("crystal", open_at, bell(t, 880, 0.215, glass, 0.007), 0.138, 0.04)
    m.add("crystal", open_at + 0.007, bell(t, 881.83, 0.216, glass, 0.009), 0.074, -0.4)

    # Rising air narrows to the optical centre. Leave a little negative
    # space after passing through the stone for the arrival chime.
    t = seconds(1.124)
    swirl = arc(t, 0, 0.819, 0.993)
    for side in (-1, 1):
        f = 164 + 1162 * smooth(t, 0, 0.835) ** 2
        air = (
            0.78 * formant(t, f, 117)
            + 0.32 * noise(t, 530, 4260)
            + 0.82 * noise(t, 118, 328)
        )
        m.add(
            "aperture",
            1.348,
            swirl * air,
            0.067,
            side * 0.76 * (1 - smooth(t, 0.455, 0.95)),
        )
    t = seconds(0.612)
    thump = wave(46 + 98 * (1 - smooth(t, 0, 0.223))) * pluck(t, 0.15, 0.045)
    m.add("aperture", 2.192, thump, 0.33)
    resolve(m, 2.442)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--stems", type=Path)
    options = args.parse_args()
    OUT.mkdir(exist_ok=True, parents=True)
    for name, design, level in [
        ("delorean", delorean, 0.83),
        ("tardis", tardis, 0.95),
        ("time-stone", stone, 0.93),
    ]:
        rng = np.random.default_rng(471)
        scene = Mix(RIDE + 0.405)
        lift(scene)
        design(scene)
        scene.master(name, level, options.stems)
