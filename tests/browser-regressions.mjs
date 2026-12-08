import assert from 'node:assert/strict';

export async function verifyRegressions(page) {
  const browser = page.context().browser();
  assert.ok(browser, 'Regressiecontroles vereisen een browser');
  const context = await browser.newContext({ viewport: { width: 1536, height: 1024 } });
  const regressionPage = await context.newPage();
  const errors = [];
  regressionPage.on('pageerror', (error) => errors.push(String(error)));
  regressionPage.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // Inspecteer alleen; spelstatus verandert uitsluitend via de zichtbare UI en toetsen.
  const scene = () =>
    regressionPage.evaluate(async () => {
      const { game } = await import(
        [...document.scripts].find((script) => script.src.includes('/src/main.ts')).src
      );
      const current = game.scene.getScene('adventure');
      const tweens = current.tweens.getTweens();
      return {
        x: current.x,
        y: current.y,
        mode: current.mode,
        tweens: tweens.length,
        destroyedTargets: tweens
          .flatMap((tween) => tween.targets || [])
          .filter((target) => !target.active).length,
      };
    });

  const settleFrames = () =>
    regressionPage.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );

  async function workbench() {
    await regressionPage.keyboard.press('Control+Shift+D');
    await regressionPage
      .getByRole('heading', { name: 'Werkbank van de maker', exact: true })
      .waitFor();
  }

  async function checkpoint(id) {
    await workbench();
    await regressionPage.locator('#admin-challenge').selectOption(String(id));
    await regressionPage
      .getByRole('button', { name: 'Start bij dit checkpoint', exact: true })
      .click();
    await settleFrames();
    assert.equal((await scene()).mode, 'explore');
  }

  async function hold(key, milliseconds) {
    await regressionPage.keyboard.down(key);
    try {
      await regressionPage.waitForTimeout(milliseconds);
    } finally {
      await regressionPage.keyboard.up(key);
    }
    await settleFrames();
  }

  async function move(x, y) {
    for (let attempt = 0; attempt < 15; attempt++) {
      const position = await scene();
      const dx = x - position.x;
      const dy = y - position.y;
      if (Math.hypot(dx, dy) < 20) return;
      if (Math.abs(dx) > 16)
        await hold(dx > 0 ? 'd' : 'a', Math.min(1700, (Math.abs(dx) / 195) * 1000));
      if (Math.abs(dy) > 16)
        await hold(dy > 0 ? 's' : 'w', Math.min(1700, (Math.abs(dy) / 195) * 1000));
    }
    assert.fail(`Sander bereikte regressiedoel ${x}, ${y} niet: ${JSON.stringify(await scene())}`);
  }

  async function resetDuring(mode, x, y, startButton) {
    await move(x, y);
    await regressionPage.keyboard.press('e');
    await regressionPage.getByRole('button', { name: startButton, exact: true }).click();
    await regressionPage.locator('#challenge-hud').waitFor({ state: 'visible' });
    assert.equal((await scene()).mode, mode);
    await regressionPage.keyboard.press('Escape');
    await regressionPage.getByRole('button', { name: 'Nieuw avontuur', exact: true }).click();
    await regressionPage.getByRole('button', { name: 'Ja, opnieuw beginnen', exact: true }).click();
    await regressionPage.getByRole('button', { name: 'Begin de jacht', exact: true }).waitFor();
    await settleFrames();
    assert.equal((await scene()).mode, 'explore');
    assert.equal(await regressionPage.locator('#challenge-hud').isHidden(), true);
    assert.equal(await regressionPage.locator('#interact-prompt').isHidden(), true);
    await regressionPage.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
    await settleFrames();
    assert.equal(await regressionPage.locator('#challenge-hud').isHidden(), true);
    assert.equal(await regressionPage.locator('#interact-prompt').isHidden(), true);
  }

  try {
    await regressionPage.goto(page.url());
    await regressionPage.getByRole('button', { name: 'Begin de jacht', exact: true }).click();
    await settleFrames();

    const baseline = await scene();
    assert.equal(
      baseline.tweens,
      4,
      'De vier ongevonden aanwijzingen hebben elk één glansanimatie',
    );
    for (let attempt = 0; attempt < 8; attempt++) {
      await workbench();
      await regressionPage
        .getByRole('button', { name: 'Instellingen bewaren', exact: false })
        .click();
      await settleFrames();
      const current = await scene();
      assert.equal(current.tweens, baseline.tweens, 'Werkbankopslag mag geen tweens ophopen');
      assert.equal(current.destroyedTargets, 0, 'Vernietigd decor mag geen tween-target blijven');
    }

    await regressionPage.getByRole('button', { name: 'Volledig scherm', exact: true }).click();
    await regressionPage.waitForFunction(() => document.fullscreenElement?.tagName === 'HTML');
    assert.equal(await regressionPage.evaluate(() => document.fullscreenElement?.tagName), 'HTML');
    await regressionPage.keyboard.press('Escape');
    // Een echte klik moet door de fullscreenlaag heen de modal bereiken.
    await regressionPage.locator('#motion-toggle').check({ timeout: 5000 });
    assert.equal(
      await regressionPage.locator('#assistance').count(),
      0,
      'Hulp is geen gratis instelling',
    );
    await regressionPage.getByRole('button', { name: 'Verder op pad', exact: false }).click();
    assert.equal(await regressionPage.locator('.modal').count(), 0);
    assert.equal(
      await regressionPage.evaluate(
        () => JSON.parse(localStorage.getItem('sander-kat.avontuur.v1')).settings.reducedMotion,
      ),
      true,
    );
    await regressionPage.getByRole('button', { name: 'Volledig scherm', exact: true }).click();
    await regressionPage.waitForFunction(() => !document.fullscreenElement);
    assert.equal(await regressionPage.evaluate(() => document.fullscreenElement), null);

    await checkpoint(4);
    await resetDuring('boss', 1100, 530, 'De jacht begint');
    await checkpoint(2);
    await resetDuring('balance', 345, 405, 'Op de waslijn');
    assert.deepEqual(errors, [], `Browserfouten bij regressiecontroles:\n${errors.join('\n')}`);
    console.log(
      'REGRESSIONS PASS: fullscreenmodal, stabiele tweens, nieuw avontuur tijdens Rinus en waslijn',
    );
  } finally {
    await context.close();
  }
}
