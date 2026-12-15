# Planque : outils ROB RUN en français

Site statique (HTML/CSS/JS, sans build) : table de collection, décodeurs, Shipments, clés & coffres, culture, wipe, joueurs connectés.
Site de fans non officiel, sans lien avec Kefir.

## Mise en ligne sur GitHub Pages

1. Poussez ce dossier dans un dépôt GitHub.
2. **Settings → Pages** : Source = *Deploy from a branch*, branche `main`, dossier `/ (root)`.
3. **Settings → Actions → General → Workflow permissions** : cochez *Read and write permissions*
   (la GitHub Action `Relevé joueurs Steam` doit pouvoir committer `data/players.json`).
4. Onglet **Actions** : lancez une première fois *Relevé joueurs Steam* (bouton *Run workflow*).
   Ensuite elle tourne seule toutes les 10 minutes (GitHub peut décaler de quelques minutes).

> GitHub désactive les workflows planifiés d'un dépôt public sans activité pendant 60 jours :
> les commits du relevé suffisent normalement à le garder actif.

## Tester en local

Les modules sont de simples `<script>` : `index.html` s'ouvre en double-clic, mais le graphique des joueurs
a besoin d'un serveur pour lire `data/players.json` :

```
python -m http.server 8000
```

puis http://localhost:8000.

## Structure

- `index.html`, `css/style.css` : interface
- `js/core.js` : stockage local, formats de date, registre d'outils
- `js/data.js` : **toutes les données du jeu** (sets, bâtiments, arbre Shipments, clés…) — c'est ici qu'on complète
- `js/tools/*.js` : un fichier par outil
- `js/pages.js` : accueil, index des outils, paramètres
- `js/main.js` : routeur (`#/…`), palette de recherche (Ctrl K), raccourcis, minuteurs flottants
- `scripts/record-players.mjs` + `.github/workflows/players.yml` : relevé Steam

## Langues

Français (langue d'origine), anglais, espagnol, allemand : sélecteur en haut à droite et dans Paramètres
(par défaut, la langue du navigateur). Le site reste écrit en français ; `js/i18n.js` traduit la page affichée
à partir des dictionnaires `js/i18n/<langue>.js` (« texte français → traduction », `{0}`, `{1}`… pour les parties variables).

- Après avoir ajouté ou modifié un texte : `node scripts/i18n-extract.mjs --missing` liste les textes sans traduction.
- Nouvelle langue : copier `js/i18n/en.js`, traduire, et l'ajouter à `LANGS` dans `js/i18n.js`.
- Texte qui ne passe pas par la page (presse-papiers, `confirm()`, canvas) : l'entourer de `App.t('…')`.

## À compléter

Shipments : seuls les **Véhicules** (24/24) et le Mini Drill sont renseignés. Ajoutez les autres catégories
dans `DATA.SHIPMENTS` (`js/data.js`) au format `n(id, nom, coûtRecherche, rareté, tier, parent, peine, prixAchat)`.

## Tester

Double-cliquez sur **`tester.bat`** (Node.js requis), puis :
- **1** : ouvre le site sur http://localhost:8000 pour tester à la main ;
- **2** : lance les tests automatiques (42 vérifications dans Edge/Chrome headless : calculs de chaque outil,
  sauvegarde, recherche Ctrl+K, thème, affichage mobile). Les captures d'écran vont dans `test-output/`.

En ligne de commande : `node scripts/serve.mjs` ou `node scripts/test.mjs` (`--show` pour voir le navigateur).

## Images

- **Captures officielles** (accueil, galerie, bannières des outils) : chargées directement depuis la page Steam du jeu
  (© Kefir), rien à faire. Liste et choix par outil dans `DATA.MEDIA` (`js/data.js`).
- **Armes** : statistiques des 46 armes dans `js/weapons.js`, relevées sur robrundb.com (dégâts, cadence, chargeur,
  portée, temps pour abattre selon l'armure, prix d'achat et coût de recherche). À mettre à jour après un patch d'équilibrage.
- **Carte de Looty Bay** (outil Clés) : vue satellite (image hébergée par robrundb.com) et plan (tuiles hébergées par
  metaforge.app), zoomables. Les positions des 28 bâtiments sont dans `js/data.js` (`pos`, en % de l'image satellite),
  relevées d'après la carte légendée de robrundb.com ; le plan est recalé sur la satellite (`MAPS.flat.fromSat`).
  Les images sont chargées depuis ces sites : si l'un d'eux coupe l'accès, la vue Schéma reste disponible.
- **Images du jeu** (objets de collection, fusibles, décodeurs, clés, Mini Drill, véhicules, table de culture et modules) :
  icônes du jeu © Kefir chargées depuis robrundb.com. La correspondance nom → icône est dans `js/icons.js` ; pour ajouter
  un objet, y ajouter son code d'icône (visible dans l'adresse de l'image sur robrundb.com).
- **Icônes d'objets** (table de collection) : déposez `img/items/<nom-de-l-objet>.png|webp|jpg`
  (nom anglais en minuscules avec des tirets, ex. `black-pirate-bottle.png`), puis `node scripts/images.mjs`.
