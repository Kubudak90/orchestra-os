import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "./server.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("Local workflow", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "orchestra-")),
    path = join(dir, "test.sqlite");
  let a = await createApp(path);
  t.after(async () => {
    await a.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const headers = { host: "127.0.0.1", "x-orchestra": "local" };
  const post = async (action: string, args = {}, expected = 200) => {
    const r = await a.inject({
      method: "POST",
      url: "/action",
      headers,
      payload: { action, c: 1, ...args },
    });
    assert.equal(r.statusCode, expected, r.body);
    return r.json();
  };
  const state = async () => (await a.inject({ url: "/api/1", headers })).json();
  const current = async () => {
    const { id, stage, rev } = (await state()).jobs[0];
    return { id, stage, rev };
  };
  await t.test("seed & origin", async () => {
    assert.equal((await state()).jobs.length, 3);
    assert.equal(
      (
        await a.inject({
          url: "/api/1",
          headers: { ...headers, origin: "https://example.com" },
        })
      ).statusCode,
      400,
    );
  });
  await t.test("tenant boundaries", async () => {
    const { c } = await post("company", { name: "Other" });
    await post("start", { ...(await current()), c }, 400);
  });
  await t.test("invalid ordering and single production", async () => {
    await post("submit", await current(), 400);
    const j = await current();
    await post("start", j);
    await post("start", j, 400);
    await post("start", { id: 1, stage: 0, rev: 0 }, 400);
    await post("submit", { ...(await current()), note: "proof" });
  });
  await t.test("three revisions then hold", async () => {
    for (let i = 0; i < 4; i++) {
      if (i) {
        await post("start", await current());
        await post("submit", { ...(await current()), note: "proof" });
      }
      await post("review", {
        ...(await current()),
        score: i ? 94 : 100,
        note: "fix",
        clear: i > 0,
      });
    }
    assert.deepEqual(await current(), { id: 3, stage: 4, rev: 3 });
  });
  await t.test("SVG and manual gate", async () => {
    await post("add", {
      kind: "Elmas",
      owner: 1,
      title: "Gem",
      brief: "icon",
      color: "#113355",
    });
    await post("start", await current());
    await post("submit", { ...(await current()), color: "invalid" }, 400);
    await post("submit", { ...(await current()), color: "#113355" });
    await post("review", {
      ...(await current()),
      score: 95,
      note: "pass",
      clear: true,
    });
    assert.equal((await current()).stage, 3);
  });
  await t.test("restart", async () => {
    await a.close();
    a = await createApp(path);
    assert.match((await state()).jobs[0].svg, /polygon/);
    assert.equal((await state()).jobs.length, 4);
  });
});
import { writeFileSync, mkdirSync, utimesSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { release } from "./itch.ts";
test("Depot to channel", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "depot-")),
    dir = join(root, "incoming");
  const prev = process.env.PATH;
  mkdirSync(dir);
  const zip = join(dir, "pack.zip");
  function pack(file: string, body: string) {
    writeFileSync(join(root, "info.md"), body);
    execFileSync("zip", ["-q", file, "info.md"], { cwd: root });
  }
  pack(zip, "test");
  const a = await createApp(join(root, "studio.sqlite"), async (mode) =>
    mode === "file" ? zip : dir,
  );
  t.after(async () => {
    process.env.PATH = prev;
    await a.close();
    rmSync(root, { recursive: true, force: true });
  });
  const headers = { host: "127.0.0.1", "x-orchestra": "local" };
  async function post(action: string, args = {}, url = "/inbox") {
    return await a.inject({
      method: "POST",
      url,
      headers,
      payload: { action, c: 1, ...args },
    });
  }
  async function feed() {
    return (await a.inject({ url: "/inbox", headers })).json();
  }
  await t.test("import once", async () => {
    utimesSync(zip, 1, 1);
    await post("folder");
    await post("file");
    await post("scan");
    const f = await feed();
    assert.equal(f.items.length, 1);
    assert.match(f.items[0].summary, /1 dosya/);
  });
  const { job: id, sha } = (await feed()).items[0];
  await t.test("CLI contracts and no raw filename", async () => {
    process.env.PATH = root + ":" + prev;
    for (const name of ["butler", "gemini", "kimi"]) {
      writeFileSync(join(root, name), '#!/bin/sh\necho "$@"\n', {
        mode: 0o700,
      });
      const r = await post(name, { sha, target: "studio/game" });
      assert.equal(r.statusCode, 200, r.body);
      if (name === "butler") assert.equal(r.json().out, "status studio/game");
    }
    const d = (await feed()).items[0];
    assert.match(d.kimi, /k3.1-pro/);
    assert.match(d.gemini, /approval-mode plan/);
    assert.ok(!d.gemini.includes("pack.zip"));
    assert.equal(
      (await post("butler", { target: "--invalid" })).statusCode,
      400,
    );
  });
  await t.test("Gumroad filtered response", async () => {
    const old = process.env.GUMROAD_ACCESS_TOKEN;
    process.env.GUMROAD_ACCESS_TOKEN = "test";
    const mock = t.mock.method(globalThis, "fetch", async () =>
      Response.json({
        products: [{ name: "Demo", published: true, email: "secret" }],
      }),
    );
    try {
      assert.equal((await post("gumroad")).json().out, "Demo · Yayında");
    } finally {
      mock.mock.restore();
      if (old === undefined) delete process.env.GUMROAD_ACCESS_TOKEN;
      else process.env.GUMROAD_ACCESS_TOKEN = old;
    }
  });
  await t.test("release guard", async () => {
    const args = [String(id), zip, "studio/game:assets", "1.0.0"];
    await assert.rejects(release(args, root), /denetim/);
    for (const [stage, action] of ["start", "submit", "review"].entries()) {
      const r = await post(
        action,
        { id, rev: 0, stage, note: "ok", clear: true, score: 95 },
        "/action",
      );
      assert.equal(r.statusCode, 200, r.body);
    }
    await assert.rejects(release(args, root), /Özel/);
    args[1] = join(root, "client.zip");
    pack(args[1], "client");
    const p = await release(args, root);
    assert.ok(p.confirmation);
    await assert.rejects(release([...args, "--send=wrong"], root), /eşleşmedi/);
  });
  await t.test("bad ZIP isolated", async () => {
    writeFileSync(zip, "broken");
    await post("file");
    const f = await feed();
    assert.equal(f.issues.length, 1);
    assert.equal(f.items.length, 1);
  });
});
