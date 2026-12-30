// Night log: what was played and when, in a text file for each day. In every show.

const folder = params.text("Folder", "~/Documents/Lumina logs");
const clips = params.toggle("Clips too", false);

const two = (n) => String(n).padStart(2, "0");

function write(what) {
  const now = new Date();
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const time = `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`;
  fs.mkdir(params.get("Folder"));
  fs.append(`${params.get("Folder")}/${day}.txt`, `${time}  ${what}\n`);
}

write(`— ${lumina.show.name}`);
lumina.on("showOpened", () => write(`— ${lumina.show.name}`));

lumina.on("columnLaunched", (column) => write(`Column ${column.number}  ${column.name}`));
lumina.on("cueFired", (cue) => write(`Cue ${cue.number}  ${cue.name}`));
lumina.switcher.on("onAir", (input) => write(`On air ${input.number}  ${input.name}`));
lumina.on("clipStarted", (layer) => {
  if (params.get("Clips too")) write(`  ${layer.name}  ${layer.clip.name}`);
});

// From the command search, a key, a pad or a macro: a mark to find again.
commands.add("Mark this moment", () => {
  write("*** mark ***");
  app.notify("Marked in the log");
});

log(`Writes in ${fs.resolve(folder)}${clips ? ", clips too" : ""}`);
