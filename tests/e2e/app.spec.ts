import { expect, test } from '@playwright/test';

test.describe('Cabeceiras Top Sul — Fluxo End-to-End', () => {
  test('Home carrega sem foto duplicada entre Hero e Galeria e captura lead do WhatsApp', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Cabeceiras Top Sul/);
    await expect(
      page.getByRole('heading', { name: /Conforto sob medida para transformar seu quarto/i })
    ).toBeVisible();

    // Verifica que a imagem do Hero não é a mesma primeira imagem da Galeria
    const heroImgSrc = await page.locator('section').first().locator('img').first().getAttribute('src');
    const firstGalleryImgSrc = await page
      .locator('#projetos img')
      .first()
      .getAttribute('src');
    expect(heroImgSrc).toBeTruthy();
    expect(firstGalleryImgSrc).toBeTruthy();
    expect(heroImgSrc).not.toEqual(firstGalleryImgSrc);

    // Avança os 4 passos do fluxo de pré-atendimento guiado
    const nextBtn = page.getByRole('button', { name: /Próximo passo/i });
    await nextBtn.click();
    await nextBtn.click();
    await nextBtn.click();

    await page.getByPlaceholder('Ex: Mariana').fill('Teste E2E');
    await page.getByPlaceholder('Ex: Moema').fill('Perdizes');

    const [leadResponse] = await Promise.all([
      page.waitForResponse((res) => res.url().includes('/api/leads') && res.request().method() === 'POST'),
      page.getByRole('link', { name: /Enviar Pré-Orçamento no WhatsApp/i }).click(),
    ]);
    expect(leadResponse.status()).toBe(201);
  });

  test('Área Interna (/interno) exibe Mini CRM, Kanban e Roteirizador', async ({ page }) => {
    await page.goto('/interno');
    await page.getByRole('button', { name: /Entrar no Modo Demonstração do Kanban/i }).click();

    await expect(page.getByText('Linha de Produção & Logística (Kanban)')).toBeVisible();
    await expect(page.getByText('Mariana Ribeiro')).toBeVisible();
    await expect(page.getByText(/Rota otimizada/i)).toBeVisible();
  });

  test('Área do Cliente (/meus-pedidos) isola pedidos por cliente e oculta colunas internas', async ({
    page,
  }) => {
    await page.goto('/meus-pedidos');
    await page.getByRole('button', { name: /Entrar como Cliente 1/i }).click();

    await expect(page.getByText('Carlos Eduardo Lima')).toBeVisible();
    await expect(page.getByText('Fernanda & Lucas')).toBeVisible();
    await expect(page.getByText('Studio Arq. Beatriz')).toHaveCount(0);
    await expect(page.getByText('Pedido Entrando / Prospecção')).toHaveCount(0);
  });
});
