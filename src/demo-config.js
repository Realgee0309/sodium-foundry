// Single switch for the logmesh demo.
// Leave hostedUrl empty while https://realgee0309.github.io/logmesh/ is unavailable.
// Checked 29 Dec 2026: that address still returned HTTP 404.
// When the Pages site is live and allows framing, set hostedUrl to that address.
// The page then embeds the hosted viewer on demand. The local viewer stays available
// through the open control if the frame cannot load.
export const LOGMESH_DEMO = {
  hostedUrl: "",
  localLabel: "in-page logmesh viewer",
  repo: "https://github.com/Realgee0309/logmesh",
};
