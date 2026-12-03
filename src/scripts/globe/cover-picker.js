// The poster and country links work immediately. Load the rotatable globe
// and its geographic assets only when a reader opens it.
const figure = document.querySelector('.cover-globe');
const toggle = figure?.querySelector('.cover-globe__toggle');
if (toggle) {
  const stage = figure.querySelector('.cover-globe__live');
  const canvas = stage.querySelector('canvas');
  const status = figure.querySelector('.cover-globe__status');
  const editions = JSON.parse(figure.dataset.editions);
  const baseUrl = figure.dataset.base;
  const byId = new Map(editions.map(edition => [edition.id, edition]));
  let globe;
  let busy = false;
  toggle.hidden = false;

  function show(open) {
    stage.hidden = !open;
    figure.toggleAttribute('data-interactive', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Back to illustration' : 'Explore the globe';
  }

  toggle.addEventListener('click', async () => {
    if (busy) return;
    if (!stage.hidden) {
      show(false);
      return;
    }
    figure.querySelector('video')?.pause();
    delete figure.dataset.phase;
    show(true);
    try {
      if (!globe) {
        busy = true;
        status.textContent = 'Loading the interactive globe…';
        const { createGlobe, loadWorldLand } = await import('./earth.js');
        const land = await loadWorldLand(baseUrl);
        const available = land.features.filter(feature => byId.has(feature.properties.isoCode));
        globe = await createGlobe(canvas, {
          baseUrl, initialView: 'world',
          onSelect: id => { if (byId.has(id)) window.location.assign(byId.get(id).url); },
          onHover: id => { canvas.style.cursor = byId.has(id) ? 'pointer' : ''; },
        });
        globe.setFeatures(available.map(feature => ({
          id: feature.properties.isoCode, geometry: feature.geometry,
          name: byId.get(feature.properties.isoCode).name, color: '#f5ae62',
        })));
        globe.world();
      }
      globe.resize();
      status.textContent = '';
      canvas.focus({ preventScroll: true });
    } catch {
      show(false);
      globe?.destroy();
      globe = undefined;
      status.textContent = 'The interactive globe could not load. Choose a country from the index below.';
    } finally {
      busy = false;
    }
  });
}
