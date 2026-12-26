// Haalt de vier decors uit het spel als effen kleurvlakken, ook links en rechts van het gewone beeld, zodat achtergrond.py ze
// kan overschilderen. Gebruik: node decor.cjs app.html uitmap x0 y0 x1 y1 schaal   (maten in beeldpunten van 1366 op 768)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [app, uit, ...g] = process.argv.slice(2); const [x0, y0, x1, y1, sc] = g.map(Number); fs.mkdirSync(uit, { recursive: true });
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1366, height: 768 } }); p.setDefaultTimeout(20000);
  await p.goto(`file://${path.resolve(app)}?bord=1`); await p.waitForFunction(() => window.academie); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Alleen spelen' }).click(); await p.getByRole('button', { name: 'Start' }).click(); await p.waitForTimeout(500);
  for (let r = 0; r < 4; r++) {
    const url = await p.evaluate(async ([r, x0, y0, x1, y1, sc]) => {
      const w = window.academie.wereld; w.loopt = false; await w.sfeer(r, false); const flats = w.decor.flats; const S = w.scene.constructor; const s = new S(); const B = w.decor.luchtVlak.material.constructor; const mat = new B({ vertexColors: true, toneMapped: false });
      for (const m of flats) { const k = m.clone(); k.material = mat; s.add(k); }
      const c = w.camera.clone(); c.projectionMatrix.copy(w.camera.projectionMatrix); const M = c.projectionMatrix.clone(); const b = 1366; const h = 768;
      M.set((b / (x1 - x0)), 0, 0, (b - 2 * x0) / (x1 - x0) - 1, 0, h / (y1 - y0), 0, 1 - (h - 2 * y0) / (y1 - y0), 0, 0, 1, 0, 0, 0, 0, 1);
      c.projectionMatrix.premultiply(M); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixAutoUpdate = false; const n = w.maler; const W = Math.round((x1 - x0) * sc); const H = Math.round((y1 - y0) * sc);
      const upd = c.updateProjectionMatrix; c.updateProjectionMatrix = () => {}; n.setPixelRatio(1); n.setSize(W, H, false); n.setClearColor(0xff00ff, 1); n.shadowMap.enabled = false; n.render(s, c); const u = n.domElement.toDataURL('image/png'); c.updateProjectionMatrix = upd; return u;
    }, [r, x0, y0, x1, y1, sc]);
    fs.writeFileSync(path.join(uit, `decor-${r}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  await br.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
