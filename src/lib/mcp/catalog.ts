export type McpCatalogAuth = 'oauth_2.1' | 'oauth_2.1_static' | 'bearer';

export type McpCatalogCategory =
	| 'AI & media'
	| 'Google Workspace'
	| 'Productivity'
	| 'Developer'
	| 'Business & marketing';

export type McpCatalogEntry = {
	id: string;
	name: string;
	description: string;
	category: McpCatalogCategory;
	url: string;
	auth: McpCatalogAuth;
	scope?: string;
	repository?: string;
	docs?: string;
	noteKey?: string;
};

export const MCP_CATALOG_CATEGORIES: McpCatalogCategory[] = [
	'AI & media',
	'Google Workspace',
	'Productivity',
	'Developer',
	'Business & marketing'
];

export const MCP_CATALOG: McpCatalogEntry[] = [
	{
		id: 'higgsfield',
		name: 'Higgsfield',
		description: 'Image, video, audio and 3D generation through the official hosted MCP server.',
		category: 'AI & media',
		url: 'https://mcp.higgsfield.ai/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/Hikhakk/higgsfield-mcp-unified',
		docs: 'https://higgsfield.ai/mcp'
	},
	{
		id: 'cardboard',
		name: 'Cardboard',
		description: 'Edit video timelines, manage media and export projects in Cardboard.',
		category: 'AI & media',
		url: 'https://mcp.cardboard.ai/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/goerll/cardboard',
		docs: 'https://docs.cardboard.ai/mcp'
	},
	{
		id: 'gamma',
		name: 'Gamma',
		description: 'Generate presentations, documents and webpages from a prompt.',
		category: 'AI & media',
		url: 'https://mcp.gamma.app/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developers.gamma.app/docs/mcp'
	},
	{
		id: 'canva',
		name: 'Canva',
		description: 'Browse designs, folders, brand kits and assets in Canva.',
		category: 'AI & media',
		url: 'https://mcp.canva.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://www.canva.dev/docs/connect/mcp-server/'
	},
	{
		id: 'google-gmail',
		name: 'Google Workspace · Gmail',
		description: 'Search messages, manage drafts and labels, and act on Gmail threads.',
		category: 'Google Workspace',
		url: 'https://gmailmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/gmail/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-drive',
		name: 'Google Workspace · Drive',
		description: 'Search, read, upload, share and organize files in Google Drive.',
		category: 'Google Workspace',
		url: 'https://drivemcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/drive/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-docs',
		name: 'Google Workspace · Docs',
		description: 'Read document structure and text, and apply batch formatting updates.',
		category: 'Google Workspace',
		url: 'https://docsmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/docs/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-sheets',
		name: 'Google Workspace · Sheets',
		description: 'Read and update spreadsheet values, formulas and structure.',
		category: 'Google Workspace',
		url: 'https://sheetsmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/sheets/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-slides',
		name: 'Google Workspace · Slides',
		description: 'Read presentation content and create or update slides.',
		category: 'Google Workspace',
		url: 'https://slidesmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/slides/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-calendar',
		name: 'Google Workspace · Calendar',
		description: 'Read calendars, find availability, create and update events.',
		category: 'Google Workspace',
		url: 'https://calendarmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/calendar/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-chat',
		name: 'Google Workspace · Chat',
		description: 'Search spaces and messages, and act in Google Chat.',
		category: 'Google Workspace',
		url: 'https://chatmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/chat/api/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-tasks',
		name: 'Google Workspace · Tasks',
		description: 'Read and manage tasks and task lists in Google Tasks.',
		category: 'Google Workspace',
		url: 'https://tasksmcp.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/workspace/tasks/guides/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'google-people',
		name: 'Google Workspace · People',
		description: 'Look up contacts and directory profiles through the People API.',
		category: 'Google Workspace',
		url: 'https://people.googleapis.com/mcp/v1',
		auth: 'oauth_2.1_static',
		repository: 'https://github.com/google/mcp',
		docs: 'https://developers.google.com/people/v1/configure-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.googleWorkspace'
	},
	{
		id: 'notion',
		name: 'Notion',
		description: 'Search the workspace and read, create and update pages and databases.',
		category: 'Productivity',
		url: 'https://mcp.notion.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/makenotion/notion-mcp-server',
		docs: 'https://developers.notion.com/guides/mcp/get-started-with-mcp'
	},
	{
		id: 'linear',
		name: 'Linear',
		description: 'Find, create and update issues, projects and comments.',
		category: 'Productivity',
		url: 'https://mcp.linear.app/mcp',
		auth: 'oauth_2.1',
		docs: 'https://linear.app/docs/mcp'
	},
	{
		id: 'atlassian',
		name: 'Atlassian',
		description: 'Jira, Confluence, Jira Service Management, Bitbucket and Compass.',
		category: 'Productivity',
		url: 'https://mcp.atlassian.com/v2/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/atlassian/atlassian-mcp-server'
	},
	{
		id: 'figma',
		name: 'Figma',
		description: 'Inspect designs, variables and components, and generate code from frames.',
		category: 'Productivity',
		url: 'https://mcp.figma.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developers.figma.com/docs/figma-mcp-server/'
	},
	{
		id: 'miro',
		name: 'Miro',
		description: 'Read and update boards, items and collaboration context in Miro.',
		category: 'Productivity',
		url: 'https://mcp.miro.com',
		auth: 'oauth_2.1',
		docs: 'https://developers.miro.com/docs/miro-mcp'
	},
	{
		id: 'clickup',
		name: 'ClickUp',
		description: 'Search and update tasks, lists and workspaces in ClickUp.',
		category: 'Productivity',
		url: 'https://mcp.clickup.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developer.clickup.com/docs/mcp'
	},
	{
		id: 'dropbox',
		name: 'Dropbox',
		description: 'Search, read, organize and share files stored in Dropbox.',
		category: 'Productivity',
		url: 'https://mcp.dropbox.com/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'calendly',
		name: 'Calendly',
		description: 'Manage scheduling links, availability and bookings.',
		category: 'Productivity',
		url: 'https://mcp.calendly.com',
		auth: 'oauth_2.1',
		docs: 'https://developer.calendly.com/calendly-mcp-server'
	},
	{
		id: 'slack',
		name: 'Slack',
		description: 'Search messages, read channels and send or schedule messages.',
		category: 'Productivity',
		url: 'https://mcp.slack.com/mcp',
		auth: 'oauth_2.1_static',
		docs: 'https://docs.slack.dev/ai/slack-mcp-server/',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.slack'
	},
	{
		id: 'asana',
		name: 'Asana',
		description: 'Find, create and update projects, tasks and comments in Asana.',
		category: 'Productivity',
		url: 'https://mcp.asana.com/v2/mcp',
		auth: 'oauth_2.1_static',
		docs: 'https://developers.asana.com/docs/using-asanas-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.staticOAuth'
	},
	{
		id: 'box',
		name: 'Box',
		description: 'Search and work with files and folders stored in Box.',
		category: 'Productivity',
		url: 'https://mcp.box.com',
		auth: 'oauth_2.1_static',
		docs: 'https://developer.box.com/guides/box-mcp/remote',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.staticOAuth'
	},
	{
		id: 'airtable',
		name: 'Airtable',
		description: 'Read, create and update records, tables and bases.',
		category: 'Productivity',
		url: 'https://mcp.airtable.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://airtable.com/developers/web/guides/mcp'
	},
	{
		id: 'github',
		name: 'GitHub',
		description: 'Repositories, issues, pull requests, Actions, discussions and code search.',
		category: 'Developer',
		url: 'https://api.githubcopilot.com/mcp/',
		auth: 'bearer',
		repository: 'https://github.com/github/github-mcp-server',
		docs: 'https://github.com/github/github-mcp-server',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.github'
	},
	{
		id: 'sentry',
		name: 'Sentry',
		description: 'Search errors, traces and performance data, and triage Sentry issues.',
		category: 'Developer',
		url: 'https://mcp.sentry.dev/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/getsentry/sentry-mcp',
		docs: 'https://mcp.sentry.dev/'
	},
	{
		id: 'supabase',
		name: 'Supabase',
		description: 'Manage projects, databases, edge functions and branches in Supabase.',
		category: 'Developer',
		url: 'https://mcp.supabase.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/supabase-community/supabase-mcp',
		docs: 'https://supabase.com/docs/guides/getting-started/mcp'
	},
	{
		id: 'vercel',
		name: 'Vercel',
		description: 'Manage deployments, projects and documentation through Vercel MCP.',
		category: 'Developer',
		url: 'https://mcp.vercel.com',
		auth: 'oauth_2.1',
		docs: 'https://vercel.com/docs/mcp/vercel-mcp'
	},
	{
		id: 'cloudflare',
		name: 'Cloudflare',
		description: 'Inspect and manage Cloudflare developer platform resources.',
		category: 'Developer',
		url: 'https://mcp.cloudflare.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/cloudflare/mcp-server-cloudflare',
		docs: 'https://developers.cloudflare.com/agents/model-context-protocol/'
	},
	{
		id: 'context7',
		name: 'Context7',
		description: 'Fetch current, version-specific library documentation and code examples.',
		category: 'Developer',
		url: 'https://mcp.context7.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://context7.com/'
	},
	{
		id: 'hubspot',
		name: 'HubSpot',
		description: 'Search and update CRM contacts, companies, deals and tickets.',
		category: 'Business & marketing',
		url: 'https://mcp.hubspot.com',
		auth: 'oauth_2.1_static',
		docs: 'https://developers.hubspot.com/mcp',
		noteKey: 'settings.admin.integrations.mcpCatalog.notes.staticOAuth'
	},
	{
		id: 'klaviyo',
		name: 'Klaviyo',
		description: 'Work with profiles, lists, campaigns and metrics in Klaviyo.',
		category: 'Business & marketing',
		url: 'https://mcp.klaviyo.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developers.klaviyo.com/en/docs/klaviyo_mcp_server'
	},
	{
		id: 'webflow',
		name: 'Webflow',
		description: 'Inspect and update Webflow sites, pages and collections.',
		category: 'Business & marketing',
		url: 'https://mcp.webflow.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developers.webflow.com/mcp'
	},
	{
		id: 'wordpress',
		name: 'WordPress.com',
		description: 'Manage WordPress.com sites, posts, comments and media.',
		category: 'Business & marketing',
		url: 'https://public-api.wordpress.com/wpcom/v2/mcp/v1',
		auth: 'oauth_2.1',
		docs: 'https://developer.wordpress.com/docs/mcp/'
	},
	{
		id: 'wix',
		name: 'Wix',
		description: 'Read and update Wix sites, content and business data.',
		category: 'Business & marketing',
		url: 'https://mcp.wix.com/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'semrush',
		name: 'Semrush',
		description: 'SEO, keyword, competitor and domain analytics from Semrush.',
		category: 'Business & marketing',
		url: 'https://mcp.semrush.com/v2/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developer.semrush.com/api/mcp/'
	},
	{
		id: 'ahrefs',
		name: 'Ahrefs',
		description: 'Backlink, keyword and site analytics from Ahrefs.',
		category: 'Business & marketing',
		url: 'https://api.ahrefs.com/mcp/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'make',
		name: 'Make',
		description: 'Run and inspect Make automations and scenarios.',
		category: 'Business & marketing',
		url: 'https://mcp.make.com/v2',
		auth: 'oauth_2.1',
		docs: 'https://help.make.com/make-mcp-server'
	},
	{
		id: 'intercom',
		name: 'Intercom',
		description: 'Search and manage conversations, contacts and help center content.',
		category: 'Business & marketing',
		url: 'https://mcp.intercom.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://developers.intercom.com/docs/guides/mcp'
	},
	{
		id: 'neon',
		name: 'Neon',
		description: 'Provision Postgres projects and branches, run queries and inspect databases.',
		category: 'Developer',
		url: 'https://mcp.neon.tech/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/neondatabase/mcp-server-neon',
		docs: 'https://neon.com/docs/mcp'
	},
	{
		id: 'prisma',
		name: 'Prisma',
		description: 'Inspect schemas, manage Prisma Postgres databases and run migrations.',
		category: 'Developer',
		url: 'https://mcp.prisma.io/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/prisma/mcp',
		docs: 'https://www.prisma.io/docs/ai/tools/mcp-server'
	},
	{
		id: 'convex',
		name: 'Convex',
		description: 'Manage Convex projects, deployments, tables and functions.',
		category: 'Developer',
		url: 'https://mcp.convex.dev/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/get-convex/mcp',
		docs: 'https://docs.convex.dev/ai/mcp'
	},
	{
		id: 'sanity',
		name: 'Sanity',
		description: 'Query and manage content, schemas and datasets in Sanity.',
		category: 'Business & marketing',
		url: 'https://mcp.sanity.io/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/sanity-io/sanity-mcp-server',
		docs: 'https://www.sanity.io/docs/ai/mcp'
	},
	{
		id: 'contentful',
		name: 'Contentful',
		description: 'Search, create and update content, entries and assets in Contentful.',
		category: 'Business & marketing',
		url: 'https://mcp.contentful.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/contentful/contentful-mcp-server',
		docs: 'https://www.contentful.com/developers/docs/tools/mcp/'
	},
	{
		id: 'storyblok',
		name: 'Storyblok',
		description: 'Work with stories, components and spaces in Storyblok.',
		category: 'Business & marketing',
		url: 'https://mcp.storyblok.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/storyblok/mcp-server'
	},
	{
		id: 'postman',
		name: 'Postman',
		description: 'Explore collections, environments, APIs and workspaces in Postman.',
		category: 'Developer',
		url: 'https://mcp.postman.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/postmanlabs/postman-mcp-server',
		docs: 'https://learning.postman.com/docs/developer/postman-api/postman-mcp-server/'
	},
	{
		id: 'grafana',
		name: 'Grafana',
		description: 'Inspect dashboards, datasources, alerts and Prometheus metrics.',
		category: 'Developer',
		url: 'https://mcp.grafana.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/grafana/mcp-grafana'
	},
	{
		id: 'rootly',
		name: 'Rootly',
		description: 'Manage incidents, alerts, postmortems and on-call workflows in Rootly.',
		category: 'Developer',
		url: 'https://mcp.rootly.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/rootlyhq/rootly-mcp-server'
	},
	{
		id: 'semgrep',
		name: 'Semgrep',
		description: 'Scan code for security issues and inspect Semgrep findings.',
		category: 'Developer',
		url: 'https://mcp.semgrep.ai/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/semgrep/mcp',
		docs: 'https://semgrep.dev/docs/mcp'
	},
	{
		id: 'assemblyai',
		name: 'AssemblyAI',
		description: 'Transcribe audio and video, summarize and analyze media with AssemblyAI.',
		category: 'AI & media',
		url: 'https://mcp.assemblyai.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/AssemblyAI/assemblyai-mcp'
	},
	{
		id: 'huggingface',
		name: 'Hugging Face',
		description: 'Search models, datasets, Spaces and papers on Hugging Face.',
		category: 'AI & media',
		url: 'https://huggingface.co/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/huggingface/hf-mcp-server',
		docs: 'https://huggingface.co/settings/mcp'
	},
	{
		id: 'exa',
		name: 'Exa',
		description: 'Semantic web search, research and content retrieval with Exa.',
		category: 'AI & media',
		url: 'https://mcp.exa.ai/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/exa-labs/exa-mcp-server',
		docs: 'https://docs.exa.ai/reference/exa-mcp'
	},
	{
		id: 'tavily',
		name: 'Tavily',
		description: 'Web search, crawling and extraction optimized for AI agents.',
		category: 'AI & media',
		url: 'https://mcp.tavily.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/tavily-ai/tavily-mcp',
		docs: 'https://docs.tavily.com/documentation/mcp'
	},
	{
		id: 'brightdata',
		name: 'Bright Data',
		description: 'Search the web and collect structured public data with Bright Data.',
		category: 'Developer',
		url: 'https://mcp.brightdata.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/brightdata/brightdata-mcp'
	},
	{
		id: 'scrapingbee',
		name: 'ScrapingBee',
		description: 'Scrape web pages and use premium proxies through ScrapingBee.',
		category: 'Developer',
		url: 'https://mcp.scrapingbee.com/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'apify',
		name: 'Apify',
		description: 'Discover and run thousands of Apify Actors and scraping tools.',
		category: 'Developer',
		url: 'https://mcp.apify.com/',
		auth: 'oauth_2.1',
		repository: 'https://github.com/apify/actors-mcp-server',
		docs: 'https://docs.apify.com/platform/integrations/mcp'
	},
	{
		id: 'paypal',
		name: 'PayPal',
		description: 'Create and inspect PayPal invoices, orders and payment resources.',
		category: 'Business & marketing',
		url: 'https://mcp.paypal.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/paypal/paypal-mcp-server'
	},
	{
		id: 'square',
		name: 'Square',
		description: 'Manage catalog items, orders, payments and customers in Square.',
		category: 'Business & marketing',
		url: 'https://mcp.squareup.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/square/square-mcp-server',
		docs: 'https://developer.squareup.com/docs/mcp'
	},
	{
		id: 'paddle',
		name: 'Paddle',
		description: 'Manage products, prices, subscriptions and customers in Paddle.',
		category: 'Business & marketing',
		url: 'https://mcp.paddle.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/PaddleHQ/paddle-mcp-server'
	},
	{
		id: 'dodo-payments',
		name: 'Dodo Payments',
		description: 'Manage products, subscriptions, payments and customers in Dodo Payments.',
		category: 'Business & marketing',
		url: 'https://mcp.dodopayments.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://docs.dodopayments.com'
	},
	{
		id: 'monday',
		name: 'monday.com',
		description: 'Manage boards, items, subitems and updates in monday.com.',
		category: 'Productivity',
		url: 'https://mcp.monday.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/mondaycom/mcp',
		docs: 'https://developer.monday.com/apps/docs/monday-mcp'
	},
	{
		id: 'whimsical',
		name: 'Whimsical',
		description: 'Read and create boards, docs, wireframes and mind maps in Whimsical.',
		category: 'Productivity',
		url: 'https://mcp.whimsical.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://whimsical.com/mcp'
	},
	{
		id: 'heroku',
		name: 'Heroku',
		description: 'Manage Heroku apps, dynos, config vars and add-ons.',
		category: 'Developer',
		url: 'https://mcp.heroku.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/heroku/heroku-mcp-server',
		docs: 'https://devcenter.heroku.com/articles/heroku-mcp-server'
	},
	{
		id: 'netlify',
		name: 'Netlify',
		description: 'Manage Netlify sites, deploys, environment variables and domains.',
		category: 'Developer',
		url: 'https://netlify-mcp.netlify.app/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/netlify/netlify-mcp'
	},
	{
		id: 'cloudflare-browser',
		name: 'Cloudflare Browser Rendering',
		description:
			'Render pages, take screenshots and extract content with Cloudflare Browser Rendering.',
		category: 'Developer',
		url: 'https://browser.mcp.cloudflare.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/cloudflare/mcp-server-cloudflare',
		docs: 'https://developers.cloudflare.com/agents/model-context-protocol/'
	},
	{
		id: 'cloudflare-radar',
		name: 'Cloudflare Radar',
		description: 'Query Cloudflare Radar internet traffic, routing and threat data.',
		category: 'Developer',
		url: 'https://radar.mcp.cloudflare.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/cloudflare/mcp-server-cloudflare',
		docs: 'https://developers.cloudflare.com/agents/model-context-protocol/'
	},
	{
		id: 'cloudflare-observability',
		name: 'Cloudflare Observability',
		description: 'Query Cloudflare logs, metrics and observability data.',
		category: 'Developer',
		url: 'https://observability.mcp.cloudflare.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/cloudflare/mcp-server-cloudflare',
		docs: 'https://developers.cloudflare.com/agents/model-context-protocol/'
	},
	{
		id: 'resend',
		name: 'Resend',
		description: 'Send, inspect and manage transactional emails and domains in Resend.',
		category: 'Developer',
		url: 'https://mcp.resend.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/resend/resend-mcp',
		docs: 'https://resend.com/docs/mcp'
	},
	{
		id: 'fireflies',
		name: 'Fireflies',
		description: 'Search meetings, transcripts, summaries and action items in Fireflies.',
		category: 'Productivity',
		url: 'https://api.fireflies.ai/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'close',
		name: 'Close',
		description: 'Search and update leads, contacts, opportunities and tasks in Close.',
		category: 'Business & marketing',
		url: 'https://mcp.close.com/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'mobbin',
		name: 'Mobbin',
		description: 'Search mobile and web UI patterns, screens and flows in Mobbin.',
		category: 'Productivity',
		url: 'https://api.mobbin.com/mcp',
		auth: 'oauth_2.1',
		repository: 'https://github.com/mobbin/mobbin-mcp-server',
		docs: 'https://mobbin.com/mcp'
	},
	{
		id: 'supermetrics',
		name: 'Supermetrics',
		description: 'Query marketing, advertising and analytics data with Supermetrics.',
		category: 'Business & marketing',
		url: 'https://mcp.supermetrics.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://supermetrics.com/mcp'
	},
	{
		id: 'checkoutpage',
		name: 'Checkout Page',
		description: 'Create and manage checkout pages, products and payments.',
		category: 'Business & marketing',
		url: 'https://mcp.checkoutpage.com',
		auth: 'oauth_2.1',
		docs: 'https://checkoutpage.com/mcp'
	},
	{
		id: 'trackingtime',
		name: 'TrackingTime',
		description: 'Track time, manage tasks and projects and read time reports.',
		category: 'Productivity',
		url: 'https://mcp.trackingtime.co/mcp',
		auth: 'oauth_2.1'
	},
	{
		id: 'zip',
		name: 'Zip',
		description: 'Manage procurement requests, approvals and purchasing workflows in Zip.',
		category: 'Business & marketing',
		url: 'https://mcp.zip.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://zip.com/mcp'
	},
	{
		id: 'datadog',
		name: 'Datadog',
		description: 'Search logs, metrics, traces, monitors and incidents in Datadog.',
		category: 'Developer',
		url: 'https://mcp.datadoghq.com/mcp',
		auth: 'oauth_2.1',
		docs: 'https://docs.datadoghq.com/mcp_server/'
	}
];

export const MCP_CATALOG_SOURCES = [
	{
		label: 'modelcontextprotocol/servers',
		url: 'https://github.com/modelcontextprotocol/servers'
	},
	{
		label: 'punkpeye/awesome-mcp-servers',
		url: 'https://github.com/punkpeye/awesome-mcp-servers'
	},
	{
		label: 'punkpeye/awesome-remote-mcp-servers',
		url: 'https://github.com/punkpeye/awesome-remote-mcp-servers'
	},
	{
		label: 'tolkonepiu/best-of-mcp-servers',
		url: 'https://github.com/tolkonepiu/best-of-mcp-servers'
	},
	{
		label: 'google/mcp',
		url: 'https://github.com/google/mcp'
	},
	{
		label: 'taylorwilsdon/google_workspace_mcp',
		url: 'https://github.com/taylorwilsdon/google_workspace_mcp'
	},
	{
		label: 'Hikhakk/higgsfield-mcp-unified',
		url: 'https://github.com/Hikhakk/higgsfield-mcp-unified'
	},
	{
		label: 'goerll/cardboard',
		url: 'https://github.com/goerll/cardboard'
	},
	{
		label: 'wong2/awesome-mcp-servers',
		url: 'https://github.com/wong2/awesome-mcp-servers'
	},
	{
		label: 'TensorBlock/awesome-mcp-servers',
		url: 'https://github.com/TensorBlock/awesome-mcp-servers'
	},
	{
		label: 'YuzeHao2023/Awesome-MCP-Servers',
		url: 'https://github.com/YuzeHao2023/Awesome-MCP-Servers'
	},
	{
		label: 'mcp-finder/awesome-mcp-servers',
		url: 'https://github.com/mcp-finder/awesome-mcp-servers'
	},
	{
		label: 'Sagargupta16/awesome-mcp-servers',
		url: 'https://github.com/Sagargupta16/awesome-mcp-servers'
	},
	{
		label: 'TrueHaiq/awesome-mcp',
		url: 'https://github.com/TrueHaiq/awesome-mcp'
	},
	{
		label: 'BrethofAI/awesome-mcp-servers',
		url: 'https://github.com/BrethofAI/awesome-mcp-servers'
	},
	{
		label: 'modelcontextprotocol/servers-archived',
		url: 'https://github.com/modelcontextprotocol/servers-archived'
	},
	{
		label: 'microsoft/mcp',
		url: 'https://github.com/microsoft/mcp'
	},
	{
		label: 'Azure/azure-mcp',
		url: 'https://github.com/Azure/azure-mcp'
	},
	{
		label: 'stripe/agent-toolkit',
		url: 'https://github.com/stripe/agent-toolkit'
	},
	{
		label: 'atlassian/atlassian-mcp-server',
		url: 'https://github.com/atlassian/atlassian-mcp-server'
	},
	{
		label: 'github/github-mcp-server',
		url: 'https://github.com/github/github-mcp-server'
	},
	{
		label: 'apify/actors-mcp-server',
		url: 'https://github.com/apify/actors-mcp-server'
	},
	{
		label: 'neondatabase/mcp-server-neon',
		url: 'https://github.com/neondatabase/mcp-server-neon'
	},
	{
		label: 'mongodb-js/mongodb-mcp-server',
		url: 'https://github.com/mongodb-js/mongodb-mcp-server'
	},
	{
		label: 'huggingface/hf-mcp-server',
		url: 'https://github.com/huggingface/hf-mcp-server'
	},
	{
		label: 'firecrawl/firecrawl-mcp-server',
		url: 'https://github.com/firecrawl/firecrawl-mcp-server'
	},
	{
		label: 'tavily-ai/tavily-mcp',
		url: 'https://github.com/tavily-ai/tavily-mcp'
	},
	{
		label: 'exa-labs/exa-mcp-server',
		url: 'https://github.com/exa-labs/exa-mcp-server'
	},
	{
		label: 'cloudflare/mcp-server-cloudflare',
		url: 'https://github.com/cloudflare/mcp-server-cloudflare'
	},
	{
		label: 'postmanlabs/postman-mcp-server',
		url: 'https://github.com/postmanlabs/postman-mcp-server'
	},
	{
		label: 'grafana/mcp-grafana',
		url: 'https://github.com/grafana/mcp-grafana'
	},
	{
		label: 'semgrep/mcp',
		url: 'https://github.com/semgrep/mcp'
	}
];

export const buildCatalogConnection = (entry: McpCatalogEntry, oauthClientInfo?: string) => ({
	type: 'mcp',
	url: entry.url,
	path: '',
	spec_type: 'url',
	spec: '',
	auth_type: entry.auth,
	forward_cookies: false,
	headers: undefined,
	key: '',
	config: {
		enable: true,
		function_name_filter_list: '',
		access_grants: []
	},
	info: {
		id: entry.id,
		name: entry.name,
		description: entry.description,
		...(entry.auth.startsWith('oauth')
			? {
					oauth_scope: entry.scope ?? '',
					oauth_resource_parameter: 'auto'
				}
			: {}),
		...(oauthClientInfo ? { oauth_client_info: oauthClientInfo } : {})
	}
});
