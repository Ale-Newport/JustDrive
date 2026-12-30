import { Group, Matrix4, Vector3 } from "three";

// The driver, mirrors, puddles and environment probe see one physical
// instant. Only the world subtree shares transforms. Cameras, lights,
// the dashboard and the driver remain free to move between passes.
// The renderer forces the parent's update even when its transform is
// unchanged, so switching off matrixAutoUpdate on meshes is insufficient.
export class FrameRoot extends Group {
  private sharing = false;
  private current = false;

  private readonly origin = new Vector3();
  private readonly shift = new Matrix4();
  private placed = false;

  // Mirror, probe and puddle passes can sample the previous solar map
  // before the main view refreshes it. Its projection was built relative
  // to the previous floating origin. Express the new mesh coordinates in
  // that same frame, including the vertical component on a grade.
  reuseSun(matrix: Matrix4) {
    const p = this.position,
      last = this.origin;
    if (this.placed && !last.equals(p)) {
      this.shift.makeTranslation(last.x - p.x, last.y - p.y, last.z - p.z);
      matrix.multiply(this.shift);
    }
    last.copy(p);
    this.placed = true;
  }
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

// A reserve sector can remain in memory for several hundred metres on
// the GC-23. Three still propagates parent transforms into hidden groups.
// Only defer traversal for whole hidden sectors. Rebase all descendants
// before the first active view, even when the parent is now stationary.
export class StreetSector extends Group {
  private sleeping = false;

  override updateMatrixWorld(force?: boolean) {
    if (!this.visible) {
      this.sleeping = true;
      return;
    }
    super.updateMatrixWorld(force || this.sleeping);
    this.sleeping = false;
  }
}
