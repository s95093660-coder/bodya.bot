(() => {
  const L = window.LIB, X = L.X, C = L.C;
  const G = { x: 300, y: 760, sc: 0.9, lid: 0.3, wink: 0.7, lookX: 0.9, lookY: -0.3, arms: 'fold', mouth: 0, smile: 1, brow: 0.5 };
  function text(t, x, y, size, fill = '#fff', sw = 14) {
    X.font = `800 ${size}px Subs`; X.textAlign = 'center'; X.lineJoin = 'round';
    X.lineWidth = sw; X.strokeStyle = '#000'; X.strokeText(t, x, y); X.fillStyle = fill; X.fillText(t, x, y); X.textAlign = 'left';
  }
  function vign(w, h, a) { const g = X.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7); g.addColorStop(0, 'rgba(20,5,5,0)'); g.addColorStop(1, `rgba(20,5,5,${a})`); X.fillStyle = g; X.fillRect(0, 0, w, h); }
  window.avatar = function () {
    C.width = 1080; C.height = 1080;
    X.save(); X.translate(540, 540); X.scale(2.25, 2.25); X.translate(-330, -805);
    L.wall(); L.garland(470); L.coffinBack(); L.pillow(3);
    L.gosha(G, 3.3);
    L.filya({ x: 575, y: 700, sc: 0.85, pose: 'idle', lookX: -1, lookY: 0.4, mouth: 0.3, smile: 1, headTilt: -0.25 }, 3.3);
    X.restore();
    vign(1080, 1080, 0.45);
    return C.toDataURL('image/png');
  };
  window.banner = function () {
    const Wd = 2560, Hd = 1440; C.width = Wd; C.height = Hd;
    X.save(); X.scale(1.4, 1.4);
    for (let i = 0; i < 3; i++) { X.save(); X.translate(i * 900 - 100, -30); L.wall(); L.drapes(); L.garland(360); X.restore(); }
    X.restore();
    X.fillStyle = 'rgba(30,8,10,0.35)'; X.fillRect(0, 0, Wd, Hd);
    // Гоша в гробу слева
    X.save(); X.translate(400, 760); X.scale(0.95, 0.95); X.translate(-300, -800);
    L.coffinBack(); L.pillow(3); L.gosha(G, 3.3); L.coffinLid();
    X.restore();
    L.candle(820, 1250, 180, 3.3, 1.1); L.candle(1760, 1250, 150, 3.3, 1.1);
    // Филя справа
    L.filya({ x: 2170, y: 600, sc: 0.95, pose: 'wave', lookX: -1, lookY: 0.3, mouth: 0.5, smile: 1 }, 3.3);
    // заголовок
    text('ГОША С ТОГО СВЕТА', 1280, 720, 120, '#ffffff', 18);
    text('мультики про жизнь после смерти', 1280, 820, 58, '#f2d48a', 12);
    vign(Wd, Hd, 0.4);
    return C.toDataURL('image/png');
  };
})();
