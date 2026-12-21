// Live Crates leaderboards and parties on noknow.app. Data comes from /api/site (a Pages function in front of the
// NoKnow server's public /site route). Everything from the server goes in with textContent, never as HTML.
const STORE = 'https://apps.apple.com/us/app/id6845376481'
const ART = /^https:\/\/([a-z0-9-]+\.)*(mzstatic\.com|modal\.run)\//  // cover hosts the page's CSP allows; anything else gets the plain tile
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e }
const usd = c => '$' + (c / 100).toFixed(2)
const when = t => new Date(t * 1000).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const day = t => new Date(t * 1000).toLocaleString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()
const left = t => { const s = t - Date.now() / 1000, d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600); return s <= 0 ? 'ended' : d ? `${d} day${d > 1 ? 's' : ''} left` : h ? `${h} hour${h > 1 ? 's' : ''} left` : 'ending soon' }

function board(b) {
  const card = el('article', 'card board')
  const top = el('div', 'board-top'); top.append(el('span', 'badge', b.campus.slice(0, 4)))
  const txt = el('div'); const meta = el('small')
  meta.append(el('i', 'dot' + (b.live && !b.closed ? '' : ' off')), b.live ? `${b.campus} · ${b.closed ? 'Voting closed' : left(b.contest.endsAt)}` : `${b.campus} · starts ${when(b.contest.startsAt)}`)
  txt.append(meta, el('strong', '', b.contest.name)); top.append(txt); card.append(top)
  if (!b.live) card.append(el('p', 'note-dark', 'Voting opens when the contest starts. Make your crate in the app.'))
  else if (b.closed) card.append(el('p', 'note-dark', 'Voting has closed. The winners are revealed at the event.'))
  else if (!b.crates.length) card.append(el('p', 'note-dark', 'No crates on the board yet. Be the first: make one in the app.'))
  else {
    const ol = el('ol', 'rows')
    for (const r of b.crates) {
      const li = el('li'); li.append(el('span', 'rank', String(r.rank)))
      const img = el('img', 'art'); img.alt = ''; img.width = 44; img.height = 44; img.loading = 'lazy'
      if (typeof r.art === 'string' && ART.test(r.art)) img.src = r.art; else img.removeAttribute('src')
      const t = el('span', 't'); t.append(el('strong', '', r.name), el('span', '', `@${r.user} · ${r.songs} songs`))
      li.append(img, t); ol.append(li)
    }
    card.append(ol)
  }
  return card
}

function party(p) {
  const card = el('article', 'card party')
  const top = el('div', 'party-top'); top.append(el('span', 'badge', day(p.startsAt)))
  const t = el('div'); t.append(el('small', '', [p.host, p.venue].filter(Boolean).join(' · ')), el('strong', '', p.name), el('small', '', when(p.startsAt)))
  top.append(t); card.append(top)
  const ul = el('ul', 'waves')
  p.waves.forEach((w, i) => {
    const st = p.onSale === null || i < p.onSale ? 'out' : i === p.onSale ? 'now' : 'next'
    const li = el('li', st); const a = el('span')
    const price = el('span', 'w-price', usd(w.total)); price.append(el('small', '', `incl. ${usd(w.fee)} fees`))
    a.append(el('span', 'w-name', w.name), document.createElement('br'), price)
    li.append(a, el('span', 'w-state', st === 'out' ? 'Sold out' : st === 'now' ? 'On sale' : 'Next')); ul.append(li)
  })
  card.append(ul)
  if (p.onSale === null) { card.append(el('p', 'note-dark', 'Sold out')); return card }
  const go = el('a', 'cta', 'Get tickets in NoKnow'); go.href = STORE
  card.append(go, el('p', 'fine', 'Already have NoKnow? Open the app: Feed, Crates, Parties.'))
  return card
}

async function load() {
  const boards = document.getElementById('boards'), parties = document.getElementById('parties-list')
  try {
    // /api/site on Cloudflare; the GitHub Pages copy (until the DNS switch) has no functions, so it asks the server's public route
    let r = await fetch('/api/site', { headers: { accept: 'application/json' } }).catch(() => null)
    if (!r || !r.ok || !(r.headers.get('content-type') || '').includes('json')) r = await fetch('https://brandonguntupalli--noknow-id.us-east.modal.run/site')
    if (!r.ok) throw new Error(String(r.status))
    const d = await r.json()
    boards.replaceChildren(...(d.boards || []).map(board))
    if (!d.boards?.length) boards.replaceChildren(el('p', 'note-dark card', 'No contest is running right now. The next one is announced in the app and on @noknow.app.'))
    parties.replaceChildren(...(d.parties || []).map(party))
    if (!d.parties?.length) parties.replaceChildren(el('p', 'note-dark card', 'No parties on sale right now. Follow @noknow.app to hear about the next one.'))
  } catch {
    boards.replaceChildren(el('p', 'note-dark card', 'The leaderboards are in the app. Couldn’t load them here right now.'))
    parties.replaceChildren(el('p', 'note-dark card', 'Parties are in the app. Couldn’t load them here right now.'))
  }
}
load(); setInterval(() => { if (document.visibilityState === 'visible') load() }, 60000)
