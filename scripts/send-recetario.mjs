#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
	DEFAULT_FROM,
	DEFAULT_REPLY_TO,
	parseRecipeFrontmatter,
	sendPublishedRecipe,
} from '../src/lib/recetario-email.mjs';

const RECETARIO_DIR = 'src/content/recetario';
const ZERO_SHA = /^0+$/;

function argValue(args, flag) {
	const idx = args.indexOf(flag);
	return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : '';
}

function readGitFile(ref, filePath) {
	try {
		return execFileSync('git', ['show', `${ref}:${filePath}`], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore'],
		});
	} catch {
		return null;
	}
}

function findNewlyPublishedRecipes(beforeRef, headRef) {
	if (!beforeRef || ZERO_SHA.test(beforeRef)) return [];
	const diffOut = execFileSync(
		'git',
		['diff', '--name-only', '--diff-filter=AM', beforeRef, headRef, '--', RECETARIO_DIR],
		{ encoding: 'utf8' }
	);
	const files = diffOut
		.split(/\r?\n/)
		.map((f) => f.trim())
		.filter((f) => f.endsWith('.md') || f.endsWith('.mdx'));

	const published = [];
	for (const file of files) {
		if (!existsSync(file)) continue;
		const current = parseRecipeFrontmatter(readFileSync(file, 'utf8'));
		if (!current || current.draft) continue;

		const previousRaw = readGitFile(beforeRef, file);
		const previous = previousRaw ? parseRecipeFrontmatter(previousRaw) : null;
		const isNewlyPublished = !previous || previous.draft === true;
		if (!isNewlyPublished) continue;

		published.push({
			slug: basename(file).replace(/\.(md|mdx)$/, ''),
			title: current.title,
			description: current.description,
		});
	}
	return published;
}

function resolveManualTarget(target) {
	const candidates = [
		target,
		join(RECETARIO_DIR, target),
		join(RECETARIO_DIR, `${target}.mdx`),
		join(RECETARIO_DIR, `${target}.md`),
	];
	const file = candidates.find((c) => existsSync(c) && (c.endsWith('.md') || c.endsWith('.mdx')));
	if (!file) {
		throw new Error(`No se encontró la receta: ${target}`);
	}
	const meta = parseRecipeFrontmatter(readFileSync(file, 'utf8'));
	if (!meta) {
		throw new Error(`Frontmatter inválido en ${file}`);
	}
	if (meta.draft) {
		throw new Error(`${file} está marcada como draft: true. Pásala a false antes de enviarla.`);
	}
	return {
		slug: basename(file).replace(/\.(md|mdx)$/, ''),
		title: meta.title,
		description: meta.description,
	};
}

async function main() {
	const args = process.argv.slice(2);
	const dryRun = args.includes('--dry-run');
	const isAuto = args.includes('--auto');

	const apiKey = process.env.RESEND_API_KEY?.trim() || '';
	const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;
	const replyTo = process.env.RESEND_REPLY_TO?.trim() || DEFAULT_REPLY_TO;
	const segmentId = process.env.RESEND_SEGMENT_ID?.trim() || undefined;

	let targets = [];
	if (isAuto) {
		const beforeRef = argValue(args, '--before');
		const headRef = argValue(args, '--head') || 'HEAD';
		targets = findNewlyPublishedRecipes(beforeRef, headRef);
		if (targets.length === 0) {
			console.log('No hay recetas recién publicadas en este push.');
			return;
		}
	} else {
		const positional = args.find((a) => !a.startsWith('-'));
		if (!positional) {
			console.error(
				'Uso:\n  node scripts/send-recetario.mjs <slug-o-archivo> [--dry-run]\n  node scripts/send-recetario.mjs --auto --before <sha> [--head <sha>] [--dry-run]'
			);
			process.exit(1);
		}
		targets = [resolveManualTarget(positional)];
	}

	if (!apiKey && !dryRun) {
		throw new Error('Falta RESEND_API_KEY en el entorno.');
	}

	for (const recipe of targets) {
		const result = await sendPublishedRecipe({
			apiKey,
			slug: recipe.slug,
			title: recipe.title,
			description: recipe.description,
			from,
			replyTo,
			segmentId,
			dryRun,
		});
		console.log(`[${recipe.slug}]`, JSON.stringify(result));
	}
}

main().catch((err) => {
	console.error(err instanceof Error ? err.message : String(err));
	process.exit(1);
});
