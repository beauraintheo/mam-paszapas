# MAM Pas Za Pas

Site vitrine de la maison d’assistantes maternelles à Neuilly-sur-Marne. La page, les illustrations, les photos, les polices et les interactions sont dans `public/`. Le site fonctionne sans compilation, sans installation de paquets et sans serveur applicatif.

## Hébergement

| Réglage | Valeur |
| --- | --- |
| Type | Site statique |
| Dossier à publier | `public` |
| Commande de compilation | Laisser vide |
| Page d’accueil | `index.html` |

Pour un transfert manuel, envoyer le contenu de `public/` à la racine du site. Les chemins relatifs permettent aussi d’héberger la page dans un sous-dossier. Activer HTTPS et conserver les types MIME des fichiers AVIF, WebP, SVG, WOFF, CSS et JavaScript.

## Aperçu et vérification

Depuis la racine du dépôt, un aperçu local avec Python 3 se lance ainsi.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

Ouvrir [la page locale](http://127.0.0.1:8000/). On peut aussi ouvrir `public/index.html` directement pour un premier aperçu.

Les deux scripts de maintenance utilisent uniquement les modules intégrés à Node.js. Le contrôle vérifie les ressources, les ancres, les dimensions déclarées des images, les coordonnées du balisage local et la syntaxe du JavaScript.

```sh
node scripts/verifier.mjs
```

## Une fois l’adresse publique choisie

Remplacer l’URL d’exemple par l’adresse HTTPS définitive, en conservant le sous-dossier si nécessaire. Exécuter ces commandes avant de publier la version finale.

```sh
node scripts/domaine.mjs https://example.org/
node scripts/verifier.mjs
```

Le premier script met à jour `public/index.html` et `public/robots.txt`, puis génère `public/sitemap.xml`. Il renseigne l’URL canonique, les liens de partage et l’image dans les données structurées. Il peut être relancé si le domaine change. Publier ensuite le dossier mis à jour. Pour un site hébergé dans un sous-dossier, le fichier robots.txt du domaine reste géré à sa racine.

## Modifier le site

- **Contenu** — Modifier `public/index.html`. En cas de changement de coordonnées ou d’horaires, mettre à jour aussi la description, les balises Open Graph et le bloc JSON-LD au début du fichier.
- **Présentation** — Les couleurs et les styles adaptatifs sont dans `public/style.css`. Le site respecte la préférence de réduction des animations de l’appareil.
- **Interactions** — `public/site.js` gère le menu, la galerie, le formulaire, la FAQ et les apparitions au défilement.
- **Photos** — `public/photos/` contient les versions AVIF et WebP aux largeurs de 480, 800 et 1 280 px. La photo d’accueil existe aussi en 1 792 px. Les vignettes WebP font 192 px. Conserver le format 4:3 et les noms actuels lors d’un remplacement. La photo de partage est un JPEG de 1 200 × 630 px.
- **Identité visuelle** — Les portraits et le logo sont dans `public/illustrations/`. Les favicons SVG et ICO sont à la racine de `public/`, les PNG dans `public/icons/`.
- **Police** — Nunito est servie localement en WOFF, avec le jeu de caractères latin. Sa licence est dans `public/fonts/OFL.txt`.

## Demandes de place

Le formulaire prépare un brouillon destiné à la MAM. Le parent relit son message, ouvre sa messagerie puis confirme l’envoi. Il peut également copier le texte. Le site ne conserve pas les demandes et ne fournit pas de boîte de réception. L’adresse de destination est lue depuis le lien de contact.

## Avant l’ouverture au public

- Confirmer les coordonnées, le calendrier des fermetures et les frais indiqués dans la FAQ.
- Vérifier les autorisations de diffusion des photos et portraits, y compris la photo de partage.
- Compléter les mentions de l’éditeur, de l’hébergeur et les informations de confidentialité avec les données définitives.
- Tester sur téléphone et ordinateur les horaires, le menu, la galerie, l’itinéraire et une demande de place avec des données fictives.
