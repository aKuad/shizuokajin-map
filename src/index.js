/**
 * App main
 */

import { DefaultIcon, LeafletMap, Marker, TileLayer } from './leaflet/leaflet.js';


window.addEventListener("load", () => {
  // Map init
  const map_main = new LeafletMap('map-main', { attributionControl: false });

  map_main.fitBounds([
    [34.5776, 137.4722],  // Set initial position to cover Shizuoka-pref
    [35.6601, 139.1523]   //
  ]);

  new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19
  }).addTo(map_main);


  // Spots data preparing
  /**
   * @typedef {SpotDataCollection}
   * @property {Object} detail_data Spot detail data dictionary - came from JSON
   * @property {HTMLAnchorElement} list_item HTML element of view on spot list
   * @property {Marker} marker Map marker of the spot on map
   */
  /**
   * @type {Object<string, SpotDataCollection>}
   */
  const spots = {};

  function register_as_spots(spots_array, category) {
    spots_array.forEach(detail_data => {
      const thumbnail = detail_data.images.length ? `./gallery/${detail_data.images[0]}` : "./icons/no-image.svg";
      const str_to_elem_converter = document.createElement('div');
      str_to_elem_converter.innerHTML = `<a href="#${detail_data.name}" class="spot-item-category-${category}"><article><img src="${thumbnail}"><h2>${detail_data.name}</h2><p>${detail_data.kind} - ${detail_data.address}</p></article></a>`;
      const list_elem = str_to_elem_converter.firstElementChild;
      document.getElementById('spot-list').appendChild(list_elem);

      const marker_icon = new DefaultIcon();
      marker_icon.options.className = `map-marker-${category}`;
      const marker = new Marker(detail_data.coordinates, { icon: marker_icon });
      marker.on('click', () => list_elem.click());
      marker.addTo(map_main);

      spots[detail_data.name] = { detail_data, list_elem, marker };
    });
  }

  fetch('/data/eat.json'       ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'eat'));
  fetch('/data/experience.json').then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'experience'));
  fetch('/data/view.json'      ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'view'));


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
