# accords-guitare

Application web statique : accords, tonalités, progressions, accordeur et entraînement de l'oreille. Installable et utilisable hors ligne.

**Dépôt public** : aucune info personnelle, aucun nom de projet privé, commits et PR compris.

## Lancer
Aucune dépendance, aucune étape de compilation. Les modules ES ne se chargent pas depuis `file://`, il faut un serveur :

```
python3 -m http.server 8000
```

Puis ouvrir `http://localhost:8000`. Il n'y a pas de tests automatiques : vérifier dans le navigateur, aussi en largeur de téléphone et en thème sombre.

## Organisation
- `index.html`, `style.css` : l'application. `guide.html`, `guide.css` : le guide.
- `src/app.js` : point d'entrée. `src/ui-*.js` : un fichier par panneau.
- Calculs sans accès à la page : `theory.js`, `voicings.js`, `keys.js`, `app-logic.js`, etc. Garder le DOM hors de ces fichiers.
- `sw.js` : fonctionnement hors ligne.

## À savoir
- Un fichier ajouté, renommé ou retiré : mettre à jour `FILES` dans `sw.js` et augmenter le numéro de `CACHE`. Un seul chemin inexistant dans `FILES` bloque l'installation de la nouvelle version.
- Chemins relatifs seulement, pour que le site marche dans un sous-dossier.
- `localStorage` peut être indisponible : l'application doit marcher sans.
- Interface en français, commentaires de code en anglais. Pas de bibliothèque externe.
