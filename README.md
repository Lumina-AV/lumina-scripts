# Lumina Scripts

Scripts and extensions for Lumina Cue, Lumina Visuals and Lumina Live, and the website that finds them: [scripts.lumina-av.com](https://scripts.lumina-av.com).

To publish one, see [Publish](https://scripts.lumina-av.com/publish.html) (`site/src/publish.md`).

## Trying it on a computer

Node.js 22.2 or later.

```
npm ci --ignore-scripts
npm run check        what every script must be
npm test             the tools' own tests
npm run pack         packages, in dist/releases
npm run index        index.json and what the pages are made of
npm run dev          the website, at http://localhost:5177
```

The website has the look of [lumina-av.com](https://lumina-av.com): its theme is in `site/src/.vitepress/theme/`. `colour.mjs` there has the colours and the words of Lumina's script editor.

Nothing of a script is ever run here: it is read, and its code parsed.

## What happens on GitHub

- **check.yml**, for each pull request: `tools/check.mjs` of the published branch reads what is proposed, without any secret.
- **authors.yml**, for each pull request: `authors.txt` of each script says whose it is. When somebody else changes it there are a label, "other author", and a comment that names its authors. It refuses nothing. A new script has the label "new script", and a change outside `scripts` "repository".
- **publish.yml**, after each merge and once a day: a release for each version that has none, `index.json` from the releases, and the website. It checks that the file of each release is still the one that was published.

Merging is done by hand, after reading the change.

## Taking a script back

Add it to `withdrawn.json`, and leave its folder where it is. It is offered no more, and Lumina tells those who have it, with the reason:

```json
[{ "id": "studio-nord.score", "reason": "Sends the show's name to a website.", "date": "2027-01-15" }]
```

## Settings of the repository

- Pages: Source, GitHub Actions. Custom domain, `scripts.lumina-av.com`; Enforce HTTPS.
- Actions, for outside contributors: approval before a first contributor's workflows run. Workflow permissions: read.
- Actions, Policies: one for `.github/workflows/authors.yml` alone, whose events are `pull_request_target`. GitHub blocks that event in public repositories otherwise, as it can write to a pull request of anybody: that workflow never takes the pull request's files, and must not.
- The branch `main`: pull requests only, with "Check" required.
- Releases: immutable, so that a published file cannot be changed.
