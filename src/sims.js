const NODES = ["n1", "n2", "n3", "n4", "n5"];

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

export function createSims() {
  const store = new Map([
    ["city", "Nairobi"],
    ["country", "Kenya"],
  ]);
  const cluster = {
    dead: new Set(),
    leader: "n1",
  };
  const wire = {
    latencyMs: 0,
    drop: false,
    requests: [],
  };

  function alive() {
    return NODES.filter((node) => !cluster.dead.has(node));
  }

  function elect() {
    const live = alive();
    if (!live.length) {
      cluster.leader = "";
      return "";
    }
    if (!live.includes(cluster.leader)) cluster.leader = live[0];
    return cluster.leader;
  }

  function nodeName(token) {
    const raw = String(token || "").trim().toLowerCase();
    if (/^[1-5]$/.test(raw)) return `n${raw}`;
    if (NODES.includes(raw)) return raw;
    return "";
  }

  return {
    nodes: NODES,
    nodeName,
    put(key, value) {
      if (!cluster.leader) return { ok: false, text: "simulated cluster has no leader" };
      store.set(key, value);
      return { ok: true, text: `simulated put ${key}=${value} via ${cluster.leader}` };
    },
    get(key) {
      if (!store.has(key)) return { ok: false, text: `simulated get ${key}: missing` };
      return { ok: true, text: `simulated get ${key}=${store.get(key)}` };
    },
    del(key) {
      const had = store.delete(key);
      return { ok: had, text: had ? `simulated del ${key}` : `simulated del ${key}: missing` };
    },
    status() {
      elect();
      const rows = NODES.map((node) => {
        const role = cluster.dead.has(node) ? "down" : node === cluster.leader ? "leader" : "follower";
        return `${node} ${role}`;
      });
      return {
        leader: cluster.leader,
        dead: [...cluster.dead],
        text: rows.join(" · "),
      };
    },
    kill(token) {
      const node = nodeName(token);
      if (!node) return { ok: false, text: "Name a simulated node: n1 to n5." };
      if (cluster.dead.has(node)) return { ok: false, text: `${node} is already down in the simulation.` };
      if (alive().length <= 1) return { ok: false, text: "The simulation keeps one node up." };
      const wasLeader = cluster.leader === node;
      cluster.dead.add(node);
      const leader = elect();
      return {
        ok: true,
        node,
        leader,
        text: wasLeader
          ? `simulated kill ${node}. New leader ${leader}.`
          : `simulated kill ${node}. Leader remains ${leader}.`,
      };
    },
    restore(token) {
      const node = nodeName(token || [...cluster.dead][0]);
      if (!node) return { ok: false, text: "No simulated node is down." };
      if (!cluster.dead.has(node)) return { ok: false, text: `${node} is already up in the simulation.` };
      cluster.dead.delete(node);
      elect();
      return { ok: true, node, leader: cluster.leader, text: `simulated restore ${node}. Leader ${cluster.leader}.` };
    },
    clusterState() {
      elect();
      return { leader: cluster.leader, dead: [...cluster.dead] };
    },
    setLatency(ms) {
      wire.latencyMs = Math.max(0, Math.min(2000, ms));
      wire.drop = false;
      return wire.latencyMs;
    },
    setDrop(on) {
      wire.drop = !!on;
      return wire.drop;
    },
    send(route) {
      const path = route || "/v1/items";
      const dropped = wire.drop;
      const base = 18 + (path.length % 7) * 3;
      const total = dropped ? 0 : base + wire.latencyMs;
      const entry = {
        id: wire.requests.length + 1,
        route: path,
        dropped,
        latencyMs: wire.latencyMs,
        totalMs: total,
        status: dropped ? "dropped" : "200",
      };
      wire.requests.push(entry);
      return entry;
    },
    replay() {
      const last = wire.requests[wire.requests.length - 1];
      if (!last) return null;
      return this.send(last.route);
    },
    stats() {
      const done = wire.requests.filter((item) => !item.dropped).map((item) => item.totalMs);
      const dropped = wire.requests.filter((item) => item.dropped).length;
      return {
        count: wire.requests.length,
        dropped,
        p50: percentile(done, 50),
        p95: percentile(done, 95),
        latencyMs: wire.latencyMs,
        drop: wire.drop,
      };
    },
    wireState() {
      return { latencyMs: wire.latencyMs, drop: wire.drop, count: wire.requests.length };
    },
  };
}
