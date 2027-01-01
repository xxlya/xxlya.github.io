"""Recompute the six active terms for one chest X-ray from the Kermany dataset with Python 3.

Run python3 score.py. These are the saved measurements and fitted coefficients
of the full-data CodeCXR classifier. This example starts AFTER segmentation
and measurement. Its output is an uncalibrated research score.
"""
from math import exp, isclose

# Each row holds (image value, training mean, training SD, fitted weight).
measurements = {
    "asymmetry": (
        0.5995498895645142, 0.20382118080004427, 0.10857951453992536, 0.36515878645370353,
    ),
    "heart_border_loss": (
        0.8196490406990051, 0.7704447350750449, 0.08369107502138531, 0.4084010397763413,
    ),
    "mid_vs_apex_excess": (
        0.16699165105819702, -0.05881406801140166, 0.15340186968161507, 0.45116609926221035,
    ),
    "bilateral_density": (
        0.4078187048435211, 0.22687558134123587, 0.09338317472504347, 0.2833595375151374,
    ),
    "perihilar_density": (
        0.7943514585494995, 0.3778632414602952, 0.12638778747570215, 0.07212013131302591,
    ),
    "airspace_homogenization": (
        -0.09790617227554321, -0.09679031648302941, 0.019230620394405068, 0.16225010787749478,
    ),
}
bias = -1.476146265397912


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
    assert isclose(logit, 1.53622581126375)
    print("Heart border loss set to its training mean:", round(score({"heart_border_loss"})[2], 4))

# CodeCXR Noncommercial License 1.0
#
# Copyright (c) 2026 Xiaoxiao Li
#
# 1. Scope
#
# This license covers the CodeCXR source code, scripts, examples, documentation,
# model weights, checkpoints, and fitted coefficients distributed under it
# (collectively, the "Materials"). It applies only to rights the copyright
# holder can grant. Third-party software, datasets, and other third-party
# materials remain subject to their own terms.
#
# 2. Noncommercial use
#
# You may use, copy, modify, and redistribute the Materials, in whole or in
# part, free of charge, solely for noncommercial purposes and subject to this
# license. Examples include noncommercial research, teaching, and personal
# experimentation.
#
# 3. Commercial use prohibited
#
# Commercial use of the Materials or modified versions is prohibited without
# a separate written license from the copyright holder. Commercial use means
# use primarily intended for or directed toward commercial advantage or
# monetary compensation, whether direct or indirect. This includes selling or
# licensing the Materials for a fee, incorporating them into a commercial
# product, providing a paid service or API using them, or using them internally
# to develop or operate a commercial product or service. Making the Materials
# available to end users at no charge does not by itself make a use
# noncommercial.
#
# 4. Redistribution
#
# If you redistribute the Materials, with or without modifications, you must
# include this copyright notice and the full text of this license. You must
# retain the noncommercial restriction on the Materials and modified versions
# and identify any changes you have made. You may not grant rights in the
# Materials beyond those granted here.
#
# 5. Other rights
#
# All rights not expressly granted are reserved. This license does not limit
# rights that apply independently of this license under applicable law.
#
# 6. Disclaimer
#
# THE MATERIALS ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
# PURPOSE, AND NONINFRINGEMENT. TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE
# COPYRIGHT HOLDER AND CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY CLAIM, DAMAGES,
# OR OTHER LIABILITY ARISING FROM OR IN CONNECTION WITH THE MATERIALS OR THEIR
# USE.
