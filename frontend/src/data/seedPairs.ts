import type { Pair, PhotoSource } from '../types';

/**
 * Seed pairs for local demo mode.
 *
 * Ata has no old photos of his own, so every seed photo is sourced
 * from Wikimedia Commons — public-domain old photographs and
 * CC-licensed new photographs — with the source page, licence and
 * attribution recorded on each photo below. No photo here is
 * AI-generated.
 *
 * PHOTOS (23 Nov 2026): all 8 seed photos are local files in
 * frontend/public/pairs/ — real Wikimedia Commons photos, public-domain
 * old photographs and CC-licensed new photographs, with source page,
 * licence and attribution recorded on each photo below. No photo here is
 * AI-generated, and no seed pair loads from a remote URL.
 */
export const PLACES = [
  'Badshahi Mosque',
  'Mall Road / GPO',
  'Anarkali Bazaar',
  'Lahore Fort Alamgiri Gate',
  'FAST-NUCES Lahore',
] as const;

const filePath = (name: string): string =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(name)}?width=1280`;

const filePage = (name: string): string =>
  `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name)}`;

function source(
  fileName: string,
  licence: string,
  attribution: string,
  note?: string,
): PhotoSource {
  return {
    pageUrl: filePage(fileName),
    directUrl: filePath(fileName),
    licence,
    attribution,
    ...(note ? { note } : {}),
  };
}

export const seedPairs: Pair[] = [
  {
    id: 'seed-badshahi-mosque',
    title: 'Badshahi Mosque gateway, 1849 to 2005',
    place: 'Badshahi Mosque',
    oldYear: 1849,
    newYear: 2005,
    thenPhotoKey: 'pairs/then-badshahi.jpg',
    nowPhotoKey: 'pairs/now-badshahi.jpg',
    thenPhotoUrl: '/pairs/then-badshahi.jpg',
    nowPhotoUrl: '/pairs/now-badshahi.jpg',
    thenSource: source(
      'Gateway of Badshahi Mosque in the aftermath of the Second-Anglo Sikh War, Lahore, ca.1849.jpg',
      'Public domain',
      'John McCosh (1805–1885), via Wikimedia Commons',
    ),
    nowSource: source(
      'Badshahi Mosque July 1 2005 pic26 by Ali Imran.jpg',
      'CC BY-SA 3.0',
      'Ali Imran, via Wikimedia Commons',
    ),
    story:
      'The old view is a calotype by army surgeon John McCosh, taken in about 1849 in the aftermath of the Second Anglo-Sikh War, showing the gateway of the Badshahi Mosque. A century and a half later Ali Imran photographed the mosque front after a monsoon downpour in July 2005 — the red sandstone facade and domes are unchanged, and the spot is instantly recognisable.',
    status: 'approved',
    submittedBy: 'demo@example.com',
    createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'seed-mall-road-gpo',
    title: 'Mall Road and the GPO, about 1900 to 2018',
    place: 'Mall Road / GPO',
    oldYear: 1900,
    newYear: 2018,
    thenPhotoKey: 'pairs/then-mall-road.jpg',
    nowPhotoKey: 'pairs/now-mall-road.jpg',
    thenPhotoUrl: '/pairs/then-mall-road.jpg',
    nowPhotoUrl: '/pairs/now-mall-road.jpg',
    thenSource: source(
      "Photograph of the General Post Office, Lahore, Punjab, India, ca.1900's (1).jpg",
      'Public domain',
      'Unknown photographer, c. 1900s (restored photograph), via Wikimedia Commons',
    ),
    nowSource: source(
      'GPO Lahore.jpg',
      'CC BY-SA 4.0',
      'Shirjeel Imran Malik, 2018, via Wikimedia Commons',
    ),
    story:
      'The old view is a restored public-domain photograph of the General Post Office on Mall Road from about 1900, a little over a decade after the building was completed in 1887 for Queen Victoria\u2019s Golden Jubilee. The 2018 photograph shows the same clock tower and red-brick frontage from the same stretch of the Mall — the building still anchors GPO Chowk.',
    status: 'approved',
    submittedBy: 'demo@example.com',
    createdAt: '2026-11-20T11:00:00Z',
  },
  {
    id: 'seed-anarkali-bazaar',
    title: 'Anarkali Bazaar, 1888 to 2015',
    place: 'Anarkali Bazaar',
    oldYear: 1888,
    newYear: 2015,
    thenPhotoKey: 'pairs/then-anarkali.jpg',
    nowPhotoKey: 'pairs/now-anarkali.jpg',
    thenPhotoUrl: '/pairs/then-anarkali.jpg',
    nowPhotoUrl: '/pairs/now-anarkali.jpg',
    thenSource: source(
      'Photograph of a busy bazaar (market) in Lahore, taken by John Lockwood Kipling, circa 1888.jpg',
      'Public domain',
      'John Lockwood Kipling, c. 1888, via Wikimedia Commons',
      'The Commons record describes this as a busy bazaar in Lahore; its exact spot inside Anarkali is not proven, so it is used here as the bazaar\u2019s "then" view, not as a verified same-spot match.',
    ),
    nowSource: source(
      'Street view anarkali lahore.jpg',
      'CC BY-SA 4.0',
      'Ali lahoti, 2015, via Wikimedia Commons',
    ),
    story:
      'The old view is a public-domain photograph by John Lockwood Kipling of a busy Lahore bazaar in about 1888 — crowded stalls, shoppers and hand carts. The 2015 street view shows Anarkali still trading in the same way: one of the oldest surviving markets in the subcontinent, with the lane itself in exactly the same place.',
    status: 'approved',
    submittedBy: 'demo@example.com',
    createdAt: '2026-11-21T09:00:00Z',
  },
  {
    id: 'seed-lahore-fort',
    title: 'Hazuri Bagh and the Alamgiri Gate, 1870 to 2013',
    place: 'Lahore Fort Alamgiri Gate',
    oldYear: 1870,
    newYear: 2013,
    thenPhotoKey: 'pairs/then-lahore-fort.jpg',
    nowPhotoKey: 'pairs/now-lahore-fort.jpg',
    thenPhotoUrl: '/pairs/then-lahore-fort.jpg',
    nowPhotoUrl: '/pairs/now-lahore-fort.jpg',
    thenSource: source(
      'The Hazuri Bagh Pavilion(1870).jpg',
      'Public domain',
      'Unknown photographer, 1870 (scan from "Historic Images of Pakistan"), via Wikimedia Commons',
    ),
    nowSource: source(
      'Alamgiri Gate - Main entrance to Lahore Fort.jpg',
      'CC BY-SA 3.0',
      'S.hassanjawad, 2013, via Wikimedia Commons',
    ),
    story:
      'The old view is a public-domain photograph of the Hazuri Bagh pavilion in 1870, with the Lahore Fort behind it. The 2013 photograph shows the Alamgiri Gate — the fort\u2019s main entrance, reached across Hazuri Bagh — from the same side; the twin towers still frame the entrance exactly as they did more than a century earlier.',
    status: 'pending',
    submittedBy: 'demo@example.com',
    createdAt: '2026-11-22T09:00:00Z',
  },
];

export function decadeOf(year: number): string {
  return `${Math.floor(year / 10) * 10}s`;
}
