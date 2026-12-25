import numpy as np, torch, time, torch.nn as nn, torch.nn.functional as F

torch.set_num_threads(3)
d = np.load(".cache/orto/rec.npz")
X = torch.tensor(d["X"]).float()[:, None] / 255
Y = torch.tensor(d["Y"]).long()
W = torch.tensor(d["W"]).float()
C = torch.tensor(d["C"]).float()[:, None] / 255
t0 = time.time()


def net():
    c = lambda a, b: nn.Sequential(
        nn.Conv2d(a, b, 3, padding=1), nn.BatchNorm2d(b), nn.ReLU(), nn.MaxPool2d(2)
    )
    return nn.Sequential(
        nn.Conv2d(1, 16, 5, stride=2, padding=2),
        nn.BatchNorm2d(16),
        nn.ReLU(),
        c(16, 32),
        c(32, 64),
        c(64, 96),
        nn.Flatten(),
        nn.Dropout(0.35),
        nn.Linear(96 * 3 * 6, 64),
        nn.ReLU(),
        nn.Linear(64, 3),
    )


def cut(x, train):
    n = len(x)
    if not train:
        return x[:, :, 8:56, 8:104]
    th = torch.zeros(n, 2, 3)
    a = torch.randn(n) * 0.05
    th[:, 0, 0] = 1 + torch.randn(n) * 0.05
    th[:, 1, 1] = 1 + torch.randn(n) * 0.06
    th[:, 0, 1] = a * 0.57
    th[:, 1, 0] = -a * 1.75
    th[:, 0, 2] = (torch.rand(n) - 0.5) * 0.09
    th[:, 1, 2] = (torch.rand(n) - 0.5) * 0.14
    x = F.grid_sample(
        x,
        F.affine_grid(th, x.shape, align_corners=False),
        align_corners=False,
        padding_mode="border",
    )[:, :, 8:56, 8:104]
    return (
        x * (1 + torch.randn(n, 1, 1, 1) * 0.2)
        + torch.randn(n, 1, 1, 1) * 0.08
        + torch.randn_like(x) * 0.04
    )


def fit(ix, ep, seed):
    torch.manual_seed(seed)
    m = net()
    o = torch.optim.AdamW(m.parameters(), 2e-3, weight_decay=1e-2)
    st = ep * (len(ix) // 128 + 1)
    sch = torch.optim.lr_scheduler.OneCycleLR(o, 4e-3, total_steps=st)
    for e in range(ep):
        m.train()
        p = ix[torch.randperm(len(ix))]
        for b in p.split(128):
            loss = (
                F.cross_entropy(
                    m(cut(X[b], 1)), Y[b], reduction="none", label_smoothing=0.03
                )
                * W[b]
            ).mean()
            o.zero_grad()
            loss.backward()
            o.step()
            sch.step()
    m.eval()
    return m


eye = torch.nonzero(W == 4)[:, 0]
oth = torch.nonzero(W != 4)[:, 0]
g = torch.Generator().manual_seed(1)
eye = eye[torch.randperm(len(eye), generator=g)]
import sys

if sys.argv[1] == "cv":
    P = torch.zeros(len(eye), 3)
    K = 3
    for f in range(1):
        te = torch.arange(len(eye)) % K == f
        m = fit(torch.cat([oth, eye[~te]]), 7, f)
        with torch.no_grad():
            P[te] = m(cut(X[eye[te]], 0)).softmax(1)
        print(f, round(time.time() - t0), "s", flush=True)
    te = torch.arange(len(eye)) % K == 0
    P = P[te]
    y = Y[eye[te]]
    q = 1 - P[:, 0]
    for t in (0.5, 0.7, 0.8, 0.9, 0.95):
        s = q > t
        print(
            t,
            "acierto",
            round((y[s] > 0).float().mean().item(), 3),
            "recoge",
            round(((y > 0) & s).sum().item() / (y > 0).sum().item(), 2),
            int(s.sum()),
            "tipo mal",
            int(((P.argmax(1) != y) & s & (y > 0)).sum()),
        )
else:
    R = torch.zeros(len(C), 3)
    for s in range(3):
        m = fit(torch.arange(len(X)), 8, s)
        with torch.no_grad():
            R += torch.cat([m(cut(c, 0)).softmax(1) for c in C.split(512)]) / 3
        print(s, round(time.time() - t0), "s", flush=True)
    np.savez(".cache/orto/red.npz", I=d["I"], P=R.numpy())
