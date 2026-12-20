/**
 * App main
 */

import { DefaultIcon, LeafletMap, Marker, TileLayer } from './leaflet/leaflet.js';

import { create_spot_list_item_of, create_spot_detail_of } from './util.js';


window.addEventListener("load", async () => {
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
   * @property {HTMLAnchorElement} list_elem HTML element of view on spot list
   * @property {Marker} marker Map marker of the spot on map
   */
  /**
   * @type {Object<string, SpotDataCollection>}
   */
  const spots = {};

  function register_as_spots(spots_array, category) {
    spots_array.forEach(detail_data => {
      const list_elem = create_spot_list_item_of(detail_data, category);
      document.getElementById('spot-list').appendChild(list_elem);

      const marker_icon = new DefaultIcon();
      marker_icon.options.className = `map-marker-${category}`;
      const marker = new Marker(detail_data.coordinates, { icon: marker_icon });
      marker.on('click', () => list_elem.click());
      marker.addTo(map_main);

      spots[detail_data.name] = { detail_data, list_elem, marker };
    });
  }

  await fetch('/data/eat.json'       ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'eat'));
  await fetch('/data/experience.json').then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'experience'));
  await fetch('/data/view.json'      ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'view'));


  // Detail view print
  window.addEventListener('hashchange', e => {
    const spot_name = decodeURI(new URL(e.newURL).hash).slice(1); // slice() for remove first '#'

    // When blank hash, close process then no print
    if(!spot_name) {
      document.getElementById('spot-is-detail-view').checked = false;
      return;
    }

    // When invalid spot name
    if(!spots[spot_name]) {
      document.getElementById('spot-detail-content').innerHTML = `<h2>不明なスポット名</h2><p>スポット '${spot_name}' は存在しません。URL が破損しているか、入力を間違っていると思われます。</p>`;
      document.getElementById('spot-is-detail-view').checked = true;
      return;
    }

    const spot_detail_elements = create_spot_detail_of(spots[spot_name].detail_data);
    document.getElementById('spot-detail-content').replaceChildren(...spot_detail_elements);

    document.getElementById('spot-is-detail-view').checked = true;
  });


  // Dispatch detail print when load with hash existing URL
  if(location.hash)
    window.dispatchEvent(new HashChangeEvent('hashchange', { newURL: location.href }));


  // Detail view closing
  map_main.on('click', () => {
    document.getElementById('spot-is-detail-view').checked = false;
    history.pushState(null, '', location.pathname); // Remove URL '#...'
  });
  document.querySelector('#spot-detail > button').addEventListener('click', () => {
    document.getElementById('spot-is-detail-view').checked = false;
    history.pushState(null, '', location.pathname); // Remove URL '#...'
  });
});
