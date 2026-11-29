# Seed photo sources — Same Spot, Then & Now

Every seed photo is from Wikimedia Commons. No photo here is
AI-generated. Ata has no old photos of his own, so the "then" photos
are public-domain historical photographs and the "now" photos are
CC-licensed photographs, all of Lahore. Licence and attribution are
recorded per file below; the same information also lives in
`frontend/src/data/seedPairs.ts` (`thenSource` / `nowSource`).

## Downloaded locally — 8 of 8 (updated 23 Nov 2026, 18:07 PKT)

The 3 missing "then" photos were downloaded on a second retry via the direct `upload.wikimedia.org` URLs from the Commons API `imageinfo` response (not `Special:FilePath`): `then-badshahi.jpg` 800×948, `then-anarkali.jpg` 962×765, `then-lahore-fort.jpg` 1009×768 — all verified JPEGs with Pillow. All 8 photos are now local and wired in: `seedPairs.ts` points every `thenPhotoUrl` / `nowPhotoUrl` at `/pairs/<file>`, and the frontend build copies them to `dist/pairs/`. The "Still remote" section below is now historical only.

## Downloaded locally — 5 of 8 (first retry 23 Nov 2026)

Downloaded with `curl -L`, User-Agent
`SameSpotThenNow/1.0 (FAST-NUCES student project; Wikimedia Commons
retry)`, one attempt per file, 2-second delay between files, from the
`Special:FilePath … ?width=1280` URL of each file page. All five were
verified afterwards with `file` and Pillow: valid JPEGs at 1280 px
wide. These files are ready to be wired in by pointing the matching
`thenPhotoUrl` / `nowPhotoUrl` in `seedPairs.ts` at `/pairs/<file>`.

| Local file            | Place / pair                           | Source page                                                                                                               | Direct URL                                                                                                                                                                       | Licence       | Attribution                                                                 | Size                    |
| --------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | --------------------------------------------------------------------------- | ----------------------- |
| `now-badshahi.jpg`    | Badshahi Mosque — now (2005)           | https://commons.wikimedia.org/wiki/File:Badshahi_Mosque_July_1_2005_pic26_by_Ali_Imran.jpg                                | https://commons.wikimedia.org/wiki/Special:FilePath/Badshahi%20Mosque%20July%201%202005%20pic26%20by%20Ali%20Imran.jpg?width=1280                                                | CC BY-SA 3.0  | Ali Imran, via Wikimedia Commons                                            | 1280×965, 229,129 bytes |
| `then-mall-road.jpg`  | Mall Road / GPO — then (c. 1900)       | https://commons.wikimedia.org/wiki/File:Photograph_of_the_General_Post_Office,_Lahore,_Punjab,_India,_ca.1900%27s_(1).jpg | https://commons.wikimedia.org/wiki/Special:FilePath/Photograph%20of%20the%20General%20Post%20Office%2C%20Lahore%2C%20Punjab%2C%20India%2C%20ca.1900%27s%20%281%29.jpg?width=1280 | Public domain | Unknown photographer, c. 1900s (restored photograph), via Wikimedia Commons | 1280×763, 262,146 bytes |
| `now-mall-road.jpg`   | Mall Road / GPO — now (2018)           | https://commons.wikimedia.org/wiki/File:GPO_Lahore.jpg                                                                    | https://commons.wikimedia.org/wiki/Special:FilePath/GPO_Lahore.jpg?width=1280                                                                                                    | CC BY-SA 4.0  | Shirjeel Imran Malik, 2018, via Wikimedia Commons                           | 1280×680, 233,682 bytes |
| `now-anarkali.jpg`    | Anarkali Bazaar — now (2015)           | https://commons.wikimedia.org/wiki/File:Street_view_anarkali_lahore.jpg                                                   | https://commons.wikimedia.org/wiki/Special:FilePath/Street%20view%20anarkali%20lahore.jpg?width=1280                                                                             | CC BY-SA 4.0  | Ali lahoti, 2015, via Wikimedia Commons                                     | 1280×720, 223,199 bytes |
| `now-lahore-fort.jpg` | Lahore Fort Alamgiri Gate — now (2013) | https://commons.wikimedia.org/wiki/File:Alamgiri_Gate_-_Main_entrance_to_Lahore_Fort.jpg                                  | https://commons.wikimedia.org/wiki/Special:FilePath/Alamgiri_Gate_-_Main_entrance_to_Lahore_Fort.jpg?width=1280                                                                  | CC BY-SA 3.0  | S.hassanjawad, 2013, via Wikimedia Commons                                  | 1280×960, 242,235 bytes |

## Still remote — 3 of 8 (download failed, HTTP 429)

These three failed on the 23 Nov 2026 retry: `Special:FilePath`
redirected to the unscaled original on `upload.wikimedia.org`, which
returned HTTP 429 (rate-limited for this machine). A second attempt
through the `thumb.wikimedia.org` 1024 px thumbnail URL returned
HTTP 400 (the originals are smaller than 1024 px wide, so no such
thumbnail exists). No further retries were made, and no placeholder
or AI image was substituted. The seed pairs still load these three
from their direct Commons URLs (`thenPhotoUrl` in `seedPairs.ts`),
which is the correct fallback until the rate limit clears — re-run
the download below and the files will land here.

Retry 23 Nov 2026 ~17:59 PKT: still blocked. `Special:FilePath`
again returned the Wikimedia Error page, and a direct
`upload.wikimedia.org` URL taken from the Commons API imageinfo
response (which itself works) also returned the error page — so
`upload.wikimedia.org` is rate-limiting this machine, not just the
`Special:FilePath` redirect. Bogus HTML files were deleted; the
folder is back to the 5 verified JPEGs. Do not retry from this
machine until tomorrow at the earliest; Ata's own laptop (different
IP) can run the same commands and will likely succeed.

| Intended local file    | Place / pair                            | Source page                                                                                                                            | Direct URL                                                                                                                                                                                        | Licence       | Attribution                                                                                                                                                                                                                                                                     |
| ---------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `then-badshahi.jpg`    | Badshahi Mosque — then (c. 1849)        | https://commons.wikimedia.org/wiki/File:Gateway_of_Badshahi_Mosque_in_the_aftermath_of_the_Second-Anglo_Sikh_War,_Lahore,_ca.1849.jpg  | https://commons.wikimedia.org/wiki/Special:FilePath/Gateway%20of%20Badshahi%20Mosque%20in%20the%20aftermath%20of%20the%20Second-Anglo%20Sikh%20War%2C%20Lahore%2C%20ca.1849.jpg?width=1280        | Public domain | John McCosh (1805–1885), via Wikimedia Commons                                                                                                                                                                                                                                  |
| `then-anarkali.jpg`    | Anarkali Bazaar — then (c. 1888)        | https://commons.wikimedia.org/wiki/File:Photograph_of_a_busy_bazaar_(market)_in_Lahore,_taken_by_John_Lockwood_Kipling,_circa_1888.jpg | https://commons.wikimedia.org/wiki/Special:FilePath/Photograph%20of%20a%20busy%20bazaar%20%28market%29%20in%20Lahore%2C%20taken%20by%20John%20Lockwood%20Kipling%2C%20circa%201888.jpg?width=1280 | Public domain | John Lockwood Kipling, c. 1888, via Wikimedia Commons. Note (also in `seedPairs.ts`): the Commons record describes this as a busy bazaar in Lahore; its exact spot inside Anarkali is not proven, so it is used as the bazaar's "then" view, not as a verified same-spot match. |
| `then-lahore-fort.jpg` | Lahore Fort Alamgiri Gate — then (1870) | https://commons.wikimedia.org/wiki/File:The_Hazuri_Bagh_Pavilion(1870).jpg                                                             | https://commons.wikimedia.org/wiki/Special:FilePath/The_Hazuri_Bagh_Pavilion%281870%29.jpg?width=1280                                                                                             | Public domain | Unknown photographer, 1870 (scan from "Historic Images of Pakistan"), via Wikimedia Commons                                                                                                                                                                                     |

## How to re-run the download (after the rate limit clears)

```bash
cd frontend/public/pairs
UA="SameSpotThenNow/1.0 (FAST-NUCES student project; Wikimedia Commons retry)"
curl -sS -L -A "$UA" -o then-badshahi.jpg "https://commons.wikimedia.org/wiki/Special:FilePath/Gateway%20of%20Badshahi%20Mosque%20in%20the%20aftermath%20of%20the%20Second-Anglo%20Sikh%20War%2C%20Lahore%2C%20ca.1849.jpg?width=1280"
curl -sS -L -A "$UA" -o then-anarkali.jpg "https://commons.wikimedia.org/wiki/Special:FilePath/Photograph%20of%20a%20busy%20bazaar%20%28market%29%20in%20Lahore%2C%20taken%20by%20John%20Lockwood%20Kipling%2C%20circa%201888.jpg?width=1280"
curl -sS -L -A "$UA" -o then-lahore-fort.jpg "https://commons.wikimedia.org/wiki/Special:FilePath/The%20Hazuri%20Bagh%20Pavilion%281870%29.jpg?width=1280"
file then-*.jpg   # must say "JPEG image data" for all three — an HTML file means HTTP 429 again
```

Then point the three `thenPhotoUrl` values in
`frontend/src/data/seedPairs.ts` at `/pairs/then-badshahi.jpg`,
`/pairs/then-anarkali.jpg` and `/pairs/then-lahore-fort.jpg`.
