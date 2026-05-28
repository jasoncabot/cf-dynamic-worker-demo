import { summarizerApp, videoGeneratorApp, type ChildEnv, type ChildWorker } from './child-workers';

type AppConfig = {
	id: string;
	name: string;
	team: string;
	environment: string;
	gatewayId: string;
	limit: number;
	worker: ChildWorker;
};

const apps = new Map<string, AppConfig>([
	[
		'video-generator-app',
		{
			id: 'video-generator-app',
			name: 'Video Generator',
			team: 'digital',
			environment: 'production',
			gatewayId: 'default',
			limit: 500,
			worker: videoGeneratorApp,
		},
	],
	[
		'research-summarizer-app',
		{
			id: 'research-summarizer-app',
			name: 'Research Summarizer',
			team: 'medical',
			environment: 'production',
			gatewayId: 'default',
			limit: 1000,
			worker: summarizerApp,
		},
	],
]);

// TODO: this is in-memory and will not persist across worker restarts
// For production, consider using a durable object or a database
// it tracks the number of times each app has been used in total
const usage = new Map<string, number>();

function createChildEnv(parentEnv: Partial<Env>, app: AppConfig): ChildEnv {
	return {
		AI: {
			async run(model, input) {
				// Parent-owned AI proxy: child workers call standard Workers AI while attribution and usage are enforced here.
				const currentUsage = usage.get(app.id) ?? 0;

				if (currentUsage >= app.limit) {
					throw new Error(`Usage limit exceeded for ${app.id}`);
				}

				usage.set(app.id, currentUsage + 1);

				const metadata = {
					app_id: app.id,
					team: app.team,
					env: app.environment,
				};

				if (!parentEnv.AI) {
					return {
						model,
						input,
						gateway: {
							id: app.gatewayId,
							metadata,
						},
						dry_run: true,
					};
				}

				return parentEnv.AI.run(model, input, {
					gateway: {
						id: app.gatewayId,
						metadata,
					},
				});
			},
		},
	};
}

export default {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);
		const [, resource, appId, action] = url.pathname.split('/');

		if (url.pathname === '/') {
			return Response.json({
				name: 'Dynamic Workers AI Gateway Demo',
				description:
					'Bundled child workers call env.AI.run without gateway details; the parent worker injects AI Gateway metadata and enforces per-app usage limits.',
				endpoints: ['/apps', '/apps/video-generator-app/run', '/apps/research-summarizer-app/run'],
			});
		}

		if (url.pathname === '/apps') {
			return Response.json({
				apps: [...apps.values()].map((app) => ({
					id: app.id,
					name: app.name,
					team: app.team,
					env: app.environment,
					gateway_id: app.gatewayId,
					usage: usage.get(app.id) ?? 0,
					limit: app.limit,
				})),
			});
		}

		if (resource === 'apps' && appId && action === 'run') {
			const app = apps.get(appId);

			if (!app) {
				return Response.json({ error: `Unknown app: ${appId}` }, { status: 404 });
			}

			try {
				return await app.worker.fetch(request, createChildEnv(env, app));
			} catch (error) {
				const message = error instanceof Error ? error.message : 'Child worker failed';
				return Response.json({ error: message }, { status: 429 });
			}
		}

		return Response.json({ error: 'Not found' }, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
