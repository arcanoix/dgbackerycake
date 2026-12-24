export const DEFAULT_FROM: string;
export const DEFAULT_REPLY_TO: string;
export const SITE_ORIGIN: string;
export const RESEND_API_BASE: string;

export function normalizeEmail(value: unknown): string | null;
export function sanitizeRecipeUrl(rawUrl: unknown): string;
export function escapeHtml(value: unknown): string;
export function parseRecipeFrontmatter(raw: string): {
	title: string;
	description: string;
	draft: boolean;
} | null;

export interface WelcomeEmailOptions {
	email: string;
	recipeTitle?: string;
	recipeUrl?: string;
	from?: string;
	replyTo?: string;
}

export function buildWelcomeEmail(options: WelcomeEmailOptions): {
	from: string;
	to: string[];
	reply_to?: string;
	subject: string;
	html: string;
	text: string;
};

export interface RecipeIssueEmailOptions {
	slug: string;
	title: string;
	description?: string;
	from?: string;
	replyTo?: string;
	includeBroadcastUnsubscribe?: boolean;
}

export function buildRecipeIssueEmail(options: RecipeIssueEmailOptions): {
	from: string;
	reply_to?: string;
	subject: string;
	html: string;
	text: string;
};

export function listActiveContacts(options: {
	apiKey: string;
	segmentId?: string;
	fetchImpl?: typeof fetch;
}): Promise<string[]>;

export interface SendRecetarioWelcomeOptions extends WelcomeEmailOptions {
	apiKey: string;
	segmentId?: string;
	fetchImpl?: typeof fetch;
}

export function sendRecetarioWelcome(
	options: SendRecetarioWelcomeOptions
): Promise<{ id: string }>;

export interface SendPublishedRecipeOptions {
	apiKey: string;
	slug: string;
	title: string;
	description?: string;
	from?: string;
	replyTo?: string;
	segmentId?: string;
	dryRun?: boolean;
	fetchImpl?: typeof fetch;
}

export function sendPublishedRecipe(
	options: SendPublishedRecipeOptions
): Promise<Record<string, unknown>>;
