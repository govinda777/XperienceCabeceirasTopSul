import { expect, test } from '@playwright/test';

test.describe('Cabeceiras Top Sul — Fluxo End-to-End (Login Real thirdweb)', () => {
  test('Home exibe botão Fazer Pré-Orçamento, sem foto duplicada, e exige login thirdweb para iniciar pré-orçamento', async ({
    page,
  }) => {
    test.setTimeout(60000);
    await page.goto('/');

    await expect(page).toHaveTitle(/Cabeceiras Top Sul/);
    await expect(
      page.getByRole('heading', { name: /Conforto sob medida para transformar seu quarto/i })
    ).toBeVisible();
    await expect(page.locator('header a[href="#pre-orcamento"]')).toBeVisible();

    // Verifica que a imagem do Hero não é a mesma primeira imagem da Galeria
    const heroImgSrc = await page.locator('section').first().locator('img').first().getAttribute('src');
    const firstGalleryImgSrc = await page
      .locator('#projetos img')
      .first()
      .getAttribute('src');
    expect(heroImgSrc).toBeTruthy();
    expect(firstGalleryImgSrc).toBeTruthy();
    expect(heroImgSrc).not.toEqual(firstGalleryImgSrc);

    // Pré-orçamento exige autenticação via thirdweb antes de iniciar
    await expect(
      page.getByRole('heading', { name: /Entre com seu e-mail para iniciar o Pré-Orçamento/i })
    ).toBeVisible();
  });

  test('Área Interna (/interno) exige autenticação thirdweb para equipe', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/interno');
    await expect(page.getByRole('heading', { name: /Área Restrita da Equipe/i })).toBeVisible();
  });

  test('Área do Cliente (/meus-pedidos) exige autenticação thirdweb', async ({ page }) => {
    await page.goto('/meus-pedidos');
    await expect(page.getByRole('heading', { name: /Acompanhe seu Pedido/i })).toBeVisible();
  });

  test('Seção #pre-orcamento mantém posição na viewport e separação da seção Portfólio', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await page.locator('header a[href="#pre-orcamento"]').click();
    await page.waitForTimeout(400);

    const preSection = page.locator('#pre-orcamento');
    const portfolioHeading = page.getByRole('heading', {
      name: /Combos e linhas para cada necessidade/i,
    });

    await expect(preSection).toBeVisible();
    const preBox = await preSection.boundingBox();
    const portfolioBox = await portfolioHeading.boundingBox();

    expect(preBox).not.toBeNull();
    expect(portfolioBox).not.toBeNull();
    expect(portfolioBox!.y).toBeGreaterThan(preBox!.y + 200);
  });

  test('Menu mobile abre opções de navegação sem overflow horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    const menuButton = page.getByRole('button', { name: /Abrir menu/i });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const mobileMenu = page.locator('#mobile-menu');
    await expect(mobileMenu).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Para você' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Pré-Orçamento' })).toBeVisible();
    await expect(mobileMenu.getByRole('link', { name: 'Combos & Linhas' })).toBeVisible();

    await mobileMenu.getByRole('link', { name: 'Pré-Orçamento' }).click();
    await expect(mobileMenu).toBeHidden();
  });

  test('APIs protegidas rejeitam x-user-address/actorAddress/demo-colaborador sem cookie de sessão (401)', async ({
    request,
  }) => {
    const spoofHeaders = { 'x-user-address': 'demo-colaborador' };

    const ordersGet = await request.get('/api/orders?role=team&actorAddress=demo-colaborador', {
      headers: spoofHeaders,
    });
    expect(ordersGet.status()).toBe(401);

    const ordersPatch = await request.patch('/api/orders', {
      headers: spoofHeaders,
      data: { id: 'fake-id', actorAddress: 'demo-colaborador', patch: { stage: 'pago' } },
    });
    expect(ordersPatch.status()).toBe(401);

    const adminGet = await request.get('/api/admin/users?actorAddress=demo-colaborador', {
      headers: spoofHeaders,
    });
    expect(adminGet.status()).toBe(401);

    const healthGet = await request.get('/api/health?actorAddress=demo-colaborador', {
      headers: spoofHeaders,
    });
    expect(healthGet.status()).toBe(401);

    const roleGet = await request.get('/api/auth/role?address=demo-colaborador');
    expect(roleGet.status()).toBe(401);

    const leadsPost = await request.post('/api/leads', {
      headers: spoofHeaders,
      data: { thirdwebAddress: 'demo-colaborador', customerName: 'Teste' },
    });
    expect(leadsPost.status()).toBe(401);
  });
});
