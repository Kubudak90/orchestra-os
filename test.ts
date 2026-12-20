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
