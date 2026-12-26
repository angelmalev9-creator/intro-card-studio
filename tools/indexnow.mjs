// Tells Bing, Yandex and the other IndexNow search engines which pages are new or changed. Google does not take part: it reads the sitemap.
// before: saves the live sitemap ahead of the deploy. after: compares it with the new one and sends the difference.
import { readFileSync, writeFileSync } from "node:fs";
import { SITE, INDEXNOW_KEY } from "./blog.mjs";

const OLD = "sitemap-before.xml", [when] = process.argv.slice(2);
const rows = xml => new Set([...xml.matchAll(/<url>.*?<\/url>/g)].map(m => m[0]));
if (when === "before") {
  const res = await fetch(SITE + "sitemap.xml");
  if (!res.ok && res.status !== 404) throw Error("The live sitemap answered " + res.status);
  writeFileSync(OLD, res.ok ? await res.text() : "");
} else {
  const old = rows(readFileSync(OLD, "utf8")), urlList = [...rows(readFileSync("dist/sitemap.xml", "utf8"))].filter(r => !old.has(r)).map(r => r.match(/<loc>(.*?)<\/loc>/)[1]);
  if (!urlList.length) console.log("Nothing new to send");
  else {
    const res = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}${INDEXNOW_KEY}.txt`, urlList }) });
    console.log(res.status, await res.text(), "\n" + urlList.join("\n"));
    if (!res.ok) process.exitCode = 1;
  }
}
