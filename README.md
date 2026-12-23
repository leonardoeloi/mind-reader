<div align="center">

<a href="https://leonardoeloi.github.io/mind-reader/"><img src="site/og.jpg" alt="Your Mac knows how that sentence ends. Mind Reader." width="100%"></a>

<br><br>

![macOS 14+](https://img.shields.io/badge/macOS-14%2B-0a0a0b?style=flat-square)
![Apple silicon](https://img.shields.io/badge/Apple_silicon-arm64-0a0a0b?style=flat-square)
![Runs on your Mac](https://img.shields.io/badge/runs-on_your_Mac-0a0a0b?style=flat-square)
![Version](https://img.shields.io/badge/version-0.1.203-0a0a0b?style=flat-square)

### [Download for Mac](https://github.com/leonardoeloi/mind-reader/releases/download/v0.1.203/MindReader-0.1.203.dmg) &nbsp;·&nbsp; [Website](https://leonardoeloi.github.io/mind-reader/) &nbsp;·&nbsp; [All releases](https://github.com/leonardoeloi/mind-reader/releases)

</div>

---

**Mind Reader** is autocomplete for most of the apps on your Mac: Mail, Notes, Slack, your browser. The next few words appear in grey, right where you're typing. Press <kbd>Tab</kbd> to keep them, or keep typing and they make way. The words come from a language model that runs on your Mac.

## The keys

| Key | What it does |
|-----|--------------|
| <kbd>Tab</kbd> | Keeps the next word. Press again for the one after. |
| <kbd>&#96;</kbd> | Keeps the whole suggestion. You can change this key. |
| <kbd>esc</kbd> | Hides the suggestion. |
| <kbd>⌥⌘K</kbd> | Rewrites the selected text, with a preview first. |
| <kbd>⌃⌥⌘L</kbd> | Turns Mind Reader off everywhere, or back on. |

## What it does

- **Uses context you allow.** The text on screen, your own glossary, what you copied and phrases you use often. Each has its own switch.
- **Suggests as much as you like.** Five lengths, from a word or two to most of a sentence.
- **Looks like your text.** Same size and typeface as the field you're in, drawn on top of the app. Your document and undo history stay as they are until you accept.
- **Rewrites what you select.** Improve, shorten, change the tone, fix grammar, summarize or translate.
- **Adapts to each app.** Give it instructions for Slack and different ones for Mail, or pause it in one app or on one site.
- **Works in eleven languages.** English, Portuguese, Spanish, French, Italian, German, Dutch, Catalan, Galician, Romanian and Polish.
- **Speaks to VoiceOver.** Suggestions are announced.

Autocorrect, `:emoji:` names and `/shortcuts` are there to try, and off until you turn them on.

## Privacy

What you type, copy or have on screen is processed on your Mac and isn't sent to the internet. There is no account.

Mind Reader goes online to:

- check for updates and licences
- download a model
- send feedback, when you submit it
- send a usage report, only if you turn it on. It carries a random install ID, app names, timings, counts and settings, never your text.

It doesn't suggest in password fields, and it ignores copied items that a password manager marks as private. Reading the screen needs your permission, and the picture is thrown away as soon as the text has been read.

## What you need

| | |
|---|---|
| **Mac** | Apple silicon, M1 or newer, with 8 GB of memory |
| **System** | macOS 14 Sonoma or later |
| **Download** | 72 MB for the app, then 1.1 or 3.5 GB for the model |
| **Permissions** | Accessibility and Input Monitoring. Screen Recording is optional. |
| **Price** | Everything is unlocked and free to use. A subscription for €1.60 a month or €11.30 a year, plus local tax, supports the work. |

## Install

1. **[Download the app](https://github.com/leonardoeloi/mind-reader/releases/download/v0.1.203/MindReader-0.1.203.dmg)** and drag **Mind Reader** to your Applications folder. Apple has notarized it, so macOS opens it without a warning.
2. **Allow two permissions.** Accessibility lets it see the field you're in. Input Monitoring lets it notice the Tab key.
3. **Let it fetch a model.** It picks one for your Mac and downloads it once. After that, suggestions work offline.

When there is an update, the menu bar tells you. Your permissions and settings stay.

## Questions

<details>
<summary><strong>Which apps does it work in?</strong></summary>

Standard text fields in most Mac apps, including Mail, Notes, Slack and pages in your browser. Google Docs is the big exception: it draws its text onto a canvas that macOS can't read.
</details>

<details>
<summary><strong>Why isn't it in the App Store?</strong></summary>

Apps there run in a sandbox that doesn't allow the Accessibility features Mind Reader depends on. It is signed with an Apple Developer ID and notarized by Apple instead.
</details>

<details>
<summary><strong>How do I remove it?</strong></summary>

Uninstall, under General in its settings, moves the app to the Trash. Models and learned phrases stay in `~/Library/Application Support/com.leonardoeloi.mindreader`. Delete that folder to remove those too.
</details>

## About this repository

This is the public home of Mind Reader. The app's source lives elsewhere. Here you'll find:

- the website: [`index.html`](index.html) and [`site/`](site), served by GitHub Pages
- the update feed that the app reads: [`appcast.xml`](appcast.xml)
- the downloads: [releases](https://github.com/leonardoeloi/mind-reader/releases)
- [download counts](https://leonardoeloi.github.io/mind-reader/stats.html), updated daily

The website has no build step and no dependencies. `node site/test.mjs` checks it, and needs Playwright.
