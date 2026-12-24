// What changed in each version — shown in the "What's new" popup the first time Burrow opens after an
// update (newest first). Add an entry here before each release (npm version x.y.z → git push origin main vx.y.z).
//   thanks: testers to credit in that version's popup, e.g. { name: 'Priya', for: 'found the fullscreen bug' }
(function (root) {
  const CHANGES = [
    {
      version: '0.3.5',
      title: 'Suggestions from your search engine',
      new: [
        'As you type, your search engine suggests searches too (“weath” → “weather tomorrow”), below your own matches.',
        'For that, your search engine gets what you type before you press Enter: only the words, no cookies, nothing from your history. Never in private windows, for web addresses or for questions to your AI. Turn it off in Settings → Search engine.',
      ],
      fixed: [],
      thanks: [],
    },
    {
      version: '0.3.4',
      title: 'Quieter updates',
      new: ['Updating no longer shows an installer window: press Restart and Burrow closes, updates and opens again by itself.'],
      fixed: [
        'In the welcome tour, the eye-break and bedtime settings line up.',
        'In dark Soft paper, the option you picked in a toggle (like Light / Dark / System) is easy to see.',
      ],
      thanks: [],
    },
    {
      version: '0.3.3',
      title: 'Better suggestions',
      new: [
        'The address bar suggests more as you type: open tabs to switch to, searches you made before, and well-known sites, with your most-visited pages first.',
        'Addresses finish themselves: type “you” and Enter opens youtube.com, if you use it a lot. Backspace removes the added part.',
        'The new tab’s search bar has the same suggestions as the address bar.',
        'Arrow keys put a suggestion in the bar so you can edit it, Esc brings back what you typed, and × removes a page or past search from your history.',
        'Quick answers: type “45*12” or “5 km in miles” and pick the result to copy it.',
      ],
      fixed: [
        'Private windows no longer suggest your history and bookmarks in the address bar.',
        'In Soft paper, the welcome tour’s cards have clean edges, and the one you picked has a clear outline.',
      ],
      thanks: [],
    },
    {
      version: '0.3.2',
      title: 'Menus and highlights, fixed',
      new: [
        'Right-click the empty part of the tab strip for a Burrow menu: new tab or window, bookmarks bar, tabs at the side, minimise, maximise, close.',
        "Mochi's menu tells you what each thing does as you move over it.",
      ],
      fixed: [
        '“Move to window → New window” works for a window’s only tab too: the tab moves, and the old window stays with a new tab.',
        'In Soft paper, menus that open to the side (Move to workspace, Move to window, Remind me) show again, and long menus scroll.',
        'In Soft paper, the search bar, address bar, Ctrl+K and form fields show one clean highlight instead of two.',
      ],
      thanks: [],
    },
    {
      version: '0.3.1',
      title: 'Google sign-in, a new approach',
      new: [
        'If Google says “Couldn’t sign you in”, Burrow offers another way to sign in, right there. You can also pick one in Ctrl+K → “Google sign-in method”.',
      ],
      fixed: [
        'Google sign-in: Burrow no longer pretends to be Firefox (Google could tell, and refused). It now looks like Chrome, with the small built-in pieces real Chrome has.',
      ],
      thanks: [],
    },
    {
      version: '0.3.0',
      title: 'A calmer look',
      choose: 'look', // the popup shows a Soft paper / Classic picker
      new: [
        '“Soft paper”: warm greys, hairlines, rounded corners and softer colours, in light and dark. Prefer the old look? Pick Classic above or in Settings → Look.',
        'Compact density for small screens (Settings → Look).',
        'Closing tabs shows “Tab closed · Undo” instead of asking first; tidy-up and “close others” can be undone too.',
        'The address bar shows the site clearly: a lock for secure sites, “Not secure” for others, the domain in full ink.',
        'A thin loading bar under the toolbar; hover a tab to see its full title, site and what it’s doing.',
        'Downloads, updates and warnings appear as small messages at the bottom left, whatever Mochi’s mood setting.',
      ],
      fixed: [],
      thanks: [],
    },
    {
      version: '0.2.2',
      title: 'Full screen, fixed',
      new: [
        'F11 full screen, like Chrome: the page fills the screen; touch the top edge for a ✕ to exit.',
        'Settings has its own button in the toolbar, next to the menu (and Ctrl+,).',
        "Your mouse's side buttons go back and forward; Alt+Home opens a new tab page.",
        "This “What's new” note after every update.",
      ],
      fixed: [
        'Videos (YouTube, Netflix…) now really go full screen.',
      ],
      thanks: [{ name: 'Harshad' }, { name: 'Aaryan' }],
    },
    {
      version: '0.2.1',
      title: 'Google sign-in works',
      new: [],
      fixed: [
        "Signing in to Google no longer says “This browser or app may not be secure”.",
        'New versions are published more reliably.',
      ],
      thanks: [],
    },
    {
      version: '0.2.0',
      title: 'The first release',
      new: [
        'Right-click menus everywhere, and tabs you can drag between windows.',
        'Bring your bookmarks and history from Chrome, Edge, Firefox and more.',
        'Mochi helps: eye breaks, tab tidy-up, "remind me about this tab", safety warnings.',
        'Mochi Hop, carrots and outfits, reading time, and a bedtime wind-down.',
        'A weekly report, site permissions, clear browsing data, and automatic updates.',
      ],
      fixed: [],
      thanks: [],
    },
  ];

  // Versions compared as numbers: '0.10.0' is newer than '0.9.3'.
  function newer(a, b) {
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  }
  // Everything after `from`, up to and including `to` (newest first).
  function between(from, to) {
    return CHANGES.filter((c) => newer(c.version, from) && !newer(c.version, to));
  }

  const api = { CHANGES, newer, between };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BurrowChangelog = api;
})(typeof window !== 'undefined' ? window : globalThis);
