import { useEffect, useMemo, useState } from 'react';
import ThenNowSlider from '../components/ThenNowSlider';
import type { SignedInUser } from '../auth';
import { isApiConfigured } from '../config';
import { submitPair, uploadPhoto } from '../lib/api';
import { PLACES } from '../data/seedPairs';
import type { Pair } from '../types';

interface SubmitPairProps {
  user: SignedInUser | null;
  onSubmitted: (pair: Pair) => void;
}

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp';

function filePreviewUrl(file: File | undefined): string {
  return file ? URL.createObjectURL(file) : '';
}

export default function SubmitPair({ user, onSubmitted }: SubmitPairProps) {
  const needsSignIn = isApiConfigured && !user;
  const submitter = user?.email || 'you (demo)';
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState<string>(PLACES[0]);
  const [oldYear, setOldYear] = useState('1920');
  const [newYear, setNewYear] = useState('2024');
  const [story, setStory] = useState('');
  const [thenFile, setThenFile] = useState<File | undefined>(undefined);
  const [nowFile, setNowFile] = useState<File | undefined>(undefined);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Preview URLs are memoised per file so typing in the form does not
  // recreate them (and reload the preview images) on every keystroke.
  const thenPreviewUrl = useMemo(() => filePreviewUrl(thenFile), [thenFile]);
  const nowPreviewUrl = useMemo(() => filePreviewUrl(nowFile), [nowFile]);
  useEffect(
    () => () => {
      if (thenPreviewUrl) URL.revokeObjectURL(thenPreviewUrl);
      if (nowPreviewUrl) URL.revokeObjectURL(nowPreviewUrl);
    },
    [thenPreviewUrl, nowPreviewUrl],
  );

  const previewPair: Pair = {
    id: 'preview',
    title: title.trim() || 'Your pair',
    place,
    oldYear: Number(oldYear) || 1920,
    newYear: Number(newYear) || 2024,
    thenPhotoKey: 'preview/then',
    nowPhotoKey: 'preview/now',
    thenPhotoUrl: thenPreviewUrl,
    nowPhotoUrl: nowPreviewUrl,
    story: story.trim() || 'Your story will appear here.',
    status: 'pending',
    submittedBy: submitter,
    createdAt: new Date().toISOString(),
  };

  const goToStep2 = () => {
    setError('');
    if (!thenFile || !nowFile) {
      setError(
        'Both photos are required: please upload a then photo and a now photo. A pair needs both — single photos are not allowed.',
      );
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!thenFile || !nowFile) {
      setError(
        'Both photos are required: please upload a then photo and a now photo. A pair needs both — single photos are not allowed.',
      );
      return;
    }
    const oldYearNum = Number(oldYear);
    const newYearNum = Number(newYear);
    if (!oldYearNum || !newYearNum || oldYearNum >= newYearNum) {
      setError(
        'Check the years: the old year must be earlier than the new year.',
      );
      return;
    }

    if (needsSignIn) {
      setError('Please sign in with Google before submitting a pair.');
      return;
    }

    const form = e.currentTarget;
    setSubmitting(true);
    try {
      // Live: each photo goes straight to S3 via a presigned PUT URL.
      // Demo: no upload happens; the files are previewed locally instead.
      const thenPhotoKey = await uploadPhoto(thenFile, 'then');
      const nowPhotoKey = await uploadPhoto(nowFile, 'now');
      const created = await submitPair({
        title: title.trim(),
        place,
        oldYear: oldYearNum,
        newYear: newYearNum,
        thenPhotoKey,
        nowPhotoKey,
        thenPhotoUrl: filePreviewUrl(thenFile),
        nowPhotoUrl: filePreviewUrl(nowFile),
        story: story.trim(),
        submittedBy: submitter,
      });
      setNotice(
        isApiConfigured
          ? 'Submitted. Both photos were uploaded to S3 and your pair is pending admin review.'
          : 'Demo mode (no live API configured): your pair was added locally as pending and will appear in the admin queue. It is not saved to any server.',
      );
      onSubmitted(created);
      setTitle('');
      setStory('');
      setThenFile(undefined);
      setNowFile(undefined);
      setStep(1);
      form.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section fade-up">
      <div className="page-head">
        <p className="eyebrow">Contribute</p>
        <h2>Submit a pair</h2>
        <p className="lede">
          A pair is an old photo and a new photo taken from the exact same spot.
          Both photos are required — and an admin reviews every pair before it
          goes public.
        </p>
      </div>

      <div className="stepper" aria-label="Submission progress">
        <span className={step === 1 ? 'step current' : 'step done'}>
          <span className="step-num">{step === 1 ? '1' : '✓'}</span> Photos
        </span>
        <span className="step-sep" aria-hidden="true" />
        <span className={step === 2 ? 'step current' : 'step'}>
          <span className="step-num">2</span> Details &amp; preview
        </span>
      </div>

      {needsSignIn && (
        <p className="alert alert-notice" role="status">
          Sign in with Google to submit a pair.
        </p>
      )}
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="alert alert-notice" role="status">
          {notice}
        </p>
      )}

      <form className="form" onSubmit={handleSubmit}>
        {step === 1 && (
          <>
            <div className="upload-grid">
              <label className="upload-drop then">
                <span className="upload-drop-title">
                  <span className="then-word">Then</span> photo — required
                </span>
                <span className="upload-drop-hint">
                  The old photo, from the same spot
                </span>
                <input
                  type="file"
                  accept={ACCEPTED_TYPES}
                  onChange={(e) => setThenFile(e.target.files?.[0])}
                />
                {thenFile && <span className="file-name">{thenFile.name}</span>}
                {thenFile && (
                  <span className="upload-preview">
                    <img src={thenPreviewUrl} alt="Then photo preview" />
                  </span>
                )}
              </label>
              <label className="upload-drop">
                <span className="upload-drop-title">Now photo — required</span>
                <span className="upload-drop-hint">
                  Your photo, from the exact same spot
                </span>
                <input
                  type="file"
                  accept={ACCEPTED_TYPES}
                  onChange={(e) => setNowFile(e.target.files?.[0])}
                />
                {nowFile && <span className="file-name">{nowFile.name}</span>}
                {nowFile && (
                  <span className="upload-preview">
                    <img src={nowPreviewUrl} alt="Now photo preview" />
                  </span>
                )}
              </label>
            </div>
            <div className="button-row">
              <button className="button" type="button" onClick={goToStep2}>
                Continue to details →
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <label>
              Title
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={120}
                placeholder="e.g. Badshahi Mosque, a century apart"
              />
            </label>

            <label>
              Place
              <select value={place} onChange={(e) => setPlace(e.target.value)}>
                {PLACES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-row">
              <label>
                Old year
                <input
                  type="number"
                  value={oldYear}
                  onChange={(e) => setOldYear(e.target.value)}
                  required
                  min={1800}
                  max={2026}
                />
              </label>
              <label>
                New year
                <input
                  type="number"
                  value={newYear}
                  onChange={(e) => setNewYear(e.target.value)}
                  required
                  min={1800}
                  max={2026}
                />
              </label>
            </div>

            <label>
              Story
              <textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                required
                rows={4}
                maxLength={2000}
                placeholder="What changed at this spot — and what stayed the same?"
              />
            </label>

            <div className="preview-panel">
              <h3>Live preview</h3>
              <ThenNowSlider pair={previewPair} />
            </div>

            <div className="button-row">
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setStep(1)}
              >
                ← Back to photos
              </button>
              <button className="button" type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit pair for review'}
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  );
}
