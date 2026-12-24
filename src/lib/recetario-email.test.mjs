import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	DEFAULT_FROM,
	DEFAULT_REPLY_TO,
	SITE_ORIGIN,
	buildRecipeIssueEmail,
	buildWelcomeEmail,
	listActiveContacts,
	normalizeEmail,
	parseRecipeFrontmatter,
	sanitizeRecipeUrl,
	sendPublishedRecipe,
	sendRecetarioWelcome,
} from './recetario-email.mjs';
import { POST } from '../../api/recetario-subscribe.ts';

test('normalizeEmail normaliza correos válidos y rechaza inválidos', () => {
	assert.equal(normalizeEmail('  Cliente@Example.COM '), 'cliente@example.com');
	assert.equal(normalizeEmail('no-es-correo'), null);
	assert.equal(normalizeEmail('a@b'), null);
	assert.equal(normalizeEmail(''), null);
	assert.equal(normalizeEmail(null), null);
});

test('sanitizeRecipeUrl solo permite rutas de /recetario/ en el sitio oficial', () => {
	assert.equal(
		sanitizeRecipeUrl('/recetario/torta-negra-venezolana/'),
		`${SITE_ORIGIN}/recetario/torta-negra-venezolana/`
	);
	assert.equal(
		sanitizeRecipeUrl('https://evil.example/phish'),
		`${SITE_ORIGIN}/recetario/`
	);
	assert.equal(sanitizeRecipeUrl('/productos/'), `${SITE_ORIGIN}/recetario/`);
});

test('parseRecipeFrontmatter lee title, description y draft correctamente', () => {
	const parsed = parseRecipeFrontmatter(`---
title: "Torta negra venezolana"
description: 'Paso a paso'
draft: false
---
Contenido`);
	assert.deepEqual(parsed, {
		title: 'Torta negra venezolana',
		description: 'Paso a paso',
		draft: false,
	});

	const noDraft = parseRecipeFrontmatter(`---\ntitle: Borrador\n---\n`);
	assert.equal(noDraft?.draft, true);
});

test('buildWelcomeEmail usa recetario@dgbakerycake.com y escapa HTML', () => {
	const payload = buildWelcomeEmail({
		email: 'ana@example.com',
		recipeTitle: 'Torta <script>alert(1)</script>',
		recipeUrl: '/recetario/torta-negra-venezolana/',
	});

	assert.equal(payload.from, DEFAULT_FROM);
	assert.deepEqual(payload.to, ['ana@example.com']);
	assert.equal(payload.reply_to, DEFAULT_REPLY_TO);
	assert.match(payload.subject, /Torta <script>alert\(1\)<\/script>/);
	assert.ok(!payload.html.includes('<script>'));
	assert.ok(payload.html.includes('&lt;script&gt;'));
	assert.ok(payload.text.includes(`${SITE_ORIGIN}/recetario/torta-negra-venezolana/`));
});

test('buildRecipeIssueEmail genera el correo de nueva receta con enlace y baja opcional', () => {
	const issue = buildRecipeIssueEmail({
		slug: 'torta-negra-venezolana',
		title: 'Torta negra venezolana',
		description: 'Con calendario de maceración.',
		includeBroadcastUnsubscribe: true,
	});

	assert.equal(issue.from, DEFAULT_FROM);
	assert.equal(issue.subject, 'Nueva receta en DGBACKERY&CAKE: Torta negra venezolana');
	assert.ok(issue.html.includes(`${SITE_ORIGIN}/recetario/torta-negra-venezolana/`));
	assert.ok(issue.html.includes('{{{RESEND_UNSUBSCRIBE_URL}}}'));
});

test('sendRecetarioWelcome envía al endpoint oficial de Resend aunque /contacts falle', async () => {
	const calls = [];
	const fakeFetch = async (url, init) => {
		calls.push({ url, init });
		if (url.endsWith('/contacts')) {
			return new Response('forbidden', { status: 403 });
		}
		return new Response(JSON.stringify({ id: 'em_123' }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' },
		});
	};

	const result = await sendRecetarioWelcome({
		apiKey: 're_test_123',
		email: 'ana@example.com',
		recipeTitle: 'Torta negra venezolana',
		recipeUrl: '/recetario/torta-negra-venezolana/',
		segmentId: 'seg_1',
		fetchImpl: fakeFetch,
	});

	assert.equal(result.id, 'em_123');
	assert.equal(calls.length, 2);
	assert.equal(calls[0].url, 'https://api.resend.com/contacts');
	assert.equal(calls[1].url, 'https://api.resend.com/emails');
	assert.equal(calls[1].init.headers.Authorization, 'Bearer re_test_123');
});

test('listActiveContacts pagina y excluye contactos dados de baja', async () => {
	const fakeFetch = async (url) => {
		if (!url.includes('after=')) {
			return Response.json({
				data: [
					{ id: 'c1', email: 'uno@example.com', unsubscribed: false },
					{ id: 'c2', email: 'baja@example.com', unsubscribed: true },
				],
				has_more: true,
			});
		}
		return Response.json({
			data: [{ id: 'c3', email: 'dos@example.com', unsubscribed: false }],
			has_more: false,
		});
	};

	const list = await listActiveContacts({ apiKey: 're_test', fetchImpl: fakeFetch });
	assert.deepEqual(list, ['uno@example.com', 'dos@example.com']);
});

test('sendPublishedRecipe usa /broadcasts con segmentId y /emails/batch sin segmentId', async () => {
	const broadcastCalls = [];
	const broadcastRes = await sendPublishedRecipe({
		apiKey: 're_test',
		slug: 'torta-negra-venezolana',
		title: 'Torta negra',
		description: 'Navideña',
		segmentId: 'seg_99',
		fetchImpl: async (url, init) => {
			broadcastCalls.push({ url, body: JSON.parse(init.body) });
			return Response.json({ id: 'bc_1' });
		},
	});
	assert.deepEqual(broadcastRes, { mode: 'broadcast', id: 'bc_1' });
	assert.equal(broadcastCalls[0].url, 'https://api.resend.com/broadcasts');
	assert.equal(broadcastCalls[0].body.segment_id, 'seg_99');
	assert.equal(broadcastCalls[0].body.send, true);

	const batchCalls = [];
	const batchRes = await sendPublishedRecipe({
		apiKey: 're_test',
		slug: 'torta-negra-venezolana',
		title: 'Torta negra',
		description: 'Navideña',
		fetchImpl: async (url, init) => {
			batchCalls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
			if (url.includes('/contacts')) {
				return Response.json({
					data: [
						{ id: 'c1', email: 'a@example.com', unsubscribed: false },
						{ id: 'c2', email: 'b@example.com', unsubscribed: false },
					],
					has_more: false,
				});
			}
			return Response.json({ data: [{ id: 'e1' }, { id: 'e2' }] });
		},
	});
	assert.deepEqual(batchRes, { mode: 'batch', sent: 2 });
	assert.equal(batchCalls[1].url, 'https://api.resend.com/emails/batch');
	assert.equal(batchCalls[1].body.length, 2);
});

test('POST /api/recetario-subscribe valida entrada, honeypot y falta de API key', async () => {
	const makeReq = (body) =>
		new Request('https://www.dgbakerycake.com/api/recetario-subscribe/', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});

	const badEmail = await POST(makeReq({ email: 'invalido', consent: true }));
	assert.equal(badEmail.status, 400);

	const noConsent = await POST(makeReq({ email: 'ana@example.com', consent: false }));
	assert.equal(noConsent.status, 400);

	const bot = await POST(
		makeReq({ email: 'bot@example.com', consent: true, website: 'https://spam.test' })
	);
	assert.equal(bot.status, 200);
	assert.equal((await bot.json()).ok, true);

	const prevKey = process.env.RESEND_API_KEY;
	delete process.env.RESEND_API_KEY;
	try {
		const missingKey = await POST(makeReq({ email: 'ana@example.com', consent: true }));
		assert.equal(missingKey.status, 503);
	} finally {
		if (prevKey !== undefined) process.env.RESEND_API_KEY = prevKey;
	}
});
