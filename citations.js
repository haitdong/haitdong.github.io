(() => {
  const seed = JSON.parse(document.getElementById('citation-snapshot').textContent);
  const cards = [...document.querySelectorAll('.paper[data-doi]')];
  const dois = cards.map(card => card.dataset.doi);
  const wanted = new Set(dois);
  const key = 'hai-dong:openalex:v1:' + [...dois].sort().join('|');
  const day = 86_400_000;
  const button = document.getElementById('cite-refresh');
  const status = document.getElementById('cite-status');
  const number = new Intl.NumberFormat('en-US');
  const shortDate = new Intl.DateTimeFormat('en-US', {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const isCount = n => Number.isSafeInteger(n) && n >= 0;
  const hasYear = year => /^\d{4}$/.test(String(year)) && +year >= 1900 && +year <= 2200;
  const valid = snapshot => {
    if (!snapshot || snapshot.source !== 'OpenAlex' || !Number.isFinite(Date.parse(snapshot.checked))
        || Date.parse(snapshot.checked) > Date.now() + 300_000 || !Array.isArray(snapshot.works)
        || snapshot.works.length !== wanted.size) return false;
    const seen = new Set(), ids = new Set();
    for (const work of snapshot.works) {
      if (!work || !wanted.has(work.doi) || seen.has(work.doi) || !/^W[1-9]\d*$/.test(work.id)
          || ids.has(work.id) || !isCount(work.count) || !work.years || typeof work.years !== 'object'
          || Array.isArray(work.years) || !Object.entries(work.years).every(([y,n]) => hasYear(y) && isCount(n))) return false;
      seen.add(work.doi); ids.add(work.id);
    }
    return true;
  };
  const parseWork = item => {
    if (typeof item.doi !== 'string' || typeof item.id !== 'string' || !Array.isArray(item.counts_by_year)) throw Error('Invalid work');
    const years = {};
    for (const entry of item.counts_by_year) {
      if (!Number.isInteger(entry.year) || !hasYear(entry.year) || !isCount(entry.cited_by_count) || Object.hasOwn(years,entry.year)) throw Error('Invalid year');
      years[entry.year] = entry.cited_by_count;
    }
    return {doi:item.doi.toLowerCase().replace(/^https:\/\/doi\.org\//,''),id:item.id.replace(/^https:\/\/openalex\.org\//,''),count:item.cited_by_count,years};
  };
  function apply(snapshot) {
    const byDoi = new Map(snapshot.works.map(w => [w.doi,w]));
    const counts = snapshot.works.map(w => w.count).sort((a,b) => b-a);
    const h = counts.filter((n,i) => n >= i+1).length;
    document.getElementById('cite-total').textContent = number.format(counts.reduce((a,b) => a+b,0));
    document.getElementById('cite-h').textContent = document.getElementById('cite-h-note').textContent = h;
    for (const card of cards) {
      const work = byDoi.get(card.dataset.doi), link = card.querySelector('.cited-by');
      card.dataset.cited = work.count;
      link.textContent = 'Cited by ' + number.format(work.count);
      link.href = 'https://openalex.org/works?filter=cites%3A' + work.id;
      link.setAttribute('aria-label',link.textContent + ' – citing works for ' + card.querySelector('h3').textContent + ' on OpenAlex');
    }
    const end = new Date(snapshot.checked), last = end.getUTCFullYear();
    const annual = Array.from({length:5},(_,i) => {
      const y = last-4+i;
      return [y,snapshot.works.reduce((sum,w) => sum+(w.years[y] ?? 0),0)];
    });
    const peak = Math.max(1,...annual.map(row => row[1]));
    document.querySelectorAll('#cite-years li').forEach((li,i) => {
      const [y,n] = annual[i];
      li.querySelector('.year-name').textContent = y + (y === last ? ' YTD' : '');
      li.querySelector('b').textContent = number.format(n);
      li.querySelector('i').style.width = (100*n/peak) + '%';
    });
    const time = document.getElementById('cite-checked');
    time.dateTime = snapshot.checked;
    time.textContent = shortDate.format(end);
    document.dispatchEvent(new Event('citation-counts-updated'));
  }

  let current = seed, pending = false;
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (valid(stored) && Date.parse(stored.checked) > Date.parse(seed.checked)) {
      current = stored;
      apply(current);
    }
  } catch { /* The published counts also work with storage disabled. */ }

  async function refresh() {
    if (pending) return;
    pending = true; button.disabled = true;
    status.textContent = 'Checking OpenAlex…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),14000);
    try {
      const url = new URL('https://api.openalex.org/works');
      url.searchParams.set('filter','doi:' + dois.map(d => 'https://doi.org/'+d).join('|'));
      url.searchParams.set('per_page',String(dois.length));
      url.searchParams.set('select','id,doi,cited_by_count,counts_by_year');
      const response = await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if (!response.ok) throw Error('OpenAlex unavailable');
      const payload = await response.json();
      const next = {source:'OpenAlex',checked:new Date().toISOString(),works:payload.results.map(parseWork)};
      if (!valid(next)) throw Error('Incomplete results');
      apply(next);
      current = next;
      try { localStorage.setItem(key,JSON.stringify(next)); } catch { /* Updating does not require storage. */ }
      status.textContent = 'Counts verified for all ' + wanted.size + ' papers.';
    } catch {
      status.textContent = 'Couldn’t verify all counts. Showing the last complete update.';
    } finally {
      clearTimeout(timer); pending = false; button.disabled = false;
    }
  }
  button.hidden = false;
  button.addEventListener('click',refresh);
  if (Date.now()-Date.parse(current.checked) >= day) refresh();
})();
