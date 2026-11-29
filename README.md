# Chronon Logistics

A premium freight brand built from nothing, and the landing page that ships it.

**Live:** https://chronon-logistics.vercel.app

## What this is

Chronon is a fictitious logistics company I invented for a weekend workshop in September 2026. There was no client and no brief. I named the company, built its identity, designed the site, and shipped it.

I am a product designer, not a developer. Every design decision here is mine. The code was written by directing Claude Code against my Figma file, and I checked each build back against the design.

## The brand

- Logomark drawn by hand in Affinity Designer
- Wordmark set in **Universa**
- **Manrope** for the website itself, on a type scale of 16 text styles
- Roughly 200 variables and 20 documented components, published as a Figma library

Universa is the wordmark, Manrope is the interface. They do different jobs and never swap.

## The site

A 12-section scroll-animated landing page, designed in Figma with Figma Motion and built on top of the system rather than beside it.

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies. Deployed on Vercel.

```
css/            styles, organised by section
js/             scroll and animation behaviour
public/         images and brand assets
index.html      the whole page
vercel.json     deploy config
BUILD-NOTES.md  decisions made while building
```

## The part worth reading

After the site went live I audited it against my own design system, which is the step that usually gets skipped once something is shipped and looks fine.

**353** colour fills were still bound to a starter-kit library rather than to my tokens. I rebound every one of them, then fixed **15** contrast failures at token level instead of patching each instance. The page finished at **0** WCAG AA contrast failures across **145** text layers.

Nobody asked for that pass. It is the habit I would bring to a real codebase.

## Running it locally

There is nothing to install.

```
npx serve .
```

Then open the address it prints. Opening index.html directly works too.

## Credits

Design, brand and build direction: Isabela Telles.
Portfolio: https://isabelatelles.framer.website
