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
  document.getElementById('list-sort-by').addEventListener('change', async e => {
    const ja_comparator = Intl.Collator('ja', { numeric: true }).compare;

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
        // Under construction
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


  // Selected spot focus
  window.addEventListener('hashchange', e => {
    if(!e.newURL) return;

    const spot_name_new = decodeURI(new URL(e.newURL).hash).slice(1);
    if(!spot_name_new) return;

    // Marker color set to red
    const marker_icon_new = spots[spot_name_new].marker.getIcon();
    marker_icon_new.options.className += '-current';
    spots[spot_name_new].marker.setIcon(marker_icon_new);

    // Map view move to selected spot
    document.getElementById('spot-is-detail-view').checked = true;
    const spot_coordinates = spots[spot_name_new].spot_data.coordinates;
    if(window.innerWidth < 768) {
      // For mobile view
      const offset_y_px  = map_main.getSize().y / 1.618 / 2; // (y / 1.618) ... control panel height
      const focus_point  = map_main.project(spot_coordinates).add([0, offset_y_px]);
      const focus_latlng = map_main.unproject(focus_point);
      map_main.panTo(focus_latlng);
    } else {
      // For PC view
      const offset_x_px  = 480 / 2;  // 480px = 30rem ... control panel width
      const focus_point  = map_main.project(spot_coordinates).add([-offset_x_px, 0]);
      const focus_latlng = map_main.unproject(focus_point);
      map_main.panTo(focus_latlng);
    }
  });


  // Focusing marker reset
  window.addEventListener('hashchange', e => {
    if(!e.oldURL) return;

    const spot_name_old = decodeURI(new URL(e.oldURL).hash).slice(1); // slice() for remove first '#'
    if(!spot_name_old) return;

    const marker_icon_old = spots[spot_name_old].marker.getIcon();
    marker_icon_old.options.className = marker_icon_old.options.className.replace(/-current$/, '');
    spots[spot_name_old].marker.setIcon(marker_icon_old);
  });


  // Detail view closing
  map_main.on('click', () => {
    window.dispatchEvent(new HashChangeEvent('hashchange', {
      oldURL: location.href,
      newURL: location.href.replace(/#.*$/, '')
    }));
    history.pushState(null, '', location.pathname); // Remove URL '#...'
  });
  document.querySelector('#spot-detail > button').addEventListener('click', () => {
    window.dispatchEvent(new HashChangeEvent('hashchange', {
      oldURL: location.href,
      newURL: location.href.replace(/#.*$/, '')
    }));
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
