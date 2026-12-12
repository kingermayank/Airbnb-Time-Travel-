"""1985 time machine equipment. Dimensions are relative to the mini DMC chassis."""

from math import cos, sin, tau

from craft import joint, loft, spline, tube


def install(root, paint, box, rubber, shadow, nickel):
    rack = joint("Time machine equipment", root)
    iron = paint("Vent graphite", (0.062, 0.061, 0.063), 0.43, 0.35)
    aluminium = paint("Flux band housing", (0.43, 0.428, 0.399), 0.34, 0.48)
    ceramic = paint(
        "Flux bands",
        (0.62, 0.61, 0.574),
        0.31,
        0.24,
        emission=(1, 0.82, 0.46),
        emission_strength=0.005,
    )
    yellow = paint("Reactor cap", (0.94, 0.51, 0.013), 0.33, 0.15)
    copper = paint("Copper contacts", (0.56, 0.201, 0.053), 0.32, 0.53)
    green = paint("Field coils", (0.275, 0.53, 0.064), 0.4, 0.16)
    leads = [
        paint("Power", (0.37, 0.025, 0.009)),
        rubber,
        paint("Signal", (0.03, 0.079, 0.158)),
        copper,
    ]

    def panel(name, xyz, size, mat, edge=0.004, rot=(0, 0, 0)):
        box(name, size, xyz, mat, edge, 2, rot, parent=rack)

    def post(name, x, y, z, r, h, mat, n=20):
        tube(name, rack, [(x, y, z), (x, y, z + h)], r, mat, n)

    def ring(name, r, z, w, mat):
        tube(
            name,
            rack,
            [
                (r * cos(i * tau / 60), 0.795 + r * sin(i * tau / 60), z)
                for i in range(61)
            ],
            w,
            mat,
            8,
        )

    def pipe(name, path, rad, mat, side=1):
        tube(
            name, rack, spline([(side * x, y, z) for x, y, z in path], 5), rad, mat, 10
        )

    # The actual vents are open at the rear. The outer side plates taper
    # forward onto the deck. Three thin shelves divide four dark cells.
    # A shutter hinges at the top of each outlet. It can travel back
    # over the lip without clipping its neighbour or the central web.
    blade = paint("Exhaust shutters", (0.112, 0.109, 0.105), 0.38, 0.57)
    panel("Service shelf", (0, 0.808, 0.761), (0.727, 0.484, 0.071), iron, 0.015)
    panel("Plate visor", (0, 1.109, 0.593), (0.317, 0.227, 0.046), iron, 0.012)
    for s in (-1, 1):
        cx = 0.268 * s
        side_profile = [
            (0.822, 0.738),
            (0.875, 0.844),
            (1.017, 0.89),
            (1.205, 0.993),
            (1.242, 0.984),
            (1.242, 0.534),
            (1.06, 0.534),
        ]
        for sign in (-1, 1):
            loft(
                "Tapered vent cheek",
                rack,
                [
                    [(cx + 0.121 * sign + dx, y, z) for y, z in side_profile]
                    for dx in (-0.007, 0.007)
                ],
                iron,
                0.004,
            )
        panel("Vent throat", (cx, 1.132, 0.732), (0.242, 0.061, 0.353), shadow)
        for j in range(5):
            z = 0.546 + 0.108 * j
            if j == 4:
                loft(
                    "Flared cowl",
                    rack,
                    [
                        [
                            (cx + x, y, z + dz)
                            for x, dz in [
                                (-0.12, 0),
                                (0.12, 0),
                                (0.12, 0.018),
                                (-0.12, 0.018),
                            ]
                        ]
                        for y, z in [
                            (0.863, 0.82),
                            (1.017, 0.875),
                            (1.22, 0.975),
                            (1.245, 0.975),
                        ]
                    ],
                    iron,
                    0.005,
                )
            else:
                side = "L" if s < 0 else "R"
                hinge = joint(f"Shutter{side}{j}", rack, (cx, 1.253, z + 0.098))
                box(
                    "Exhaust shutter",
                    (0.231, 0.014, 0.089),
                    (0, 0, -0.044),
                    blade,
                    0.004,
                    3,
                    parent=hinge,
                )
                box(
                    "Shutter roll",
                    (0.225, 0.007, 0.009),
                    (0, 0.006, -0.082),
                    iron,
                    0.003,
                    3,
                    parent=hinge,
                )
                panel("Outlet vane", (cx, 1.189, z), (0.24, 0.13, 0.012), iron, 0.003)
                panel(
                    "Folded lip",
                    (cx, 1.253, z + 0.003),
                    (0.235, 0.007, 0.006),
                    nickel,
                    0.002,
                )
                panel(
                    "Fin web",
                    (cx, 1.176, z + 0.055),
                    (0.009, 0.091, 0.106),
                    iron,
                    0.002,
                )
        for y, z in [(1.21, 0.567), (1.21, 0.944), (1.049, 0.807)]:
            tube(
                "Fastener",
                rack,
                [(s * 0.395, y, z), (s * 0.401, y, z)],
                0.008,
                nickel,
                8,
            )
        panel("Relay case", (cx, 0.794, 0.836), (0.187, 0.145, 0.075), aluminium, 0.013)
        panel(
            "Retaining strap", (cx, 0.801, 0.839), (0.192, 0.038, 0.078), rubber, 0.008
        )
        panel(
            "Terminal block",
            (s * 0.184, 0.607, 0.872),
            (0.169, 0.114, 0.082),
            iron,
            0.01,
        )
        for j in range(4):
            x = 0.124 + j * 0.037
            post("Terminal", s * x, 0.607, 0.91, 0.011, 0.017, aluminium, 8)
            pipe(
                "Wire loom",
                [
                    (x, 0.608, 0.92),
                    (x, 0.567, 0.935),
                    (0.16 + 0.02 * j, 0.505, 0.922),
                    (0.261, 0.517 + j * 0.022, 0.904),
                    (0.346, 0.613 + j * 0.026, 0.856),
                    (0.303, 0.738, 0.86),
                ],
                0.006,
                leads[j],
                s,
            )
        pipe(
            "Braided line",
            [
                (0.063, 0.679, 0.865),
                (0.158, 0.655, 0.914),
                (0.205, 0.688, 0.91),
                (0.21, 0.75, 0.86),
            ],
            0.018,
            aluminium,
            s,
        )
        for j in range(5):
            tube(
                "Hose rib",
                rack,
                [(s * (0.123 + j * 0.012 + dx), 0.666, 0.909) for dx in (0, 0.004)],
                0.019,
                nickel,
                10,
            )
        pipe(
            "Return pipe",
            [
                (0.395, 1.075, 0.856),
                (0.43, 1.071, 0.855),
                (0.428, 0.884, 0.86),
                (0.388, 0.709, 0.866),
                (0.333, 0.618, 0.876),
            ],
            0.011,
            aluminium,
            s,
        )
        for j in range(2):
            # These green cylinders sit in the rear quarter windows.
            pipe(
                "Capacitor",
                [
                    (0.478, 0.578, 0.723 - j * 0.047),
                    (0.5, 0.747, 0.718 - j * 0.046),
                    (0.502, 0.836, 0.706 - j * 0.046),
                ],
                0.0165,
                green,
                s,
            )
        panel(
            "Capacitor boot",
            (s * 0.489, 0.839, 0.678),
            (0.067, 0.069, 0.125),
            nickel,
            0.011,
            (0.28, 0, 0),
        )
        # Paired silver bands follow the roll hoop, shoulder and rear bumper.
        route = [
            (0, 0.453, 0.89),
            (0.293, 0.453, 0.89),
            (0.381, 0.461, 0.855),
            (0.456, 0.476, 0.738),
            (0.509, 0.531, 0.615),
            (0.551, 0.704, 0.587),
            (0.56, 0.935, 0.559),
            (0.548, 1.055, 0.484),
            (0.535, 1.073, 0.289),
            (0.495, 1.136, 0.183),
            (0.401, 1.188, 0.168),
        ]
        pipe("Flux carrier", route, 0.031, nickel, s)
        for dy in (-0.017, 0.017):
            pipe(
                "Flux rail",
                [
                    (
                        x + 0.016 * min(1, x / 0.43),
                        y + dy,
                        z + 0.019 * max(0, 1 - x / 0.52),
                    )
                    for x, y, z in route
                ],
                0.012,
                ceramic,
                s,
            )
        for x, y, z, angle in [
            (0.244, 0.453, 0.894, 0),
            (0.427, 0.464, 0.794, 1),
            (0.554, 0.684, 0.589, 1.55),
            (0.56, 0.925, 0.562, 1.56),
        ]:
            panel(
                "Flux clip",
                (s * x, y, z),
                (0.029, 0.073, 0.081),
                rubber,
                0.009,
                (0, s * angle, 0),
            )
        # Continuously sleeve the return from the shoulder into the rocker.
        feed = [
            (0.515, 0.544, 0.614),
            (0.531, 0.463, 0.492),
            (0.548, 0.396, 0.362),
            (0.546, 0.367, 0.232),
            (0.502, 0.322, 0.187),
            (0.47, 0.237, 0.189),
        ]
        pipe("Feed behind sill", feed, 0.014, rubber, s)
        for offset, material in [(-0.007, copper), (0.005, leads[0])]:
            pipe(
                "Feed wire",
                [(x + 0.013, y + offset, z) for x, y, z in feed],
                0.004,
                material,
                s,
            )
        for x, y, z in feed[1:-2]:
            panel(
                "Loom collar",
                (s * x, y, z),
                (0.041, 0.045, 0.014),
                nickel,
                0.004,
                (0.38, 0, 0),
            )
    panel("Roof clasp", (0, 0.456, 0.903), (0.149, 0.094, 0.056), aluminium, 0.008)
    for s in (-1, 1):
        for y in (0.427, 0.48):
            post("Clasp screw", 0.054 * s, y, 0.93, 0.009, 0.005, iron, 8)
    # The ribbed round lid belongs to the original 1985 car.
    for z, r, h, mat in [
        (0.78, 0.188, 0.063, rubber),
        (0.84, 0.177, 0.029, iron),
        (0.87, 0.113, 0.039, rubber),
        (0.907, 0.116, 0.016, nickel),
        (0.921, 0.088, 0.018, yellow),
    ]:
        post("Reactor", 0, 0.795, z, r, h, mat, 48)
    for i in range(36):
        a = tau * i / 36
        panel(
            "Cooling rib",
            (0.143 * cos(a), 0.795 + 0.143 * sin(a), 0.876),
            (0.063, 0.012, 0.021),
            copper if i % 2 else aluminium,
            0.003,
            (0, 0, a),
        )
    for r, z, w, mat in [
        (0.181, 0.86, 0.006, nickel),
        (0.116, 0.892, 0.005, copper),
        (0.095, 0.929, 0.005, rubber),
        (0.08, 0.94, 0.003, iron),
    ]:
        ring("Lid seal", r, z, w, mat)
    for i in range(3):
        a = tau * i / 3
        loft(
            "Lid marking",
            rack,
            [
                [
                    (r * cos(t), 0.795 + r * sin(t), z)
                    for r in (0.021, 0.061)
                    for t in [
                        a + (0.57 - j * 0.19) * (1 if r > 0.04 else -1)
                        for j in range(7)
                    ]
                ]
                for z in (0.939, 0.941)
            ],
            rubber,
        )
    post("Lid centre", 0, 0.795, 0.939, 0.012, 0.003, rubber)
    # Rear service opening between the vents, with recessed connectors.
    panel("Power bay", (0, 1.066, 0.707), (0.301, 0.075, 0.166), shadow, 0.009)
    for i in range(10):
        panel(
            "Heat exchanger fin",
            (-0.116 + 0.026 * i, 1.113, 0.719),
            (0.014, 0.022, 0.094),
            iron,
            0.002,
        )
    for s in (-1, 1):
        for j, mat in enumerate([copper, rubber, leads[0]]):
            pipe(
                "Reactor feed",
                [
                    (0.096 + j * 0.015, 0.902, 0.852),
                    (0.115 + j * 0.016, 0.995, 0.84),
                    (0.082 + j * 0.016, 1.074, 0.805),
                    (0.066 + j * 0.016, 1.125, 0.744),
                    (0.085 + j * 0.018, 1.14, 0.681),
                    (0.182, 1.113, 0.652),
                ],
                0.0065,
                mat,
                s,
            )
        tube(
            "Feed socket",
            rack,
            [(s * 0.069, 1.123, 0.74), (s * 0.069, 1.142, 0.74)],
            0.02,
            nickel,
            8,
        )
        # The conduit runs across the lower rear fascia, on black mounts.
        pipe(
            "Lower band",
            [(0, 1.197, 0.168), (0.246, 1.196, 0.168), (0.402, 1.184, 0.167)],
            0.012,
            aluminium,
            s,
        )
        panel("Rear clamp", (s * 0.223, 1.195, 0.17), (0.024, 0.037, 0.041), rubber)
        panel(
            "Shoulder terminal",
            (s * 0.5, 0.814, 0.695),
            (0.059, 0.042, 0.112),
            rubber,
            0.006,
            (0.28, 0, 0),
        )
    # Flux capacitor behind the bucket seats.
    panel(
        "Capacitor enclosure", (0, 0.289, 0.666), (0.175, 0.062, 0.207), nickel, 0.014
    )
    panel("Capacitor glass", (0, 0.254, 0.666), (0.154, 0.01, 0.18), shadow, 0.01)
    for x, z in [(0.053, 0.724), (-0.053, 0.724), (0, 0.606)]:
        tube("Flux tube", rack, [(0, 0.237, 0.666), (x, 0.237, z)], 0.007, ceramic)
        tube(
            "Capacitor terminal",
            rack,
            [(x, 0.252, z), (x, 0.227, z)],
            0.014,
            copper,
            10,
        )
