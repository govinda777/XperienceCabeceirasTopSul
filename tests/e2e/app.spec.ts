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
    await expect(page.getByRole('link', { name: /Fazer Pré-Orçamento/i })).toBeVisible();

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
});
