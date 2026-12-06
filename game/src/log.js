// The field log and its notifications; the biggest finds carry a stamp word for the notebook.
export function addLog(state, title, detail, kind = 'DISCOVERY', stamp = '') {
  state.log.unshift({ day: Math.floor(state.days) + 1, title, detail, kind, stamp });
  state.log = state.log.slice(0, 30);
  state.banner = { title, detail, time: 5 };
}

export function say(state, title, detail) {
  state.message = { title, detail, time: 3.8 };
}
