# Le Briefing

Le journal d'actualités quotidien, en site statique : **https://news.raphael-catarino.fr**

À la Une · France · International · Code &amp; informatique · Cybersécurité, une édition chaque matin,
chaque information sourcée par un lien direct.

## Comment ça marche

```
cron Hermes (09:00 Europe/Paris)
   └─ skill `daily-news-briefing` : lecture des flux RSS → rédaction du markdown
        ├─ $HERMES_HOME/scripts/publish-briefing.mjs : commit src/content/news/<date>.md
        │    └─ Cloudflare Workers Builds (git) : install → astro build + pagefind → wrangler deploy
        │         └─ Cloudflare Workers (assets statiques) → news.raphael-catarino.fr
        └─ $HERMES_HOME/scripts/notify-briefing.mjs : notification iOS via Bark (API push)
```

Le cron pousse ensuite une notification iOS via Bark (titre + date, les points du `tlDr` en markdown,
le lien du jour ouvert au tap) — plus aucun passage par Telegram.

## Notification

La notification est envoyée par `$HERMES_HOME/scripts/notify-briefing.mjs`, à partir du même fichier
markdown (frontmatter `date`, `tlDr`). La clé d'appareil et le serveur Bark sont lus dans
`$HERMES_HOME/.env`, **qui fait foi** — l'environnement du process n'est qu'un repli, Hermes pouvant y
garder une copie périmée du fichier :

```bash
BARK_KEY=<clé d'appareil Bark>
BARK_URL=https://api.day.app   # ou l'URL d'un serveur Bark self-hosted
```

Tous les briefings partagent le groupe `Daily News`, et l'identifiant `daily-news-<date>` fait qu'une
réédition du même jour remplace la notification au lieu de l'empiler. Le niveau d'interruption est
`active` par défaut ; le notifier accepte `--level timeSensitive` pour traverser le mode Concentration.

## Non-indexation

Le site est volontairement absent des moteurs de recherche, via trois verrous complémentaires :

- `public/robots.txt` → `User-agent: *` / `Disallow: /`
- `public/_headers` → `X-Robots-Tag: noindex, nofollow` sur toutes les réponses (appliqué par
  Cloudflare Workers static assets ; le fichier n'est pas servi comme asset)
- `<meta name="robots" content="noindex, nofollow">` dans le layout

L'intégration `@astrojs/sitemap` a été retirée : un sitemap est un signal d'indexation, et son lien
avait été enlevé du pied de page. Le flux RSS reste exposé (un lecteur RSS n'est pas un moteur de
recherche) — à retirer aussi si tu veux zéro diffusion.

## Structure

```
astro.config.mjs           polices (Fonts API d'Astro), Tailwind, site, préchargement
src/
  content.config.ts        schéma Zod du frontmatter (date, title, tlDr, tags)
  content/news/*.md        un briefing par jour, nommé <YYYY-MM-DD>.md
  layouts/Layout.astro     coquille HTML : thème système (prefers-color-scheme), SEO, RSS, liens sortants, modale de recherche Pagefind (⌘K)
  components/BriefingCard.astro
  lib/dates.ts             formatage déterministe en Europe/Paris
  pages/
    index.astro            dernier briefing + archive groupée par mois
    briefing/[date].astro  briefing complet : sommaire, TL;DR, navigation précédent/suivant
    tags/{index,[tag]}.astro
    about.astro            404.astro
    rss.xml.ts
```

## Typographie

Les polices passent par la **Fonts API d'Astro** (`fonts` dans `astro.config.mjs`, rendues par
`<Font />` dans le layout) : elles sont téléchargées au build et servies depuis `/_astro/fonts/`,
donc **aucune requête vers Google chez le visiteur**, avec des fallbacks à métriques ajustées pour
éviter le décalage de mise en page pendant le chargement.

| Rôle                        | Police             |
| --------------------------- | ------------------ |
| Nom du site et `h1`         | Newsreader (serif) |
| Corps, interface, `h2`/`h3` | Inter              |
| Blocs de code               | JetBrains Mono     |

Les familles du thème pointent sur les variables injectées par `<Font />` via un bloc `@theme inline`
(un `@theme` classique recopierait la valeur à la compilation et casserait le lien). Ne pas
réintroduire `@fontsource-variable/inter`.

## Cache

`public/_headers` déclare `Cache-Control: public, max-age=31536000, immutable` pour `/_astro/*` : ces
fichiers portent une empreinte de contenu dans leur nom (polices, CSS, JS), ils sont donc immuables.
Le reste du site (HTML) reste en revalidation à chaque visite.

## Format d'un briefing

```markdown
---
date: "2026-12-28"
title: "Gros titre de la Une du jour"
leadCategory: "France"
tlDr:
  - "France — Un point France."
  - "International — Un point international."
  - "Tech — Un point code/tech."
  - "Cyber — Un point cybersécurité, actionnable si possible."
tags:
  - cybersecurite
  - cve
---

## À la Une

### Gros titre de la Une du jour

![Légende courte de l'image](https://cdn.source.fr/photo.jpg)

Chapô factuel en deux phrases.

Second paragraphe développant le contexte et les enjeux.

- **Sources** : [Le Monde](https://www.lemonde.fr/...)

## France

### Titre de l'actu

Deux ou trois phrases maximum.

- **Source** : [Le Monde](https://www.lemonde.fr/...)
```

Le corps n'inclut **pas** de `# H1` ni d'emojis. `src/lib/edition.ts` parse les sections, vignettes
et sources (et nettoie automatiquement les anciennes archives). Le `tlDr` alimente l'encart
« En bref » à la Une et le flux RSS.

## Commandes

```bash
bun install
bun run dev       # http://localhost:4321
bun run build     # dist/ + index Pagefind
bun run check     # astro check + tsc
bun run deploy    # wrangler deploy (nécessite d'être authentifié)
```

Node ≥ 22.12 requis (astro 7) ; le runtime de référence est Bun.

## Déploiement

Le déploiement est branché directement sur ce dépôt depuis le **dashboard Cloudflare**
(Workers & Pages → Create → Import a repository). Cloudflare clone le repo, build et déploie à
chaque push sur `main` : aucun secret GitHub à maintenir.

Réglages à saisir à la connexion :

| Réglage           | Valeur                                                          |
| ----------------- | --------------------------------------------------------------- |
| Project name      | `daily-news` (doit correspondre à `name` dans `wrangler.jsonc`) |
| Build command     | `bun run build`                                                 |
| Deploy command    | `npx wrangler deploy`                                           |
| Variable de build | `BUN_VERSION` = `1.4.2` — **indispensable**                     |
| Variable de build | `NODE_VERSION` = `22.23.2`                                      |

Pourquoi ces deux variables :

- **`BUN_VERSION`** : l'image de build par défaut embarque **bun 1.2.15**, qui ne sait pas lire le
  `bun.lock` (« version 2 ») écrit par bun 1.4. Sans ce pin, l'installation automatique des
  dépendances échoue avec `error: Unknown lockfile version` puis
  `error: lockfile had changes, but lockfile is frozen`. Bun n'accepte qu'une variable
  d'environnement pour ça (pas de fichier équivalent à `.node-version`), donc c'est à régler dans
  **Settings → Build → Build Variables and Secrets** du projet.
- **`NODE_VERSION`** : `22.23.2` est préinstallé dans l'image (pas de téléchargement). Astro 7 exige
  Node ≥ 22.12 ; le fichier `.node-version` du dépôt couvre déjà ce point.

⚠️ Si tu montes Bun en local, aligne `BUN_VERSION` : un `bun.lock` écrit par une version plus récente
que celle du build fait échouer l'install.

`package.json` déclare aussi `"packageManager": "bun@1.4.2"` (comme sur `raphael-catarino-website`) :
c'est la version de référence du dépôt, lisible par Renovate et l'outillage local. La doc Cloudflare
ne documente toutefois que `BUN_VERSION` pour Bun — rien ne garantit que l'image lise `packageManager`,
d'où les deux.

Pour savoir lequel suffit : après un push, **Deployments → View build history** et regarder la ligne
`Detected the following tools from environment: …`. Si elle affiche `bun@1.4.2`, la variable du
dashboard est redondante ; si elle affiche `bun@1.2.15`, elle est nécessaire.

Plan B si tu veux retirer Bun du build : générer un `package-lock.json`, puis `SKIP_DEPENDENCY_INSTALL=1`
et build command `npm ci --include=dev && npm run build`.

Le domaine `news.raphael-catarino.fr` est rattaché au Worker via `routes[].custom_domain` dans
`wrangler.jsonc` (la zone `raphael-catarino.fr` est déjà hébergée chez Cloudflare) : Cloudflare crée
l'enregistrement DNS et le certificat automatiquement.

`bun run deploy` (wrangler en local) reste possible pour déployer à la main.

## Ajouter un briefing à la main

```bash
cp src/content/news/2026-07-09.md src/content/news/2026-09-29.md
# éditer, puis commit + push
```
