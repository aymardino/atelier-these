/* Choisit l'apparence avant le premier affichage, pour éviter un éclair blanc. Le choix est propre à l'appareil. */
try { document.documentElement.dataset.look = localStorage.getItem('atelier-look') || 'clair'; } catch (e) { document.documentElement.dataset.look = 'clair'; }
