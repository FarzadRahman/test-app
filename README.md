# test-app

A simple one-page demo portfolio for a fictional fullstack developer, **Alex Sample**. All names, projects, skills and links are samples. No real person is shown.

The page is plain HTML and CSS. There is no framework, no package to install and no build step.

## What the page contains

- **Header** with a menu linking to About, Skills, Projects and Contact.
- **Sample note** saying that this person and these projects are samples.
- **About**: name, job title and a short intro.
- **Skills**: Front end, Back end and Tools.
- **Projects**: three sample projects with a description, technologies and a link.
- **Contact**: an email link and GitHub and LinkedIn links.

## How to open it

1. Open the folder that contains this README.
2. Double-click `index.html`, or drag it into a browser window.

Nothing needs to be installed. The page uses relative paths, so it works straight from your computer.

## Files

- `index.html`: the page content and structure. Each replaceable block has a comment starting with `Replace:`.
- `styles.css`: the look of the page.
- `README.md`: this file.

## Where to replace the sample content

All changes are made in `index.html`, except for the colour in `styles.css`.

| What to change | Where to find it |
| --- | --- |
| Name in the page title and meta description | The `<title>` and `<meta name="description">` tags in the `<head>` (both currently say "Alex Sample") |
| Name in the header | The `brand` link at the top of the `<header>` (currently "Alex Sample") |
| Sample note | The `sample-note` paragraph near the top of `<main>` |
| Name, job title and intro | The `#about` section (`<h1>`, `job-title` and `intro`). The intro also uses the first name "Alex" |
| Name in the contact text | The first sentence of the `#contact` section, which says "Alex is happy to hear from you" |
| Footer sample text | The `<footer>` at the bottom of the page, which says that the content is sample content |
| Skills and groups | The `#skills` section: each `<div class="card">` holds a group name in `<h3>` and its items in `<li>` tags |
| Projects: name, description, technologies and link | The `#projects` section: each `<article class="card project">` |
| Project links | The `href` of each `project-link` link (currently `https://example.com/`) |
| Contact text, email and profile links | The `#contact` section: the paragraph, the `mailto:` link and the GitHub and LinkedIn links (currently `https://example.com/`) |
| Menu labels | The `<nav>` in the `<header>` |
| Accent colour | The `--accent` value at the top of `styles.css`. The soft tint for the skill tags is calculated from it, so it changes too |

The email address is `alex.sample@example.com`. It is an example address that reaches nobody. The profile and project links go to `https://example.com/`, a neutral example website. Replace them with your own addresses when you adapt the page.

## Not included

This demo does not include a contact form, online publishing, a blog, a downloadable CV, a dark version, other languages, visitor statistics or separate project pages.

## Checking the page

There are no automated tests in this folder, since the page has no build or scripts. To check it, open `index.html` in a browser and make the window narrow and wide. Use the menu with the mouse and with the Tab key. Nothing should be cut off, and no sideways scrolling should appear at 320, 375, 768 or 1280 pixels wide.
