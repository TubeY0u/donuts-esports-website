// Rangliste vom CS2-Server. Klappt der Abruf nicht, bleibt der Abschnitt ausgeblendet.
(async () => {
  const section = document.getElementById('cs2-rangliste');
  if (!section) return;
  let data;
  try {
    const res = await fetch('https://donuts-clutch.lukasstaudinger.workers.dev/cs2');
    if (!res.ok) return;
    data = await res.json();
  } catch { return; }
  if (!Array.isArray(data.list)) return;

  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    e.textContent = text; // Steam-Namen nie als HTML einsetzen
    if (cls) e.className = cls;
    return e;
  };
  const box = document.getElementById('cs2Table');
  if (data.list.length) {
    const cols = [['#', 'standings-pos'], ['Spieler', 'standings-team-name cs2-name'], ['Kills', ''], ['Tode', 'cs2-extra'], ['Duell-Siege', 'cs2-extra'], ['Punkte', 'standings-pts']];
    const table = document.createElement('table');
    table.className = 'standings-table cs2-table';
    const head = table.createTHead().insertRow();
    cols.forEach(([title, cls]) => { const th = el('th', title, cls.includes('cs2-extra') ? 'cs2-extra' : ''); th.scope = 'col'; head.append(th); });
    const body = table.createTBody();
    data.list.forEach((p, i) => {
      const row = body.insertRow();
      [i + 1, p.name, p.kills, p.deaths, p.duels, p.points].forEach((v, c) => {
        const td = el('td', v, cols[c][1]);
        if (c === 1) td.title = v;
        row.append(td);
      });
    });
    box.replaceChildren(table);
  } else {
    box.replaceChildren(el('p', 'Noch hat niemand Punkte. Platz 1 ist frei!'));
  }
  if (data.updatedAt) {
    document.getElementById('cs2Stand').textContent =
      'Stand: ' + new Date(data.updatedAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' }) + ' Uhr';
  }
  section.hidden = false;
})();
