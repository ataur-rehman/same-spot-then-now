import { useCallback, useEffect, useState } from 'react';
import {
  completeSignIn,
  isAdmin,
  isSignInEnabled,
  signIn,
  signOut,
  type SignedInUser,
} from './auth';
import { isApiConfigured } from './config';
import { fallbackPairs, listPairs } from './lib/api';
import Home from './pages/Home';
import Browse from './pages/Browse';
import PairDetail from './pages/PairDetail';
import SubmitPair from './pages/SubmitPair';
import AdminQueue from './pages/AdminQueue';
import About from './pages/About';
import type { Pair } from './types';

type ViewName = 'home' | 'browse' | 'detail' | 'submit' | 'admin' | 'about';

interface Route {
  name: ViewName;
  pairId?: string;
}

const NAV: { name: 'browse' | 'submit' | 'admin' | 'about'; label: string }[] =
  [
    { name: 'browse', label: 'Browse' },
    { name: 'submit', label: 'Submit' },
    { name: 'admin', label: 'Admin' },
    { name: 'about', label: 'About' },
  ];

const SITE_TITLE = 'Same Spot, Then & Now — Lahore';

const TITLES: Record<Exclude<ViewName, 'detail'>, string> = {
  home: SITE_TITLE,
  browse: 'Browse pairs',
  submit: 'Submit a pair',
  admin: 'Admin queue',
  about: 'About',
};

/**
 * Hash routes (#/browse, #/pair/<id>, ...) so the browser Back button,
 * refresh and shared links work on static hosting without rewrite rules.
 * The OAuth callback uses the query string (?code=...), not the hash.
 */
function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/');
  const [name, id] = parts;
  if (name === 'pair' && id) {
    return { name: 'detail', pairId: decodeURIComponent(id) };
  }
  if (
    name === 'browse' ||
    name === 'submit' ||
    name === 'admin' ||
    name === 'about'
  ) {
    return { name };
  }
  return { name: 'home' };
}

function routeHash(route: Route): string {
  if (route.name === 'detail' && route.pairId) {
    return `#/pair/${encodeURIComponent(route.pairId)}`;
  }
  return route.name === 'home' ? '#/' : `#/${route.name}`;
}

export default function App() {
  const [pairs, setPairs] = useState<Pair[]>([]);
  const [loading, setLoading] = useState(true);
  const [route, setRoute] = useState<Route>(() =>
    parseHash(window.location.hash),
  );
  const [loadError, setLoadError] = useState('');
  const [user, setUser] = useState<SignedInUser | null>(null);

  const go = useCallback((next: Route) => {
    const hash = routeHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refresh = async () => {
    try {
      setLoadError('');
      setPairs(await listPairs());
    } catch (err) {
      // Keep the gallery usable with the static seed pairs.
      setPairs(fallbackPairs());
      setLoadError(
        `Could not load live pairs (${
          err instanceof Error ? err.message : 'unknown error'
        }). Showing the built-in pairs.`,
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Finish a Google/Cognito redirect (?code=...) if there is one, then
    // load pairs with the signed-in user's token.
    completeSignIn()
      .then(setUser)
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : 'Sign-in failed.'),
      )
      .finally(() => void refresh());
  }, []);

  const detailPair =
    route.name === 'detail'
      ? pairs.find((pair) => pair.id === route.pairId)
      : undefined;

  useEffect(() => {
    const title =
      route.name === 'detail'
        ? detailPair?.title
        : route.name === 'home'
          ? undefined
          : TITLES[route.name];
    document.title = title ? `${title} · Then / Now` : SITE_TITLE;
  }, [route, detailPair]);

  // In live mode the Admin tab is only shown to members of Admins; the
  // server enforces the same rule (403) for everyone else.
  const showAdmin = !isApiConfigured || isAdmin(user);
  const nav = NAV.filter((item) => item.name !== 'admin' || showAdmin);
  const activeNav = route.name === 'detail' ? 'browse' : route.name;
  const openPair = (pair: Pair) => go({ name: 'detail', pairId: pair.id });

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="header">
        <div className="header-inner">
          <a
            className="logo"
            href="#/"
            aria-label="Same Spot, Then & Now — home"
          >
            Then<span className="logo-slash"> / </span>Now
          </a>
          <nav className="nav" aria-label="Main">
            {nav.map((item) => (
              <a
                key={item.name}
                href={`#/${item.name}`}
                className={
                  activeNav === item.name ? 'nav-link active' : 'nav-link'
                }
                aria-current={activeNav === item.name ? 'page' : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            {user ? (
              <>
                <span className="header-user" title={user.email}>
                  {user.name || user.email}
                  {isAdmin(user) ? ' · Admin' : ''}
                </span>
                <button
                  type="button"
                  className="button button-small button-secondary"
                  onClick={signOut}
                >
                  Sign out
                </button>
              </>
            ) : isSignInEnabled() ? (
              <button
                type="button"
                className="button button-small"
                onClick={() => void signIn()}
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                className="button button-small"
                disabled
                title="Configure Cognito to enable sign-in"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="main" id="main" tabIndex={-1}>
        {loadError && (
          <p className="alert alert-error" role="alert">
            {loadError}
          </p>
        )}
        {!isApiConfigured && (
          <p className="demo-note">
            Demo mode — no live API configured. Pairs below are local seed data;
            submissions and approvals are stored in memory only.
          </p>
        )}

        {route.name === 'home' && (
          <Home
            pairs={pairs}
            loading={loading}
            onOpenPair={openPair}
            onBrowse={() => go({ name: 'browse' })}
            onSubmit={() => go({ name: 'submit' })}
          />
        )}
        {route.name === 'browse' && (
          <Browse pairs={pairs} loading={loading} onOpenPair={openPair} />
        )}
        {route.name === 'detail' &&
          (detailPair ? (
            <PairDetail
              pair={detailPair}
              pairs={pairs}
              onBack={() => go({ name: 'browse' })}
              onOpenPair={openPair}
            />
          ) : (
            <section className="section">
              <p className="empty">
                {loading ? 'Loading pair…' : 'This pair could not be found.'}
              </p>
              {!loading && (
                <a className="back-link" href="#/browse">
                  ← Back to browse
                </a>
              )}
            </section>
          ))}
        {route.name === 'submit' && (
          <SubmitPair user={user} onSubmitted={() => void refresh()} />
        )}
        {route.name === 'admin' && (
          <AdminQueue
            pairs={pairs}
            user={user}
            onChanged={() => void refresh()}
          />
        )}
        {route.name === 'about' && (
          <About
            onBrowse={() => go({ name: 'browse' })}
            onSubmit={() => go({ name: 'submit' })}
          />
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>
            Then<span className="logo-slash"> / </span>Now — Lahore,
            re-photographed.
          </span>
          <span>
            FAST-NUCES · Intro to Cloud Computing, BCS 9A · Roll 22L-7841
          </span>
          <span>Seed photos: Wikimedia Commons, public domain &amp; CC</span>
        </div>
      </footer>
    </div>
  );
}
