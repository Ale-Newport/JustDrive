"""Look through gaps in the canopy in PNOA 2018. Coordinates in the park frame."""

import numpy as np
from scipy import ndimage as ndi
from scipy.signal import find_peaks
from homes import ortho
from parque import axis, north
from patios import read


def history(u, q):
    p = north + axis * (u + 1j * q)
    out = np.empty(p.shape)
    for name, x, z in [("parque", 45745, 11235), ("feria", 45760, 10930)]:
        use = p.imag >= 11235 if name == "parque" else p.imag < 11235
        if not use.any():
            continue
        gray = read("north.json", "hoya-" + name + "18.jpg").mean(axis=0)
        coords = [(p.imag[use] - z) * 5 - 0.5, (p.real[use] - x) * 5 - 0.5]
        for c, size in zip(coords, gray.shape):
            assert c.min() >= -0.5 and c.max() <= size - 0.5
        out[use] = ndi.map_coordinates(gray, coords, mode="nearest", order=1)
    return out


def lamp_check(spots):
    # Limit the search to compact objects consistent with the previously
    # fitted line. Multiple thresholds on one image are a single detection.
    u, q = np.meshgrid(np.arange(-3540, 2310) / 10, np.arange(7, 60) / 10)
    m = history(u, q)
    detected = []
    for threshold in (130, 160, 190):
        labels, _ = ndi.label(m > threshold)
        for j, box in enumerate(ndi.find_objects(labels)):
            shape = labels[box] == j + 1
            h, w = shape.shape
            if not (8 <= shape.sum() <= 68 and w <= 8 and 5 <= h <= 13 and h >= w):
                continue
            weight = np.where(shape, m[box], 0)
            if weight.max() < 200:
                continue
            detected.append(np.average(u[box] + 1j * q[box], weights=weight))
    residual = []
    for row in spots:
        ref = complex(*row["center"])
        hits = [p for p in detected if abs(p - ref) < 0.55]
        if len(hits) < 2:
            continue
        point = complex(np.median(np.real(hits)), np.median(np.imag(hits)))
        row["archive"] = [round(point.real, 2), round(point.imag, 2)]
        if row["old"] or row["recent"]:
            residual.append(abs(point - ref))
        else:
            print("anteriormente interpolada", row["center"], "2018", row["archive"])
            row["center"] = row["archive"]
    print(
        "2018, coincidencias con otras tomas",
        len(residual),
        "mediana y máximo",
        np.round([np.median(residual), max(residual)], 3),
    )
    assert len(residual) >= 10
    assert all(r["old"] or r["recent"] or r.get("archive") for r in spots)


def park_paint():
    # 2018 shows the centre stripe between the two more recent profiles.
    # Avoid the north crossing. Inspect the same 77 m in all three images.
    u = np.arange(-68, 702) / 10
    q = np.arange(-12, 5) / 10
    images = [history(u[:, None], q[None, :])] + [
        ortho(u[:, None], q[None, :], year) for year in ("21", "")
    ]
    middle = (q >= -0.65) & (q <= -0.15)
    clean = []
    for img in images:
        peak = img[:, middle].max(axis=1)
        flank = np.maximum(
            img[:, q < -0.89].mean(axis=1), img[:, q > 0.09].mean(axis=1)
        )
        clean.append(int((peak > flank + 35).sum()))
    assert clean[0] > 0.90 * len(u)
    print("Contraste de eje 2018, 2021 y reciente", clean, "de", len(u))
    # Locate the peak over 10 m windows. Use the other flights where visible.
    stations = []
    for low in range(0, 70, 10):
        window = (u >= low) & (u < low + 10)
        values = []
        for img in images:
            s = img[window, :]
            mask = s[:, middle].max(axis=1) > np.median(s, axis=1) + 35
            if mask.sum() >= 20:
                values.append(
                    float(q[middle][s[mask][:, middle].mean(axis=0).argmax()])
                )
        assert values and -0.6 <= values[0] <= -0.3
        stations.append([low + 5, round(float(np.median(values)), 2)])
    # Transverse strokes on the northbound approach. Choose by shape and
    # local contrast, never by assuming a repetition beyond a detected bar.
    u = np.arange(-180, 820) / 10
    q = np.arange(-36, -3) / 10
    img = history(u[:, None], q[None, :])
    other = ortho(u[:, None], q[None, :], "21")
    cut = (q >= -2.55) & (q <= -1.45)
    peaks, props = find_peaks(
        np.percentile(img[:, cut], 25, axis=1), height=170, prominence=80, width=(4, 7)
    )
    marks = []
    for j, k in enumerate(peaks):

        def span(s):
            line = s[k] - 0.5 * (s[k - 8] + s[k + 8])
            mask = line > 65
            regions, count = ndi.label(mask)
            if not count:
                return np.array([])
            return (
                q[regions == regions[np.argmin(abs(q + 1.95))]]
                if mask[np.argmin(abs(q + 1.95))]
                else np.array([])
            )

        bar = span(img)
        check = span(other)
        if len(bar) < 12 or len(check) < 7:
            continue
        marks.append(
            [
                float(u[k]),
                round(float(bar.min() - 0.05), 2),
                round(float(bar.max() + 0.05), 2),
                round(float(props["widths"][j] / 10), 2),
            ]
        )
    print("Bandas transversales", marks)
    assert len(marks) == 6
    return dict(stations=stations, contrast=clean, bands=marks)
