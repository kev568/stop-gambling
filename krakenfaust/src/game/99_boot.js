// ---- 99_boot.js ----
// ============================================================
//  Boot: runs last so every module above is initialised before boot() (09_game.js) executes.
// ============================================================
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ settings: G.settings }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(boot); else boot((window.claude && window.claude.hot && window.claude.hot.data) || {});
