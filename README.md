# Bingo famille (xlndr lab)

PWA statique, 0 serveur, hors ligne. Un·e animateur·rice tire les boules (voix facultative), les joueur·euses cochent leurs grilles papier.

- En ligne : https://xlndr.github.io/xlndrlab-bingo/ (GitHub Pages, branche `main`, racine)
- Version : 0.1.1 (voir `package.json` et `VERSION` dans `sw.js`, les deux doivent rester identiques)
- Hérite du socle xlndr lab : kit (thèmes, saison), compte xlndr lab facultatif, consentement 3 niveaux, installation, page légale
- Mode mesure : `kit/collecte.json` a `envoi_auto_n1: false`, donc rien ne quitte le téléphone. Activer = accord du pilote, app par app

## Développer

```
npm test      # contrôles statiques (manifest, service worker, CSP, collecte, thèmes)
npm run serve # serveur local sur http://localhost:8080
```

À chaque mise en ligne : changer `VERSION` dans `sw.js` ET `version` dans `package.json` (le test vérifie qu'ils concordent). Le nouveau service worker purge l'ancien cache à l'activation.

## Sécurité

GitHub Pages ne permet pas d'en-têtes personnalisés. Une balise `Content-Security-Policy` est posée dans chaque page (sans `frame-ancestors`, `X-Frame-Options`, `Referrer-Policy` ni `Permissions-Policy`, qui exigent un en-tête réel). HTTPS est imposé par Pages (HSTS actif).

Licence : tous droits réservés, voir `LICENSE`.
