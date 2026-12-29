const LEFT = [
  ["1", "2", "3", "4", "5"],
  ["q", "w", "e", "r", "t"],
  ["a", "s", "d", "f", "g"],
  ["z", "x", "c", "v", "b"],
];

const RIGHT = [
  ["6", "7", "8", "9", "0"],
  ["y", "u", "i", "o", "p"],
  ["h", "j", "k", "l", "/"],
  ["n", "m", ",", ".", ":"],
];

function bank(rows, originX) {
  return rows
    .map((row, r) =>
      row
        .map((key, c) => {
          const x = originX + c * 28;
          const y = 18 + r * 22;
          return `<g class="rig-key" data-key="${key}" transform="translate(${x} ${y})">
            <rect x="0" y="0" width="24" height="18" rx="1" />
            <text x="12" y="12.5" text-anchor="middle">${key}</text>
          </g>`;
        })
        .join("")
    )
    .join("");
}

export function mountRig(svg) {
  svg.innerHTML = `
    <path class="rig-rail" d="M18 108 H442" />
    <path class="rig-arm" id="rig-arm-l" d="M118 108 L118 70" />
    <path class="rig-arm" id="rig-arm-r" d="M342 108 L342 70" />
    <circle class="rig-joint" id="rig-joint-l" cx="118" cy="70" r="3.2" />
    <circle class="rig-joint" id="rig-joint-r" cx="342" cy="70" r="3.2" />
    <g class="rig-bank">${bank(LEFT, 16)}</g>
    <g class="rig-bank">${bank(RIGHT, 304)}</g>
    <rect class="rig-gap" x="176" y="28" width="108" height="62" />
    <text class="rig-gap-label" x="230" y="62" text-anchor="middle">actuator</text>
  `;

  const keys = [...svg.querySelectorAll(".rig-key")];
  const armL = svg.querySelector("#rig-arm-l");
  const armR = svg.querySelector("#rig-arm-r");
  const jointL = svg.querySelector("#rig-joint-l");
  const jointR = svg.querySelector("#rig-joint-r");
  const pressed = new Map();

  function keyNode(char) {
    const key = char === " " ? null : char.toLowerCase();
    return keys.find((node) => node.dataset.key === key) || null;
  }

  function aim(node, side) {
    if (!node) return;
    const box = node.getBoundingClientRect();
    const svgBox = svg.getBoundingClientRect();
    if (!svgBox.width || !svgBox.height) return;
    const x = ((box.left + box.width / 2 - svgBox.left) / svgBox.width) * 460;
    const y = ((box.top + box.height / 2 - svgBox.top) / svgBox.height) * 118;
    if (side === "l") {
      armL.setAttribute("d", `M118 108 L${x.toFixed(1)} ${y.toFixed(1)}`);
      jointL.setAttribute("cx", x.toFixed(1));
      jointL.setAttribute("cy", y.toFixed(1));
    } else {
      armR.setAttribute("d", `M342 108 L${x.toFixed(1)} ${y.toFixed(1)}`);
      jointR.setAttribute("cx", x.toFixed(1));
      jointR.setAttribute("cy", y.toFixed(1));
    }
  }

  function press(char) {
    const node = keyNode(char);
    if (!node) return;
    node.classList.add("is-down");
    const side = Number(node.getAttribute("transform").match(/translate\(([-\d.]+)/)[1]) < 230 ? "l" : "r";
    aim(node, side);
    window.clearTimeout(pressed.get(node));
    pressed.set(
      node,
      window.setTimeout(() => node.classList.remove("is-down"), 90)
    );
  }

  function point(clientX, clientY) {
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const x = ((clientX - box.left) / box.width) * 460;
    const y = ((clientY - box.top) / box.height) * 118;
    const side = x < 230 ? "l" : "r";
    const nearest = keys
      .map((node) => {
        const t = node.getAttribute("transform");
        const match = t.match(/translate\(([-\d.]+) ([-\d.]+)\)/);
        const kx = Number(match[1]) + 12;
        const ky = Number(match[2]) + 9;
        return { node, d: Math.hypot(kx - x, ky - y), side: kx < 230 ? "l" : "r" };
      })
      .filter((item) => item.side === side)
      .sort((a, b) => a.d - b.d)[0];
    keys.forEach((node) => node.classList.toggle("is-near", nearest && node === nearest.node && nearest.d < 28));
    if (nearest) aim(nearest.node, side);
  }

  return { press, point };
}
