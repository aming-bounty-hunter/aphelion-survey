// Keyboard, pointer and right-button steering events in canvas coordinates.
export function attachInput(canvas, handlers) {
  const keys = new Set();
  window.addEventListener("keydown", (e) => {
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"]
        .includes(e.code)
    ) e.preventDefault();
    if (!keys.has(e.code)) handlers.key(e.code);
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => keys.clear());
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [
      (e.clientX - r.left) * 1280 / r.width,
      (e.clientY - r.top) * 800 / r.height,
    ];
  }
  canvas.addEventListener("pointermove", (e) => handlers.move(...point(e)));
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    handlers.wheel(e.deltaY);
  }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    canvas.focus();
    if (e.button === 2) {
      keys.add("MouseRight");
      return;
    }
    handlers.pointer(...point(e), 1);
  });
  canvas.addEventListener("dblclick", (e) => handlers.pointer(...point(e), 2));
  window.addEventListener("pointerup", (e) => {
    if (e.button === 2) keys.delete("MouseRight");
  });
  return keys;
}
