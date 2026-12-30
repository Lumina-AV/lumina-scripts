---
title: Publish
---

<script setup>
const repository = __REPOSITORY__
</script>

# Publish a script

Every script here is a folder of one <a :href="repository">GitHub repository</a>, open to all. To publish yours, propose its folder there with a pull request. Somebody reads it, and once it is accepted it is here within minutes.

## Its folder

```
scripts/studio-nord.score/
  package/            what Lumina imports
    extension.json
    main.js
  README.md           what it does and how it is used
  CHANGELOG.md        what each version changed
  authors.txt         your GitHub name, one on a line
  picture.png         for the list, 16:9 (.jpg and .webp too)
  pictures/           those the README shows
```

The folder's name is the script's id: your name and the script's, in small letters, with a dot between them. It never changes.

**Export…** in Lumina gives you the package: a `.luminascript` is a zip of what goes in `package`.

## extension.json

```json
{
  "id": "studio-nord.score",
  "name": "Score",
  "version": "1.3",
  "author": "Studio Nord",
  "description": "Scoreboard with a page, and addresses for the desk.",
  "lumina": "0.2",
  "for": "show",
  "apps": ["live", "visuals"],
  "tags": ["Scores", "Clocks"]
}
```

- **for**: `show` for a template, which is added to shows; `extension` for one that runs in the app; both in a list.
- **lumina**: the oldest version it runs in.
- **apps**: the first is the one **Install** proposes.
- **tags**: one to four of Clocks, Controllers, Data, Lighting, Logs, Scores, Tally, Titles.

## What is refused

- Code that is fetched when the script runs. Put libraries in the package, so that they can be read.
- Packages larger than 20 MB, or with more than 500 files.
- What does something its README does not say.

All that is here can be used under the MIT license. The pull request asks you to confirm that you wrote it, or may publish it.

## A new version

Raise `version`, say what changed in `CHANGELOG.md` under `## 1.4`, and propose it the same way. Lumina tells those who have the script, and they choose when to update.

Changes to somebody else's script are welcome too. The pull request says that you are not its author, so that the author can answer.
