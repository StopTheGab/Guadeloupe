# Découvrir la Guadeloupe

Site web éditorial à défilement animé, accompagnant un podcast scolaire sur le
thème : **le tourisme en Guadeloupe — une chance et un défi pour l'île papillon.**

Une vidéo de drone (prise de vue originale) est décomposée en images (frames)
rejouées sur un canvas au fil du défilement, avec un habillage typographique
massif, un ticker animé et des compteurs chiffrés.

## Stack

- HTML / CSS / JavaScript natifs — aucun bundler
- [Lenis](https://github.com/darkroomengineering/lenis) (défilement fluide),
  [GSAP](https://gsap.com/) + ScrollTrigger (animations), via CDN
- Polices auto-hébergées : **Fraunces** + **Inter** (licence SIL Open Font License)
- Rendu d'images `frames/` (bureau) et `frames_mobile/` (mobile), format WebP

## Confidentialité

Aucune donnée personnelle collectée. Pas de cookies, pas de suivi, pas de polices
tierces — les fontes sont servies localement depuis `assets/fonts/`.

## Démarrage local

```bash
node serve.mjs          # sert la racine du projet sur http://localhost:3000
```

Ouvrir ensuite <http://localhost:3000>. Ne pas ouvrir `index.html` en `file://` —
les images et les polices ne se chargeraient pas correctement.

### Captures d'écran (QA, optionnel)

```bash
npm install                          # installe Puppeteer
node screenshot.mjs http://localhost:3000 label
```

## Structure

```
index.html              page unique
css/style.css           design system (couleurs, type, mise en page)
js/app.js               canvas, défilement, animations, compteurs, ticker
assets/fonts/           Fraunces + Inter (.woff2)
frames/                 images extraites de la vidéo (bureau)
frames_mobile/          images allégées (mobile)
serve.mjs               serveur statique local
screenshot.mjs          capture Puppeteer pour la QA
```

## Crédits

- Auteur & vidéo : **Gabriel Anter** (drone) — © Gabriel Anter
- Projet scolaire, usage éducatif non commercial.
