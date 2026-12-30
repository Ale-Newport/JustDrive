import { Group } from "three";

// The driver, mirrors, puddles and environment probe see one physical
// instant. Only the world subtree shares transforms. Cameras, lights,
// the dashboard and the driver remain free to move between passes.
// The renderer forces the parent's update even when its transform is
// unchanged, so switching off matrixAutoUpdate on meshes is insufficient.
export class FrameRoot extends Group {
  private sharing = false;
  private current = false;

  beginViews() {
    this.sharing = true;
    this.current = false;
  }
  endViews() {
    this.sharing = this.current = false;
  }
  override updateMatrixWorld(force?: boolean) {
    if (this.current) return;
    super.updateMatrixWorld(force);
    this.current = this.sharing;
  }
}
