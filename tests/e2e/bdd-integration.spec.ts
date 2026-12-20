import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  formatScheduleDisplay,
  getNextPendingSubstage,
  groupLogisticsRoutes,
  isFabricationChecklistComplete,
  normalizeFabricationChecklist,
} from '@/domain/order-rules';
import { signSessionToken } from '@/lib/session';
import type { KanbanOrder } from '@/types/order';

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
        const roleRes = await request.get('/api/auth/role?address=demo-customer-1');
        const { user } = await roleRes.json();
        leadId = body.lead._id;
        expect(leadId).toBeTruthy();
        expect(body.lead.customerId).toBe(user.id);
        expect(body.lead.recordType).toBe('lead');
        expect(body.lead.stage).toBe('prospeccao');
        expect(body.lead.addressStreet).toBe('Alameda Campinas');
        expect(body.lead.city).toBe('São Paulo');
        expect(user.addressStreet).toBe('Alameda Campinas');
        expect(user.addressNumber).toBe('540');
        expect(user.neighborhood).toBe('Jardins');
        expect(user.zipCode).toBe('01404-000');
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
      const roleRes = await request.get('/api/auth/role?address=demo-customer-1');
      const { user } = await roleRes.json();
      const spoofGet = await request.get('/api/orders?role=team&actorAddress=demo-customer-1');
      expect(spoofGet.status()).toBe(200);
      const spoofData = await spoofGet.json();

      await test.step('Então o servidor ignora o parâmetro da URL, força role=customer e retorna apenas seus pedidos aprovados sem notas internas', async () => {
        expect(spoofData.role).toBe('customer');
        for (const order of spoofData.orders) {
          expect(order.customerId).toBe(user.id);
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
        const colabRes = await request.get('/api/auth/role?address=demo-colaborador');
        const { user: colabUser } = await colabRes.json();
        expect(order.recordType).toBe('order');
        expect(order.stage).toBe('orcamento_aprovado');
        expect(order.assignedTo).toBe(colabUser.id);
        expect(order.convertedAt).toBeTruthy();
        expect(order.addressStreet).toBe('Rua dos Pinheiros');
        expect(order.addressNumber).toBe('820');
        expect(order.scheduledDate).toBe('2026-12-20');
        expect(order.scheduledPeriod).toBe('manha');
      });
    });

    await test.step('Quando tenta avançar para Em Fabricação sem Sinal pago/Quitado + código da transação, Então a API bloqueia com HTTP 400', async () => {
      const blockedFab = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: { stage: 'fabricacao' },
        },
      });
      expect(blockedFab.status()).toBe(400);
    });

    await test.step('Quando registra Sinal pago com código PIX-SINAL-123 e avança para Em Fabricação, Então libera a transição', async () => {
      const allowedFab = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: {
            paymentStatus: 'partial',
            paymentCode: 'PIX-SINAL-123',
            stage: 'fabricacao',
          },
        },
      });
      expect(allowedFab.status()).toBe(200);
      const { order } = await allowedFab.json();
      expect(order.stage).toBe('fabricacao');
      expect(order.paymentStatus).toBe('partial');
      expect(order.paymentCode).toBe('PIX-SINAL-123');
    });

    await test.step('Quando tenta ir para Logística com checklist parcial, Então bloqueia com HTTP 400 e libera ao concluir todas as subtarefas', async () => {
      const partialChecklistRes = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: {
            fabricationChecklist: {
              corte_marcenaria: true,
              estofamento: true,
            },
          },
        },
      });
      expect(partialChecklistRes.status()).toBe(200);
      const { order: partialOrder } = await partialChecklistRes.json();
      expect(partialOrder.fabricationCompleted).toBe(false);
      expect(partialOrder.fabricationSubstage).toBe('acabamento');
      expect(partialOrder.fabricationChecklist?.corte_marcenaria).toBe(true);
      expect(partialOrder.fabricationChecklist?.estofamento).toBe(true);

      const blockedLog = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: { stage: 'logistica_instalacao' },
        },
      });
      expect(blockedLog.status()).toBe(400);

      const allowedLog = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: {
            fabricationChecklist: {
              acabamento: true,
              checklist_qualidade: true,
            },
            stage: 'logistica_instalacao',
          },
        },
      });
      expect(allowedLog.status()).toBe(200);
      const { order } = await allowedLog.json();
      expect(order.stage).toBe('logistica_instalacao');
      expect(order.fabricationCompleted).toBe(true);
      expect(order.fabricationChecklist?.checklist_qualidade).toBe(true);
    });

    await test.step('Quando tenta concluir o pedido ainda como Sinal pago, Então bloqueia com HTTP 400 e libera ao marcar como Quitado', async () => {
      const blockedDone = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: { stage: 'concluido' },
        },
      });
      expect(blockedDone.status()).toBe(400);

      const allowedDone = await request.patch('/api/orders', {
        data: {
          id: createdLeadId,
          actorAddress: 'demo-colaborador',
          patch: {
            paymentStatus: 'paid',
            paymentCode: 'PIX-QUITACAO-999',
            stage: 'concluido',
          },
        },
      });
      expect(allowedDone.status()).toBe(200);
      const { order } = await allowedDone.json();
      expect(order.stage).toBe('concluido');
      expect(order.paymentStatus).toBe('paid');
      expect(order.paymentCode).toBe('PIX-QUITACAO-999');
    });
  });

  test('Jornada 5: Health Check (/api/health) exige perfil admin/team e reporta status real dos serviços', async ({
    request,
  }) => {
    await test.step('Dado uma requisição sem identificação, Então retorna HTTP 401', async () => {
      const unauth = await request.get('/api/health');
      expect(unauth.status()).toBe(401);
    });

    await test.step('Quando um cliente comum consulta /api/health, Então retorna HTTP 403', async () => {
      const forbidden = await request.get('/api/health?actorAddress=demo-customer-1');
      expect(forbidden.status()).toBe(403);
    });

    await test.step('Quando o colaborador/admin consulta /api/health sem parâmetro, Então verifica Neon, Backend, Sanity e thirdweb sem chamar QuickNode', async () => {
      const adminRes = await request.get('/api/health?actorAddress=demo-colaborador');
      expect([200, 503]).toContain(adminRes.status());
      const body = await adminRes.json();
      expect(body.checks).toHaveProperty('neon');
      expect(body.checks).toHaveProperty('backend');
      expect(body.checks).toHaveProperty('sanity');
      expect(body.checks).toHaveProperty('thirdweb');
      expect(body.checks).not.toHaveProperty('quicknode');
    });

    await test.step('Quando solicita explicitamente ?includeQuickNode=true, Então inclui o diagnóstico da QuickNode', async () => {
      const rpcRes = await request.get(
        '/api/health?actorAddress=demo-colaborador&includeQuickNode=true'
      );
      expect([200, 503]).toContain(rpcRes.status());
      const body = await rpcRes.json();
      expect(body.checks).toHaveProperty('quicknode');
    });
  });

  test('Jornada 6: Agrupamento de rotas em Logística & Instalação separa múltiplos grupos por data e região', async ({
    request,
  }) => {
    const createdIds: string[] = [];

    const fixtures = [
      {
        customerName: 'Rota Sul Noite',
        neighborhood: 'Vila Mariana',
        regionZone: 'Zona Sul',
        scheduledDate: '2026-12-22',
        scheduledPeriod: 'noite',
      },
      {
        customerName: 'Rota Sul Manhã',
        neighborhood: 'Moema',
        regionZone: 'Zona Sul',
        scheduledDate: '2026-12-22',
        scheduledPeriod: 'manha',
      },
      {
        customerName: 'Rota Sul Tarde',
        neighborhood: 'Brooklin',
        regionZone: 'Zona Sul',
        scheduledDate: '2026-12-22',
        scheduledPeriod: 'tarde',
      },
      {
        customerName: 'Rota Oeste Tarde',
        neighborhood: 'Pinheiros',
        regionZone: 'Zona Oeste',
        scheduledDate: '2026-12-22',
        scheduledPeriod: 'tarde',
      },
      {
        customerName: 'Rota Norte Noite',
        neighborhood: 'Santana',
        regionZone: 'Zona Norte',
        scheduledDate: '2026-12-23',
        scheduledPeriod: 'noite',
      },
      {
        customerName: 'Rota Norte Manhã',
        neighborhood: 'Tucuruvi',
        regionZone: 'Zona Norte',
        scheduledDate: '2026-12-23',
        scheduledPeriod: 'manha',
      },
      {
        customerName: 'Rota Centro Manhã',
        neighborhood: 'Higienópolis',
        regionZone: 'Centro',
        scheduledDate: '2026-12-24',
        scheduledPeriod: 'manha',
      },
      {
        customerName: 'Rota Grande SP Tarde',
        neighborhood: 'Alphaville',
        regionZone: 'Grande SP',
        scheduledDate: '2026-12-26',
        scheduledPeriod: 'tarde',
      },
      {
        customerName: 'Rota Grande SP Manhã',
        neighborhood: 'Santo André',
        regionZone: 'Grande SP',
        scheduledDate: '2026-12-26',
        scheduledPeriod: 'manha',
      },
    ] as const;

    await test.step('Dado 9 pedidos persistidos no Neon em Logística & Instalação distribuídos em 4 datas e 5 regiões distintas', async () => {
      for (const item of fixtures) {
        const createRes = await request.post('/api/leads', {
          data: {
            thirdwebAddress: 'demo-customer-2',
            customerName: item.customerName,
            neighborhood: item.neighborhood,
            regionZone: item.regionZone,
            productSummary: 'Cabeceira Sob Medida',
            bedSize: 'Queen (158 cm)',
            fabricChoice: 'Linho Rústico — Areia Linho',
            hasOutlets: false,
          },
        });
        expect(createRes.status()).toBe(201);
        const { lead } = await createRes.json();
        createdIds.push(lead._id);

        const patchRes = await request.patch('/api/orders', {
          data: {
            id: lead._id,
            actorAddress: 'demo-colaborador',
            patch: {
              recordType: 'order',
              stage: 'logistica_instalacao',
              paymentStatus: 'partial',
              paymentCode: 'PIX-ROTA-01',
              fabricationCompleted: true,
              scheduledDate: item.scheduledDate,
              scheduledPeriod: item.scheduledPeriod,
            },
          },
        });
        expect(patchRes.status()).toBe(200);
      }
    });

    await test.step('Quando o colaborador consulta os pedidos e aplica o agrupamento de rotas', async () => {
      const listRes = await request.get('/api/orders?role=team&actorAddress=demo-colaborador');
      expect(listRes.status()).toBe(200);
      const { orders } = (await listRes.json()) as { orders: KanbanOrder[] };
      const scopedOrders = orders.filter((o) => createdIds.includes(o._id));
      expect(scopedOrders).toHaveLength(9);

      const groups = groupLogisticsRoutes(scopedOrders);

      await test.step('Então formam-se 5 grupos distintos ordenados por data, região e período (manhã → tarde → noite)', async () => {
        expect(groups).toHaveLength(5);

        expect(groups[0].key).toBe('2026-12-22::Zona Oeste');
        expect(groups[0].sameZoneOptimized).toBe(false);
        expect(groups[0].orders).toHaveLength(1);

        expect(groups[1].key).toBe('2026-12-22::Zona Sul');
        expect(groups[1].sameZoneOptimized).toBe(true);
        expect(groups[1].estimatedKmSaved).toBe(24);
        expect(groups[1].orders.map((o) => o.scheduledPeriod)).toEqual([
          'manha',
          'tarde',
          'noite',
        ]);

        expect(groups[2].key).toBe('2026-12-23::Zona Norte');
        expect(groups[2].sameZoneOptimized).toBe(true);
        expect(groups[2].estimatedKmSaved).toBe(22);
        expect(groups[2].orders.map((o) => o.scheduledPeriod)).toEqual(['manha', 'noite']);

        expect(groups[3].key).toBe('2026-12-24::Centro');
        expect(groups[3].sameZoneOptimized).toBe(false);
        expect(groups[3].orders).toHaveLength(1);

        expect(groups[4].key).toBe('2026-12-26::Grande SP');
        expect(groups[4].sameZoneOptimized).toBe(true);
        expect(groups[4].estimatedKmSaved).toBe(32);
        expect(groups[4].orders.map((o) => o.scheduledPeriod)).toEqual(['manha', 'tarde']);
      });
    });
  });

  test('Jornada 7: Área Administrativa (/api/admin/users) exige perfil admin e permite alterar roles', async ({
    request,
    page,
  }) => {
    const adminAddress = '0x5a806d05476c7238ab2036242b3976efcbe106d0';
    let targetUserId = '';

    await test.step('Dado uma requisição sem autenticação, Então /api/admin/users retorna HTTP 401', async () => {
      const unauth = await request.get('/api/admin/users');
      expect(unauth.status()).toBe(401);
    });

    await test.step('Quando um cliente ou colaborador tenta listar usuários, Então retorna HTTP 403', async () => {
      const customerRes = await request.get('/api/admin/users?actorAddress=demo-customer-1');
      expect(customerRes.status()).toBe(403);

      const teamRes = await request.get('/api/admin/users?actorAddress=demo-colaborador');
      expect(teamRes.status()).toBe(403);
    });

    await test.step('Quando o administrador consulta /api/admin/users e altera a role de demo-customer-2, Então atualiza com sucesso', async () => {
      const listRes = await request.get(`/api/admin/users?actorAddress=${adminAddress}`);
      expect(listRes.status()).toBe(200);
      const { users } = (await listRes.json()) as {
        users: { id: string; thirdwebAddress: string; role: string }[];
      };
      const target = users.find((u) => u.thirdwebAddress === 'demo-customer-2');
      expect(target).toBeTruthy();
      targetUserId = target!.id;

      const promoteRes = await request.patch('/api/admin/users', {
        data: { actorAddress: adminAddress, userId: targetUserId, role: 'team' },
      });
      expect(promoteRes.status()).toBe(200);
      const promoted = await promoteRes.json();
      expect(promoted.user.role).toBe('team');

      const restoreRes = await request.patch('/api/admin/users', {
        data: { actorAddress: adminAddress, userId: targetUserId, role: 'customer' },
      });
      expect(restoreRes.status()).toBe(200);
      const restored = await restoreRes.json();
      expect(restored.user.role).toBe('customer');
    });

    await test.step('Quando acessa /admin sem login no navegador, Então exibe a tela protegida de Área Administrativa', async () => {
      await page.goto('/admin');
      await expect(page.getByText('Área Administrativa')).toBeVisible();
    });
  });

  test('Jornada 8: Área do Cliente (/meus-pedidos) exibe data e período de instalação na etapa Logística & Instalação', async ({
    request,
  }) => {
    let orderId = '';

    await test.step('Dado um pedido de demo-customer-2 avançado para Logística & Instalação com data e período definidos', async () => {
      const createRes = await request.post('/api/leads', {
        data: {
          thirdwebAddress: 'demo-customer-2',
          customerName: 'Cliente Instalação BDD',
          neighborhood: 'Moema',
          regionZone: 'Zona Sul',
          productSummary: 'Cabeceira Ripada',
          bedSize: 'Queen (158 cm)',
          fabricChoice: 'Linho Areia',
          hasOutlets: true,
        },
      });
      expect(createRes.status()).toBe(201);
      const { lead } = await createRes.json();
      orderId = lead._id;

      const patchRes = await request.patch('/api/orders', {
        data: {
          id: orderId,
          actorAddress: 'demo-colaborador',
          patch: {
            recordType: 'order',
            stage: 'logistica_instalacao',
            paymentStatus: 'partial',
            paymentCode: 'PIX-INSTALACAO-01',
            fabricationCompleted: true,
            scheduledDate: '2026-12-28',
            scheduledPeriod: 'tarde',
          },
        },
      });
      expect(patchRes.status()).toBe(200);
    });

    await test.step('Quando o cliente consulta seus pedidos, Então recebe data e período formatados e fallback quando sem data', async () => {
      const res = await request.get(
        '/api/orders?role=customer&customerId=demo-customer-2&actorAddress=demo-customer-2'
      );
      expect(res.status()).toBe(200);
      const { orders } = (await res.json()) as { orders: KanbanOrder[] };
      const target = orders.find((o) => o._id === orderId);
      expect(target).toBeTruthy();
      expect(target!.stage).toBe('logistica_instalacao');
      expect(target!.scheduledDate).toBe('2026-12-28');
      expect(target!.scheduledPeriod).toBe('tarde');
      expect(formatScheduleDisplay(target!.scheduledDate, target!.scheduledPeriod)).toBe(
        '28/12/2026 · Tarde (13h–17h)'
      );
      expect(formatScheduleDisplay(undefined, undefined)).toBe('Agendamento em definição');
    });
  });

  test('Jornada 10: Pedido Em Fabricação exibe estado em andamento e checklist de subtarefas concluídas ou pendentes', async ({
    request,
  }) => {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath) && !process.env.AUTH_JWT_SECRET) {
      const secretLine = fs
        .readFileSync(envPath, 'utf8')
        .split(/\r?\n/)
        .find((l) => l.startsWith('AUTH_JWT_SECRET='));
      if (secretLine) {
        process.env.AUTH_JWT_SECRET = secretLine
          .slice('AUTH_JWT_SECRET='.length)
          .trim()
          .replace(/^['"]|['"]$/g, '');
      }
    }

    let orderId = '';
    const customerToken = await signSessionToken({
      address: 'demo-customer-2',
      userId: 'demo-customer-2',
    });
    const teamToken = await signSessionToken({
      address: 'demo-colaborador',
      userId: 'demo-colaborador',
    });

    await test.step('Dado um pedido de demo-customer-2 em Em Fabricação com 2 de 4 subtarefas concluídas', async () => {
      const createRes = await request.post('/api/leads', {
        headers: { Authorization: `Bearer ${customerToken}` },
        data: {
          customerName: 'Cliente Checklist BDD',
          neighborhood: 'Pinheiros',
          regionZone: 'Zona Oeste',
          productSummary: 'Start / Padrão + Combo Quarto Pronto',
          bedSize: 'Queen (158 cm)',
          fabricChoice: 'Linho Rústico — Off-White',
          hasOutlets: true,
        },
      });
      expect(createRes.status()).toBe(201);
      const { lead } = await createRes.json();
      orderId = lead._id;

      const patchRes = await request.patch('/api/orders', {
        headers: { Authorization: `Bearer ${teamToken}` },
        data: {
          id: orderId,
          patch: {
            recordType: 'order',
            stage: 'fabricacao',
            paymentStatus: 'partial',
            paymentCode: 'PIX-FAB-10',
            fabricationChecklist: {
              corte_marcenaria: true,
              estofamento: true,
              acabamento: false,
              checklist_qualidade: false,
            },
          },
        },
      });
      expect(patchRes.status()).toBe(200);
    });

    await test.step('Quando o cliente consulta seus pedidos, Então vê o pedido em andamento com checklist parcial (2/4)', async () => {
      const res = await request.get('/api/orders', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      expect(res.status()).toBe(200);
      const { orders } = (await res.json()) as { orders: KanbanOrder[] };
      const target = orders.find((o) => o._id === orderId);
      expect(target).toBeTruthy();
      expect(target!.stage).toBe('fabricacao');
      expect(target!.fabricationCompleted).toBe(false);
      expect(target!.fabricationSubstage).toBe('acabamento');

      const checklist = normalizeFabricationChecklist(
        target!.fabricationChecklist,
        target!.fabricationCompleted
      );
      expect(checklist).toEqual({
        corte_marcenaria: true,
        estofamento: true,
        acabamento: false,
        checklist_qualidade: false,
      });
      expect(isFabricationChecklistComplete(checklist)).toBe(false);
      expect(getNextPendingSubstage(checklist)).toBe('acabamento');
    });

    await test.step('Quando a equipe tenta avançar com checklist incompleto bloqueia (400) e libera ao concluir todas as subtarefas', async () => {
      const blockedRes = await request.patch('/api/orders', {
        headers: { Authorization: `Bearer ${teamToken}` },
        data: {
          id: orderId,
          patch: { stage: 'logistica_instalacao' },
        },
      });
      expect(blockedRes.status()).toBe(400);

      const allowedRes = await request.patch('/api/orders', {
        headers: { Authorization: `Bearer ${teamToken}` },
        data: {
          id: orderId,
          patch: {
            fabricationChecklist: {
              acabamento: true,
              checklist_qualidade: true,
            },
            stage: 'logistica_instalacao',
          },
        },
      });
      expect(allowedRes.status()).toBe(200);
      const { order } = await allowedRes.json();
      expect(order.stage).toBe('logistica_instalacao');
      expect(order.fabricationCompleted).toBe(true);
      expect(order.fabricationChecklist).toEqual({
        corte_marcenaria: true,
        estofamento: true,
        acabamento: true,
        checklist_qualidade: true,
      });
    });
  });

  test('Jornada 9: SEO (robots, sitemap, JSON-LD) e LGPD (Privacidade, Termos e Banner de Cookies)', async ({
    page,
    request,
  }) => {
    test.setTimeout(180000);
    await test.step('Dado o domínio oficial, Então /robots.txt bloqueia áreas privadas e aponta para sitemap.xml', async () => {
      const robotsRes = await request.get('/robots.txt');
      expect(robotsRes.status()).toBe(200);
      const robotsText = await robotsRes.text();
      expect(robotsText).toContain('Disallow: /interno');
      expect(robotsText).toContain('Disallow: /admin');
      expect(robotsText).toContain('Disallow: /api/');
      expect(robotsText).toContain('sitemap.xml');

      const sitemapRes = await request.get('/sitemap.xml');
      expect(sitemapRes.status()).toBe(200);
      const sitemapXml = await sitemapRes.text();
      expect(sitemapXml).toContain('/politica-de-privacidade');
      expect(sitemapXml).toContain('/termos');
    });

    await test.step('Quando acessa a vitrine /, Então encontra JSON-LD LocalBusiness e o banner de consentimento LGPD', async () => {
      await page.goto('/');
      const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
      expect(jsonLd).toContain('Cabeceiras Top Sul Ltda.');
      expect(jsonLd).toContain('49.038.517/0001-69');
      await expect(page.getByText('Privacidade e Cookies (LGPD)')).toBeVisible();
    });

    await test.step('Quando acessa /politica-de-privacidade e /termos, Então exibe as políticas da empresa e LGPD', async () => {
      await page.goto('/politica-de-privacidade');
      await expect(page.getByRole('heading', { name: /Política de Privacidade/i })).toBeVisible();
      await page.goto('/termos');
      await expect(page.getByRole('heading', { name: /Termos de Serviço/i })).toBeVisible();
    });
  });
});
