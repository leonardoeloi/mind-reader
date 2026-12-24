/* The download buttons open the newest version. Without this they open the releases page. */
fetch("appcast.xml", { cache: "no-cache" }).then(r => r.ok ? r.text() : Promise.reject()).then(xml => {
  const v = (/<sparkle:shortVersionString>\s*(\d+\.\d+\.\d+)\s*</.exec(xml) || /sparkle:shortVersionString="(\d+\.\d+\.\d+)"/.exec(xml) || [])[1];
  if (v) document.querySelectorAll(".dl").forEach(a => { a.href = `https://github.com/leonardoeloi/mind-reader/releases/download/v${v}/MindReader-${v}.dmg`; });
}).catch(() => {});
