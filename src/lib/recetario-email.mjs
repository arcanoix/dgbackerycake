export const DEFAULT_FROM = 'DGBACKERY&CAKE <recetario@dgbakerycake.com>';
export const DEFAULT_REPLY_TO = 'dgbakerycake@gmail.com';
export const SITE_ORIGIN = 'https://www.dgbakerycake.com';
export const RESEND_API_BASE = 'https://api.resend.com';
const USER_AGENT = 'dgbakerycake-recetario/1.0';
const BATCH_LIMIT = 100;

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]{2,}$/;

export function normalizeEmail(value) {
	if (typeof value !== 'string') return null;
	const cleaned = value.trim().toLowerCase();
	if (!cleaned || cleaned.length > 320) return null;
	return EMAIL_RE.test(cleaned) ? cleaned : null;
}

export function sanitizeRecipeUrl(rawUrl) {
	const fallback = `${SITE_ORIGIN}/recetario/`;
	if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
	try {
		const parsed = new URL(rawUrl.trim(), SITE_ORIGIN);
		if (parsed.origin !== SITE_ORIGIN) return fallback;
		if (!parsed.pathname.startsWith('/recetario/')) return fallback;
		return parsed.href;
	} catch {
		return fallback;
	}
}

export function escapeHtml(value) {
	return String(value)
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

function unquoteYaml(value) {
	const trimmed = value.trim();
	if (
		(trimmed.startsWith('"') && trimmed.endsWith('"')) ||
		(trimmed.startsWith("'") && trimmed.endsWith("'"))
	) {
		return trimmed.slice(1, -1).replaceAll('\\"', '"');
	}
	return trimmed;
}

export function parseRecipeFrontmatter(raw) {
	if (typeof raw !== 'string') return null;
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!match) return null;
	const block = match[1];
	const titleMatch = block.match(/^title:\s*(.+)$/m);
	const descMatch = block.match(/^description:\s*(.+)$/m);
	const draftMatch = block.match(/^draft:\s*(true|false)\s*$/m);
	const title = titleMatch ? unquoteYaml(titleMatch[1]) : '';
	const description = descMatch ? unquoteYaml(descMatch[1]) : '';
	// En src/content.config.ts el valor por defecto de draft es true.
	const draft = draftMatch ? draftMatch[1] === 'true' : true;
	return { title, description, draft };
}

function renderEmailShell({ heading, bodyHtml, ctaLabel, ctaUrl, footerExtraHtml = '' }) {
	return `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background-color:#fff8ef;font-family:Georgia,'Times New Roman',serif;color:#1e1b13;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e9ddd0;border-radius:20px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px;background-color:#f5edde;border-bottom:1px solid #e9ddd0;">
        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#b42318;font-weight:700;">DGBACKERY&amp;CAKE · Valencia</p>
        <h1 style="margin:0;font-size:26px;line-height:1.25;color:#1e1b13;">${escapeHtml(heading)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;font-family:Arial,sans-serif;">
        ${bodyHtml}
        <p style="margin:0 0 24px;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 24px;background-color:#1e1b13;color:#ffffff;text-decoration:none;border-radius:999px;font-size:15px;font-weight:600;">${escapeHtml(ctaLabel)}</a>
        </p>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#50453b;">Si prefieres pedir la torta o el postre ya hecho, responde a este correo o contáctanos en la web.</p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#5c5148;">Enviado por DGBACKERY&amp;CAKE desde recetario@dgbakerycake.com.${footerExtraHtml}</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildWelcomeEmail({
	email,
	recipeTitle,
	recipeUrl,
	from = DEFAULT_FROM,
	replyTo = DEFAULT_REPLY_TO,
}) {
	const safeUrl = sanitizeRecipeUrl(recipeUrl);
	const cleanTitle =
		typeof recipeTitle === 'string' && recipeTitle.trim()
			? recipeTitle.trim().slice(0, 140)
			: '';

	const subject = cleanTitle
		? `Recetario DGBACKERY&CAKE: ${cleanTitle}`
		: '¡Bienvenida al Recetario de DGBACKERY&CAKE!';

	const introHtml = cleanTitle
		? `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#50453b;">Gracias por suscribirte. Esta semana en el recetario: <strong style="color:#1e1b13;">${escapeHtml(cleanTitle)}</strong>.</p>`
		: `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#50453b;">Ya estás en la lista para recibir cada nueva receta de la pastelería directamente en tu correo.</p>`;

	const ctaLabel = cleanTitle ? 'Ver receta completa' : 'Explorar el recetario';

	const html = renderEmailShell({
		heading: 'Recetario de la semana',
		bodyHtml: `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1e1b13;">Hola,</p>${introHtml}`,
		ctaLabel,
		ctaUrl: safeUrl,
	});

	const text = [
		'DGBACKERY&CAKE — Recetario de la semana',
		'',
		cleanTitle
			? `Gracias por suscribirte. Esta semana en el recetario: ${cleanTitle}`
			: 'Ya estás en la lista para recibir cada nueva receta de la pastelería.',
		`Léela aquí: ${safeUrl}`,
		'',
		'Si prefieres encargarla hecha, responde a este correo o contáctanos en https://www.dgbakerycake.com/contacto/',
	].join('\n');

	const payload = { from, to: [email], subject, html, text };
	if (replyTo) payload.reply_to = replyTo;
	return payload;
}

export function buildRecipeIssueEmail({
	slug,
	title,
	description,
	from = DEFAULT_FROM,
	replyTo = DEFAULT_REPLY_TO,
	includeBroadcastUnsubscribe = false,
}) {
	const cleanSlug = String(slug).replace(/^\/+|\/+$/g, '');
	const recipeUrl = sanitizeRecipeUrl(`/recetario/${cleanSlug}/`);
	const cleanTitle = String(title || '').trim() || 'Nueva receta';
	const cleanDesc = String(description || '').trim();
	const subject = `Nueva receta en DGBACKERY&CAKE: ${cleanTitle}`;

	const descHtml = cleanDesc
		? `<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#50453b;">${escapeHtml(cleanDesc)}</p>`
		: '';
	const footerExtraHtml = includeBroadcastUnsubscribe
		? ' <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#5c5148;">Darse de baja</a>.'
		: '';

	const html = renderEmailShell({
		heading: cleanTitle,
		bodyHtml: `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#1e1b13;">Acabamos de publicar una nueva receta en el recetario de la pastelería:</p>${descHtml}`,
		ctaLabel: 'Leer receta paso a paso',
		ctaUrl: recipeUrl,
		footerExtraHtml,
	});

	const textLines = [
		`DGBACKERY&CAKE — ${cleanTitle}`,
		'',
		'Acabamos de publicar una nueva receta en el recetario:',
		...(cleanDesc ? [cleanDesc, ''] : []),
		`Léela completa aquí: ${recipeUrl}`,
	];
	if (includeBroadcastUnsubscribe) {
		textLines.push('', 'Para dejar de recibir estos correos: {{{RESEND_UNSUBSCRIBE_URL}}}');
	}

	const payload = {
		from,
		subject,
		html,
		text: textLines.join('\n'),
	};
	if (replyTo) payload.reply_to = replyTo;
	return payload;
}

async function resendRequest({ apiKey, path, method = 'POST', body, fetchImpl = fetch }) {
	return fetchImpl(`${RESEND_API_BASE}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			'User-Agent': USER_AGENT,
		},
		...(body !== undefined ? { body: JSON.stringify(body) } : {}),
	});
}

async function registerResendContact({ apiKey, email, segmentId, fetchImpl }) {
	const body = { email, unsubscribed: false };
	if (segmentId) body.segments = [{ id: segmentId }];

	const res = await resendRequest({ apiKey, path: '/contacts', body, fetchImpl });
	if (!res.ok) {
		const detail = await res.text().catch(() => '');
		// No bloquea el envío si la API key es solo de envío o el contacto ya existe.
		console.warn(`Resend contacts sync (${res.status}): ${detail}`);
	}
}

export async function listActiveContacts({ apiKey, segmentId, fetchImpl = fetch }) {
	const emails = [];
	let after = '';

	for (;;) {
		const params = new URLSearchParams({ limit: '100' });
		if (segmentId) params.set('segment_id', segmentId);
		if (after) params.set('after', after);

		const res = await resendRequest({
			apiKey,
			path: `/contacts?${params.toString()}`,
			method: 'GET',
			fetchImpl,
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			throw new Error(`Resend list contacts error (${res.status}): ${detail}`);
		}

		const json = await res.json();
		const rows = Array.isArray(json?.data) ? json.data : [];
		for (const row of rows) {
			if (row && row.unsubscribed !== true && typeof row.email === 'string') {
				emails.push(row.email);
			}
		}
		if (!json?.has_more || rows.length === 0) break;
		const lastId = rows[rows.length - 1]?.id;
		if (!lastId) break;
		after = lastId;
	}

	return [...new Set(emails)];
}

export async function sendRecetarioWelcome({
	apiKey,
	email,
	recipeTitle,
	recipeUrl,
	from = DEFAULT_FROM,
	replyTo = DEFAULT_REPLY_TO,
	segmentId,
	fetchImpl = fetch,
}) {
	if (!apiKey) {
		throw new Error('Falta RESEND_API_KEY en el servidor.');
	}

	try {
		await registerResendContact({ apiKey, email, segmentId, fetchImpl });
	} catch (error) {
		console.warn('Error al registrar contacto en Resend:', error);
	}

	const payload = buildWelcomeEmail({
		email,
		recipeTitle,
		recipeUrl,
		from,
		replyTo,
	});

	const response = await resendRequest({
		apiKey,
		path: '/emails',
		body: payload,
		fetchImpl,
	});

	if (!response.ok) {
		const errBody = await response.text().catch(() => '');
		throw new Error(`Resend API error (${response.status}): ${errBody}`);
	}

	return response.json();
}

export async function sendPublishedRecipe({
	apiKey,
	slug,
	title,
	description,
	from = DEFAULT_FROM,
	replyTo = DEFAULT_REPLY_TO,
	segmentId,
	dryRun = false,
	fetchImpl = fetch,
}) {
	if (!apiKey && !dryRun) {
		throw new Error('Falta RESEND_API_KEY.');
	}

	if (segmentId) {
		const issue = buildRecipeIssueEmail({
			slug,
			title,
			description,
			from,
			replyTo,
			includeBroadcastUnsubscribe: true,
		});
		const broadcastBody = {
			segment_id: segmentId,
			...issue,
			send: true,
		};
		if (dryRun) {
			return { mode: 'broadcast-dry-run', payload: broadcastBody };
		}
		const res = await resendRequest({
			apiKey,
			path: '/broadcasts',
			body: broadcastBody,
			fetchImpl,
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			throw new Error(`Resend broadcast error (${res.status}): ${detail}`);
		}
		const data = await res.json();
		return { mode: 'broadcast', id: data.id };
	}

	const issue = buildRecipeIssueEmail({
		slug,
		title,
		description,
		from,
		replyTo,
		includeBroadcastUnsubscribe: false,
	});

	if (dryRun) {
		const previewEmails = apiKey
			? await listActiveContacts({ apiKey, fetchImpl })
			: [];
		return {
			mode: 'batch-dry-run',
			recipients: previewEmails.length,
			subject: issue.subject,
		};
	}

	const recipients = await listActiveContacts({ apiKey, fetchImpl });
	if (recipients.length === 0) {
		return { mode: 'empty', sent: 0 };
	}

	if (recipients.length === 1) {
		const res = await resendRequest({
			apiKey,
			path: '/emails',
			body: { ...issue, to: [recipients[0]] },
			fetchImpl,
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			throw new Error(`Resend API error (${res.status}): ${detail}`);
		}
		return { mode: 'single', sent: 1 };
	}

	let sent = 0;
	for (let i = 0; i < recipients.length; i += BATCH_LIMIT) {
		const chunk = recipients.slice(i, i + BATCH_LIMIT).map((email) => ({
			...issue,
			to: [email],
		}));
		const res = await resendRequest({
			apiKey,
			path: '/emails/batch',
			body: chunk,
			fetchImpl,
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => '');
			throw new Error(`Resend batch error (${res.status}): ${detail}`);
		}
		sent += chunk.length;
	}

	return { mode: 'batch', sent };
}
