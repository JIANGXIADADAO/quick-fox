# 🦊 quick-fox

Browser automation CLI — screenshot, scrape, and watch any webpage from the terminal.

**Built in ~1 hour.** Stack: Node.js + playwright-cli. Zero npm dependencies.

## Demo

![Demo](demo.gif)

## Commands

| Command | What it does |
|---------|-------------|
| `fox snap <url>` | Screenshot a page |
| `fox pick <url> <selector>` | Extract text from an element |
| `fox watch <url> <selector>` | Monitor element changes, webhook on change |

## Usage

```bash
# Install
npm link

# Screenshot
fox snap https://example.com --out page.png

# Pick data
fox pick https://github.com/JIANGXIADADAO ".h1" 

# Watch for changes
fox watch https://example.com "#price" --webhook https://hooks.slack.com/...
```

## How it works

`quick-fox` wraps `playwright-cli` — every command launches a persistent Edge browser session, navigates to the target URL, executes the action, then closes.

- `snap` → screenshot via Playwright
- `pick` → `document.querySelector` + textContent extraction  
- `watch` → polls every 30s, detects text changes, fires webhook

## Install

```bash
git clone https://github.com/JIANGXIADADAO/quick-fox
cd quick-fox
npm link
```

Requires: Node.js + playwright-cli (`npm i -g @playwright/cli`)

## Tests

```bash
node test.js
```

## Built in Public

Product #3 in my build-in-public series. See also: [DOM Watch](https://github.com/JIANGXIADADAO/chrome-dom-watch) · [Price Watch](https://github.com/JIANGXIADADAO/price-watch)

Follow: [@LiaoLeonar47885](https://x.com/LiaoLeonar47885)
