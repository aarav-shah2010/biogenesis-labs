"""Conventional baselines: dummy + ridge linear (stdlib only)."""


def _transpose(A):
    return [list(r) for r in zip(*A)]


def _matmul(A, B):
    n = len(A); m = len(B[0]); k = len(B)
    C = [[0.0] * m for _ in range(n)]
    for i in range(n):
        for j in range(m):
            s = 0.0
            for t in range(k):
                s += A[i][t] * B[t][j]
            C[i][j] = s
    return C


def _solve(A, b):
    """Solve Ax=b via Gauss-Jordan. A is n x n, b length n."""
    n = len(A)
    M = [list(A[i]) + [b[i]] for i in range(n)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))
        M[col], M[piv] = M[piv], M[col]
        pv = M[col][col]
        if abs(pv) < 1e-12:
            pv = 1e-12
            M[col][col] = pv
        for j in range(col, n + 1):
            M[col][j] /= pv
        for r in range(n):
            if r != col:
                f = M[r][col]
                if f != 0.0:
                    for j in range(col, n + 1):
                        M[r][j] -= f * M[col][j]
    return [M[i][n] for i in range(n)]


def _add_bias(X):
    return [[1.0] + list(r) for r in X]


def train_ridge(X, y, l2=1.0):
    Xb = _add_bias(X)
    Xt = _transpose(Xb)
    XtX = _matmul(Xt, Xb)
    n = len(XtX)
    for i in range(1, n):
        XtX[i][i] += l2
    Xty = [sum(Xt[i][j] * y[j] for j in range(len(y))) for i in range(n)]
    return _solve(XtX, Xty)


def predict_linear(X, w):
    Xb = _add_bias(X)
    return [sum(a * b for a, b in zip(row, w)) for row in Xb]


def train_dummy(y, task):
    if task == "binary":
        n1 = sum(1 for v in y if v == 1)
        return 1 if n1 * 2 >= len(y) else 0
    if task == "multi":
        k = len(y[0])
        return [sum(r[j] for r in y) / len(y) for j in range(k)]
    return sum(y) / len(y) if y else 0.0


def predict_dummy(n, val, task):
    if task == "multi":
        return [list(val) for _ in range(n)]
    return [val] * n
