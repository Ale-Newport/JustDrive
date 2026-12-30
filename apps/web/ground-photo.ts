import * as T from "three";
import { aerialIndex } from "../../core/plants.ts";
import { fetchWorld, type Point } from "../../core/network.ts";

// Colour of the island seen from the air: 5 m tiles of the official
// orthophoto around the car and one small picture of the whole island
// beyond them. A tile keeps its place in the texture while it is within the
// window, so moving only uploads the row or column that comes in.
const side = 2560,
  pixels = 512,
  across = 4,
  islandSide = 22 * side;
export const groundUniforms =
  "uniform sampler2D gcGround,gcIsland; uniform vec4 gcGroundArea;\n";
// The gradients are taken outside any branch, where they are defined.
export const groundSample = `
  // The survey flights are flat and slightly blue. Bring back the warm soil
  // and the greens without touching the lightness.
  vec3 gcGraded(vec3 c){
    float l=dot(c,vec3(.213,.715,.072));
    vec3 res=max(vec3(0.),mix(vec3(l),c,1.42)*vec3(1.05,1.,.9))*.82;
    // The roads and the shadows of the photograph are dark and blue. The
    // earth beside them is not.
    float dull=1.-smoothstep(-.05,.3,(c.r-c.b)/max(l,.004));
    res=mix(res,l*vec3(1.08,.86,.6),.8*dull*(1.-smoothstep(.16,.4,l)));
    res*=1.+1.15*(1.-smoothstep(.012,.11,l));
    // In the shadow of a cliff the photograph is black and says nothing.
    return mix(res,vec3(.105,.083,.055),.85*(1.-smoothstep(.003,.024,l)));
  }
  vec3 gcGroundColour(vec2 p,vec2 px,vec2 py){
    px*=.7;py*=.7;
    vec3 far=texture2DGradEXT(gcIsland,p/${islandSide}.,px/${islandSide}.,py/${islandSide}.).rgb;
    vec2 low=p-gcGroundArea.xy,high=gcGroundArea.zw-p;
    float inner=smoothstep(0.,240.,min(min(low.x,low.y),min(high.x,high.y)));
    if(inner<=0.)return gcGraded(far);
    const float w=${side * across}.;
    return gcGraded(mix(far,texture2DGradEXT(gcGround,p/w,px/w,py/w).rgb,inner));
  }`;

// Decode the district once for both the moving map and the terrain.
// Keep north at the first row for all samplers. A bitmap lets WebGL
// submit the 4096² JPEG without converting and flipping a DOM image on
// the first draw. The ordinary image remains the fallback.
export class DistrictPhoto extends T.Texture<
  HTMLImageElement | ImageBitmap | null
> {
  private closed = false;
  readonly ready: Promise<void>;
  constructor(
    load = () => new T.ImageLoader().loadAsync("./palmas/palmas.jpg"),
    decode = (image: HTMLImageElement) =>
      createImageBitmap(image, {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      }),
    timeoutMs = 8000,
  ) {
    super(null);
    this.flipY = false;
    this.colorSpace = T.SRGBColorSpace;
    this.anisotropy = 4;
    const uploaded = load().then(
      async (image) => {
        if (this.closed) return;
        let pixels: HTMLImageElement | ImageBitmap;
        try {
          pixels = await decode(image);
        } catch {
          pixels = image;
        }
        if (this.closed) {
          if ("close" in pixels) pixels.close();
          return;
        }
        this.image = pixels;
        this.needsUpdate = true;
      },
      () => {
        /* Procedural terrain and island tiles are still available. */
      },
    );
    // A stalled district request must not lock the whole island.
    // It may still finish later if the same world is active.
    this.ready = new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, timeoutMs);
      void uploaded.then(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  override dispose() {
    if (this.closed) return;
    this.closed = true;
    if (this.image && "close" in this.image) this.image.close();
    this.image = null;
    super.dispose();
  }
}

export class GroundPhoto {
  readonly atlas = new T.DataTexture(
    new Uint8Array((pixels * across) ** 2 * 4),
    pixels * across,
    pixels * across,
  );
  readonly island = new T.Texture<ImageBitmap | null>(null);
  // Corners of the area whose tiles are in place.
  readonly area = new T.Vector4();
  readonly uniforms = {
    gcGround: { value: this.atlas },
    gcIsland: { value: this.island },
    gcGroundArea: { value: this.area },
  };
  private readonly pictures = new Map<string, ImageBitmap | null>();
  private readonly slots: string[] = [];
  private queue: [number, number][] = [];
  private centre?: [number, number];
  private loading = false;
  private closed = false;
  constructor() {
    const { atlas, island } = this;
    for (const t of [atlas, island] as T.Texture[]) {
      t.colorSpace = T.SRGBColorSpace;
      t.magFilter = T.LinearFilter;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      t.flipY = false;
    }
    atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
    atlas.anisotropy = 8;
    atlas.needsUpdate = true;
  }
  private async picture(key: string) {
    if (!(await aerialIndex()).files[key]) return null;
    const data = await fetchWorld("aerial/" + key);
    return createImageBitmap(new Blob([data], { type: "image/webp" }), {
      colorSpaceConversion: "none",
      premultiplyAlpha: "none",
    });
  }
  // The ground still has its procedural colour if a picture is missing.
  async prepare(p: Point) {
    const move = !this.centre;
    const centre: [number, number] = [
      Math.round(p.x / side),
      Math.round(p.z / side),
    ];
    if (
      this.loading ||
      (this.centre?.[0] === centre[0] && this.centre[1] === centre[1])
    )
      return;
    this.loading = true;
    try {
      if (move) {
        this.island.image = await this.picture("island.webp");
        this.island.needsUpdate = true;
      }
      const wanted: [number, number][] = [];
      for (let i = centre[0] - 2; i < centre[0] + 2; i++)
        for (let j = centre[1] - 2; j < centre[1] + 2; j++) wanted.push([i, j]);
      await Promise.all(
        wanted.map(async ([i, j]) => {
          const key = `${i}_${j}`;
          if (!this.pictures.has(key))
            this.pictures.set(key, await this.picture(key + ".webp"));
        }),
      );
      if (this.closed) return this.release();
      const keep = new Set(wanted.map(([i, j]) => `${i}_${j}`));
      for (const [key, picture] of this.pictures)
        if (!keep.has(key)) {
          picture?.close();
          this.pictures.delete(key);
        }
      // Only the part common to both windows while the new tiles go in.
      const [x, z] = centre.map((v) => (v - 2) * side);
      const { area } = this,
        size = side * across;
      if (this.centre)
        area.set(
          Math.max(area.x, x),
          Math.max(area.y, z),
          Math.min(area.z, x + size),
          Math.min(area.w, z + size),
        );
      this.centre = centre;
      this.queue = wanted.filter(
        ([i, j]) => this.slots[this.slot(i, j)] !== `${i}_${j}`,
      );
    } catch (error) {
      console.warn("Foto aérea", error);
    } finally {
      this.loading = false;
    }
  }
  private slot(i: number, j: number) {
    return (i & 3) + across * (j & 3);
  }
  // Upload one tile per frame, or all of them before the first one.
  update(p: Point, renderer: T.WebGLRenderer) {
    void this.prepare(p);
    if (!this.centre || this.loading) return;
    const all = this.area.z === 0;
    for (let n = all ? this.queue.length : 1; n && this.queue.length; n--) {
      const [i, j] = this.queue.shift()!;
      const picture = this.pictures.get(`${i}_${j}`);
      this.slots[this.slot(i, j)] = `${i}_${j}`;
      const source = new T.Texture(picture ?? sea());
      source.colorSpace = T.SRGBColorSpace;
      source.flipY = false;
      // The mipmaps follow the last tile.
      this.atlas.generateMipmaps = !this.queue.length;
      renderer.copyTextureToTexture(
        source,
        this.atlas,
        null,
        new T.Vector2((i & 3) * pixels, (j & 3) * pixels),
      );
      source.dispose();
    }
    if (!this.queue.length) {
      const [x, z] = this.centre.map((v) => (v - 2) * side);
      this.area.set(x, z, x + side * across, z + side * across);
    }
  }
  // Pictures within reach of a point, for the plan of the dashboard.
  near(p: Point, reach: number) {
    const res: [ImageBitmap, number, number, number][] = [];
    for (const [key, picture] of this.pictures) {
      const [i, j] = key.split("_").map(Number);
      if (
        picture &&
        p.x + reach > i * side &&
        p.x - reach < (i + 1) * side &&
        p.z + reach > j * side &&
        p.z - reach < (j + 1) * side
      )
        res.push([picture, i * side, j * side, side]);
    }
    return res;
  }
  private release() {
    for (const picture of this.pictures.values()) picture?.close();
    this.pictures.clear();
  }
  dispose() {
    this.closed = true;
    this.release();
    this.island.image?.close();
    this.island.dispose();
    this.atlas.dispose();
  }
}
let water: HTMLCanvasElement | undefined;
function sea() {
  if (water) return water;
  water = document.createElement("canvas");
  water.width = water.height = pixels;
  const c = water.getContext("2d")!;
  c.fillStyle = "#1c3c4c";
  c.fillRect(0, 0, pixels, pixels);
  return water;
}
