<p align="center">
  <img src="ui/icon.png" width="96" height="96" alt="Burrow's icon: Mochi, a pixel bunny, on a red square">
</p>

<h1 align="center">Burrow</h1>

<p align="center">
  A calm, quick desktop browser for Windows, with a pixel companion called Mochi.<br>
  Everything a browser should do, plus gentle help with doomscrolling (only if you want it).
</p>

<p align="center">
  <a href="https://github.com/AnuragHarapanahalli/burrow/releases/latest"><b>Download for Windows</b></a> ·
  <a href="#features">Features</a> ·
  <a href="#building-it-yourself">Build it yourself</a> ·
  <a href="https://github.com/AnuragHarapanahalli/burrow/issues/new?labels=bug">Report a bug</a>
</p>

<p align="center">
  <img src="docs/screenshots/new-tab-mochi-menu.png" alt="The new tab in the Soft paper look: a big search box, quick links, and Mochi's menu open in the corner, describing the highlighted item">
</p>

## Features

**A real browser**
- Numbered tabs, **workspaces** (separate sets of tabs, Ctrl+Shift+1–9), and a tab **sidebar** when you have lots of tabs
- **Split view** (Ctrl+\\): two pages side by side; remembered after a restart
- **Ctrl+K command palette**: tabs, history, bookmarks, actions — or ask your AI
- **Ask AI** from the address bar: questions go to Claude, ChatGPT or Gemini; an **AI side panel** (Ctrl+Shift+A)
- **Reader view** (F9), **notes per website** (Ctrl+Shift+E, export to Markdown), **picture-in-picture**, per-tab **volume up to 200%**
- **Full screen like Chrome** (F11), video full screen, and back / forward with Alt+arrows or your mouse's side buttons
- Right-click menus everywhere (also on the empty tab strip), find in page, zoom per site, private windows, drag tabs between windows
- **Undo instead of "are you sure?"**: close a tab, or a whole group, and press Undo to put them back where they were
- **Tab sleeping** frees memory from tabs you're not using; **import** bookmarks and history from Chrome, Edge, Brave, Vivaldi, Opera or Firefox
- **Google sign-in** works, with a fallback if Google ever refuses

**An address bar that knows you**
- Suggestions straight from your computer, even offline: your most-visited pages first, **open tabs** to switch to, **searches you made before**, and well-known sites on day one
- Plus your **search engine's own suggestions** below them (Google, Bing, DuckDuckGo, Brave, Ecosia or Startpage) — only the words you type, no cookies; never in private windows; one switch to turn it off
- Addresses **finish themselves** for sites you use a lot (type "you", press Enter, you're on YouTube)
- **Quick answers**: `45*12`, `15% of 240`, `5 km in miles` — pick the result to copy it
- Arrow keys to edit a suggestion, Esc to go back, × to remove something from your history. The new tab's search bar works the same way
- An honest address bar: a lock for secure sites, **Not secure** for the rest, the site's name easy to read

<p>
  <img src="docs/screenshots/address-suggestions.png" alt="The address bar after typing &quot;git&quot;: it finishes github.com, and suggests a page you visited, an open tab, a past search and well-known sites">
</p>

**Two looks**
- **Soft paper** (the default): warm greys, hairlines and rounded corners, in light and dark
- **Classic**: the original sharp, high-contrast look — switch any time in Settings → Look
- Any accent colour you like, Light / Dark / follow Windows, and a **Compact** density for small screens. Every text colour is checked for readable contrast

<p>
  <img src="docs/screenshots/new-tab-classic.png" alt="The same new tab in the Classic look: black rules and a bold pixel clock">
</p>

**Help with doomscrolling — when you want it**
- Give a site a **daily time limit**. Mochi warns you near the end, then (after an offer of "1 more minute") **eats the tab**
- Going back shows the **Burrow gate**: calm alternatives, and a breathing-and-typing unlock if you really need more time
- **Focus sessions** (25 min focus, 5 min break) and a **weekly report** of where your time went — kept on your PC only

<p>
  <img src="docs/screenshots/burrow-gate.png" width="49%" alt="The Burrow gate: YouTube is closed for today, with Mochi asleep by a door and calm alternatives">
  <img src="docs/screenshots/weekly-report.png" width="49%" alt="The weekly report: time browsing, days within limits, focus sessions, and a day-by-day bar chart">
</p>

**Mochi**
- Says helpful things at the right moment (Lively, Quiet or Off), reminds you to rest your eyes, tidies duplicate tabs, brings tabs back when you ask ("Remind me")
- Click Mochi on a new tab for things to do together; each one tells you what it does
- Earns **carrots** for focus and rest — spend them on outfits
- **Mochi Hop**, a little game for when the internet's down (or Ctrl+K → Mochi Hop)
- A **bedtime** wind-down with a warm night mode
- Downloads, warnings and updates show as small messages at the bottom left, so nothing important depends on Mochi's mood setting

<p>
  <img src="docs/screenshots/mochi-hop.png" width="49%" alt="Mochi Hop: Mochi jumps over pebbles and collects carrots">
  <img src="docs/screenshots/night-mode.png" width="49%" alt="Night mode: the new tab in warm dark colours">
</p>

<p>
  <img src="docs/screenshots/welcome-tour.png" alt="The welcome tour's Mochi step: cards for daily limits, focus sessions, your week, tab helpers, carrots and Mochi Hop">
</p>

## Installing

Download **Burrow-Setup-x.y.z.exe** from the [latest release](https://github.com/AnuragHarapanahalli/burrow/releases/latest) and run it — it installs for your user in a few seconds, no admin needed.

Burrow then **updates itself**: it checks when it starts and every 6 hours, downloads quietly, and a small message offers **Restart**. Updates install without any installer window, and the first time Burrow opens on a new version it shows **What's new**.

> Burrow isn't code-signed yet, so Windows may say **"Windows protected your PC"** the first time. Click **More info → Run anyway**.

Prefer not to install? **Burrow-x.y.z-portable.exe** runs from anywhere (it doesn't update itself).

Your data stays on your computer: history, bookmarks, notes and the weekly report are plain files in `%APPDATA%\Burrow`. Address bar suggestions come from those files too. The one exception is your search engine's suggestions: for those, the words you type go to that engine as you type (no cookies, nothing else) — turn it off in Settings → Search engine.

## Building it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm start          # run Burrow
npm test           # Burrow's self-test (~3 minutes; `npm test -- v033` for one part)
npm run dist       # make the installer and portable .exe in dist/
```

Releases: add the new version's notes to `shared/changelog.js`, then `npm version x.y.z` and `git push origin main vx.y.z` — GitHub builds and publishes it, and installed copies update themselves.

Plain HTML, CSS and JavaScript on [Electron](https://www.electronjs.org) — no build step. How it all fits together, and why each decision was made, is in [PROJECT_JOURNAL.md](PROJECT_JOURNAL.md).

## Licence

[MIT](LICENSE) — made with ♥ by Anurag.
