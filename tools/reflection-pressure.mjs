// Exercise both capture schedules with identical physics ticks and actual
// WebGL cameras. The supplied clock is synthetic. Do not time the browser.
import { FrameBudget } from "../apps/web/frame-budget.ts";

export function pressureCheck(view, car, actors, lights, measure) {
  const gl = view.renderer;
  const submit = gl.renderBufferDirect;
  const budget = new FrameBudget();
  let clock = 0;
  budget.frame(clock);
  const feed = (dt, count) => {
    for (let i = 0; i < count; i++)
      view.lighting.scale = budget.frame((clock += dt));
    view.limitReflections = budget.limitReflections;
  };
  // A few late ticks on a fast panel should trigger the auxiliary limit
  // alone. The main buffer must remain at its original size throughout.
  const size = gl.domElement.dataset.sceneSize;
  const inspect = (limited) => {
    if (view.limitReflections !== limited) throw Error("Cadencia inesperada");
    const draw = (i) => view.render(car, actors, 3 + i / 60, lights);
    for (let i = -9; i < 0; i++) draw(i);
    const { passes } = measure();
    const views = { roadReflection: 0, cube: 0, mirror: 0, main: 0 };
    try {
      for (let i = 0; i < 24; i++) {
        const prior = Object.fromEntries(
          Object.keys(views).map((k) => [k, passes[k]?.calls || 0]),
        );
        draw(i);
        for (const k of Object.keys(views))
          if ((passes[k]?.calls || 0) > prior[k]) views[k]++;
        if (
          gl.domElement.dataset.sceneSize !== size ||
          view.lighting.scale !== 1
        )
          throw Error("Se perdió la resolución principal");
      }
    } finally {
      gl.renderBufferDirect = submit;
    }
    if (
      views.main !== 24 ||
      !views.mirror ||
      !views.cube ||
      !views.roadReflection
    )
      throw Error("Falta una de las vistas");
    return { limited, views, passes };
  };
  feed(8, 30);
  const before = inspect(false);
  for (let i = 0; i < 2; i++) {
    feed(20, 2);
    feed(8, 25);
  }
  const during = inspect(true);
  feed(8, 420);
  const after = inspect(false);
  if (
    during.views.cube >= before.views.cube ||
    during.views.roadReflection >= before.views.roadReflection ||
    after.views.cube !== before.views.cube ||
    after.views.roadReflection !== before.views.roadReflection
  )
    throw Error(
      "Cambio de frecuencia incompleto " +
        JSON.stringify([before.views, during.views, after.views]),
    );
  return { size, before, during, after };
}
