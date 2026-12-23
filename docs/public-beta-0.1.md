# Public Beta 0.1

- Published entry: /idle/beta.html (English default; in-game Chinese link).
- Frozen release: /idle/assets/releases/beta-0.1/; base 8d19135f3d2adaff52abc7aea4517f237e24993b. Runtime and assets are stored as a separate Git tree. Existing Pages workflow copies the assets tree automatically; no deployment permissions or workflows changed.
- The beta uses official combat balance only, disables skill lab and draft parameters, removes development links/pages, and saves under traveler-beta/0.1/campaign-v1 (shared by the two languages; never the development campaign key). Audio and quality preferences are namespaced separately. No account, network save, or new analytics were added. Honest work-in-progress disclosure and public guide are visible.
- For a future beta version, freeze a new runtime from a tested commit and copy the base asset tree excluding idle/assets/releases; publish to a new version directory, then update the stable alias. Never replace old snapshot assets in place. Keep development at /idle/.
- Preflight: desktop clean browser tested EN cover, guide, recruitment of three, formation, first battle, then CN continue with identical party, 0 page errors and 0 failed asset requests. Both ignored developer query params.
