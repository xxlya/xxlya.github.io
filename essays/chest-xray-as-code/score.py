"""Recompute the six active terms for one RSNA test image with Python 3.

Run python3 score.py. These are the saved measurements and fitted coefficients
of the full-data Radiology as Code classifier. This example starts AFTER segmentation
and measurement. Its output is an uncalibrated research score.
"""
from math import exp, isclose

# Each row holds (image value, training mean, training SD, fitted weight).
measurements = {
    "asymmetry": (
        0.3118121922016144, 0.20860164155764072, 0.11182092043738734, 0.4023553921038398,
    ),
    "heart_border_loss": (
        0.6142266392707825, 0.7735616134783083, 0.08371951585782679, 0.4186582287787498,
    ),
    "mid_vs_apex_excess": (
        -0.3155443072319031, -0.062083665167733136, 0.15341051850296294, 0.43376620389015724,
    ),
    "bilateral_density": (
        0.27108174562454224, 0.23010207003113986, 0.09613216706908274, 0.25477884941518775,
    ),
    "perihilar_density": (
        0.297359436750412, 0.38269648172203796, 0.13007152731792562, 0.057544465687715735,
    ),
    "airspace_homogenization": (
        -0.11739633232355118, -0.09834300985444565, 0.01919476834632117, 0.14789375066239463,
    ),
}
bias = -1.4619631569938778


def score(use_mean=()):
    terms = {}
    for name, (value, mean, sd, weight) in measurements.items():
        if name in use_mean:
            value = mean
        terms[name] = weight * (value - mean) / sd
    logit = bias + sum(terms.values())
    return terms, logit, 1 / (1 + exp(-logit))


if __name__ == "__main__":
    terms, logit, prediction = score()
    for name, term in terms.items():
        print(f"{name:28} {term:+.4f}")
    print(f"Intercept {bias:+.4f}   Logit {logit:+.4f}   Score {prediction:.4f}")
    assert isclose(logit, -2.6799858382663997)
    print("Heart border loss set to its training mean:", round(score({"heart_border_loss"})[2], 4))
