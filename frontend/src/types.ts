export type PairStatus = 'pending' | 'approved' | 'rejected';

/** Provenance for one photo: where it came from and under what licence. */
export interface PhotoSource {
  /** Commons file page (human-readable source). */
  pageUrl: string;
  /** Direct image URL used when the file is not downloaded locally. */
  directUrl: string;
  licence: string;
  attribution: string;
  /** Extra honesty note, e.g. when the old photo's exact spot is not proven. */
  note?: string;
}

export interface Pair {
  id: string;
  title: string;
  place: string;
  oldYear: number;
  newYear: number;
  thenPhotoKey: string;
  nowPhotoKey: string;
  /** Local display URL for the "then" photo. */
  thenPhotoUrl: string;
  /** Local display URL for the "now" photo. */
  nowPhotoUrl: string;
  thenSource?: PhotoSource;
  nowSource?: PhotoSource;
  story: string;
  status: PairStatus;
  submittedBy: string;
  createdAt: string;
}

export type NewPairInput = Omit<
  Pair,
  'id' | 'status' | 'createdAt' | 'thenPhotoUrl' | 'nowPhotoUrl'
> & {
  thenPhotoUrl: string;
  nowPhotoUrl: string;
};
