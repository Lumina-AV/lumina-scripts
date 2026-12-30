// Tally by OSC: the lamp of each input of Lumina Live, for lights, a phone or a desk.
// /tally/3 2: input 3 is on air. 1: on Preview. 0: neither.

params.text("Address", "127.0.0.1:9000");
params.text("Message", "/tally");
params.toggle("Preview too", true);

const sent = new Map();

function lamp(input) {
  if (input.tally === "program") return 2;
  return input.tally === "preview" && params.get("Preview too") ? 1 : 0;
}

/** Only what changed, or everything. */
function send(all) {
  for (const input of lumina.switcher.inputs) {
    const now = lamp(input);
    if (!all && sent.get(input.number) === now) continue;
    sent.set(input.number, now);
    osc.send(params.get("Address"), `${params.get("Message")}/${input.number}`, now);
  }
}

setInterval(() => send(false), 50);
for (const name of ["Address", "Message", "Preview too"]) params.on(name, () => send(true));

lumina.on("showOpened", () => {
  sent.clear();
  send(true);
});

commands.add("Send every tally", () => send(true));
