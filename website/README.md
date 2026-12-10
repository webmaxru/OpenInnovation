# Build and publish the handbook

The Docusaurus site publishes the Markdown in `docs/` without making a second copy. Edit those pages for product changes and list new pages in `website/sidebars.js`. Use relative Markdown links between pages so they work on both GitHub and the handbook. Use full repository URLs for links to code outside the handbook.

From the repository root with Node.js 24 or newer:

```sh
npm ci --prefix website
npm run build --prefix website
npm run serve --prefix website -- --port 3030
```

Open `http://localhost:3030/OpenInnovation/` to preview the production build and try its local search. For live editing use `npm start --prefix website -- --port 3030` instead. Neither mode needs the platform's database, sign-in settings or secrets. Stop the preview with Ctrl+C.

**Publication:** the [handbook workflow](../.github/workflows/handbook.yml) builds documentation pull requests without deployment permissions. A relevant push to `main` builds and deploys the static output to [GitHub Pages](https://salnikov.no/OpenInnovation/). A maintainer can also publish an exact revision with a `handbook-v*` release tag explicitly permitted by the `github-pages` environment. Do not publish from pull requests. The Pages source is **GitHub Actions**; no generated HTML needs to be committed.

For a fork, set `url` and `baseUrl` in `docusaurus.config.js` to its actual Pages origin and case-sensitive path, adjust the external links, and configure its own Pages site and deployment environment.
