import { parkingChoice } from "./diego-lanes.ts";
import { sharedWay, type Network } from "./network.ts";

// Links that a simulated driver may take from the end of another one. The
// planned circuits and the live traffic have to agree on this list.
export function exits(net: Network, i: number) {
  const way = net.way(i)[0];
  return net.choices(i).filter(
    (j) =>
      // Keep ambient drivers on Alférez instead of crossing the
      // painted island to enter the side street.
      parkingChoice(i, j) &&
      !(i === -228913 && j === 188731) &&
      !(i === 188738 && j !== 224671) &&
      !(i === -56418 && j === -56663) &&
      // The stop line and the arrow take up the whole mouth of
      // Acacia, although the map has it open in both directions.
      !(i === 159654 && j === -56949) &&
      // Turning into Cocotero starts from the other lane, with a guide.
      !(i === 63209 && j === -79997) &&
      net.way(j)[0] !== sharedWay &&
      // The two flares share the eastern crossing node. A U-turn here
      // cuts across the hatched nose and the approaching traffic.
      !(way === 38062339 && net.way(j)[0] === 824199619),
  );
}
