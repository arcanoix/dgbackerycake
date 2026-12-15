import {
	DEFAULT_FROM,
	DEFAULT_REPLY_TO,
	normalizeEmail,
	sendRecetarioWelcome,
} from '../src/lib/recetario-email.mjs';

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
	return Response.json(body, {
		status,
		headers: { 'Cache-Control': 'no-store' },
	});
}

export async function POST(request: Request): Promise<Response> {
	let payload: Record<string, unknown>;
	try {
		const parsed: unknown = await request.json();
		if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
			return jsonResponse({ error: 'Solicitud inválida.' }, 400);
		}
		payload = parsed as Record<string, unknown>;
	} catch {
		return jsonResponse({ error: 'El cuerpo debe ser JSON válido.' }, 400);
	}

	// Campo trampa anti-bots: responder éxito silencioso sin llamar a Resend.
	if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
		return jsonResponse({
			ok: true,
			message: '¡Listo! Revisa tu bandeja de entrada.',
		});
	}

	const email = normalizeEmail(payload.email);
	if (!email) {
		return jsonResponse({ error: 'Ingresa un correo electrónico válido.' }, 400);
	}

	if (payload.consent !== true) {
		return jsonResponse(
			{ error: 'Debes aceptar recibir el recetario por correo.' },
			400
		);
	}

	const apiKey = process.env.RESEND_API_KEY?.trim();
	if (!apiKey) {
		console.error('RESEND_API_KEY no está configurada en las variables de entorno.');
		return jsonResponse(
			{
				error:
					'El envío por correo aún no está configurado en este entorno. Puedes pedir el recetario por WhatsApp.',
			},
			503
		);
	}

	const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
	const replyTo = process.env.RESEND_REPLY_TO?.trim() || DEFAULT_REPLY_TO;
	const segmentId = process.env.RESEND_SEGMENT_ID?.trim() || undefined;

	try {
		const result = await sendRecetarioWelcome({
			apiKey,
			email,
			recipeTitle:
				typeof payload.recipeTitle === 'string' ? payload.recipeTitle : undefined,
			recipeUrl:
				typeof payload.recipeUrl === 'string' ? payload.recipeUrl : undefined,
			from,
			replyTo,
			segmentId,
		});

		return jsonResponse({
			ok: true,
			id: result.id,
			message: '¡Listo! Te enviamos un correo desde recetario@dgbakerycake.com.',
		});
	} catch (error) {
		console.error('Error enviando correo con Resend:', error);
		return jsonResponse(
			{
				error:
					'No pudimos enviar el correo en este momento. Intenta de nuevo o pídelo por WhatsApp.',
			},
			502
		);
	}
}
