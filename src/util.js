/**
 * Assist functions of `index.js`
 *
 * @module
 */


/**
 * Create a HTML element of spot item of list
 *
 * This element is considered to append to `#spot-list`
 *
 * @param {Object} spot_data Spot data from JSON to make an item
 * @param {'eat' | 'experience' | 'view'} category Category of the spot to create
 * @returns {HTMLAnchorElement} Generated HTML element
 */
export function create_spot_list_item_of(spot_data, category) {
  const thumbnail = spot_data.images.length ? `./gallery/${spot_data.images[0]}` : "./icons/no-image.svg";
  const str_to_elem_converter = document.createElement('div');
  str_to_elem_converter.innerHTML =
    `<a href="#${spot_data.name}" class="spot-item-category-${category}"><article>` +
    `<img src="${thumbnail}">` +
    `<h2>${spot_data.name}</h2>` +
    `<p>${spot_data.theme} - ${spot_data.address}</p>` +
    `</article></a>`;
  return str_to_elem_converter.firstElementChild;
}


/**
 * Create HTML elements of spot detail
 *
 * These elements are considered to append to `#spot-detail-content`
 *
 * @param {Object} spot_data Spot data from JSON to make an item
 * @returns {HTMLCollection} HTML elements
 */
export function create_spot_detail_of(spot_data) {
  const desc_html   = spot_data.desc.split('\n').map(line => `<p>${line}</p>`).join('');
  const image_html  = spot_data.images.map(image_url => `<a target="_blank" href="./gallery/${image_url}"><img src="./gallery/${image_url}"></a>`)
  const images_html = spot_data.images ? `<div id="spot-detail-images">${image_html.join('')}</div>` : '';

  const city_length  = spot_data.address.search(/[0-9]/);
  const city         = spot_data.address.slice(0, city_length);
  const land_number  = spot_data.address.slice(city_length);
  const address_html = `<ruby>${city}<rp>(</rp><rt>${spot_data.address_read}</rt><rp>)</rp></ruby>${land_number}`

  const str_to_elem_converter = document.createElement('div');
  str_to_elem_converter.innerHTML =
    `<h2>${spot_data.name}</h2>` +
    `<p>${spot_data.theme} - ${spot_data.theme_date}放送</p>${images_html}` +
    `<h3>特徴</h3>${desc_html}<p>情報提供 - ${spot_data.author}</p>` +
    `<h3>経路</h3><p>${spot_data.kind} - ${address_html}</p>` +
    `<p><a target="_blank" href="${spot_data.google_maps_url}">Google マップで開く</a></p><p><a target="_blank" href="${spot_data.apple_maps_url}">Apple マップで開く</a></p>`;

  return str_to_elem_converter.children;
}


/**
 * Get geological coordinate from device
 *
 * @async
 * @returns {Promise<number[]>} Received coordinates from device
 */
export function get_geo_coordinates() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(pos => {
      resolve([pos.coords.latitude, pos.coords.longitude]);
    }, error => {
      reject(error.message);
    });
  });
}
