# Built Environment Volunteer: for ACRES, by CVC Engineers

A static, multi-page site. No build step, no cookies, no analytics.

| Page | What it is |
|---|---|
| `index.html` | Live wildlife map banner, the engineers-and-contractors spotlight, rare sightings, the big on-site report section (five languages, WhatsApp QR), the rescue-or-not quiz |
| `spot.html` | Spotter's guide: one sheet per rare animal with enlargeable photos, what to look for and what to do on site |
| `why.html` | Why ACRES needs engineers and contractors, the owl story, an average day, ACRES' record |
| `impact.html` | What one of us changes: the comparisons, the calculator, what a dollar does |
| `volunteer.html` | Engineers and contractors: the machine, crew and signature comparisons, open-and-close discipline tiles, tasks by trade, CVC's role, the volunteer form, the site pledge |
| `give.html` | Corporate programme: the ACRES deck to download, Ram Velu's contact, and the Giving.sg campaign |
| `radar.html` | Clearing radar: projects that have not started yet, measured against the forest edge, with a season strip. Data from `python build_radar.py <tender-radar map_points.json>` (needs the Tender Radar; not part of the daily refresh) |
| `heroes.html` | Site heroes: real cases of crews saving wildlife, 'Until help comes', the life-on-site gallery (`python build_heroes.py . <version>`) |
| `duty.html` | Duty board: one live screen for a rescue team (on-call clock, rain forecast, last 24 hours, dead-animal records, sites at the forest edge). All read live in the browser; nothing to rebuild |
| `poster.html` | A4 site poster with the WhatsApp QR. Print from the browser |

## Hosting: GitHub Pages is the better fit
The map updates itself in each visitor's browser, on any static host. What needs refreshing is the saved snapshot the page opens with.
- **GitHub Pages (recommended):** put this folder in a repository and turn on Pages. The workflow in `.github/workflows/refresh-data.yml` then rebuilds the sightings and rare-species snapshots every morning and commits them. Nothing to do by hand.
- **Netlify Drop:** works, but the snapshot only changes when you drag a new zip. Run `python build_data.py` first each time.

## Refreshing data by hand
- `python build_data.py` : this week's sightings and the rare-species cards (about 2 minutes).
- `python build_data.py "<path to>/tender-radar/data/map_points.json"` : the same, plus the project points from the Tender Radar. **This resets the encounter ratings, so run the next line after it.**
- `python build_guide.py` : photos, counts and field notes for the spotter's guide (run after `build_data.py`; about 20 seconds). The field notes live in this script.
- `python build_tendency.py` : rates every project by a year of mammal, reptile and amphibian sightings within 500 m (about 5 minutes; monthly is enough).
- `python make_qr.py` : regenerates the WhatsApp QR code. Scan the printed code with a phone before it goes on a hoarding.

## Outside services the pages call
`api.inaturalist.org` (sightings), `server.arcgisonline.com` (Esri satellite imagery), `unpkg.com` (MapLibre), Google Fonts, and `formsubmit.co` (the form). Check Esri's and iNaturalist's terms for a public page; almost all sighting records are CC BY-NC and are credited on each card.

## The form
- Posts to **FormSubmit** (`https://formsubmit.co/ajax/comms.executive@acres.org.sg`), which emails each submission, including the site pledge, straight to ACRES. No account, no dashboard; CVC cannot see submissions.
- **What ACRES does once:** after the site is live, submit the form one time. FormSubmit emails an activation link to that address; Ram clicks it. Until then visitors get the WhatsApp fallback.
- FormSubmit keeps submissions for 30 days, retrievable only with a key it emails to the ACRES address.
- The thank-you panel offers WhatsApp to +65 9232 4570 and shows the rescue hotline with its QR code.
- To test without sending: add `?mock=ok` or `?mock=fail` to `volunteer.html`.

## The on-site report flow
Three taps (animal, condition, place) build a WhatsApp message to ACRES' rescue hotline, 9783 7782. Nothing is stored or sent anywhere else. The visitor attaches the photo inside WhatsApp, because a web page cannot attach a photo to a WhatsApp chat for them.

## Before launch
Work through `CONFIRM-WITH-ACRES.md`.
