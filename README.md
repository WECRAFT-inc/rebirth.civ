# Rebirth Project · site de l'événement

Site statique (GitHub Pages) branché sur le Worker **ReLink** : connexion Discord, liaison Minecraft, candidature, administration.

## Mise en ligne
1. Dépôt public, puis **Settings › Pages** : branche `main`, dossier `/`.
2. **Discord Developer Portal** (application ReLink `1333801116692910172`) › OAuth2 › Redirects : ajouter `https://wecraft-inc.github.io/rebirth.civ/callback/` (le site renvoie vers sa page `callback/`).
3. **Panel ReLink** :
   - Sites : ajouter le site avec `relink-manifest.json` (slug `rebirth`) ;
   - Formulaires : créer les types `rebirth` (candidature, une par compte), `rebirth-aide` (message au staff) et `rebirth-partenaire` (une par compte), chacun avec son webhook Discord ;
   - Rôles : donner la permission `rebirth.edit` aux organisateurs ;
   - vérifier que l'origine du site est autorisée (CORS) par le Worker.
4. Ouvrir le site, se connecter, aller dans **Administration › Contenu du site** : état des candidatures, date du départ, liens, règlement.

## Aperçu sans serveur
Ajouter `?apercu` à l'adresse : connexion simulée, admin compris, tout reste dans le navigateur.

## Vaisseau en 3D
Le site affiche `assets/meridian.ship` s'il existe, sinon le modèle de référence `assets/fregate-03.glb`.
Pour afficher le build réel : déposer le `.schem` exporté par l'Atelier de plan dans `vaisseau/`. L'action « Vaisseau 3D » lance
`python tools/schem2ship.py vaisseau/<fichier>.schem assets/meridian.ship` et publie le résultat.

## Contenu
Tout le contenu modifiable (informations, sessions, annonces, règlement, FAQ, suivi du développement) est stocké dans le contenu
ReLink du site (`/admin/site/content/<clé>`), lisible publiquement : n'y mettez aucun secret de l'histoire.
