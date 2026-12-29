# Middle East SITREP

https://middleeast.monitoringsituations.xyz

- `situation.json`: headline status (Iran, the US and Israel), status of each front, US travel advice
- `events.json`: timeline. Entries with a `place`, `lat` and `lon` are marked on the map for a week
- `data/`: collected every hour by GitHub Actions (`collect.mjs`): ships through Hormuz and Bab el-Mandeb (IMF PortWatch), Brent oil (EIA through FRED), betting odds (Polymarket)

Satellite pictures and heat dots come from NASA GIBS. Borders come from Natural Earth. No keys, no cost.
