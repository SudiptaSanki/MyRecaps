# My Recaps

Browser-side creator for 2026 developer and creator year-in-review cards and animated videos. Pulls public GitHub activity or reads local LinkedIn and X analytics exports directly in the browser, with no backend and no server uploads.

## Running locally

Requires Node.js 18+.

```bash
git clone https://github.com/SudiptaSanki/MyRecaps.git
cd MyRecaps
npm install
npm run dev
```

Run tests and build:

```bash
npm test
npm run build
```

## Contributing

Contributions from any developer are welcome. Ideas that fit well:

- New Y2K card packs and templates (`src/lib/templates/`)
- Improvements to LinkedIn and X local file parsers (`src/lib/social/`)
- Canvas rendering, typography, or video export fixes (`src/lib/render/`, `src/lib/export/`)
- Bug fixes, responsive layout tweaks, and tests

To contribute, fork the repo, create a branch for your change, make sure `npm test` and `npm run build` pass, and open a pull request. For larger changes, open an issue first so we can agree on the approach.

## License

Released under the [MIT License](LICENSE).
