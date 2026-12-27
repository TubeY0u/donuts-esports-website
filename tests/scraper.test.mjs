import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDACHCSMatches, newestGroupFirst, isLeagueFinished, keepOld } from '../scraper.js';

// Echte Zeilen von dachcs.de (Saison 6): "Spk" statt "Spielklasse", teils mit "· Phase 2"
const html = `<div>18.10.2026 18.10. 20:00 CHRONgg Oblivion - BO3 Spk 4 Gruppe F - DIEDONUTS Details
27.09.2026 27.09. 22:46 BASILEA BALLERS Main 1 BO3 Spk 4 Gruppe F 2 DIEDONUTS Details
25.10.2026 25.10. 16:00 DIEDONUTS NXT - BO3 Spk 8 · Phase 2 Gruppe B - Pros auf Wish Details</div>`;

test('DACH CS Saison-6-Zeilen mit "Spk" werden erkannt', () => {
  const main = parseDACHCSMatches(html, 'DIEDONUTS', { saison: 'DACH CS Masters Saison 6', spielklasse: 'Spielklasse 4', gruppe: 'Gruppe F', url: 'u' });
  assert.equal(main.upcoming.length, 1);
  assert.equal(main.upcoming[0].team1, 'CHRONgg Oblivion');
  assert.deepEqual(main.recent.map(r => [r.opponent, r.score, r.result]), [['BASILEA BALLERS Main', '2:1', 'win']]);
  const nxt = parseDACHCSMatches(html, 'DIEDONUTS NXT', { saison: 'DACH CS Masters Saison 6', spielklasse: 'Spielklasse 8', gruppe: 'Gruppe B', url: 'u' });
  assert.equal(nxt.upcoming.length, 1);
  assert.equal(nxt.upcoming[0].team2, 'Pros auf Wish');
});

test('eine Zeile pro Match: lange Listen werden nicht zusammengezogen', () => {
  const page = `18.10.2026 18.10. 20:00 Babbler Marines - LIVE Spk 8 · Phase 2 Gruppe A - Face2Face eSports Details 21.10.2026 21.10. 19:00 DIEDONUTS DNS - BO3 Spk 8 · Phase 2 Gruppe A - EWÖ E-Sports Details Letzten 5 Spiele Alle Anzeigen 13.10.2026 13.10. 21:15 Rollator-racoondogs 2 BO3 Spk 8 · Phase 2 Gruppe A 0 DIEDONUTS DNS Details`;
  const dns = parseDACHCSMatches(page, 'DIEDONUTS DNS', { saison: 'S6', spielklasse: 'Spielklasse 8', gruppe: 'Gruppe A', url: 'u' });
  assert.deepEqual(dns.upcoming.map(u => u.team2), ['EWÖ E-Sports']);
  assert.deepEqual(dns.recent.map(r => [r.opponent, r.score, r.result]), [['Rollator-racoondogs', '0:2', 'loss']]);
});

test('Entry-Zeilen mit "Cycle 6 · Phase 1" werden erkannt, die neueste Gruppe gewinnt', () => {
  const c6 = { saison: 'Entry 2026', spielklasse: 'Cycle 6', gruppe: 'Gruppe A', url: 'u', groupId: 384 };
  const c3 = { saison: 'Entry 2026', spielklasse: 'Cycle 3', gruppe: 'Gruppe B', url: 'u', groupId: 280 };
  c6.parsed = parseDACHCSMatches('23.12.2026 23.12. 21:53 TOBANGANÖ 2 BO3 Cycle 6 · Phase 1 Gruppe A 1 DIEDONUTS Details 17.12.2026 17.12. 22:01 DIEDONUTS 1 BO3 Cycle 6 · Phase 1 Gruppe A 2 -30 +Info Details', 'DIEDONUTS', c6);
  c3.parsed = parseDACHCSMatches('19.07.2026 19.07. 21:00 DIEDONUTS 2 BO3 Cycle 3 Gruppe B 0 Scavenger Details', 'DIEDONUTS', c3);
  assert.deepEqual(c6.parsed.recent.map(r => [r.opponent, r.score]), [['TOBANGANÖ', '1:2'], ['-30 +Info', '1:2']]);
  assert.equal(c3.parsed.recent.length, 1);
  assert.equal(newestGroupFirst([c3, c6])[0].groupId, 384);
});

test('Saisonende: alle Spiele gespielt oder drei Wochen Ruhe, aber nie mit angesetztem Spiel', () => {
  const table = played => ['A', 'B', 'C', 'DIEDONUTS'].map(team => ({ team, played }));
  const f = (played, upcoming, lastDate) => isLeagueFinished({ standings: table(played), teamName: 'DIEDONUTS', upcoming, lastDate, now: new Date('2026-12-27') });
  assert.equal(f(3, [], '2026-12-23'), true);
  assert.equal(f(2, [], '2026-12-23'), false);
  assert.equal(f(2, [], '2026-11-01'), true);
  assert.equal(f(3, [{}], '2026-12-23'), false);
});

test('alte Liga-Ergebnisse bleiben erhalten, ohne Duplikate', () => {
  const a = { matchId: 'a', date: '2026-12-20' }, b = { matchId: 'b', date: '2026-12-01' };
  assert.deepEqual(keepOld([a], [a, b], m => m.matchId, 5).map(m => m.matchId), ['a', 'b']);
  assert.equal(keepOld([a], [b], m => m.matchId, 1).length, 1);
});
