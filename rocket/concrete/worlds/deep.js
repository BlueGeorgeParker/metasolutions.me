(function () {
  if (!globalThis.DEEP || typeof CITYKIT === 'undefined' || /[?&]deep=0/.test(location.search)) return; let rs = 5; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }, M = CITYKIT.M;
  WORLD.add({ name: 'deep', from: 0, to: TRACK.LEN - 1, show: 1e9, build(kit) { const C = COLOSSUS({ M, rnd, reseed: n => { rs = n; } }); DEEP.list.forEach((g, i) => { rs = (i * 7919 + 13) >>> 0; rnd(); rnd(); (g.k === 'Y' ? C.street : C.colossus)(g, C.place(g), 0); M.mesh(kit, 'colossus ' + i).frustumCulled = true; }); C.around(kit, DEEP); kit.group && kit.group.traverse(m => { if (/^city round/.test(m.name)) m.frustumCulled = true; }); } });
})();
