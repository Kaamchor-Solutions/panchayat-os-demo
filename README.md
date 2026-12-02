# PanchayatOS demo

A clickable prototype of a panchayat operating layer for Assam: each Gaon Panchayat (and each VCDC in Bodoland) sees where it stands on the Panchayat Advancement Index (PAI), what to do next, and how its grade could move, while district and state officers see where the data is thin.

**Live demo:** https://kaamchor-solutions.github.io/panchayat-os-demo/ (goes live after review)

> **Not an official system.** This is a prototype with illustrative data. It is not an official Government of Assam or Ministry of Panchayati Raj system. The state grade totals (2,192 Gaon Panchayats: A 25, B 1,209, C 884, D 74) are the public PAI 2.0 figures. Everything below the state totals is synthetic, and every panchayat name is fictional.

![State command centre: real PAI 2.0 grade totals, a district map, and data-freshness gaps](docs/media/state.png)

![PAI Planner for a fictional Gaon Panchayat: theme scores, indicators, and an action library that simulates the grade](docs/media/planner.png)

## What you can try

- **State and district views** for officers: grade distribution, a district tile map, and "where are we blind?" data-freshness bars per source.
- **PAI Planner** for a Gaon Panchayat: tick actions and watch the composite score and grade move; "Path to next grade" picks the cheapest ordered set of actions.
- **Gaon Sabha, GPDP plan, Books Desk, Revenue Register, Environment Record, Assets and Works** screens for the panchayat secretary and president.
- **Phone app** for the village head, with a simulated voice chat in English and Assamese.
- **Ask**: a scripted assistant that answers about 30 prompts and links each answer to a screen.
- **Demo mode**: a 16-step guided walkthrough, on a laptop or a phone.
- Switch **P&RD / BTR** (Part IX panchayats or Bodoland VCDCs), **English / Assamese** (Bodo is a placeholder), eight roles, and dark mode.

Any screen opens in a given state through the URL, for example `#/home?role=president&regime=BTR&lang=as&mode=dark`. `#/state?demo=9` starts demo mode at step 9.

## Run it locally

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev            # http://localhost:5173
npm test               # unit tests: real state totals, scoring engine, assistant, i18n coverage, contrast
npm run build          # dist/ with relative paths, works from any sub-path
npm run build:single   # dist-single/index.html: one self-contained file that opens from file://
npm run e2e            # browser checks against the single-file build (needs Chromium; set CHROMIUM if it is not /usr/bin/chromium)
```

Stack: Vite, React 19, TypeScript, Tailwind CSS v4, React Router (hash routing), Recharts. There is no backend.

## What is synthetic

- Only the state-level grade totals are real (public PAI 2.0 figures, linked in the app).
- Every district, block, and panchayat score below them is generated from a fixed random seed. Panchayat names are fictional ("Pilot GP 07"). District names are real places used for orientation only.
- Meetings, accounts, assets, attendance, grants, data-freshness figures, and the 12-month projection are illustrative.
- The assistant and the phone app's voice chat are scripted. No model is called.
- Assamese strings are drafts and need native review.

## What it does not do

- It does not connect to eGramSwaraj, PFMS, AuditOnline, the PAI portal, or any other government system. Source chips show where a real figure would come from.
- It has no login, stores nothing on a server, and does not submit anything anywhere.
- The PAI scoring is simplified (a plain mean of theme scores), and the app labels it as such.

## What a real engagement adds

- **Real data connections**: read-only feeds from the portals a department already uses (eGramSwaraj, PFMS, AuditOnline, Jal Jeevan Mission, SBM-G), refreshed on a schedule, with freshness shown per source.
- **Permissions**: sign-in for each role (state, district, block, secretary, president, facilitator), each seeing only its own scope.
- **Audit trail**: a record of every data entry, validation, and approval, with who did it and when.
- **Language review**: Assamese and Bodo copy reviewed by native speakers and field staff.
- **A pilot first**: one block, measured against its own baseline, before any wider rollout.

## Who builds this

Built by [Kaamchor](https://bekaamchor.com/?utm_source=github&utm_medium=readme&utm_campaign=panchayat-os-demo),
a small team that connects the tools a business already uses to AI, with a person keeping the
final say. If this looks like a problem you have,
[book a free 30-minute call](https://bekaamchor.com/contact?utm_source=github&utm_medium=readme&utm_campaign=panchayat-os-demo)
or write to [hello@bekaamchor.com](mailto:hello@bekaamchor.com).
More: [demos](https://github.com/Kaamchor-Solutions/demos) ·
[all Kaamchor repos](https://github.com/Kaamchor-Solutions).

## License

[MIT](LICENSE)
