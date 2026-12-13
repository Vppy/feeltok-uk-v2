async function reveal(targets) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate } = await import("animejs");
  animate(targets, { opacity: [0, 1], y: [18, 0], delay: (_, i) => i * 70, duration: 520, ease: "outExpo" });
}
async function pressRipple(target) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate } = await import("animejs");
  animate(target, { scale: [0.97, 1], duration: 360, ease: "outElastic(1, .55)" });
}
export {
  pressRipple,
  reveal
};
