# Assemble ../index.html à partir des fichiers de ce dossier : python3 build.py
from pathlib import Path
ICI=Path(__file__).resolve().parent
r=lambda f:(ICI/f).read_text(encoding='utf-8')
b=r('base.css').replace("--fs:1rem;","--fs:1rem;\n  --defav:#5b54c0; --parc:#0366a6; --eau:#0c1a4d; --rue:#34327a; --rue2:#4b49a0;").replace("--fs:1rem;                 /*","--fs:1rem; --defav:#4a3f9f; --parc:#0366a6; --eau:#0d2360; --rue:#34327a; --rue2:#5250a8; /*")
h='''<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Simulateur d’accès au plein air de proximité</title>
<meta name="claude:search" content="Carte interactive de Saint-Jérôme, sur les fonds de carte du gouvernement du Québec, pour ajouter un parc, un sentier ou une voie cyclable et voir combien de résidents gagnent un accès au plein air de proximité. L’outil compare les secteurs défavorisés aux autres, documente les 6 A de l’accès et met des scénarios côte à côte. Autres noms : simulateur de scénarios, outil d’équité d’accès aux parcs.">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600;700;900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
'''+b+r('plus.css')+'</style></head><body>\n'+r('corps.html')+'''<script id="donnees" type="application/json">'''+r('donnees.json')+'''</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
'''+r('engine.js')+'</script>\n<script>\n'+r('app.js')+'</script></body></html>'
(ICI.parent/'index.html').write_text(h,encoding='utf-8')
