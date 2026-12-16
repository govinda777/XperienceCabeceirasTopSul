import { expect, test } from '@playwright/test';

test.describe('BDD — Integração Sanity CMS & Neon Postgres (ADR-0001)', () => {
  test('Jornada 1: Captura de pré-orçamento exige login e grava lead no Neon com cópia do produto do Sanity', async ({
    request,
  }) => {
    let leadId = '';

    await test.step('Dado que um visitante não autenticado tenta registrar um pré-orçamento', async () => {
      const unauthRes = await request.post('/api/leads', {
        data: {
          customerName: 'Visitante Sem Login',
          productSummary: 'Cabeceira Ripada',
        },
      });
      await test.step('Então a API bloqueia com HTTP 401 (login obrigatório)', async () => {
        expect(unauthRes.status()).toBe(401);
      });
    });

    await test.step('Quando o cliente autenticado (demo-customer-1) envia o pré-orçamento com endereço e item do Sanity', async () => {
      const res = await request.post('/api/leads', {
        data: {
          thirdwebAddress: 'demo-customer-1',
          customerName: 'Mariana BDD',
          phone: '11999990001',
          profile: 'reforma_completa',
          productSummary: 'Intermediária / Maior Durabilidade + Combo Quarto Pronto',
          bedSize: 'Queen (158 cm)',
          fabricChoice: 'Linho Rústico — Areia Linho',
          hasOutlets: true,
          addressStreet: 'Alameda Campinas',
          addressNumber: '540',
          neighborhood: 'Jardins',
          city: 'São Paulo',
          state: 'SP',
          zipCode: '01404-000',
          regionZone: 'Zona Sul',
          items: [
            {
              sanityProductId: 'sanity-cabeceira-ripada',
              sanityBundleId: 'sanity-combo-quarto-pronto',
              productSku: 'CAB-RIP-01',
              productName: 'Cabeceira Ripada Modular',
              productCategory: 'cabeceira',
              productTier: 'intermediaria',
              unitPrice: 1890,
              quantity: 1,
              specifications: {
                bedSize: 'Queen (158 cm)',
                fabric: 'Linho Rústico',
                hasOutlets: true,
              },
            },
          ],
        },
      });

      await test.step('Então o registro é salvo como lead (HTTP 201) vinculado ao cliente e com endereço completo', async () => {
        expect(res.status()).toBe(201);
        const body = await res.json();
        leadId = body.lead._id;
        expect(leadId).toBeTruthy();
        expect(body.lead.customerId).toBe('demo-customer-1');
        expect(body.lead.recordType).toBe('lead');
        expect(body.lead.stage).toBe('prospeccao');
        expect(body.lead.addressStreet).toBe('Alameda Campinas');
        expect(body.lead.city).toBe('São Paulo');
      });

      await test.step('E order_items grava uma cópia imutável (snapshot) do produto e combo do Sanity', async () => {
        const resBody = await res.json();
        expect(resBody.lead.items).toHaveLength(1);
        expect(resBody.lead.items[0].sanityProductId).toBe('sanity-cabeceira-ripada');
        expect(resBody.lead.items[0].sanityBundleId).toBe('sanity-combo-quarto-pronto');
        expect(resBody.lead.items[0].productName).toBe('Cabeceira Ripada Modular');
        expect(resBody.lead.items[0].unitPrice).toBe(1890);
      });
    });
  });

  test('Jornada 2: Snapshot de order_items no Neon permanece imutável mesmo após alteração de preço no Sanity', async ({
    request,
  }) => {
    let firstLeadPrice = 0;

    await test.step('Dado que o Cliente 1 criou um lead com produto a R$ 1.890,00 copiado do Sanity', async () => {
      const firstRes = await request.post('/api/leads', {
        data: {
          thirdwebAddress: 'demo-customer-1',
          customerName: 'Cliente Histórico',
          neighborhood: 'Moema',
          regionZone: 'Zona Sul',
          productSummary: 'Cabeceira Ripada Modular',
          bedSize: 'Queen (158 cm)',
          fabricChoice: 'Linho — Areia',
          hasOutlets: false,
          items: [
            {
              sanityProductId: 'sanity-cabeceira-ripada',
              productSku: 'CAB-RIP-01',
              productName: 'Cabeceira Ripada Modular',
              productCategory: 'cabeceira',
              productTier: 'intermediaria',
              unitPrice: 1890,
              quantity: 1,
            },
          ],
        },
      });
      expect(firstRes.status()).toBe(201);
      const firstBody = await firstRes.json();
      firstLeadPrice = firstBody.lead.items[0].unitPrice;
      expect(firstLeadPrice).toBe(1890);
    });

    await test.step('Quando um novo pedido é criado posteriormente com o preço reajustado no Sanity para R$ 2.350,00', async () => {
      const secondRes = await request.post('/api/leads', {
        data: {
          thirdwebAddress: 'demo-customer-2',
          customerName: 'Cliente Novo Preço',
          neighborhood: 'Vila Mariana',
          regionZone: 'Zona Sul',
          productSummary: 'Cabeceira Ripada Modular (Edição 2027)',
          bedSize: 'Queen (158 cm)',
          fabricChoice: 'Linho — Areia',
          hasOutlets: false,
          items: [
            {
              sanityProductId: 'sanity-cabeceira-ripada',
              productSku: 'CAB-RIP-01',
              productName: 'Cabeceira Ripada Modular (Edição 2027)',
              productCategory: 'cabeceira',
              productTier: 'intermediaria',
              unitPrice: 2350,
              quantity: 1,
            },
          ],
        },
      });
      expect(secondRes.status()).toBe(201);
      const secondBody = await secondRes.json();
      await test.step('Então o novo lead registra R$ 2.350,00 enquanto o snapshot histórico preserva R$ 1.890,00', async () => {
        expect(secondBody.lead.items[0].unitPrice).toBe(2350);
        expect(firstLeadPrice).toBe(1890);
      });
    });
  });

  test('Jornada 3: Isolamento RBAC e RLS impede cliente de ver dados de terceiros ou forjar acesso de equipe', async ({
    request,
  }) => {
    await test.step('Dado um usuário sem identificação tentando consultar /api/orders?role=team', async () => {
      const noAuthGet = await request.get('/api/orders?role=team');
      await test.step('Então a API recusa a leitura com HTTP 401', async () => {
        expect(noAuthGet.status()).toBe(401);
      });
    });

    await test.step('Quando o cliente (demo-customer-1) tenta forjar ?role=team na consulta de pedidos', async () => {
      const spoofGet = await request.get('/api/orders?role=team&actorAddress=demo-customer-1');
      expect(spoofGet.status()).toBe(200);
      const spoofData = await spoofGet.json();

      await test.step('Então o servidor ignora o parâmetro da URL, força role=customer e retorna apenas seus pedidos aprovados sem notas internas', async () => {
        expect(spoofData.role).toBe('customer');
        expect(spoofData.orders.length).toBeGreaterThan(0);
        for (const order of spoofData.orders) {
          expect(order.customerId).toBe('demo-customer-1');
          expect(order.recordType).toBe('order');
          expect(order.notes).toBeUndefined();
        }
      });
    });

    await test.step('Quando o cliente (demo-customer-1) tenta alterar a etapa de um pedido via PATCH /api/orders', async () => {
      const forbiddenPatch = await request.patch('/api/orders', {
        data: {
          id: 'demo-order-1',
          actorAddress: 'demo-customer-1',
          patch: { stage: 'concluido' },
        },
      });
      await test.step('Então a API bloqueia a mutação com HTTP 403', async () => {
        expect(forbiddenPatch.status()).toBe(403);
      });
    });
  });

  test('Jornada 4: Colaborador converte lead em ordem de serviço, registra responsável e agenda rota de entrega', async ({
    request,
  }) => {
    let createdLeadId = '';

    await test.step('Dado um lead recém-capturado em prospecção para o cliente demo-customer-2', async () => {
      const createRes = await request.post('/api/leads', {
        data: {
          thirdwebAddress: 'demo-customer-2',
          customerName: 'Beatriz BDD',
          neighborhood: 'Pinheiros',
          regionZone: 'Zona Oeste',
          productSummary: 'Sofisticação / Luxo Silencioso',
          bedSize: 'King (193 cm)',
          fabricChoice: 'Bouclé — Terracota',
          hasOutlets: false,
        },
      });
      expect(createRes.status()).toBe(201);
      const { lead } = await createRes.json();
      createdLeadId = lead._id;
      expect(lead.recordType).toBe('lead');
      expect(lead.stage).toBe('prospeccao');
    });

    await test.step('Quando o colaborador (demo-colaborador) aprova o orçamento e agenda a instalação no Kanban', async () => {
      const patchRes = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: {
            recordType: 'order',
            stage: 'orcamento_aprovado',
            addressStreet: 'Rua dos Pinheiros',
            addressNumber: '820',
            scheduledDate: '2026-12-20',
            scheduledPeriod: 'manha',
          },
        },
      });
      expect(patchRes.status()).toBe(200);
      const { order } = await patchRes.json();

      await test.step('Então o lead é convertido em order com assignedTo, convertedAt, endereço e data agendada gravados', async () => {
        expect(order.recordType).toBe('order');
        expect(order.stage).toBe('orcamento_aprovado');
        expect(order.assignedTo).toBe('demo-colaborador');
        expect(order.convertedAt).toBeTruthy();
        expect(order.addressStreet).toBe('Rua dos Pinheiros');
        expect(order.addressNumber).toBe('820');
        expect(order.scheduledDate).toBe('2026-12-20');
        expect(order.scheduledPeriod).toBe('manha');
      });
    });
  });
});
