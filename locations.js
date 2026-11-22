(() => {
  'use strict';
  const COUNTIES = [
    ['Orange County', 'orange'],
    ['Los Angeles County', 'los-angeles'],
    ['San Diego County', 'san-diego'],
    ['Riverside County', 'riverside']
  ];
  const courts = Array.isArray(window.VBC_COURTS) ? window.VBC_COURTS : [];
  const searchInput = document.getElementById('court-search');
  const countyFilter = document.getElementById('county-filter');
  const surfaceFilter = document.getElementById('surface-filter');
  const clearFilters = document.getElementById('clear-filters');
  const status = document.getElementById('results-status');
  const dialog = document.getElementById('photo-dialog');
  const expanded = document.getElementById('photo-expanded');
  const photoCaption = document.getElementById('photo-caption');
  const headerMenu = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');

  if (headerMenu && nav) {
    headerMenu.addEventListener('click', () => {
      const open = headerMenu.getAttribute('aria-expanded') === 'true';
      headerMenu.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      headerMenu.setAttribute('aria-expanded', 'false');
      nav.classList.remove('open');
    }));
  }

  const norm = x => String(x ?? '').normalize('NFKD').toLocaleLowerCase().trim();
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function addMeta(parent, label, value) {
    const item = el('div', 'meta-item');
    item.append(el('dt', '', label), el('dd', '', value));
    parent.append(item);
  }

  function mapSearchText(court) {
    // Venue name helps the maps provider disambiguate intersection-only entries.
    return [court.name, court.address, court.city, court.state, 'USA'].filter(Boolean).join(', ');
  }
  function directionsUrl(court) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(mapSearchText(court));
  }
  function mapEmbedUrl(court) {
    return 'https://maps.google.com/maps?q=' + encodeURIComponent(mapSearchText(court)) + '&z=15&output=embed';
  }

  function openPhoto(photo) {
    if (!dialog?.showModal) return;
    expanded.src = photo.src;
    expanded.alt = photo.alt || 'Bocce court photo';
    photoCaption.textContent = photo.credit ? `${expanded.alt} · Photo: ${photo.credit}` : expanded.alt;
    dialog.showModal();
  }
  document.getElementById('close-photo')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  function buildGallery(court) {
    const box = el('div', 'listing-gallery');
    const photos = Array.isArray(court.photos) ? court.photos.filter(p => p?.src && p.alt) : [];
    if (!photos.length) {
      box.classList.add('photo-pending');
      const graphic = el('div', 'pending-photo-graphic');
      graphic.setAttribute('aria-hidden', 'true');
      graphic.append(el('span', 'pallino'), el('span', 'bocce-a'), el('span', 'bocce-b'));
      box.append(graphic, el('span', 'pending-caption', 'COURT PHOTOGRAPHS COMING SOON'));
      return box;
    }
    const gallery = el('div', 'gallery-grid count-' + Math.min(photos.length, 4));
    for (const [index, photo] of photos.slice(0, 4).entries()) {
      const btn = el('button', 'photo-tile' + (index === 0 ? ' feature-photo' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-label', 'View photo: ' + photo.alt);
      const img = document.createElement('img');
      img.src = photo.src;
      img.alt = photo.alt;
      img.loading = 'lazy';
      img.onerror = () => { img.closest('.photo-tile')?.classList.add('photo-error'); };
      btn.append(img);
      btn.addEventListener('click', () => openPhoto(photo));
      gallery.append(btn);
    }
    box.append(gallery);
    return box;
  }

  function buildListing(court) {
    const article = el('article', 'court-card');
    article.id = 'court-' + court.id;
    article.append(buildGallery(court));
    const body = el('div', 'court-card-body');
    const titleRow = el('div', 'card-heading');
    const titlePart = el('div');
    titlePart.append(el('span', 'card-eyebrow', court.county + ' · ' + court.city), el('h4', '', court.name));
    titleRow.append(titlePart);
    if (court.courtCount !== '' && court.courtCount !== null && court.courtCount !== undefined) {
      const countBadge = el('span', 'court-badge');
      countBadge.append(el('strong', '', String(court.courtCount)), el('span', '', Number(court.courtCount) === 1 ? 'COURT' : 'COURTS'));
      titleRow.append(countBadge);
    }
    body.append(titleRow);
    const details = el('dl', 'court-meta');
    addMeta(details, 'Location', [court.city, court.county].filter(Boolean).join(' · '));
    const addrItem = el('div', 'meta-item address-meta');
    addrItem.append(el('dt', '', 'Address'));
    const addrValue = el('dd');
    const addrLink = el('a', 'address-link', [court.address, court.city, court.state, court.postalCode].filter(Boolean).join(', '));
    addrLink.href = directionsUrl(court);
    addrLink.target = '_blank';
    addrLink.rel = 'noopener noreferrer';
    addrLink.setAttribute('aria-label', 'Open directions for ' + court.name + ' in Google Maps');
    addrValue.append(addrLink);
    addrItem.append(addrValue);
    details.append(addrItem);
    addMeta(details, 'Court type', court.type || 'Details being verified');
    addMeta(details, 'Playing surface', court.surface || 'Awaiting verification');
    addMeta(details, 'Number of courts', court.courtCount == null ? 'Awaiting verification' : String(court.courtCount));
    if (court.dimensions) addMeta(details, 'Court dimensions', court.dimensions);
    if (court.club) addMeta(details, 'Associated club (source)', court.club);
    if (court.practice) addMeta(details, 'Listed practice times', court.practice);
    if (court.parkHours) addMeta(details, 'Listed park hours', court.parkHours);
    if (court.access) addMeta(details, 'Access', court.access);
    body.append(details);
    if (court.note) body.append(el('p', 'court-note', court.note));
    if (court.addressNote) body.append(el('p', 'court-review-note', 'Address needs review: ' + court.addressNote));
    const actions = el('div', 'card-actions');
    const directions = el('a', 'button dark-button', 'Get directions ↗');
    directions.href = directionsUrl(court);
    directions.target = '_blank';
    directions.rel = 'noopener noreferrer';
    actions.append(directions);
    if (court.documentPages) actions.append(el('span', 'source-pages', 'Source document pages ' + court.documentPages));
    if (court.sourceUrl) {
      const source = el('a', 'source-link', 'Official location information ↗');
      source.href = court.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      actions.append(source);
    }
    body.append(actions);
    article.append(body);
    const map = el('div', 'listing-map');
    const mapTitle = el('div', 'map-title');
    mapTitle.append(el('strong', '', 'Location map'), el('span', '', 'Pin at mapped address · not necessarily the court entrance'));
    const frame = document.createElement('iframe');
    frame.title = 'Location map for ' + court.name;
    frame.loading = 'lazy';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = mapEmbedUrl(court);
    frame.setAttribute('allowfullscreen', '');
    const fallback = el('a', 'map-fallback', 'Open location in Google Maps ↗');
    fallback.href = directionsUrl(court);
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    map.append(mapTitle, frame, fallback);
    article.append(map);
    return article;
  }

  function emptyMessage(filtered) {
    const box = el('div', 'empty-state');
    const symbol = el('div', 'empty-icon', '↗');
    symbol.setAttribute('aria-hidden', 'true');
    box.append(symbol, el('strong', '', filtered ? 'No listings match your filters.' : 'Location details are being gathered.'));
    box.append(el('p', '', filtered ? 'Try a different city, address or surface.' : 'We are preparing court locations and photographs for this county. This does not mean there are no bocce courts here.'));
    return box;
  }

  function render() {
    const term = norm(searchInput.value);
    const county = countyFilter.value;
    const surface = surfaceFilter.value;
    const filtered = !!term || county !== 'all' || surface !== 'all';
    let total = 0;
    for (const [countyName, slug] of COUNTIES) {
      const group = document.getElementById(slug + '-county');
      const list = group.querySelector('[data-county-list]');
      const count = group.querySelector('[data-county-count]');
      const allInCounty = courts.filter(c => c.county === countyName);
      const results = allInCounty.filter(c => (county === 'all' || c.county === county) && (surface === 'all' || c.surface === surface) && (!term || norm([c.name, c.county, c.city, c.address, c.postalCode, c.type, c.surface, c.club, c.note].join(' ')).includes(term)));
      group.hidden = county !== 'all' && county !== countyName;
      list.replaceChildren();
      for (const court of results) list.append(buildListing(court));
      if (!results.length && !group.hidden) list.append(emptyMessage(filtered && allInCounty.length > 0));
      count.textContent = results.length ? `${results.length} ${results.length === 1 ? 'location' : 'locations'}` : allInCounty.length ? 'No matching locations' : 'Locations being collected';
      const tileCount = document.getElementById('count-' + slug);
      tileCount.textContent = allInCounty.length ? `${allInCounty.length} ${allInCounty.length === 1 ? 'location listed' : 'locations listed'}` : 'Gathering locations';
      total += results.length;
    }
    const note = filtered ? ' matching your search' : ' currently listed';
    status.textContent = `${total} ${total === 1 ? 'location' : 'locations'}${note}. Directory coverage is growing.`;
    clearFilters.hidden = !filtered;
  }

  const surfaces = [...new Set(courts.map(c => c.surface).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  for (const surface of surfaces) {
    const opt = document.createElement('option');
    opt.value = surface;
    opt.textContent = surface;
    surfaceFilter.append(opt);
  }
  searchInput.addEventListener('input', render);
  countyFilter.addEventListener('change', render);
  surfaceFilter.addEventListener('change', render);
  clearFilters.addEventListener('click', () => { searchInput.value = ''; countyFilter.value = 'all'; surfaceFilter.value = 'all'; render(); searchInput.focus(); });
  document.querySelectorAll('.county-tiles a').forEach(link => link.addEventListener('click', () => {
    // County tiles are navigational shortcuts, not filters; show all sections.
    if (countyFilter.value !== 'all' || searchInput.value || surfaceFilter.value !== 'all') { countyFilter.value = 'all'; searchInput.value = ''; surfaceFilter.value = 'all'; render(); }
  }));
  render();
})();