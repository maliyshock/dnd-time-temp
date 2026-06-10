// Dedicated worker: emits a tick every 250 ms. Worker timers are not
// throttled like rAF/background-tab timers, so the app keeps updating game
// time while the tab is hidden (spec §4.1.5).

setInterval(() => {
  postMessage("tick");
}, 250);

export {};
