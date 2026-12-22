from pathlib import Path
d=Path(__file__).parent
h=(d/'page.html').read_text().replace('/*MOTEUR*/',(d/'moteur.js').read_text()).replace('/*HOT*/',(d/'hot.txt').read_text())
(d.parent/'index.html').write_text(h)
