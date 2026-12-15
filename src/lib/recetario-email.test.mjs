import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	DEFAULT_FROM,
	DEFAULT_REPLY_TO,
	SITE_ORIGIN,
	buildWelcomeEmail,
	normalizeEmail,
	sanitizeRecipeUrl,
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
	const sentBody = JSON.parse(calls[1].init.body);
	assert.equal(sentBody.from, DEFAULT_FROM);
	assert.deepEqual(sentBody.to, ['ana@example.com']);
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
