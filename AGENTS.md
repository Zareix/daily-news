# AGENTS.md — Le Briefing

Site statique Astro : le journal d'actualités quotidien de **news.raphael-catarino.fr** (repo `daily-news`).
Référence complète : [README.md](README.md).

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

Runtime de référence : **Bun** (`bun run <script>`), Node ≥ 22.12 requis.

```bash
bun run dev       # http://localhost:4321
bun run build     # astro build + pagefind --site dist (index de recherche)
bun run check     # astro check && tsc --noEmit — à lancer avant de terminer
bun run deploy    # wrangler deploy (déploiement manuel ; le push sur main suffit sinon)
```

La recherche s'ouvre en modale depuis l'icône loupe de l'en-tête (Component UI de Pagefind,
raccourci ⌘ K / Ctrl+K) et s'appuie sur l'index **Pagefind** généré au build : en dev sans un
`bun run build` préalable, les fichiers `/pagefind/` n'existent pas et l'icône n'apparaît pas.

## Contenu

Un numéro = `src/content/news/<YYYY-MM-DD>.md` (date ISO = source de vérité pour l'URL
`/briefing/<date>/` et le tri). Schéma Zod dans `src/content.config.ts` : `date` (requis),
`title` (titre de la Une), `leadCategory` (optionnel), `tlDr` (3–5 points), `tags` (kebab-case).
Parseur éditorial découplé dans `src/lib/edition.ts` (rétro-compatible avec les anciennes archives).
Pas de `# H1` ni d'emojis dans les nouveaux numéros ; le format complet est documenté dans le README.

## Conventions

- Tout le projet (code, commentaires, doc) est en français.
- Tailwind v4 : le mode sombre suit uniquement `prefers-color-scheme` (variant `dark:` global),
  sans classe `.dark` ni script. La palette papier chaud (`paper`, `ink`, `rule`, `accent`) est
  définie dans `src/styles/global.css`.
- Polices via la Fonts API d'Astro (`<Font />` dans le layout), auto-hébergées — ne pas
  réintroduire Google Fonts ni `@fontsource`.
- Le site est volontairement non indexé (robots.txt, `_headers`, meta robots) : ne rien ajouter
  qui réintroduise l'indexation (sitemap, etc.).
- **Pas de commentaires dans le code** : n'en ajouter que si vraiment indispensable
  (piège non déductible du code lui-même), jamais pour décrire ce que fait le code —
  le code dit le « comment », la doc dit le « pourquoi ».

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## Déploiement

Cloudflare Workers Builds : chaque push sur `main` déclenche build + déploiement (bun 1.4.2 et
Node 22.23.2 épinglés côté dashboard — voir README). Ne pas toucher à `wrangler.jsonc` sans
raison : `routes[].custom_domain` rattache `news.raphael-catarino.fr`.
