export const DEFAULT_FROM = 'DGBACKERY&CAKE <recetario@dgbakerycake.com>';
export const DEFAULT_REPLY_TO = 'dgbakerycake@gmail.com';
export const SITE_ORIGIN = 'https://www.dgbakerycake.com';
export const RESEND_API_BASE = 'https://api.resend.com';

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

	const recipeBlockHtml = cleanTitle
		? `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#50453b;">Esta semana en el recetario: <strong style="color:#1e1b13;">${escapeHtml(cleanTitle)}</strong>.</p>`
		: `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#50453b;">Ya estás en la lista para recibir cada nueva receta de la pastelería directamente en tu correo.</p>`;

	const ctaLabel = cleanTitle ? 'Ver receta completa' : 'Explorar el recetario';

	const html = `<!doctype html>
<html lang="es">
<body style="margin:0;padding:24px;background-color:#fff8ef;font-family:Georgia,'Times New Roman',serif;color:#1e1b13;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #e9ddd0;border-radius:20px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px;background-color:#f5edde;border-bottom:1px solid #e9ddd0;">
        <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#b42318;font-weight:700;">DGBACKERY&amp;CAKE · Valencia</p>
        <h1 style="margin:0;font-size:26px;line-height:1.25;color:#1e1b13;">Recetario de la semana</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;font-family:Arial,sans-serif;">
        <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#1e1b13;">Hola,</p>
        ${recipeBlockHtml}
        <p style="margin:0 0 24px;">
          <a href="${escapeHtml(safeUrl)}" style="display:inline-block;padding:12px 24px;background-color:#1e1b13;color:#ffffff;text-decoration:none;border-radius:999px;font-size:15px;font-weight:600;">${ctaLabel}</a>
        </p>
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#50453b;">Si prefieres pedir la torta o el postre ya hecho, escríbenos por WhatsApp o responde directamente a este correo.</p>
        <p style="margin:0;font-size:12px;line-height:1.5;color:#5c5148;">Enviado por DGBACKERY&amp;CAKE desde recetario@dgbakerycake.com.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

	const textLines = [
		'DGBACKERY&CAKE — Recetario de la semana',
		'',
		cleanTitle
			? `Esta semana en el recetario: ${cleanTitle}`
			: 'Ya estás en la lista para recibir cada nueva receta de la pastelería.',
		`Léela aquí: ${safeUrl}`,
		'',
		'Si prefieres encargarla hecha, responde a este correo o contáctanos en https://www.dgbakerycake.com/contacto/',
	];

	const payload = {
		from,
		to: [email],
		subject,
		html,
		text: textLines.join('\n'),
	};

	if (replyTo) {
		payload.reply_to = replyTo;
	}

	return payload;
}

async function registerResendContact({ apiKey, email, segmentId, fetchImpl }) {
	const body = {
		email,
		unsubscribed: false,
	};
	if (segmentId) {
		body.segments = [{ id: segmentId }];
	}

	const res = await fetchImpl(`${RESEND_API_BASE}/contacts`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			'User-Agent': 'dgbakerycake-recetario/1.0',
		},
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		const detail = await res.text().catch(() => '');
		// No bloquea el envío si la API key es solo de envío o el contacto ya existe.
		console.warn(`Resend contacts sync (${res.status}): ${detail}`);
	}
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

	const response = await fetchImpl(`${RESEND_API_BASE}/emails`, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
			'User-Agent': 'dgbakerycake-recetario/1.0',
		},
		body: JSON.stringify(payload),
	});

	if (!response.ok) {
		const errBody = await response.text().catch(() => '');
		throw new Error(`Resend API error (${response.status}): ${errBody}`);
	}

	return response.json();
}
