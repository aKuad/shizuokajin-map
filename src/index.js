/**
 * App main
 */

import { LeafletMap, Marker, TileLayer } from './leaflet/leaflet.js';


window.addEventListener("load", () => {
  const map_main = new LeafletMap('map-main', { attributionControl: false });

  // Set initial position to Shizuoka-pref
  map_main.fitBounds([
    [34.5776, 137.4722],
    [35.6601, 139.1523]
  ]);

  new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map_main);

  const marker = new Marker([34.71077565341678, 137.73122903636886]).addTo(map_main);
  marker.on('click', () => {
    document.getElementById('spot-is-detail-view').checked = true;
    history.pushState(null, '', new URL(location.href).hash = "#スポット名1");
  });

  // Detail view closing
  map_main.on('click', () => {
    document.getElementById('spot-is-detail-view').checked = false;
    history.pushState(null, '', location.pathname); // Remove URL '#...'
  });
  document.querySelector('#spot-detail > button').addEventListener('click', () => {
    document.getElementById('spot-is-detail-view').checked = false;
    history.pushState(null, '', location.pathname); // Remove URL '#...'
  });

  window.addEventListener('hashchange', (e) => {
    if(new URL(e.newURL).hash)
      document.getElementById('spot-is-detail-view').checked = true;
    else
      document.getElementById('spot-is-detail-view').checked = false;
  });
});
