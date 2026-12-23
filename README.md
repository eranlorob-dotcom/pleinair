# Plein air de proximité : prototypes

Deux outils web de démonstration. Ce sont des prototypes de travail : leurs données et leurs hypothèses ne sont pas validées.

| Outil | Ce qu'il fait | Fichier à ouvrir |
|---|---|---|
| Simulateur d'accès (Saint-Jérôme) | On ajoute un parc, un sentier ou une voie cyclable et on voit combien de résidents gagnent l'accès, selon la défavorisation. | `simulateur-acces/index.html` |
| Valeur santé du plein air (Mont-Tremblant, site fictif) | On suit la chaîne : site, pratique, santé physique et mentale, décès évités, dollars. | `valeur-sante/index.html` |

## Utilisation

Téléchargez le fichier `index.html` d'un outil et ouvrez-le dans un navigateur. Il faut une connexion Internet pour les polices et, dans le simulateur, pour les fonds de carte et la bibliothèque Leaflet. Sans accès aux fonds du gouvernement, le simulateur affiche une carte simplifiée.

## Modifier un outil

Modifiez les fichiers du dossier `source`, puis réassemblez la page :

```
python3 simulateur-acces/source/build.py
python3 valeur-sante/source/build.py
```

Pour vérifier les calculs de la valeur santé : `node valeur-sante/source/essai.js`.

Le dossier `simulateur-acces/source/preparation-donnees` contient les scripts qui ont produit `donnees.json`, conservés pour référence. Ils utilisent des chemins temporaires et ne fonctionnent pas tels quels.

## Limites à garder en tête

- Le simulateur mesure un accès possible, pas la fréquentation ni les effets sur la santé. Les parcs n'ont pas été validés par la Ville.
- La valeur santé est inspirée de HEAT, mais ce n'est pas un outil de l'OMS. Le lien entre un nouveau site et la pratique repose sur une preuve faible.
- Les dollars représentent une valeur pour la société, pas une économie pour le réseau de la santé.

## Sources des données

- Fonds de carte du simulateur : carte et photo aérienne du gouvernement du Québec, lues en direct sur `carto.msp.gouv.qc.ca`, aux adresses publiées dans [infra-geo-ouverte/sdg](https://github.com/infra-geo-ouverte/sdg). © Gouvernement du Québec. Les tuiles ne sont pas copiées ici, car leur reproduction demande une [autorisation](https://www.quebec.ca/droit-auteur).
- Données du simulateur : OpenStreetMap (ODbL), Overture Maps (16 décembre 2026) et indice de défavorisation de l'INSPQ, 2021 (CC-BY 4.0).
- Valeur santé : la liste complète, avec les liens et les limites, est au bas de la page de l'outil.
