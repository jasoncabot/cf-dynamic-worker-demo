export type ChildAi = {
	run(model: string, input: Record<string, unknown>): Promise<unknown>;
};

export type ChildEnv = {
	AI: ChildAi;
};

export type ChildWorker = {
	fetch(request: Request, env: ChildEnv): Promise<Response>;
};

type ChildRequestBody = {
	model?: string;
	prompt?: string;
	image?: string;
};

async function readChildRequest(request: Request): Promise<ChildRequestBody> {
	return request.json<ChildRequestBody>().catch(() => ({}));
}

export const videoGeneratorApp: ChildWorker = {
	async fetch(request, env) {
		const childRequest = await readChildRequest(request);
		const response = await env.AI.run(childRequest.model ?? '@cf/meta/llama-3.1-8b-instruct', {
			prompt: childRequest.prompt ?? 'Generate a storyboard for a patient education video.',
			image: childRequest.image,
		});

		return Response.json({
			app: 'video-generator-app',
			response,
		});
	},
};

export const summarizerApp: ChildWorker = {
	async fetch(request, env) {
		const childRequest = await readChildRequest(request);
		const response = await env.AI.run('@cf/facebook/bart-large-cnn', {
			input_text: childRequest.prompt ?? 'Summarize the latest internal research update.',
		});

		return Response.json({
			app: 'research-summarizer-app',
			response,
		});
	},
};
