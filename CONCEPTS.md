# Concepts

Shared vocabulary for this demo.

## Composite score
A panchayat's PAI score from 0 to 100. In this prototype it is the plain mean of the nine theme scores, and each theme is the mean of its indicator scores (a simplified method, labelled as such in the UI). The composite sets the grade: A+ 90+, A 75+, B 60+, C 40+, D below 40.

## Regime
Which governance system a screen speaks for. **P&RD** is the Part IX areas: Gaon Panchayats, Gaon Sabhas and Zilla Parishads. **BTR** is Bodoland: VCDCs, Village Council meetings and the BTC. VCDCs carry an illustrative PAI-style score, outside the real PAI 2.0 totals.

## Hero GP and hero VCDC
The two units the demo is told through: `NGN-GP-07` (Nagaon, starts at 52, grade C) and `KJR-VC-03` (Kokrajhar, 44, consent missing for a water project). Their seeded values are locked so the narrated story holds.

## Path to next grade
The cheapest ordered set of actions that lifts a unit into the next grade. It is built by repeatedly adding the available action with the most composite points per effort day, respecting prerequisites.

## This month's plan
The path to the next grade, cut to about one month (22 working days) of effort. It drives the "Δ +n if this month's actions are done" line on GP Home.

## Completion share
The share of planned paths assumed to be completed in the 12-month projection (default 60%). It is applied exactly within each starting-grade cohort of GPs that finish their path, not as a per-GP coin flip.

## Pilot unit
One of the 44 units (24 Nagaon GPs, 20 Kokrajhar VCDCs) with full detail records: meetings, assets, accounts and data freshness. Every other unit has only indicator scores.
