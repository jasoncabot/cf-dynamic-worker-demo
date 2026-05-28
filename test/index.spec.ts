import {
	env,
	SELF,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe("Dynamic Workers AI Gateway demo", () => {
	it("describes the demo", async () => {
		const request = new IncomingRequest("http://example.com");
		const response = await worker.fetch(request, env);
		expect(await response.json()).toMatchObject({
			name: "Dynamic Workers AI Gateway Demo",
			endpoints: ["/apps", "/apps/video-generator-app/run", "/apps/research-summarizer-app/run"],
		});
	});

	it("lists bundled child apps", async () => {
		const response = await SELF.fetch("https://example.com/apps");
		expect(await response.json()).toMatchObject({
			apps: [
				{
					id: "video-generator-app",
					team: "digital",
					gateway_id: "default",
					limit: 500,
				},
				{
					id: "research-summarizer-app",
					team: "medical",
					gateway_id: "default",
					limit: 1000,
				},
			],
		});
	});

	it("runs child AI calls through parent-provided gateway metadata in dry-run mode", async () => {
		const request = new IncomingRequest("http://example.com/apps/video-generator-app/run", {
			method: "POST",
			body: JSON.stringify({
				model: "bytedance/seedance-2.0",
				prompt: "Create a 10 second explainer video.",
			}),
		});
		const response = await worker.fetch(request, {} as Env);
		expect(await response.json()).toMatchObject({
			app: "video-generator-app",
			response: {
				model: "bytedance/seedance-2.0",
				input: {
					prompt: "Create a 10 second explainer video.",
				},
				gateway: {
					id: "default",
					metadata: {
						app_id: "video-generator-app",
						team: "digital",
						env: "production",
					},
				},
				dry_run: true,
			},
		});
	});
});
