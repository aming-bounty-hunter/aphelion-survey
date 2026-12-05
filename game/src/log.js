// Mission log and discovery notifications.
export function addLog(state, title, detail, kind = "DISCOVERY") {
  state.log.unshift({ day: Math.floor(state.days) + 1, title, detail, kind });
  state.log = state.log.slice(0, 30);
  state.banner = { title, detail, time: 5 };
}
export function say(state, title, detail) {
  state.message = { title, detail, time: 3.8 };
}
