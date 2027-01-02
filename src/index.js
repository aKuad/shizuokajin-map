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
   * @type {Object<string, HTMLAnchorElement>}
   */
  const spots = {};

  /**
   * @type {HTMLAnchorElement[]}
   */
  const spots_array = [];

  function register_as_spots(spots_data, category) {
    spots_data.forEach(spot_data => {
      const spot_list_item = create_spot_list_item_of(spot_data, category);
      document.getElementById('spot-list').appendChild(spot_list_item);

      const marker_icon = new DefaultIcon();
      marker_icon.options.className = `map-marker-${category}`;
      const marker = new Marker(spot_data.coordinates, { icon: marker_icon });
      marker.on('click', () => spot_list_item.click());
      marker.addTo(map_main);
      spot_list_item.marker = marker;

      spot_list_item.spot_data = spot_data;

      spots[spot_data.name] = spot_list_item;
      spots_array.push(spot_list_item);
    });
  }

  const data_fetch_promises = [
    fetch('/data/eat.json'       ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'eat')),
    fetch('/data/experience.json').then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'experience')),
    fetch('/data/view.json'      ).then(res => res.json()).then(spots_raw => register_as_spots(spots_raw, 'view'))
  ];


  // Spot list sorting
  let is_near_sort = false;
  document.getElementById('list-sort-by').addEventListener('change', e => {
    const ja_comparator = Intl.Collator('ja', { numeric: true }).compare;
    is_near_sort = false;

    switch(e.target.value) {
      case 'spot-name':
        spots_array.sort((a, b) => ja_comparator(a.spot_data.name_read, b.spot_data.name_read));
        break;

      case 'address':
        spots_array.sort((a, b) => ja_comparator(a.spot_data.address_read, b.spot_data.address_read));
        break;

      case 'theme-date':
        spots_array.sort((a, b) => {
          // When same theme_date, fallback to spot name sort
          return ja_comparator(a.spot_data.theme_date, b.spot_data.theme_date) * -1 ||  // -1 for newer first order
                 ja_comparator(a.spot_data.name_read , b.spot_data.name_read);
        });
        break;

      case 'near-from-here':
        is_near_sort = true;
        navigator.geolocation.watchPosition((position) => {
          const METERS_PER_LAT = 111000;  // at around 35deg north (Shizuoka pref., Japan)
          const METERS_PER_LON = 91000;   //
          spots_array.forEach(spot => {
            const d_lat = (position.coords.latitude  - spot.spot_data.coordinates[0]) * METERS_PER_LAT;
            const d_lon = (position.coords.longitude - spot.spot_data.coordinates[1]) * METERS_PER_LON;
            spot.spot_data.distance = Math.sqrt(d_lat * d_lat + d_lon * d_lon);
          });
          if(is_near_sort) {
            spots_array.sort((a, b) => a.spot_data.distance - b.spot_data.distance);
            document.getElementById('spot-list').replaceChildren(...spots_array);
          }
        }, () => {
          document.getElementById('geo-position-fail-mes').classList.add('geo-position-fail-mes-view');
          setTimeout(() => {
            document.getElementById('geo-position-fail-mes').classList.remove('geo-position-fail-mes-view');
          }, 2500); // Animation duration 2.4s, add 0.1s for margin
        });
        break;

      default:
        break;
    }

    document.getElementById('spot-list').replaceChildren(...spots_array);
  });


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

    const spot_detail_elements = create_spot_detail_of(spots[spot_name].spot_data);
    document.getElementById('spot-detail-content').replaceChildren(...spot_detail_elements);

    document.getElementById('spot-is-detail-view').checked = true;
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


  // Virtual event dispatching for page init completion
  Promise.all(data_fetch_promises).then(() => {
    // Sort spot items
    document.getElementById('list-sort-by').dispatchEvent(new Event('change'));

    // Detail print when load with hash existing URL
    if(location.hash)
      window.dispatchEvent(new HashChangeEvent('hashchange', { newURL: location.href }));
  });
});
