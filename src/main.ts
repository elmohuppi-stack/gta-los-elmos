import { startGame } from './game/game-main';

/**
 * Einstieg. Standard ist das Spiel (Phase 1). `?spike=1` startet den Fahrzeug-Spike aus Phase 0,
 * der unverändert bleibt, um Fahrwerk und Varianten zu vergleichen.
 */
const spike = new URL(window.location.href).searchParams.get('spike') === '1';

if (spike) {
  void import('./spike/spike-main');
} else {
  startGame().catch((err) => {
    console.error(err);
    const el = document.getElementById('start');
    if (el) el.innerHTML = `<div class="panel"><h1>Fehler</h1><p>${String(err)}</p></div>`;
  });
}
