export const templates = [
  {
    id: "stripe-receipt-slack",
    name: "Stripe to Gmail & Slack CRM",
    description: "Sends automated receipts and post alerts on Stripe sales",
    nodes: [
      {
        id: "stripe_trig",
        type: "trigger",
        service: "stripe",
        name: "Stripe Payment",
        x: 100,
        y: 200,
        icon: "ph-credit-card",
        params: { event: "charge.succeeded", testMode: "true" }
      },
      {
        id: "ai_analyze",
        type: "ai",
        service: "openai",
        name: "Sentiment & Summary",
        x: 380,
        y: 200,
        icon: "ph-brain",
        params: { prompt: "Analyze order notes: {{stripe_trig.description}}. Categorize sentiment and draft a personalized support note.", temperature: "0.7" }
      },
      {
        id: "gmail_send",
        type: "action",
        service: "gmail",
        name: "Gmail Auto-reply",
        x: 660,
        y: 100,
        icon: "ph-envelope",
        params: { to: "{{stripe_trig.customer_email}}", subject: "Welcome to Platflow!", body: "Hi {{stripe_trig.customer_name}},\n\nThank you for purchasing! Here are your access details.\n\nBest,\nAutomated Team" }
      },
      {
        id: "slack_post",
        type: "action",
        service: "slack",
        name: "Slack Alert",
        x: 660,
        y: 300,
        icon: "ph-slack-logo",
        params: { channel: "#sales-deals", message: "🔥 New Payment: ${{stripe_trig.amount}} from {{stripe_trig.customer_name}}.\nAI Analysis: {{ai_analyze.output}}" }
      }
    ],
    connections: [
      { from: "stripe_trig", to: "ai_analyze" },
      { from: "ai_analyze", to: "gmail_send" },
      { from: "ai_analyze", to: "slack_post" }
    ]
  },
  {
    id: "github-issue-jira",
    name: "GitHub to AI Jira Ticket",
    description: "Converts bug issues into formatted Jira stories automatically",
    nodes: [
      {
        id: "github_trig",
        type: "trigger",
        service: "github",
        name: "GitHub Issue",
        x: 100,
        y: 200,
        icon: "ph-github-logo",
        params: { repo: "org/repo-name", event: "Issues Opened" }
      },
      {
        id: "ai_classify",
        type: "ai",
        service: "openai",
        name: "AI Classifier",
        x: 380,
        y: 200,
        icon: "ph-brain",
        params: { prompt: "Classify this issue: Title: {{github_trig.title}}, Body: {{github_trig.body}}. Decide if it is Bug, Feature, or Question and draft steps to reproduce.", model: "gpt-4o" }
      },
      {
        id: "hubspot_sync",
        type: "action",
        service: "hubspot",
        name: "Sync HubSpot Ticket",
        x: 660,
        y: 200,
        icon: "ph-user-list",
        params: { pipeline: "Support Pipeline", priority: "High", ticket_title: "[GH-Bug] {{github_trig.title}}" }
      }
    ],
    connections: [
      { from: "github_trig", to: "ai_classify" },
      { from: "ai_classify", to: "hubspot_sync" }
    ]
  },
  {
    id: "lead-capture-email",
    name: "Lead Alert & Auto-response",
    description: "Responds to new leads from HubSpot and notifies Slack",
    nodes: [
      {
        id: "hubspot_trig",
        type: "trigger",
        service: "hubspot",
        name: "HubSpot Lead",
        x: 100,
        y: 200,
        icon: "ph-user-plus",
        params: { trigger_event: "new_contact", list_id: "all_leads" }
      },
      {
        id: "slack_alert",
        type: "action",
        service: "slack",
        name: "Notify Team",
        x: 380,
        y: 100,
        icon: "ph-slack-logo",
        params: { channel: "#leads", message: "👤 New Lead captured: {{hubspot_trig.firstname}} {{hubspot_trig.lastname}} ({{hubspot_trig.email}})" }
      },
      {
        id: "gmail_intro",
        type: "action",
        service: "gmail",
        name: "Send Welcome",
        x: 380,
        y: 300,
        icon: "ph-envelope",
        params: { to: "{{hubspot_trig.email}}", subject: "Welcome to Platflow", body: "Hello {{hubspot_trig.firstname}},\n\nThanks for showing interest! Let's jump on a call." }
      }
    ],
    connections: [
      { from: "hubspot_trig", to: "slack_alert" },
      { from: "hubspot_trig", to: "gmail_intro" }
    ]
  }
];
